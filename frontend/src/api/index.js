import { useGlobalState } from '../store'
import { h } from 'vue'
import axios from 'axios'

import i18n from '../i18n'
import { getFingerprint } from '../utils/fingerprint'
import { safeBearerHeader, safeHeaderValue } from '../utils/headers'
import { ApiRequestError, errorMessage, networkErrorMessage } from '../utils/api-error'
import { sanitizeRichText } from '../security/safe-html'
import { createRequestState } from './request-state'

const API_BASE = import.meta.env.VITE_API_BASE || "";
const {
    loading, auth, jwt, settings, openSettings,
    userOpenSettings, userSettings, announcement,
    showAuth, adminAuth, showAdminAuth, userJwt
} = useGlobalState();

const instance = axios.create({
    baseURL: API_BASE,
    timeout: 30000,
    validateStatus: (status) => status >= 200 && status <= 500
});

const requestState = createRequestState((isLoading) => {
    loading.value = isLoading
});

const ADMIN_BROWSER_PATHS = new Set(['/open_api/admin_login', '/open_api/admin_session', '/open_api/admin_logout']);
let adminRefreshPromise;
let adminSessionGeneration = 0;
let adminSessionClosing = false;

const refreshAdminSession = () => {
    if (adminSessionClosing) return Promise.reject(new Error('Admin session is signing out'));
    if (!adminRefreshPromise) {
        const generation = adminSessionGeneration;
        adminRefreshPromise = apiFetch('/open_api/admin_session', {
            method: 'POST', body: '{}', skipAdminSessionRecovery: true,
        }).then((result) => {
            if (generation !== adminSessionGeneration) throw new Error('Admin session changed');
            if (!result?.token) throw new Error('Admin session response missing token');
            adminAuth.value = result.token;
            showAdminAuth.value = false;
            return result;
        }).finally(() => { adminRefreshPromise = undefined; });
    }
    return adminRefreshPromise;
};

const logoutAdminSession = async () => {
    adminSessionClosing = true;
    adminSessionGeneration += 1;
    try {
        await apiFetch('/open_api/admin_logout', { method: 'POST', body: '{}', skipAdminSessionRecovery: true });
        adminAuth.value = '';
        showAdminAuth.value = true;
    } finally {
        adminSessionClosing = false;
    }
};

const apiFetch = async (path, options = {}) => {
    if (!options.skipAdminSessionRecovery) {
        if (path === '/open_api/admin_session') return refreshAdminSession();
        if (path === '/open_api/admin_logout') return logoutAdminSession();
    }
    if (path === '/open_api/admin_login') adminSessionGeneration += 1;
    requestState.begin();
    try {
        // Get browser fingerprint for request tracking
        const fingerprint = await getFingerprint();

        // Skip auth headers whose value is empty / "undefined" / contains
        // control chars (otherwise axios throws "Invalid character in header
        // content" before the request is sent — see issue #1000).
        const headers = {
            'x-lang': i18n.global.locale.value,
            'x-fingerprint': fingerprint,
            'Content-Type': 'application/json',
        };
        const userTokenHeader = safeHeaderValue(options.userJwt || userJwt.value);
        if (userTokenHeader) headers['x-user-token'] = userTokenHeader;
        const userAccessHeader = safeHeaderValue(userSettings.value.access_token);
        if (userAccessHeader) headers['x-user-access-token'] = userAccessHeader;
        const customAuthHeader = safeHeaderValue(auth.value);
        if (customAuthHeader) headers['x-custom-auth'] = customAuthHeader;
        const adminAuthHeader = safeHeaderValue(adminAuth.value);
        if (adminAuthHeader) headers['x-admin-auth'] = adminAuthHeader;
        const adminRequestId = path.startsWith('/api/admin/')
            ? safeHeaderValue(options.headers?.['x-admin-request-id'])
            : undefined;
        if (adminRequestId) headers['x-admin-request-id'] = adminRequestId;
        const authorizationHeader = safeBearerHeader(options.jwt || jwt.value);
        if (authorizationHeader) headers['Authorization'] = authorizationHeader;

        const response = await instance.request(path, {
            method: options.method || 'GET',
            data: options.body || null,
            headers,
            ...(ADMIN_BROWSER_PATHS.has(path) ? { withCredentials: true } : {}),
        });
        if (response.status === 401 && (path.startsWith("/api/admin") || path.startsWith("/admin"))) {
            // A site-password challenge is separate from administrator session expiry.
            if (response.headers?.['x-auth-reason'] === 'site_password_required') {
                showAuth.value = true;
                throw new ApiRequestError(response.status, response.data);
            }
            if (!options.adminSessionRetried) {
                try {
                    if (!adminAuth.value || adminAuth.value === adminAuthHeader) await refreshAdminSession();
                    return await apiFetch(path, { ...options, adminSessionRetried: true });
                } catch (error) {
                    // Network/server errors preserve the session; only definite denial signs out.
                    if (error.status !== 401) throw error;
                }
            }
            adminAuth.value = '';
            showAdminAuth.value = true;
        }
        if (response.status === 401 && openSettings.value.needAuth) {
            showAuth.value = true;
        }
        if (response.status >= 300) {
            throw new ApiRequestError(response.status, response.data);
        }
        const data = response.data;
        return data;
    } catch (error) {
        if (error instanceof ApiRequestError) {
            throw error;
        }
        if (error.response) {
            throw new ApiRequestError(error.response.status, error.response.data);
        }
        if (error?.isAxiosError || error?.request) {
            console.error(error);
            throw new Error(networkErrorMessage(), { cause: error });
        }
        throw error;
    } finally {
        requestState.end();
    }
}

let openSettingsPromise = null;

const getOpenSettings = async (message, notification) => {
    if (openSettingsPromise) {
        return await openSettingsPromise;
    }
    openSettingsPromise = (async () => {
        try {
            const res = await api.fetch("/open_api/settings");
            const domains = Array.isArray(res["domains"]) ? res["domains"] : [];
            const domainLabels = res["domainLabels"] || [];
            if (domains.length < 1) {
                message?.error?.(i18n.global.t('utils.apiError.noDomains'));
            }
            Object.assign(openSettings.value, {
                ...res,
                title: res["title"] || "",
                prefix: res["prefix"] || "",
                minAddressLen: res["minAddressLen"] || 1,
                maxAddressLen: res["maxAddressLen"] || 30,
                needAuth: res["needAuth"] || false,
                defaultDomains: res["defaultDomains"] || [],
                randomSubdomainDomains: res["randomSubdomainDomains"] || [],
                domains: domains.map((domain, index) => {
                    return {
                        label: domainLabels.length > index ? domainLabels[index] : domain,
                        value: domain
                    }
                }),
                domainRegistry: Array.isArray(res["domainRegistry"]) ? res["domainRegistry"] : [],
                adminContact: res["adminContact"] || "",
                enableUserCreateEmail: res["enableUserCreateEmail"] || false,
                disableAnonymousUserCreateEmail: res["disableAnonymousUserCreateEmail"] || false,
                disableCustomAddressName: res["disableCustomAddressName"] || false,
                enableUserDeleteEmail: res["enableUserDeleteEmail"] || false,
                enableAutoReply: res["enableAutoReply"] || false,
                enableIndexAbout: res["enableIndexAbout"] || false,
                copyright: res["copyright"] || openSettings.value.copyright,
                cfTurnstileSiteKey: res["cfTurnstileSiteKey"] || "",
                enableWebhook: res["enableWebhook"] || false,
                isS3Enabled: res["isS3Enabled"] || false,
                enableAddressPassword: res["enableAddressPassword"] || false,
                enableAgentEmailInfo: res["enableAgentEmailInfo"] || false,
                smtpImapProxyConfig: res["smtpImapProxyConfig"] || openSettings.value.smtpImapProxyConfig,
                statusUrl: res["statusUrl"] || "",
                enableGlobalTurnstileCheck: res["enableGlobalTurnstileCheck"] || false,
            });
            if (openSettings.value.needAuth) {
                showAuth.value = true;
            }
            if (openSettings.value.announcement
                && !openSettings.value.fetched
                && (openSettings.value.announcement != announcement.value
                    || openSettings.value.alwaysShowAnnouncement)
            ) {
                announcement.value = sanitizeRichText(openSettings.value.announcement);
                notification?.info?.({
                    content: () => {
                        return h("div", {
                            innerHTML: sanitizeRichText(announcement.value)
                        });
                    }
                });
            }
            return res;
        } catch (error) {
            message?.error?.(errorMessage(error));
            throw error;
        } finally {
            openSettings.value.fetched = true;
            openSettingsPromise = null;
        }
    })();
    return await openSettingsPromise;
}

// Another credential is checked first: the open address is only left once the new one works.
const getSettings = async (credential = jwt.value) => {
    const isCurrent = credential === jwt.value;
    try {
        if (typeof credential != 'string' || credential.trim() === '' || credential === 'undefined') {
            return "";
        }
        const res = await apiFetch("/api/settings", { jwt: credential });
        if (isCurrent && credential !== jwt.value) return "";
        jwt.value = credential;
        settings.value = {
            address: res["address"],
            auto_reply: res["auto_reply"],
            send_balance: res["send_balance"],
        };
    } catch (error) {
        if (isCurrent && error instanceof ApiRequestError
            && error.status === 401
            && openSettings.value.fetched
            && !openSettings.value.needAuth
        ) {
            jwt.value = '';
            settings.value.address = '';
            return "";
        }
        throw error;
    } finally {
        settings.value.fetched = true;
    }
}


const getUserOpenSettings = async (message) => {
    try {
        const res = await api.fetch(`/user_api/open_settings`);
        Object.assign(userOpenSettings.value, res);
    } catch (error) {
        message.error(errorMessage(error));
    } finally {
        userOpenSettings.value.fetched = true;
    }
}

const getUserSettings = async (message) => {
    try {
        if (!userJwt.value) return;
        const res = await api.fetch("/user_api/settings")
        Object.assign(userSettings.value, res)
        // auto refresh user jwt
        if (userSettings.value.new_user_token) {
            try {
                await api.fetch("/user_api/settings", {
                    userJwt: userSettings.value.new_user_token,
                })
                userJwt.value = userSettings.value.new_user_token;
                console.log("User JWT updated successfully");
            }
            catch (error) {
                console.error("Failed to update user JWT", error);
            }
        }
    } catch (error) {
        message?.error(errorMessage(error));
    } finally {
        userSettings.value.fetched = true;
    }
}

const bindUserAddress = async () => {
    if (!userJwt.value) return;
    try {
        await apiFetch(`/user_api/bind_address`, {
            method: 'POST',
        });
    } catch (error) {
        throw error;
    }
}

export const api = {
    fetch: apiFetch,
    refreshAdminSession,
    logoutAdminSession,
    getSettings,
    getOpenSettings,
    getUserOpenSettings,
    getUserSettings,
    bindUserAddress,
}

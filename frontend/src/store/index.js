import { computed, ref, watch } from "vue";
import {
    createGlobalState, useStorage, useColorMode,
    useLocalStorage, useSessionStorage
} from '@vueuse/core'

export const useGlobalState = createGlobalState(
    () => {
        // 'auto' follows the system; the key is the one useDark used, so stored choices carry over.
        const colorMode = useColorMode({ storageKey: 'vueuse-color-scheme', modes: { light: '', dark: 'dark' } })
        const isDark = computed(() => colorMode.state.value === 'dark')
        // Keep the browser bar in step with the in-app theme, not only the system one.
        watch(isDark, (dark) => {
            if (typeof document === 'undefined') return
            for (const meta of document.querySelectorAll('meta[name="theme-color"]')) {
                meta.setAttribute('content', dark ? '#000000' : '#ffffff')
            }
        }, { immediate: true })
        const loading = ref(false);
        const announcement = useLocalStorage('announcement', '');
        const openSettings = ref({
            fetched: false,
            title: '',
            announcement: '',
            alwaysShowAnnouncement: false,
            prefix: '',
            addressRegex: '',
            needAuth: false,
            adminContact: '',
            enableUserCreateEmail: false,
            disableAnonymousUserCreateEmail: false,
            disableCustomAddressName: false,
            enableUserDeleteEmail: false,
            enableAutoReply: false,
            enableIndexAbout: false,
            /** @type {string[]} */
            defaultDomains: [],
            /** @type {string[]} */
            randomSubdomainDomains: [],
            /** @type {Array<{label: string, value: string}>} */
            domains: [],
            /** @type {Array<Record<string, unknown>>} */
            domainRegistry: [],
            copyright: '',
            cfTurnstileSiteKey: '',
            enableWebhook: false,
            isS3Enabled: false,
            enableSendMail: false,
            showGithub: true,
            disableAdminPasswordCheck: false,
            enableAddressPassword: false,
            enableAgentEmailInfo: false,
            smtpImapProxyConfig: {
                smtp: {
                    host: '',
                    port: 8025,
                    starttls: false,
                },
                imap: {
                    host: '',
                    port: 11143,
                    starttls: false,
                },
            },
            statusUrl: '',
            enableGlobalTurnstileCheck: false,
        })
        const settings = ref({
            fetched: false,
            send_balance: 0,
            address: '',
            auto_reply: {
                subject: '',
                message: '',
                enabled: false,
                source_prefix: '',
                name: '',
            }
        });
        const sendMailModel = useSessionStorage('sendMailModel', {
            from: "",
            fromName: "",
            toName: "",
            toMail: "",
            subject: "",
            contentType: 'text',
            content: "",
        });
        const showAuth = ref(false);
        const showAddressCredential = ref(false);
        const showAdminAuth = ref(false);
        const auth = useStorage('auth', '');
        if (typeof localStorage !== 'undefined') localStorage.removeItem('adminAuth');
        const adminAuth = useSessionStorage('adminAuth', '');
        const jwt = useStorage('jwt', '', undefined, { writeDefaults: false });
        const addressPassword = useSessionStorage('addressPassword', '');
        const preferShowTextMail = useStorage('preferShowTextMail', false);
        const userJwt = useStorage('userJwt', '');
        const preferredLocale = useStorage('preferredLocale', '');
        // The home page of an account starts on all of its mail; a link with ?jwt= or a chosen address turns this off.
        const viewAll = useSessionStorage('viewAll', true);
        const autoRefresh = useStorage('autoRefresh', false);
        const configAutoRefreshInterval = useStorage("configAutoRefreshInterval", 60);
        const userOpenSettings = ref({
            fetched: false,
            enable: false,
            enableMailVerify: false,
            /** @type {{ clientID: string, name: string, icon?: string }[]} */
            oauth2ClientIDs: [],
        });
        const userSettings = ref({
            /** @type {boolean} */
            fetched: false,
            /** @type {string} */
            user_email: '',
            /** @type {number} */
            user_id: 0,
            /** @type {boolean} */
            is_admin: false,
            /** @type {string | null} */
            access_token: null,
            /** @type {string | null} */
            new_user_token: null,
            /** @type {null | {domains: string[] | undefined | null, role: string, prefix: string | undefined | null}} */
            user_role: null,
            /** @type {boolean} */
            can_create_address: true,
            /** @type {boolean} */
            can_bind_address: true,
            /** @type {boolean} */
            can_transfer_address: false,
            /** @type {boolean} */
            can_unbind_address: false,
            /** @type {boolean} */
            can_manage_assigned_address: false,
            /** @type {boolean} */
            can_delete_mail: false,
        });
        const showAdminPage = computed(() =>
            !!adminAuth.value
            || userSettings.value.is_admin
            || openSettings.value.disableAdminPasswordCheck
        );
        const telegramApp = ref(window.Telegram?.WebApp || {});
        const isTelegram = ref(!!window.Telegram?.WebApp?.initData);
        const browserFingerprint = ref('');
        return {
            isDark,
            // 'auto' | 'light' | 'dark', as chosen in the gear menu.
            appearance: colorMode.store,
            loading,
            settings,
            sendMailModel,
            announcement,
            openSettings,
            showAuth,
            showAddressCredential,
            auth,
            jwt,
            adminAuth,
            showAdminAuth,
            preferShowTextMail,
            userJwt,
            preferredLocale,
            viewAll,
            userOpenSettings,
            userSettings,
            autoRefresh,
            configAutoRefreshInterval,
            telegramApp,
            isTelegram,
            showAdminPage,
            addressPassword,
            browserFingerprint,
        }
    },
)

<script setup>
import { useToast } from '@/utils/toast'
import { errorMessage } from '../../utils/api-error'
import { ref } from 'vue'
import { useScopedI18n } from '@/i18n/app'
import { useRouter } from 'vue-router'

import { useGlobalState } from '../../store'
import { clearSessionStorageKeys } from '../../utils/session'
import { api } from '../../api'
import { getRouterPathWithLang } from '../../utils'
import SettingsCardShell from '../../components/SettingsCardShell.vue'
import SettingsItemRow from '../../components/SettingsItemRow.vue'
import ConfirmTapButton from '../../components/ConfirmTapButton.vue'
import { confirmAction } from '../../utils/confirm-dialog'

const {
    jwt, settings, showAddressCredential, loading, openSettings
} = useGlobalState()
const router = useRouter()
const message = useToast()

const showChangePassword = ref(false)
const newPassword = ref('')
const confirmPassword = ref('')
const { locale, t } = useScopedI18n('views.index.AccountSettings')
const { t: tc } = useScopedI18n('utils.confirm')

const confirmThen = async (message, confirmText, run) => {
    if (await confirmAction({ message, confirmText })) await run()
}

const logout = async () => {
    try {
        await api.logoutAdminSession()
    } catch (error) {
        message.error(errorMessage(error))
        return
    }
    // Shared teardown: clears every credential, not only this address's JWT.
    clearSessionStorageKeys()
    jwt.value = '';
    await router.push(getRouterPathWithLang("/", locale.value))
    location.reload()
}

const deleteAccount = async () => {
    try {
        await api.logoutAdminSession()
        await api.fetch(`/api/delete_address`, {
            method: 'DELETE'
        });
        clearSessionStorageKeys()
        jwt.value = '';
        await router.push(getRouterPathWithLang("/", locale.value))
        location.reload()
    } catch (error) {
        message.error(errorMessage(error));
    }
};

const clearInbox = async () => {
    try {
        await api.fetch(`/api/clear_inbox`, {
            method: 'DELETE'
        });
        message.success(t("success"));
    } catch (error) {
        message.error(errorMessage(error));
    }
};

const clearSentItems = async () => {
    try {
        await api.fetch(`/api/clear_sent_items`, {
            method: 'DELETE'
        });
        message.success(t("success"));
    } catch (error) {
        message.error(errorMessage(error));
    }
};

const changePassword = async () => {
    if (newPassword.value !== confirmPassword.value) {
        message.error(t("passwordMismatch"));
        return;
    }
    try {
        // Changing the password revokes every Address JWT issued against the old
        // one, including this tab's. The worker returns a replacement so the
        // current session continues; other devices are signed out as intended.
        const res = await api.fetch(`/api/change_password`, {
            method: 'POST',
            body: JSON.stringify({
                password: newPassword.value
            })
        });
        if (typeof res?.jwt === 'string' && res.jwt.length > 0) {
            jwt.value = res.jwt;
        }
        message.success(t("success"));
        newPassword.value = '';
        confirmPassword.value = '';
        showChangePassword.value = false;
    } catch (error) {
        message.error(errorMessage(error));
    }
};
</script>

<template>
    <div class="settings-page-wrapper" v-if="settings.address">
        <div class="settings-container">

            <!-- Section 1: Security & Credentials -->
            <SettingsCardShell :title="t('security')">
                <SettingsItemRow :title="t('showAddressCredential')">
                    <n-button @click="showAddressCredential = true" secondary size="small" type="primary">
                        {{ t('view') }}
                    </n-button>
                </SettingsItemRow>
                <SettingsItemRow
                    v-if="openSettings?.enableAddressPassword"
                    :title="t('changePassword')"
                >
                    <n-button @click="showChangePassword = true" secondary size="small">
                        {{ t('edit') }}
                    </n-button>
                </SettingsItemRow>
            </SettingsCardShell>

            <!-- Section 2: Data & Session -->
            <SettingsCardShell :title="t('dataManagement')">
                <SettingsItemRow
                    v-if="openSettings.enableUserDeleteEmail"
                    :title="t('clearInbox')"
                >
                    <n-button @click="confirmThen(t('clearInboxConfirm'), tc('clear'), clearInbox)" secondary size="small" type="warning">
                        {{ tc('clear') }}
                    </n-button>
                </SettingsItemRow>
                <SettingsItemRow
                    v-if="openSettings.enableUserDeleteEmail"
                    :title="t('clearSentItems')"
                >
                    <n-button @click="confirmThen(t('clearSentItemsConfirm'), tc('clear'), clearSentItems)" secondary size="small" type="warning">
                        {{ tc('clear') }}
                    </n-button>
                </SettingsItemRow>
                <SettingsItemRow :title="t('logout')">
                    <ConfirmTapButton secondary size="small"
                        :label="tc('signOut')" :armed-label="tc('confirmLogout')" @confirm="logout" />
                </SettingsItemRow>
            </SettingsCardShell>

            <!-- Section 3: Danger Zone -->
            <SettingsCardShell
                v-if="openSettings.enableUserDeleteEmail"
                :title="t('dangerZone')"
                :danger="true"
            >
                <SettingsItemRow
                    :title="t('deleteAccount')"
                    :danger="true"
                >
                    <n-button @click="confirmThen(t('deleteAccountConfirm'), tc('delete'), deleteAccount)" type="error" secondary size="small">
                        {{ tc('delete') }}
                    </n-button>
                </SettingsItemRow>
            </SettingsCardShell>
        </div>





        <n-modal v-model:show="showChangePassword" preset="dialog" :title="t('changePassword')">
            <n-form :model="{ newPassword, confirmPassword }">
                <n-form-item :label="t('newPassword')">
                    <n-input v-model:value="newPassword" type="password" placeholder="" show-password-on="click"
                        @keyup.enter="changePassword" />
                </n-form-item>
                <n-form-item :label="t('confirmPassword')">
                    <n-input v-model:value="confirmPassword" type="password" placeholder="" show-password-on="click"
                        @keyup.enter="changePassword" />
                </n-form-item>
            </n-form>
            <template #action>
                <n-button :loading="loading" @click="changePassword" size="small" tertiary type="info">
                    {{ t('changePassword') }}
                </n-button>
            </template>
        </n-modal>
    </div>
</template>

<style scoped>
.settings-page-wrapper {
    display: flex;
    justify-content: center;
    padding: 8px 0 24px 0;
}

.settings-container {
    max-width: 680px;
    width: 100%;
    display: flex;
    flex-direction: column;
    gap: 14px;
}
</style>

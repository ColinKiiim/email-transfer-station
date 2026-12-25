<script setup>
import { useToast } from '@/utils/toast'
import { errorMessage } from '../../utils/api-error'
import { ref } from 'vue'
import { useScopedI18n } from '@/i18n/app'

import { useGlobalState } from '../../store'
import { signOut } from '../../utils/sign-out'
import { api } from '../../api'
import SettingsCardShell from '../../components/SettingsCardShell.vue'
import SettingsItemRow from '../../components/SettingsItemRow.vue'
import { confirmAction } from '../../utils/confirm-dialog'
import { useRouter } from 'vue-router'
import { useMailbox } from '../../utils/mailbox'

const {
    jwt, settings, showAddressCredential, loading, openSettings
} = useGlobalState()
const { addresses, hasAccount, forget } = useMailbox()
const router = useRouter()
const message = useToast()

const showChangePassword = ref(false)
const newPassword = ref('')
const confirmPassword = ref('')
const { t } = useScopedI18n('views.index.AccountSettings')
const { t: tc } = useScopedI18n('utils.confirm')
const { t: tCommon } = useScopedI18n('common')

const confirmThen = async (message, confirmText, run) => {
    if (await confirmAction({ message, confirmText })) await run()
}

// Someone with an account or another address stays signed in there.
const deleteAccount = async () => {
    const { address } = settings.value
    const remove = () => api.fetch(`/api/delete_address`, { method: 'DELETE' })
    try {
        if (!hasAccount.value && addresses.value.length <= 1) {
            await signOut(remove)
            location.reload()
            return
        }
        await remove()
        await forget(address)
        await router.replace({ query: {} })
    } catch (error) {
        message.error(errorMessage(error))
    }
}

const clearInbox = async () => {
    try {
        await api.fetch(`/api/clear_inbox`, {
            method: 'DELETE'
        });
    } catch (error) {
        message.error(errorMessage(error));
    }
};

const clearSentItems = async () => {
    try {
        await api.fetch(`/api/clear_sent_items`, {
            method: 'DELETE'
        });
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
    <div class="shell-stack" v-if="settings.address">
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

        <!-- Section 2: Data -->
        <SettingsCardShell v-if="openSettings.enableUserDeleteEmail" :title="t('dataManagement')">
            <SettingsItemRow :title="t('clearInbox')">
                <n-button @click="confirmThen(t('clearInboxConfirm'), tc('clear'), clearInbox)" secondary size="small" type="warning">
                    {{ tc('clear') }}
                </n-button>
            </SettingsItemRow>
            <SettingsItemRow :title="t('clearSentItems')">
                <n-button @click="confirmThen(t('clearSentItemsConfirm'), tc('clear'), clearSentItems)" secondary size="small" type="warning">
                    {{ tc('clear') }}
                </n-button>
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
                <n-button @click="confirmThen(t('deleteAccountConfirm'), tCommon('delete'), deleteAccount)" type="error" secondary size="small">
                    {{ tCommon('delete') }}
                </n-button>
            </SettingsItemRow>
        </SettingsCardShell>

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

<script setup>
import { ref } from 'vue'

import { useScopedI18n } from '@/i18n/app'
import { api } from '../../api'
import { errorMessage } from '../../utils/api-error'
import { confirmAction } from '../../utils/confirm-dialog'
import { signOut } from '../../utils/sign-out'
import { useToast } from '../../utils/toast'
import { useGlobalState } from '../../store'
import SettingsCardShell from '../../components/SettingsCardShell.vue'
import SettingsItemRow from '../../components/SettingsItemRow.vue'
import ConfirmTapButton from '../../components/ConfirmTapButton.vue'

const { userSettings } = useGlobalState()

const { t } = useScopedI18n('views.user.UserSettings')
const { t: tc } = useScopedI18n('utils.confirm')

const message = useToast()

const logout = async () => {
    try {
        await signOut()
        location.reload()
    } catch (error) {
        message.error(errorMessage(error))
    }
}

const deleting = ref(false)
const deleteAccount = async () => {
    if (!await confirmAction({ message: t('deleteAccountConfirm'), confirmText: t('deleteAccount') })) return
    deleting.value = true
    try {
        await signOut(() => api.fetch('/user_api/delete_account', { method: 'POST' }))
        location.reload()
    } catch (error) {
        message.error(errorMessage(error))
        deleting.value = false
    }
}
</script>

<template>
    <div class="settings-page-wrapper" v-if="userSettings.user_email">
        <div class="settings-container">
            <!-- User Profile Summary Card -->
            <SettingsCardShell class="user-identity-card">
                <div class="identity-info">
                    <div class="identity-avatar" aria-hidden="true">{{ (userSettings.user_email[0] || '@').toUpperCase() }}</div>
                    <div class="identity-meta">
                        <span class="identity-label">{{ t('userAccount') }}</span>
                        <strong class="identity-email">{{ userSettings.user_email }}</strong>
                    </div>
                </div>
            </SettingsCardShell>

            <!-- Session Card -->
            <SettingsCardShell :title="t('session')">
                <SettingsItemRow :title="t('logout')">
                    <ConfirmTapButton type="warning" secondary size="small"
                        :label="tc('signOut')" :armed-label="tc('confirmLogout')" @confirm="logout" />
                </SettingsItemRow>
                <SettingsItemRow :title="t('deleteAccount')" :description="t('deleteAccountHint')">
                    <n-button type="error" secondary size="small" :loading="deleting" @click="deleteAccount">
                        {{ t('deleteAccount') }}
                    </n-button>
                </SettingsItemRow>
            </SettingsCardShell>
        </div>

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

.user-identity-card {
    background: linear-gradient(135deg, var(--ets-surface-card, #ffffff), var(--ets-brand-soft, #f0f7ff));
    border-color: var(--ets-border-strong, #d1d5db);
}

.identity-info {
    display: flex;
    align-items: center;
    gap: 14px;
}

.identity-avatar {
    width: 44px;
    height: 44px;
    border-radius: 50%;
    background: var(--ets-fill);
    color: var(--ets-text-on-accent);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 18px;
    font-weight: 600;
    flex-shrink: 0;
}

.identity-meta {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
}

.identity-label {
    font-size: 12px;
    color: var(--ets-text-muted, #6b7280);
}

.identity-email {
    font-size: 16px;
    font-weight: 600;
    color: var(--ets-text-strong, #111827);
    word-break: break-all;
}
</style>

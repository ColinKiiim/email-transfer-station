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

const { userSettings } = useGlobalState()

const { t } = useScopedI18n('views.user.UserSettings')

const message = useToast()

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
    <div class="shell-stack" v-if="userSettings.user_email">
        <!-- User Profile Summary Card -->
        <SettingsCardShell>
            <div class="identity-info">
                <div class="identity-avatar" aria-hidden="true">{{ (userSettings.user_email[0] || '@').toUpperCase() }}</div>
                <div class="identity-meta">
                    <span class="identity-label">{{ t('userAccount') }}</span>
                    <strong class="identity-email">{{ userSettings.user_email }}</strong>
                </div>
            </div>
        </SettingsCardShell>

        <SettingsCardShell>
            <SettingsItemRow :title="t('deleteAccount')" :description="t('deleteAccountHint')">
                <n-button type="error" secondary size="small" :loading="deleting" @click="deleteAccount">
                    {{ t('deleteAccount') }}
                </n-button>
            </SettingsItemRow>
        </SettingsCardShell>

    </div>
</template>

<style scoped>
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

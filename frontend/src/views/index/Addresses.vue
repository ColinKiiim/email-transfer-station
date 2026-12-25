<script setup>
import { computed, ref } from 'vue'

import { useScopedI18n } from '@/i18n/app'
import { api } from '../../api'
import ConfirmTapButton from '../../components/ConfirmTapButton.vue'
import MiddleEllipsis from '../../components/MiddleEllipsis.vue'
import SettingsCardShell from '../../components/SettingsCardShell.vue'
import { useGlobalState } from '../../store'
import { errorMessage } from '../../utils/api-error'
import { useMailbox } from '../../utils/mailbox'
import { useToast } from '../../utils/toast'

defineProps({
  canAdd: { type: Boolean, default: false },
})
const emit = defineEmits(['open', 'new-address'])

const { settings, userSettings, telegramApp, loading } = useGlobalState()
const { accountAddresses, savedAddresses, telegramAddresses, hasAccount, isLoaded, load, forget, forgetSaved } = useMailbox()
const message = useToast()
const { t } = useScopedI18n('views.index.Addresses')
const { t: tc } = useScopedI18n('utils.confirm')
const { t: tCommon } = useScopedI18n('common')

const groups = computed(() => [
  { id: 'account', title: '', rows: accountAddresses.value },
  { id: 'telegram', title: '', rows: telegramAddresses.value },
  { id: 'saved', title: hasAccount.value ? t('savedHere') : '', rows: savedAddresses.value },
].filter((group) => group.rows.length))

const mayManage = (permission) => Boolean(
  (userSettings.value.is_admin || userSettings.value.can_manage_assigned_address) && userSettings.value[permission],
)

const showTransfer = ref(false)
const transferring = ref(null)
const targetUserEmail = ref('')
const startTransfer = (row) => {
  targetUserEmail.value = ''
  transferring.value = row
  showTransfer.value = true
}

const run = async (action) => {
  try {
    await action()
  } catch (error) {
    message.error(errorMessage(error))
  }
}

const transfer = () => run(async () => {
  const row = transferring.value
  await api.fetch('/user_api/transfer_address', {
    method: 'POST',
    body: JSON.stringify({ address_id: row.id, target_user_email: targetUserEmail.value.trim() }),
  })
  showTransfer.value = false
  await forget(row.address)
})

const unbind = (row) => run(async () => {
  if (row.source === 'telegram') {
    await api.fetch('/telegram/unbind_address', {
      method: 'POST',
      body: JSON.stringify({ initData: telegramApp.value.initData, address: row.address }),
    })
    await forget(row.address)
    return
  }
  await api.fetch('/user_api/unbind_address', { method: 'POST', body: JSON.stringify({ address_id: row.id }) })
  await load()
})
</script>

<template>
  <div class="shell-stack">
    <SettingsCardShell v-for="group in groups" :key="group.id" :title="group.title">
      <div v-for="row in group.rows" :key="row.address" class="address-row">
        <button type="button" class="address-open" @click="emit('open', row.address)">
          <MiddleEllipsis class="address-name" :text="row.address" />
          <span v-if="row.source === 'account'" class="address-counts">
            {{ t('counts', { mail: Number(row.mail_count || 0).toLocaleString(), sent: Number(row.send_count || 0).toLocaleString() }) }}
          </span>
        </button>
        <div class="address-actions">
          <n-button v-if="row.source === 'account' && mayManage('can_transfer_address')" secondary size="small"
            @click="startTransfer(row)">{{ t('transferAddress') }}</n-button>
          <ConfirmTapButton v-if="row.source === 'telegram' || (row.source === 'account' && mayManage('can_unbind_address'))"
            secondary size="small" :label="t('unbindAddress')" :armed-label="tc('confirmUnbind')" @confirm="unbind(row)" />
          <ConfirmTapButton v-if="row.source === 'saved' && row.address !== settings.address" secondary size="small"
            :label="t('removeFromDevice')" :armed-label="t('confirmRemove')" @confirm="forgetSaved(row.address)" />
        </div>
      </div>
    </SettingsCardShell>

    <button v-if="isLoaded && canAdd" type="button" class="new-address-row" @click="emit('new-address')">
      {{ t('newAddressRow') }}
    </button>
    <n-empty v-else-if="isLoaded && !groups.length" class="addresses-empty" :description="t('emptyAssignedAddress')" />

    <n-modal v-model:show="showTransfer" preset="dialog" :show-icon="false"
      :title="t('transferTitle', { address: transferring?.address })">
      <p>{{ t('transferKeepsMail') }}</p>
      <n-input v-model:value="targetUserEmail" :placeholder="t('targetUserEmail')"
        :input-props="{ type: 'email', autocomplete: 'off', 'aria-label': t('targetUserEmail') }" />
      <template #action>
        <n-button @click="showTransfer = false">{{ tCommon('cancel') }}</n-button>
        <n-button type="primary" :loading="loading" :disabled="!targetUserEmail.trim() || loading" @click="transfer">
          {{ t('transferAddress') }}
        </n-button>
      </template>
    </n-modal>
  </div>
</template>

<style scoped>
.address-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 16px;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid var(--ets-divider);
  padding: 10px 0;
}

.address-row:first-child {
  padding-top: 0;
}

.address-row:last-child {
  border-bottom: 0;
  padding-bottom: 0;
}

.address-open {
  display: grid;
  flex: 1 1 200px;
  gap: 2px;
  align-content: center;
  min-width: 0;
  min-height: 44px;
  border: 0;
  padding: 0;
  background: transparent;
  color: var(--ets-text);
  font: 500 var(--text-body) / var(--text-body-lh) var(--ets-font-ui);
  text-align: left;
  cursor: pointer;
}

@media (hover: hover) and (pointer: fine) {
  .address-open:hover .address-name {
    color: var(--ets-brand);
  }
}

.address-counts {
  color: var(--ets-text-muted);
  font-size: var(--text-subheadline);
  font-weight: 400;
  font-variant-numeric: tabular-nums;
}

.address-actions {
  display: flex;
  gap: 8px;
}

.new-address-row {
  min-height: 48px;
  border: 0;
  border-radius: var(--ets-radius-lg);
  padding: 0 20px;
  background: var(--ets-surface-card);
  color: var(--ets-text-muted);
  font: var(--text-body) / var(--text-body-lh) var(--ets-font-ui);
  text-align: left;
  cursor: pointer;
}

@media (hover: hover) and (pointer: fine) {
  .new-address-row:hover {
    color: var(--ets-text);
  }
}

.addresses-empty {
  padding: 48px 0;
}
</style>

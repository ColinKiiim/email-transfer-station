<script setup>
import { useScopedI18n } from '@/i18n/app'
import { confirmState, settleConfirm } from '@/utils/confirm-dialog'
import { useDismissable } from '@/utils/dismissable'

const { t } = useScopedI18n('utils.confirm')
const { t: tCommon } = useScopedI18n('common')

// The dialog is the top layer: Escape cancels it and stops there, so a page's
// own Escape handler (closing a reader) does not fire as well.
useDismissable(() => confirmState.open, {
  contains: (target) => Boolean(target.closest?.('.confirm-dialog')),
  close: () => settleConfirm(false),
})
</script>

<template>
  <n-modal :show="confirmState.open" :auto-focus="false" @update:show="(value) => { if (!value) settleConfirm(false) }">
    <div class="confirm-dialog" role="alertdialog" aria-modal="true" aria-labelledby="app-confirm-question">
      <p id="app-confirm-question" class="confirm-dialog-question">{{ confirmState.message }}</p>
      <div class="confirm-dialog-actions">
        <n-button @click="settleConfirm(false)">{{ tCommon('cancel') }}</n-button>
        <n-button type="error" @click="settleConfirm(true)">{{ confirmState.confirmText }}</n-button>
      </div>
    </div>
  </n-modal>
</template>

<style scoped>
.confirm-dialog {
  width: min(400px, calc(100vw - 32px));
  padding: 20px;
  border-radius: 12px;
  background: var(--ets-surface-card);
  color: var(--ets-text);
  box-shadow: 0 12px 40px rgba(0, 0, 0, 0.25);
}

.confirm-dialog-question {
  margin: 0 0 20px;
  font-size: 15px;
  line-height: 1.5;
  overflow-wrap: anywhere;
}

.confirm-dialog-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}
</style>

<script setup>
import { useScopedI18n } from '@/i18n/app'
import { useConfirmTap } from '@/utils/confirm-dialog'

// The hover actions of a mail row in both inboxes: read state, and delete,
// which confirms in place (first press arms, second deletes).
defineProps({
  unread: { type: Boolean, default: false },
  canDelete: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
})
const emit = defineEmits(['read', 'delete'])
const { t } = useScopedI18n('components.MailRowActions')
const { t: tCommon } = useScopedI18n('common')
const { isArmed, tap } = useConfirmTap()
</script>

<template>
  <span class="mail-row-actions" role="toolbar" :aria-label="t('rowActions')">
    <button type="button" class="mail-row-action-btn hit-44" :title="unread ? t('markAsRead') : t('markAsUnread')"
      :aria-label="unread ? t('markAsRead') : t('markAsUnread')" :disabled="disabled"
      @click.stop="emit('read', unread)" @keydown.space.stop @keydown.enter.stop>
      <svg v-if="unread" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M21.2 8.4c.5.38.8.97.8 1.6v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V10a2 2 0 0 1 .8-1.6l8-6a2 2 0 0 1 2.4 0l8 6z" />
        <path d="m22 10-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 10" />
      </svg>
      <svg v-else viewBox="0 0 24 24" aria-hidden="true">
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="m3 7 9 6 9-6" />
      </svg>
    </button>
    <button v-if="canDelete" type="button" class="mail-row-action-btn hit-44 is-danger"
      :class="{ 'is-armed': isArmed(true) }" :data-confirm-armed="isArmed(true) ? 'true' : 'false'"
      :title="tCommon('delete')" :aria-label="isArmed(true) ? tCommon('confirmDelete') : tCommon('delete')"
      :disabled="disabled" @click.stop="tap(true, () => emit('delete'))" @keydown.space.stop @keydown.enter.stop>
      <template v-if="isArmed(true)">{{ tCommon('confirmDelete') }}</template>
      <svg v-else viewBox="0 0 24 24" aria-hidden="true">
        <path d="M3 6h18" />
        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
        <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
      </svg>
    </button>
  </span>
</template>

<style scoped>
.mail-row-action-btn {
  display: grid;
  /* The admin host gives every button min-height: 36px. */
  min-height: 0;
  place-items: center;
  width: var(--ets-control-sm);
  height: var(--ets-control-sm);
  padding: 0;
  border: 0;
  border-radius: var(--ets-radius-sm);
  background: transparent;
  color: var(--ets-text-muted);
  cursor: pointer;
}

.mail-row-action-btn svg {
  width: 16px;
  height: 16px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-linejoin: round;
}

@media (hover: hover) and (pointer: fine) {
  .mail-row-action-btn:hover:not(:disabled) {
    background: var(--ets-hover);
    color: var(--ets-text);
  }

  .mail-row-action-btn.is-danger:hover:not(:disabled) {
    color: var(--ets-danger);
  }
}

.mail-row-action-btn:focus-visible {
  outline: 2px solid var(--ets-focus-ring);
  outline-offset: 1px;
}

.mail-row-action-btn:disabled {
  opacity: 0.4;
  cursor: default;
}

/* Armed for the second press: solid red, and it names the action. */
.mail-row-action-btn.is-armed,
.mail-row-action-btn.is-armed:hover:not(:disabled) {
  width: auto;
  padding: 0 10px;
  background: var(--ets-danger);
  color: var(--ets-text-on-accent);
  font-size: 13px;
  font-weight: 600;
  white-space: nowrap;
}
</style>

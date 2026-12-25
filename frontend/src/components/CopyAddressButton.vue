<script setup>
import { useScopedI18n } from '@/i18n/app'
import { useCopyText } from '../utils/clipboard'

defineProps({
  address: { type: String, required: true },
})
const copy = useCopyText()
const { t } = useScopedI18n('components.AccessMailWorkbench')
</script>

<template>
  <button type="button" class="copy-address hit-44" :aria-label="t('copyRecipient')" :title="t('copyRecipient')"
    @click="copy(address)">
    <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" /></svg>
  </button>
</template>

<style scoped>
.copy-address {
  display: inline-grid;
  flex: none;
  place-items: center;
  width: 28px;
  height: 28px;
  border: 0;
  border-radius: var(--ets-radius-sm);
  padding: 0;
  background: transparent;
  color: var(--ets-text-muted);
  cursor: pointer;
}

.copy-address svg {
  width: 16px;
  height: 16px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.75;
}

@media (hover: hover) and (pointer: fine) {
  .copy-address:hover {
    background: var(--ets-hover);
    color: var(--ets-text);
  }
}
</style>

<script setup>
import { useScopedI18n } from '@/i18n/app'

// Searches the page of mail on screen. The home page puts it in the top bar or,
// on phones, at the bottom; other inboxes keep it in their toolbar.
const keyword = defineModel({ type: String, default: '' })
const { t } = useScopedI18n('components.AccessMailWorkbench')
</script>

<template>
  <label class="mail-search">
    <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.2-4.2" /></svg>
    <input v-model="keyword" type="search" enterkeyhint="search" :placeholder="t('searchCurrentPage')"
      :aria-label="t('searchCurrentPage')" @keydown.enter="$event.target.blur()" />
  </label>
</template>

<style scoped>
.mail-search {
  display: inline-flex;
  gap: 8px;
  align-items: center;
  width: 220px;
  height: var(--ets-control-sm);
  border-radius: 999px;
  padding: 0 12px;
  background: var(--ets-surface-sunken);
  color: var(--ets-text-subtle);
  cursor: text;
}

.mail-search:focus-within {
  outline: 2px solid var(--ets-focus-ring);
  outline-offset: 0;
}

.mail-search svg {
  flex: 0 0 auto;
  width: 15px;
  height: 15px;
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
}

.mail-search input {
  flex: 1 1 auto;
  min-width: 0;
  border: 0;
  padding: 0;
  background: transparent;
  color: var(--ets-text);
  font: var(--text-callout) / 1.3 var(--ets-font-ui);
  outline: none;
}

.mail-search input::placeholder {
  color: var(--ets-text-muted);
}
</style>

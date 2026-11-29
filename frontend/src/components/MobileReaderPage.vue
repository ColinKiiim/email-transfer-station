<script setup>
import { onBeforeUnmount, onMounted } from 'vue'
import { ArrowBackIosNewFilled } from '@vicons/material'

import { useScopedI18n } from '@/i18n/app'
import { confirmState } from '@/utils/confirm-dialog'

// Full-screen reading page for phones: back at the top left, content scrolls inside.
defineProps({
  title: { type: String, default: '' },
})
const emit = defineEmits(['back'])
const { t } = useScopedI18n('components.MobileReaderPage')

const onKeydown = (event) => {
  if (event.key === 'Escape' && !event.defaultPrevented && !confirmState.open) emit('back')
}
onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
</script>

<template>
  <Teleport to="body">
    <div class="mobile-reader-page" role="dialog" aria-modal="true" :aria-label="title">
      <header class="mobile-reader-head">
        <button type="button" class="mobile-reader-back" :aria-label="t('back')" @click="emit('back')">
          <n-icon :component="ArrowBackIosNewFilled" :size="18" />
          <span>{{ t('back') }}</span>
        </button>
        <h2 class="mobile-reader-title">{{ title }}</h2>
      </header>
      <div class="mobile-reader-body">
        <slot />
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.mobile-reader-page {
  position: fixed;
  inset: 0;
  z-index: 1500;
  display: flex;
  flex-direction: column;
  height: 100dvh;
  background: var(--ets-surface);
  color: var(--ets-text);
}

.mobile-reader-head {
  display: flex;
  align-items: center;
  gap: 4px;
  min-height: 48px;
  padding: env(safe-area-inset-top) 12px 0 4px;
  border-bottom: 1px solid var(--ets-border, rgba(127, 127, 127, 0.2));
  flex-shrink: 0;
}

.mobile-reader-back {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  min-height: 44px;
  padding: 0 8px;
  border: 0;
  background: transparent;
  color: var(--ets-brand, #2080f0);
  font: inherit;
  font-size: 16px;
  cursor: pointer;
  flex-shrink: 0;
}

.mobile-reader-title {
  min-width: 0;
  margin: 0;
  overflow: hidden;
  font-size: 16px;
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.mobile-reader-body {
  flex: 1;
  min-height: 0;
  padding: 12px 12px calc(12px + env(safe-area-inset-bottom));
  overflow: auto;
  overscroll-behavior: contain;
}
</style>

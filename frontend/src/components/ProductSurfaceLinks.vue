<script setup>
import { computed } from 'vue'
import { useScopedI18n } from '@/i18n/app'
import { useGlobalState } from '../store'
import { getRouterPathWithLang } from '../utils'

// Links between the home page, the account sign-in and the admin console.
// current: the area this page belongs to, left out of the list.
const props = defineProps({
  current: { type: String, default: '' },
  compact: { type: Boolean, default: false },
  // The pages for people who are not signed in also lead to the account sign-in.
  withLogin: { type: Boolean, default: false },
})

const { t, locale } = useScopedI18n('components.ProductSurfaceLinks')
const { isTelegram, showAdminPage, userSettings } = useGlobalState()

const items = computed(() => [
  { id: 'home', path: '/' },
  ...(props.withLogin && !isTelegram.value && !userSettings.value.user_email ? [{ id: 'login', path: '/login' }] : []),
  ...(showAdminPage.value ? [{ id: 'admin', path: '/admin' }] : []),
]
  .filter((item) => item.id !== props.current)
  .map((item) => ({ id: item.id, label: t(item.id), to: getRouterPathWithLang(item.path, locale.value) })))

const iconPaths = {
  home: ['M4 11.5 12 5l8 6.5', 'M6.5 10v9h11v-9'],
  login: ['M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8', 'M4 21a8 8 0 0 1 16 0'],
  admin: ['M12 3 5 6v5c0 4.5 3 8 7 10 4-2 7-5.5 7-10V6z', 'm9 12 2 2 4-5'],
}
</script>

<template>
  <nav v-if="items.length" class="surface-links" :class="{ 'is-compact': compact }" :aria-label="t('label')">
    <router-link v-for="item in items" :key="item.id" class="surface-link" :to="item.to"
      :aria-label="item.label" :title="item.label">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path v-for="path in (iconPaths[item.id] || iconPaths.home)" :key="path" :d="path" />
      </svg>
      <span>{{ item.label }}</span>
    </router-link>
  </nav>
</template>

<style scoped>
.surface-links {
  display: inline-flex;
  gap: 4px;
  align-items: center;
  min-width: 0;
  padding: 0;
}

.surface-link {
  display: inline-flex;
  gap: 6px;
  align-items: center;
  height: 32px;
  min-height: 32px;
  border-radius: var(--ets-radius-sm, 6px);
  padding: 0 10px;
  color: var(--ets-text-muted);
  font: 500 13px/1 var(--ets-font-ui);
  text-decoration: none;
  white-space: nowrap;
  transition: background-color var(--ets-motion-fast) ease, color var(--ets-motion-fast) ease;
}

@media (hover: hover) and (pointer: fine) {
  .surface-link:hover {
    background: var(--ets-hover);
    color: var(--ets-text-strong);
  }
}

.surface-link.router-link-exact-active {
  background: var(--ets-hover);
  color: var(--ets-brand, #0f6cbd);
  font-weight: 600;
}

.surface-link:focus-visible {
  outline: 2px solid var(--ets-focus-ring);
  outline-offset: 2px;
}

.surface-link svg {
  width: 16px;
  height: 16px;
  fill: none;
  stroke: currentColor;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-width: 1.8;
}

@media (max-width: 520px) {
  .surface-link span {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
  }
}

.surface-links.is-compact .surface-link span {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
}
</style>

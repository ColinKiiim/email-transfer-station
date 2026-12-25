<script setup>
// The full-screen pages hide Header.vue, so theme and language live here; drawn with tokens to fit both shells.
import { ref } from 'vue'

import { useScopedI18n } from '@/i18n/app'
import { useDismissable } from '../utils/dismissable'
import DisplayOptions from './DisplayOptions.vue'

defineProps({
    mailOptions: { type: Boolean, default: false },
})

const { t } = useScopedI18n('components.AppUtilityMenu')
const open = ref(false)
const root = ref(null)
const close = () => { open.value = false }

useDismissable(() => open.value, {
    contains: (target) => Boolean(root.value?.contains(target)),
    close,
})
</script>

<template>
    <div ref="root" class="utility-menu">
        <button type="button" class="utility-trigger" :aria-expanded="open.toString()" aria-haspopup="menu"
            :aria-label="mailOptions ? t('settingsMenu') : t('settings')" @click="open = !open">
            <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="12" r="3" />
                <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1A1.7 1.7 0 0 0 9 19.4a1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1A1.7 1.7 0 0 0 4.6 9a1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
            </svg>
        </button>

        <div v-if="open" class="utility-panel" :class="{ 'has-mail-options': mailOptions }" role="menu">
            <DisplayOptions :mail-options="mailOptions" @done="close" />
        </div>
    </div>
</template>

<style scoped>
.utility-menu {
    position: relative;
    display: inline-flex;
}

.utility-trigger {
    display: grid;
    place-items: center;
    width: 32px;
    height: 32px;
    border: 0;
    border-radius: var(--ets-radius-sm, 6px);
    background: transparent;
    color: var(--ets-text-muted);
    cursor: pointer;
    transition: background-color var(--ets-motion-fast) var(--ets-motion-ease), color var(--ets-motion-fast) var(--ets-motion-ease);
}

@media (hover: hover) and (pointer: fine) {
    .utility-trigger:hover {
        background: var(--ets-hover);
        color: var(--ets-text);
    }
}

.utility-trigger:focus-visible {
    outline: 2px solid var(--ets-focus-ring);
    outline-offset: 2px;
}

.utility-trigger svg {
    width: 18px;
    height: 18px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.8;
    stroke-linecap: round;
    stroke-linejoin: round;
}

.utility-panel {
    position: absolute;
    top: calc(100% + 6px);
    right: 0;
    z-index: 80;
    min-width: 184px;
    border-radius: var(--ets-radius-md);
    padding: 6px;
    background: var(--ets-surface);
    box-shadow: var(--ets-shadow-overlay);
}

.utility-panel.has-mail-options {
    min-width: 232px;
}

@media (pointer: coarse) {
    .utility-panel {
        min-width: 264px;
        padding: 8px;
    }
}
</style>

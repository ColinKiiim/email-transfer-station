<script setup>
// The full-screen pages hide Header.vue, so theme and language live here; drawn with tokens to fit both shells.
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { useGlobalState } from '../store'
import { getLocaleLabel, SUPPORTED_LOCALES } from '../i18n/locale-registry'
import { isSupportedLocale, replaceLocaleInFullPath } from '../i18n/utils'
import { useScopedI18n } from '@/i18n/app'
import { useDismissable } from '../utils/dismissable'

const props = defineProps({
    // Mail reading options, shown on the inbox surfaces (not in the admin console).
    mailOptions: { type: Boolean, default: false },
})

const { appearance, preferredLocale, preferShowTextMail, configAutoRefreshInterval } = useGlobalState()
const REFRESH_CHOICES = [30, 60, 120, 300]
const APPEARANCES = ['auto', 'light', 'dark']
const { t, locale } = useScopedI18n('components.AppUtilityMenu')
const route = useRoute()
const router = useRouter()

const open = ref(false)
const root = ref(null)

const languages = SUPPORTED_LOCALES.map((value) => ({ value, label: getLocaleLabel(value) }))
const currentLanguage = computed(() => getLocaleLabel(isSupportedLocale(locale.value) ? locale.value : 'zh'))

const close = () => { open.value = false }

const toggle = () => {
    open.value = !open.value
}

useDismissable(() => open.value, {
    contains: (target) => Boolean(root.value?.contains(target)),
    close,
})

const switchLanguage = async (value) => {
    close()
    if (!isSupportedLocale(value) || value === locale.value) return
    preferredLocale.value = value
    locale.value = value
    const target = replaceLocaleInFullPath(route.fullPath, value)
    if (target !== route.fullPath) {
        try {
            await router.push({ path: target, force: true })
        } catch (error) {
            console.error('Failed to switch locale', error)
        }
    }
}
</script>

<template>
    <div ref="root" class="utility-menu">
        <button type="button" class="utility-trigger" :aria-expanded="open.toString()" aria-haspopup="menu"
            :aria-label="mailOptions ? t('settingsMenu') : t('settings')" @click="toggle">
            <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="12" r="3" />
                <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1A1.7 1.7 0 0 0 9 19.4a1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1A1.7 1.7 0 0 0 4.6 9a1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
            </svg>
        </button>

        <div v-if="open" class="utility-panel" :class="{ 'has-mail-options': mailOptions }" role="menu">
            <div class="utility-label">{{ t('appearance') }}</div>
            <div class="utility-choices" role="group" :aria-label="t('appearance')">
                <button v-for="mode in APPEARANCES" :key="mode" type="button" class="utility-choice"
                    role="menuitemradio" :aria-checked="String(appearance === mode)"
                    :class="{ 'is-active': appearance === mode }"
                    @click="appearance = mode">
                    {{ t(`appearance_${mode}`) }}
                </button>
            </div>

            <template v-if="props.mailOptions">
                <div class="utility-separator" role="separator"></div>
                <div class="utility-label">{{ t('mailSection') }}</div>
                <button type="button" class="utility-item" role="menuitemcheckbox"
                    :aria-checked="String(!!preferShowTextMail)" @click="preferShowTextMail = !preferShowTextMail">
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path v-if="preferShowTextMail" d="m5 12 4 4L19 6" />
                    </svg>
                    <span>{{ t('plainTextMail') }}</span>
                </button>
                <div class="utility-label">{{ t('autoRefreshEvery') }}</div>
                <div class="utility-choices" role="group" :aria-label="t('autoRefreshEvery')">
                    <button v-for="seconds in REFRESH_CHOICES" :key="seconds" type="button" class="utility-choice"
                        role="menuitemradio" :aria-checked="String(configAutoRefreshInterval === seconds)"
                        :class="{ 'is-active': configAutoRefreshInterval === seconds }"
                        @click="configAutoRefreshInterval = seconds">
                        {{ t('seconds', { count: seconds }) }}
                    </button>
                </div>
            </template>

            <div class="utility-separator" role="separator"></div>
            <div class="utility-label">{{ t('language') }}</div>
            <button v-for="item in languages" :key="item.value" type="button" class="utility-item" role="menuitemradio"
                :aria-checked="(item.label === currentLanguage).toString()" @click="switchLanguage(item.value)">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path v-if="item.label === currentLanguage" d="m5 12 4 4L19 6" />
                </svg>
                <span>{{ item.label }}</span>
            </button>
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

.utility-trigger:focus-visible,
.utility-item:focus-visible {
    outline: 2px solid var(--ets-focus-ring);
    outline-offset: 2px;
}

.utility-trigger svg,
.utility-item svg {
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
    display: grid;
    gap: 2px;
    min-width: 184px;
    border-radius: var(--ets-radius-md);
    padding: 6px;
    background: var(--ets-surface);
    box-shadow: var(--ets-shadow-overlay);
}

.utility-panel.has-mail-options {
    min-width: 232px;
}

.utility-item {
    display: grid;
    grid-template-columns: 18px minmax(0, 1fr);
    gap: 10px;
    align-items: center;
    width: 100%;
    min-height: 34px;
    border: 0;
    border-radius: var(--ets-radius-sm);
    padding: 0 8px;
    background: transparent;
    color: var(--ets-text);
    font: inherit;
    font-size: 13px;
    text-align: left;
    cursor: pointer;
}

@media (hover: hover) and (pointer: fine) {
    .utility-item:hover {
        background: var(--ets-hover);
    }

    .utility-choice:not(.is-active):hover {
        background: var(--ets-hover);
    }
}

.utility-separator {
    height: 1px;
    margin: 4px 2px;
    background: var(--ets-border);
}

.utility-choices {
    display: grid;
    grid-auto-columns: minmax(0, 1fr);
    grid-auto-flow: column;
    gap: 4px;
    padding: 2px 4px 4px;
}

.utility-choice {
    min-height: 30px;
    border: 1px solid var(--ets-border);
    border-radius: var(--ets-radius-sm);
    padding: 0 4px;
    background: transparent;
    color: var(--ets-text);
    font: inherit;
    font-size: 12px;
    white-space: nowrap;
    cursor: pointer;
}

.utility-choice.is-active {
    border-color: var(--ets-brand);
    background: var(--ets-brand-soft);
    color: var(--ets-on-brand-soft);
    font-weight: 600;
}

.utility-choice:focus-visible {
    outline: 2px solid var(--ets-focus-ring);
    outline-offset: 2px;
}

.utility-label {
    padding: 4px 8px 2px;
    color: var(--ets-text-subtle);
    font-size: 11px;
    font-weight: 700;
}

@media (pointer: coarse) {
    .utility-panel {
        min-width: 264px;
        padding: 8px;
    }

    .utility-item,
    .utility-choice {
        min-height: 44px;
        font-size: 15px;
    }

    .utility-label {
        font-size: 13px;
    }
}
</style>

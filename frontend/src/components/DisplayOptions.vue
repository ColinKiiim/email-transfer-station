<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { useGlobalState } from '../store'
import { getLocaleLabel, SUPPORTED_LOCALES } from '../i18n/locale-registry'
import { isSupportedLocale, replaceLocaleInFullPath } from '../i18n/utils'
import { useScopedI18n } from '@/i18n/app'

// Appearance, mail reading and language: in the gear menu, and on the home page's own page.
defineProps({
    // Mail reading options, shown on the inbox surfaces (not in the admin console).
    mailOptions: { type: Boolean, default: false },
})
const emit = defineEmits(['done'])

const { appearance, preferredLocale, preferShowTextMail, configAutoRefreshInterval } = useGlobalState()
const REFRESH_CHOICES = [30, 60, 120, 300]
const APPEARANCES = ['auto', 'light', 'dark']
const { t, locale } = useScopedI18n('components.AppUtilityMenu')
const route = useRoute()
const router = useRouter()

const languages = SUPPORTED_LOCALES.map((value) => ({ value, label: getLocaleLabel(value) }))
const currentLanguage = computed(() => getLocaleLabel(isSupportedLocale(locale.value) ? locale.value : 'zh'))

const switchLanguage = async (value) => {
    emit('done')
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
    <div class="display-options">
        <div class="utility-label">{{ t('appearance') }}</div>
        <div class="utility-choices" role="group" :aria-label="t('appearance')">
            <button v-for="mode in APPEARANCES" :key="mode" type="button" class="utility-choice"
                role="menuitemradio" :aria-checked="String(appearance === mode)"
                :class="{ 'is-active': appearance === mode }"
                @click="appearance = mode">
                {{ t(`appearance_${mode}`) }}
            </button>
        </div>

        <template v-if="mailOptions">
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
</template>

<style scoped>
.display-options {
    display: grid;
    gap: 2px;
}

.utility-item:focus-visible {
    outline: 2px solid var(--ets-focus-ring);
    outline-offset: 2px;
}

.utility-item svg {
    width: 18px;
    height: 18px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.8;
    stroke-linecap: round;
    stroke-linejoin: round;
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

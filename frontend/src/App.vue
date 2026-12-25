<script setup>
import {
  darkTheme,
} from 'naive-ui'
import { computed, onMounted, watchEffect } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import { useGlobalState } from './store'
import Header from './views/Header.vue';
import { api } from './api'
import { getNaiveLocaleConfig } from './i18n/naive-locale'
import { DEFAULT_LOCALE, isSupportedLocale } from './i18n/utils'
import { naiveDarkOverrides, naiveLightOverrides } from './styles/naive-theme'
import ConfirmDialogHost from './components/ConfirmDialogHost.vue'

const {
  isDark, telegramApp, isTelegram,
  settings, userSettings,
} = useGlobalState()
const { locale } = useI18n({ useScope: 'global' });
const route = useRoute()
const theme = computed(() => isDark.value ? darkTheme : null)
// Keeps Naive UI's palette in step with src/styles/tokens.css, so embedded
// Naive controls stop rendering in their stock green next to the blue chrome.
const themeOverrides = computed(() => isDark.value ? naiveDarkOverrides : naiveLightOverrides)
const localeConfig = computed(() => getNaiveLocaleConfig(isSupportedLocale(locale.value) ? locale.value : DEFAULT_LOCALE))
const isShareOnlyRoute = computed(() => route.meta?.shareOnly === true)
const isFullScreenRoute = computed(() => route.meta?.fullScreen === true
  || (route.meta?.home === true
    && (!!settings.value.address || (!!userSettings.value.user_email && !isTelegram.value))))
const showAppChrome = computed(() => !isShareOnlyRoute.value && !isFullScreenRoute.value)

watchEffect(() => {
  if (typeof document === 'undefined') return
  document.documentElement.lang = isSupportedLocale(locale.value) ? locale.value : DEFAULT_LOCALE
})

onMounted(async () => {
  if (showAppChrome.value) {
    try {
      await api.getUserSettings();
    } catch (error) {
      console.error(error);
    }
  }

  const token = import.meta.env.VITE_CF_WEB_ANALY_TOKEN;

  const exist = document.querySelector('script[src="https://static.cloudflareinsights.com/beacon.min.js"]') !== null
  if (token && !exist) {
    const script = document.createElement('script');
    script.defer = true;
    script.src = 'https://static.cloudflareinsights.com/beacon.min.js';
    script.dataset.cfBeacon = `{ token: ${token} }`;
    document.body.appendChild(script);
  }

  // check if telegram is enabled
  const enableTelegram = import.meta.env.VITE_IS_TELEGRAM;
  if (
    (typeof enableTelegram === 'boolean' && enableTelegram === true)
    ||
    (typeof enableTelegram === 'string' && enableTelegram === 'true')
  ) {
    await new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://telegram.org/js/telegram-web-app.js';
      script.onload = resolve;
      script.onerror = reject;
      document.body.appendChild(script);
    });
    telegramApp.value = window.Telegram?.WebApp || {};
    isTelegram.value = !!window.Telegram?.WebApp?.initData;
  }
});
</script>

<template>
  <n-config-provider :locale="localeConfig.locale" :date-locale="localeConfig.dateLocale" :theme="theme"
    :theme-overrides="themeOverrides">
    <n-global-style />
    <n-notification-provider container-style="margin-top: 60px;">
      <n-message-provider container-style="margin-top: 20px;">
        <div class="app-root" :class="{ 'app-root-fullscreen': isFullScreenRoute }">
          <Header v-if="showAppChrome" />
          <div class="app-body">
            <main class="main" :class="{ 'main-fullscreen': isFullScreenRoute }">
              <router-view></router-view>
            </main>
          </div>
        </div>
        <n-back-top />
        <ConfirmDialogHost />
      </n-message-provider>
    </n-notification-provider>
  </n-config-provider>
</template>

<style>
:root {
  --ets-ui-font: -apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", "PingFang SC", system-ui, sans-serif;
}

html,
body,
#app {
  font-family: var(--ets-ui-font);
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  background: var(--ets-bg);
  color: var(--ets-text);
  height: 100dvh;
  min-height: 100dvh;
  margin: 0;
  padding: 0;
  overflow: hidden;
}

:where(button, a, input, textarea, select, [tabindex]):focus-visible {
  outline: 2px solid var(--ets-focus-ring);
  outline-offset: 2px;
}

* {
  scrollbar-color: color-mix(in oklch, var(--ets-text-muted) 55%, transparent) transparent;
  scrollbar-width: thin;
}

*::-webkit-scrollbar {
  width: 8px;
  height: 8px;
}

*::-webkit-scrollbar-track {
  background: var(--ets-scrollbar-track, transparent);
}

*::-webkit-scrollbar-thumb {
  border: 2px solid transparent;
  border-radius: var(--ets-radius-pill, 999px);
  background: var(--ets-scrollbar-thumb, color-mix(in oklch, var(--ets-text-muted) 48%, transparent));
  background-clip: content-box;
}

@media (hover: hover) and (pointer: fine) {
  *::-webkit-scrollbar-thumb:hover {
    background: var(--ets-scrollbar-thumb-hover, color-mix(in oklch, var(--ets-text-muted) 68%, transparent));
    background-clip: content-box;
  }
}

*::-webkit-scrollbar-corner {
  background: transparent;
}

.n-switch {
  margin-left: 10px;
  margin-right: 10px;
}
</style>

<style scoped>
.app-root {
  box-sizing: content-box;
  height: var(--ets-app-height);
  padding-top: var(--ets-safe-top);
  display: flex;
  flex-direction: column;
  background: var(--ets-bg);
  color: var(--ets-text);
  width: 100%;
  overflow: hidden;
}

.app-body {
  flex: 1;
  width: 100%;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  box-sizing: border-box;
}

.main {
  width: 100%;
  height: 100%;
  min-height: 0;
  flex: 1;
  overflow-y: auto;
  text-align: center;
  box-sizing: border-box;
}

.main-fullscreen {
  text-align: left;
  height: 100%;
  min-height: 0;
  overflow: hidden;
}
</style>

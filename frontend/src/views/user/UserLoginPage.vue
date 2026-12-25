<script setup>
import { onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { useScopedI18n } from '@/i18n/app'
import { api } from '../../api'
import AuthCardShell from '../../components/AuthCardShell.vue'
import { useGlobalState } from '../../store'
import { getRouterPathWithLang } from '../../utils'
import { useToast } from '../../utils/toast'
import UserLogin from './UserLogin.vue'

const { userJwt, userSettings } = useGlobalState()
const { t, locale } = useScopedI18n('views.user.UserLoginPage')
const message = useToast()
const route = useRoute()
const router = useRouter()

// Signed in already, or an old /user link: the account's inbox is the home page.
watch(() => userSettings.value.user_email, (email) => {
  if (email) router.replace({ path: getRouterPathWithLang('/', locale.value), query: route.query })
}, { immediate: true })

onMounted(() => api.getUserOpenSettings(message))
</script>

<template>
  <div v-if="userJwt && (!userSettings.fetched || userSettings.user_email)" class="login-wait">
    <n-skeleton text :repeat="4" />
  </div>
  <AuthCardShell v-else :title="t('loginHeading')">
    <UserLogin />
    <template #footer>
      <router-link class="auth-aux-link" :to="getRouterPathWithLang('/', locale)">{{ t('openMailbox') }} &rarr;</router-link>
    </template>
  </AuthCardShell>
</template>

<style scoped>
.login-wait {
  max-width: 420px;
  margin: 48px auto;
  padding: 0 16px;
}
</style>

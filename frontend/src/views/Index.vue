<script setup>
import { computed, defineAsyncComponent, onMounted, ref, watch } from 'vue'
import { useMediaQuery, useStorage } from '@vueuse/core'
import { useNotification } from 'naive-ui'
import { useRoute, useRouter } from 'vue-router'

import { useScopedI18n } from '@/i18n/app'
import { api } from '../api'
import AccessMailWorkbench from '../components/AccessMailWorkbench.vue'
import AccountMenu from '../components/AccountMenu.vue'
import AddressCredentialModal from '../components/AddressCredentialModal.vue'
import AppShell from '../components/AppShell.vue'
import AuthCardShell from '../components/AuthCardShell.vue'
import CopyAddressButton from '../components/CopyAddressButton.vue'
import DisplayOptions from '../components/DisplayOptions.vue'
import MailSearch from '../components/MailSearch.vue'
import SendBox from '../components/SendBox.vue'
import SettingsCardShell from '../components/SettingsCardShell.vue'
import { useGlobalState } from '../store'
import { getRouterPathWithLang } from '../utils'
import { errorMessage } from '../utils/api-error'
import { confirmAction } from '../utils/confirm-dialog'
import { hasWriting, prefillDraft } from '../utils/mail-actions'
import { useMailbox } from '../utils/mailbox'
import { putBlobToSignedUrl } from '../utils/s3-upload'
import { signOut } from '../utils/sign-out'
import { useToast } from '../utils/toast'
import About from './common/About.vue'
import Login from './common/Login.vue'
import AccountSettings from './index/AccountSettings.vue'
import Addresses from './index/Addresses.vue'
import Attachment from './index/Attachment.vue'
import AutoReply from './index/AutoReply.vue'
import Webhook from './index/Webhook.vue'
import UserAuthenticators from './user/UserAuthenticators.vue'
import UserSettings from './user/UserSettings.vue'

const SendMail = defineAsyncComponent(() => import('./index/SendMail.vue'))

const {
  jwt, userJwt, settings, openSettings, userSettings, sendMailModel, viewAll,
  isTelegram, telegramApp, showAdminPage, showAddressCredential, addressPassword,
} = useGlobalState()
const {
  accountAddresses, savedAddresses, telegramAddresses, addresses, isLoaded,
  hasAccount, box, viaAccount, owns,
  load, open, remember, jwtFor, jwtAddress, adjustUnread,
} = useMailbox()

const { t, locale } = useScopedI18n('views.Index')
const { t: tc } = useScopedI18n('utils.confirm')
const { t: tCommon } = useScopedI18n('common')
const message = useToast()
const notification = useNotification()
const route = useRoute()
const router = useRouter()

/* ---------- Who is here ---------- */

const isReady = ref(false)
const isSignedIn = computed(() => hasAccount.value || Boolean(settings.value.address))

const reloadAddresses = async () => {
  try {
    await load()
  } catch (error) {
    message.error(errorMessage(error))
  }
}

const loadAddressSettings = async () => {
  try {
    await api.getSettings()
  } catch (error) {
    // The sign-in card explains a credential that no longer works.
    console.error(error)
  }
}

onMounted(async () => {
  // A stale credential is only told apart from a missing site password once the site settings are known.
  if (!openSettings.value.fetched) await api.getOpenSettings(message, notification).catch(() => {})
  await Promise.all([
    userJwt.value && !userSettings.value.user_id ? api.getUserSettings(message) : null,
    loadAddressSettings(),
  ])
  // Which addresses are the account's decides where mail is read from, so the inbox waits for it.
  await reloadAddresses()
  isReady.value = true
})

watch([hasAccount, isTelegram], () => { if (isReady.value) reloadAddresses() })
// The open address follows the credential, also when another tab changes it.
watch(jwt, (credential) => {
  if (!credential) settings.value.address = ''
  else if (jwtAddress(credential) !== settings.value.address) loadAddressSettings()
})
watch([() => settings.value.address, jwt, accountAddresses, isReady], () => { if (isReady.value) remember() })

/* ---------- Pages ---------- */

const canAddAddress = computed(() => !hasAccount.value || Boolean(
  userSettings.value.is_admin || userSettings.value.can_bind_address || userSettings.value.can_create_address,
))
const availablePages = computed(() => new Set([
  'addresses', 'display',
  ...(openSettings.value.enableSendMail ? ['sent'] : []),
  ...(openSettings.value.enableSendMail && addresses.value.length ? ['compose'] : []),
  ...(hasAccount.value ? ['authenticators', 'account'] : []),
  ...(box.value ? ['address'] : []),
  ...(box.value && openSettings.value.enableAutoReply ? ['auto_reply'] : []),
  ...(box.value && openSettings.value.enableWebhook ? ['webhook'] : []),
  ...(box.value && openSettings.value.isS3Enabled ? ['files'] : []),
  ...(openSettings.value.enableIndexAbout ? ['about'] : []),
]))
const page = computed(() => (availablePages.value.has(route.query.page) ? route.query.page : ''))
const isAddressPage = computed(() => ['address', 'auto_reply', 'webhook', 'files'].includes(page.value))
const openPage = (id = '') => router.push({ query: id ? { page: id } : {} })
const goBack = () => (window.history.state?.back ? router.back() : openPage())

const boxTitle = computed(() => box.value || t('allMail'))
const isNarrow = useMediaQuery('(max-width: 900px)')
const sidebarCollapsed = useStorage('ets-index-sidebar-collapsed', false)

const icons = {
  all: ['M4 6h16v12H4z', 'm4 7 8 6 8-6'],
  address: ['M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8', 'M16 8v5a2.5 2.5 0 0 0 5 0v-1a9 9 0 1 0-3.6 7.2'],
  add: ['M12 5v14M5 12h14'],
  sent: ['M4 12 20 4l-5 16-3-7z', 'M12 13l8-9'],
  authenticators: ['M6 10V8a6 6 0 0 1 12 0v2', 'M5 10h14v10H5z'],
}
const addressItem = (row) => ({
  id: `box:${row.address}`,
  label: row.address,
  icon: icons.address,
  badge: row.unread_count ? row.unread_count.toLocaleString() : '',
  badgeLabel: t('unreadCount', { count: row.unread_count || 0 }),
})
const unreadTotal = computed(() => accountAddresses.value.reduce((sum, row) => sum + (row.unread_count || 0), 0))
const navGroups = computed(() => [
  {
    id: 'inboxes',
    items: [
      ...(hasAccount.value ? [{
        id: 'box:',
        label: t('allMail'),
        icon: icons.all,
        badge: unreadTotal.value ? unreadTotal.value.toLocaleString() : '',
        badgeLabel: t('unreadCount', { count: unreadTotal.value }),
      }] : []),
      ...(hasAccount.value ? accountAddresses.value : isTelegram.value ? telegramAddresses.value : savedAddresses.value).map(addressItem),
      ...(canAddAddress.value ? [{ id: 'new-address', label: t('newAddress'), icon: icons.add, quiet: true }] : []),
    ],
  },
  ...(hasAccount.value && savedAddresses.value.length
    ? [{ id: 'saved', label: t('savedHere'), items: savedAddresses.value.map(addressItem) }] : []),
  {
    id: 'more',
    items: ['sent', 'authenticators'].filter((id) => availablePages.value.has(id))
      .map((id) => ({ id, label: t(`page_${id}`), icon: icons[id] })),
  },
].filter((group) => group.items.length))
const activeId = computed(() => page.value || `box:${box.value}`)

const openBox = async (address) => {
  try {
    await open(address)
    await openPage()
  } catch (error) {
    message.error(errorMessage(error))
  }
}
const selectNav = (id) => {
  if (id === 'new-address') showNewAddress.value = true
  else if (id.startsWith('box:')) openBox(id.slice(4))
  else openPage(id)
}

const pageItems = (ids) => ids.filter((id) => availablePages.value.has(id)).map((id) => ({ id, label: t(`page_${id}`) }))
const accountNote = computed(() => {
  const access = userSettings.value.is_admin ? 'accessAdmin'
    : userSettings.value.can_create_address ? 'accessCanCreate' : 'accessAssigned'
  return [userSettings.value.user_role?.role, t(access)].filter(Boolean).join(' · ')
})
const menuSections = computed(() => {
  const admin = showAdminPage.value ? [{ id: 'admin', label: t('admin') }] : []
  const account = hasAccount.value
    ? { title: userSettings.value.user_email, note: accountNote.value, items: [...pageItems(['addresses']), ...admin, ...pageItems(['account'])] }
    : { items: [...pageItems(['addresses']), ...(isTelegram.value ? [] : [{ id: 'login', label: t('signIn') }]), ...admin] }
  const address = {
    title: box.value,
    items: [{ id: 'credential', label: t('credential') }, ...pageItems(['address', 'auto_reply', 'webhook', 'files'])],
  }
  const boxSection = box.value ? [address] : []
  return [
    ...(hasAccount.value ? [account, ...boxSection] : [...boxSection, account]),
    { items: pageItems(['display', 'about']) },
  ]
})
const selectMenu = (id) => {
  if (id === 'credential') showAddressCredential.value = true
  else if (id === 'admin' || id === 'login') router.push(getRouterPathWithLang(`/${id}`, locale.value))
  else openPage(id)
}

const leave = async () => {
  try {
    await signOut()
    location.replace(getRouterPathWithLang('/', locale.value))
  } catch (error) {
    message.error(errorMessage(error))
  }
}

/* ---------- Mail ---------- */

const keyword = ref('')
watch(box, () => { keyword.value = '' })

// The account's own routes answer for its addresses only; the server checks that, not this page.
const mailPath = (kind, id = '') => `${viaAccount.value ? '/user_api' : '/api'}/${kind}${id ? `/${id}` : ''}`
const listPath = (kind, limit, offset) => `${mailPath(kind)}?limit=${limit}&offset=${offset}`
  + (viaAccount.value && box.value ? `&address=${encodeURIComponent(box.value)}` : '')

const fetchMailData = (limit, offset) => api.fetch(listPath('mails', limit, offset))
const fetchMailById = async (id) => {
  if (!viaAccount.value) return api.fetch(`/api/mail/${id}`)
  const mail = await api.fetch(`/user_api/mails/${id}`)
  // A link to a mail of the address credential this browser holds beside the account.
  if (!mail && settings.value.address && isLoaded.value && !owns(settings.value.address)) viewAll.value = false
  return mail
}
const deleteMail = (id) => api.fetch(mailPath('mails', id), { method: 'DELETE' })
const updateMailReadState = (id, read = true) => api.fetch(`${mailPath('mails', id)}/read_state`, {
  method: 'PATCH',
  body: JSON.stringify({ read }),
})
const fetchSentData = (limit, offset) => api.fetch(listPath('sendbox', limit, offset))
const deleteSent = (id) => api.fetch(mailPath('sendbox', id), { method: 'DELETE' })

const saveToS3 = async (mail, filename, blob) => {
  try {
    const { url } = await api.fetch('/api/attachment/put_url', {
      method: 'POST',
      jwt: await jwtFor(mail.address),
      body: JSON.stringify({ key: `${mail.id}/${filename}` }),
    })
    await putBlobToSignedUrl(url, blob)
    message.success(t('saveToS3Success'))
  } catch (error) {
    console.error(error)
    message.error(errorMessage(error))
  }
}

/* ---------- Writing ---------- */

const composeNew = () => {
  if (!hasWriting(sendMailModel.value)) sendMailModel.value.from = box.value
  openPage('compose')
}
const composeFrom = async (fields) => {
  const placed = await prefillDraft(sendMailModel.value, fields, () => confirmAction({
    message: tc('discardDraft'),
    confirmText: tc('discard'),
  }))
  if (placed) openPage('compose')
}

/* ---------- New address ---------- */

const showNewAddress = ref(false)
const telegramPost = (path, body) => api.fetch(path, {
  method: 'POST',
  body: JSON.stringify({ initData: telegramApp.value.initData, ...body }),
})
const newAddressProps = computed(() => ({
  bindUserAddress: async () => {
    try {
      if (isTelegram.value) await telegramPost('/telegram/bind_address', { jwt: jwt.value })
      else await api.bindUserAddress()
      await load()
    } finally {
      viewAll.value = false
      showNewAddress.value = false
    }
  },
  ...(isTelegram.value ? {
    newAddressPath: (name, domain, cf_token, enableRandomSubdomain) => telegramPost('/telegram/new_address', {
      address: `${name}@${domain}`, cf_token, enableRandomSubdomain,
    }),
  } : {}),
}))
</script>

<template>
  <div v-if="!isReady" class="home-wait">
    <n-skeleton text :repeat="8" />
  </div>

  <div v-else-if="!isSignedIn && isTelegram" class="home-telegram">
    <Addresses can-add @open="openBox" @new-address="showNewAddress = true" />
  </div>

  <AuthCardShell v-else-if="!isSignedIn" :title="t('mailboxAccess')">
    <template v-if="jwt" #alert>
      <p class="auth-error" role="alert">{{ t('fetchAddressError') }}</p>
    </template>
    <Login v-bind="newAddressProps" />
    <template #footer>
      <router-link class="auth-aux-link" :to="getRouterPathWithLang('/login', locale)">{{ t('userLogin') }} &rarr;</router-link>
    </template>
  </AuthCardShell>

  <AppShell v-else class="home-shell" surface="home" title-menu
    :nav-groups="navGroups" :active-id="activeId" :subpage-title="page && !['sent', 'authenticators'].includes(page) ? t(`page_${page}`) : ''"
    :collapsed="sidebarCollapsed" :nav-label="t('mainNav')" :toggle-label="t('toggleSidebar')"
    @select="selectNav" @toggle-sidebar="sidebarCollapsed = !sidebarCollapsed" @back="goBack">
    <template v-if="!isNarrow" #search>
      <MailSearch v-if="!page" v-model="keyword" class="home-search" />
    </template>

    <template #actions>
      <CopyAddressButton v-if="isNarrow && !page && box" :address="box" />
      <AccountMenu :name="hasAccount ? userSettings.user_email : box" :sections="menuSections" @select="selectMenu" @sign-out="leave" />
    </template>

    <template v-if="availablePages.has('compose')" #nav-top>
      <button type="button" class="shell-compose" :aria-label="t('page_compose')" @click="composeNew">
        <svg v-if="sidebarCollapsed" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" /></svg>
        <span>{{ t('page_compose') }}</span>
      </button>
    </template>

    <template v-if="!page">
      <AccessMailWorkbench :key="`${viaAccount}:${box}`" v-model:keyword="keyword" route-key="mail_id" external-search
        :title="isNarrow ? '' : boxTitle" :show-e-mail-to="!box" :show-reply="openSettings.enableSendMail"
        :show-save-s3="openSettings.isS3Enabled" :save-to-s3="saveToS3"
        :enable-user-delete-email="openSettings.enableUserDeleteEmail" :fetch-mail-data="fetchMailData"
        :fetch-mail-by-id="fetchMailById" :delete-mail="deleteMail" :update-mail-read-state="updateMailReadState"
        @compose="composeFrom" @refreshed="viaAccount && reloadAddresses()"
        @read-change="(mail, read) => adjustUnread(mail.address, read ? -1 : 1)">
        <template v-if="box" #title-actions><CopyAddressButton :address="box" /></template>
        <template v-if="isLoaded && !addresses.length && canAddAddress" #empty>
          <n-button secondary @click="showNewAddress = true">{{ t('newAddress') }}</n-button>
        </template>
      </AccessMailWorkbench>
      <div v-if="isNarrow" class="home-dock" data-keyboard-dock>
        <MailSearch v-model="keyword" class="home-dock-search" />
        <button v-if="availablePages.has('compose')" type="button" class="shell-compose" @click="composeNew">{{ t('page_compose') }}</button>
      </div>
    </template>

    <SendBox v-else-if="page === 'sent'" :key="`${viaAccount}:${box}`" :title="isNarrow ? '' : t('page_sent')"
      :fetch-mail-data="fetchSentData" :delete-mail="deleteSent" :enable-user-delete-email="openSettings.enableUserDeleteEmail">
      <template v-if="addresses.length > 1" #filter>
        <n-select class="sent-address" size="small" :value="box"
          :options="[...(hasAccount ? [{ label: t('allAddresses'), value: '' }] : []), ...addresses.map((row) => ({ label: row.address, value: row.address }))]"
          @update:value="(address) => open(address).catch((error) => message.error(errorMessage(error)))" />
      </template>
    </SendBox>

    <template v-else>
      <div class="shell-toolbar">
        <h2 class="shell-toolbar-title">{{ t(`page_${page}`) }}</h2>
      </div>
      <div class="shell-page">
        <div class="shell-page-narrow">
          <p v-if="isAddressPage" class="home-address-note">{{ box }}</p>
          <SendMail v-if="page === 'compose'" @sent="router.replace({ query: { page: 'sent' } })" />
          <Addresses v-else-if="page === 'addresses'" :can-add="canAddAddress" @open="openBox" @new-address="showNewAddress = true" />
          <UserAuthenticators v-else-if="page === 'authenticators'" />
          <UserSettings v-else-if="page === 'account'" />
          <AccountSettings v-else-if="page === 'address'" :key="box" />
          <AutoReply v-else-if="page === 'auto_reply'" :key="box" />
          <Webhook v-else-if="page === 'webhook'" :key="box" />
          <Attachment v-else-if="page === 'files'" :key="box" />
          <SettingsCardShell v-else-if="page === 'display'"><DisplayOptions mail-options /></SettingsCardShell>
          <About v-else-if="page === 'about'" />
        </div>
      </div>
    </template>
  </AppShell>

  <AddressCredentialModal v-model:show="showAddressCredential" :address="settings.address" :jwt="jwt"
    :address-password="addressPassword" />
  <n-modal v-model:show="showNewAddress" preset="card" :title="t('addAddress')" :closable="true"
    :close-on-esc="true" style="max-width: 480px;">
    <Login v-bind="newAddressProps" prefer-new />
  </n-modal>
</template>

<style scoped>
.home-wait,
.home-telegram {
  box-sizing: border-box;
  max-width: 680px;
  margin: 24px auto;
  padding: 0 16px;
  text-align: left;
}

.home-search {
  width: min(460px, 100%);
  height: 36px;
}

.home-address-note {
  margin: 0 4px 12px;
  color: var(--ets-text-muted);
  overflow-wrap: anywhere;
}

.sent-address {
  width: 240px;
}

/* Phones: search and compose float at the bottom, within reach of the thumb. */
.home-dock {
  position: absolute;
  right: 16px;
  bottom: calc(16px + var(--ets-safe-bottom));
  left: 16px;
  z-index: 5;
  display: flex;
  gap: 12px;
}

.home-dock-search {
  flex: 1 1 auto;
  width: auto;
  height: 48px;
  padding: 0 18px;
  background: var(--ets-bg-elevated);
  box-shadow: 0 0 0 1px var(--ets-border), 0 4px 20px rgba(0, 0, 0, 0.12);
}

.home-dock .shell-compose {
  width: 88px;
  height: 48px;
  margin: 0;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.18);
  font-size: 16px;
}

@media (max-width: 900px) {
  .home-shell :deep(.shell-workspace) {
    position: relative;
  }

  .home-shell :deep(.mw-list) {
    padding-bottom: calc(88px + var(--ets-safe-bottom));
  }
}

/* A phone shows one mail at a time: the reader has its own bar. */
@media (max-width: 760px) {
  .home-shell:has(.mail-workbench.is-reading) {
    grid-template-rows: 0 minmax(0, 1fr);
  }

  .home-shell:has(.mail-workbench.is-reading) :deep(.shell-chrome),
  .home-shell:has(.mail-workbench.is-reading) .home-dock {
    display: none;
  }

  .sent-address {
    flex: 1 1 100%;
    width: auto;
  }
}
</style>

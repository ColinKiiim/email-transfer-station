import { computed, ref } from 'vue'
import { createGlobalState, useLocalStorage } from '@vueuse/core'

import { api } from '../api'
import { useGlobalState } from '../store'

const jwtAddress = (credential) => {
    try {
        const payload = credential.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
        return JSON.parse(decodeURIComponent(atob(payload))).address || ''
    } catch {
        return ''
    }
}

/*
 * The addresses this person can open, and which of them the home page shows.
 *
 * They come from the signed-in account, from Telegram, or from credentials
 * saved on this device. `box` is the address on screen; '' means "All mail",
 * which only an account has and which the server limits to its own addresses.
 */
export const useMailbox = createGlobalState(() => {
    const { jwt, settings, userSettings, viewAll, isTelegram, telegramApp } = useGlobalState()
    const savedCredentials = useLocalStorage('LocalAddressCache', [])
    const accountRows = ref([])
    const telegramRows = ref([])
    const isLoaded = ref(false)

    const hasAccount = computed(() => Boolean(userSettings.value.user_email) && !isTelegram.value)
    const owns = (address) => hasAccount.value && accountRows.value.some((row) => row.name === address)

    const accountAddresses = computed(() => (hasAccount.value ? accountRows.value : [])
        .map((row) => ({ ...row, address: row.name, source: 'account' })))
    const savedAddresses = computed(() => (isTelegram.value ? [] : savedCredentials.value)
        .map((credential) => ({ address: jwtAddress(credential), jwt: credential, source: 'saved' }))
        .filter((row) => row.address && !owns(row.address)))
    const telegramAddresses = computed(() => telegramRows.value.map((row) => ({ ...row, source: 'telegram' })))
    const addresses = computed(() => (isTelegram.value
        ? telegramAddresses.value
        : [...accountAddresses.value, ...savedAddresses.value]))

    const box = computed(() => (hasAccount.value && (viewAll.value || !settings.value.address) ? '' : settings.value.address))
    /** Mail, sent mail and read state go through the account whenever it owns what is shown. */
    const viaAccount = computed(() => hasAccount.value && (!box.value || owns(box.value)))

    const load = async () => {
        try {
            if (isTelegram.value) {
                telegramRows.value = await api.fetch('/telegram/get_bind_address', {
                    method: 'POST',
                    body: JSON.stringify({ initData: telegramApp.value.initData }),
                }) || []
            } else if (hasAccount.value) {
                accountRows.value = (await api.fetch('/user_api/bind_address')).results || []
            }
        } finally {
            isLoaded.value = true
        }
    }

    const forgetSaved = (address) => {
        savedCredentials.value = savedCredentials.value.filter((credential) => jwtAddress(credential) !== address)
    }

    /** Keep the open address on this device, one credential each; the account keeps its own. */
    const remember = () => {
        const { address } = settings.value
        if (isTelegram.value || !address || owns(address) || jwtAddress(jwt.value) !== address) return
        if (savedCredentials.value.includes(jwt.value)) return
        forgetSaved(address)
        savedCredentials.value = [...savedCredentials.value, jwt.value]
    }

    const jwtFor = async (address) => {
        const entry = addresses.value.find((row) => row.address === address)
        if (entry?.source === 'account') return (await api.fetch(`/user_api/bind_address_jwt/${entry.id}`)).jwt
        return entry?.jwt || jwt.value
    }

    const open = async (address) => {
        if (address && address !== settings.value.address) await api.getSettings(await jwtFor(address))
        viewAll.value = !address
    }

    /** Leave an address that is gone: deleted, transferred or taken off this device. */
    const forget = async (address) => {
        forgetSaved(address)
        if (settings.value.address === address) {
            jwt.value = ''
            settings.value.address = ''
            viewAll.value = true
        }
        await load()
    }

    const adjustUnread = (address, delta) => {
        const row = accountRows.value.find((item) => item.name === address)
        if (row) row.unread_count = Math.max(0, (row.unread_count || 0) + delta)
    }

    return {
        accountAddresses, savedAddresses, telegramAddresses, addresses, isLoaded,
        hasAccount, box, viaAccount, owns,
        load, open, remember, forget, forgetSaved, jwtFor, jwtAddress, adjustUnread,
    }
})

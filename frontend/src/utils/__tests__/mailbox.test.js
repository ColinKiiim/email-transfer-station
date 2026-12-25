/** @vitest-environment jsdom */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({ request: vi.fn() }))
vi.mock('axios', () => ({ default: { create: () => ({ request: mocks.request }) } }))
vi.mock('../fingerprint', () => ({ getFingerprint: vi.fn(async () => 'fixture') }))

import { useGlobalState } from '../../store'
import { useMailbox } from '../mailbox'

const credential = (address, version = 1) => `h.${btoa(JSON.stringify({ address, version }))}.s`
const state = useGlobalState()
const mailbox = useMailbox()
let deadCredentials

beforeEach(async () => {
    deadCredentials = new Set()
    localStorage.clear()
    state.jwt.value = ''
    state.viewAll.value = true
    state.settings.value = { fetched: true, address: '' }
    state.openSettings.value.fetched = true
    state.openSettings.value.needAuth = false
    state.userSettings.value.user_email = ''
    for (const row of [...mailbox.savedAddresses.value]) mailbox.forgetSaved(row.address)
    mocks.request.mockReset().mockImplementation(async (path, { headers }) => {
        if (path === '/user_api/bind_address') return { status: 200, data: { results: [{ id: 7, name: 'mine@x.test', unread_count: 2 }] } }
        if (path === '/user_api/bind_address_jwt/7') return { status: 200, data: { jwt: credential('mine@x.test') } }
        const sent = headers.Authorization?.replace('Bearer ', '')
        if (deadCredentials.has(sent)) return { status: 401, data: 'gone' }
        return { status: 200, data: { address: mailbox.jwtAddress(sent) } }
    })
})

const saveOnDevice = async (address, version) => {
    state.jwt.value = credential(address, version)
    state.settings.value.address = address
    mailbox.remember()
}

describe('the address on screen', () => {
    it('starts an account on all mail, and reads its own addresses through the account', async () => {
        state.userSettings.value.user_email = 'me@x.test'
        await mailbox.load()
        expect(mailbox.box.value).toBe('')
        expect(mailbox.viaAccount.value).toBe(true)

        await mailbox.open('mine@x.test')
        expect(mailbox.box.value).toBe('mine@x.test')
        expect(mailbox.viaAccount.value).toBe(true)
        expect(mailbox.jwtAddress(state.jwt.value)).toBe('mine@x.test')
    })

    it('reads an address the account does not own with its own credential', async () => {
        state.userSettings.value.user_email = 'me@x.test'
        await mailbox.load()
        await saveOnDevice('other@x.test')
        state.viewAll.value = false
        expect(mailbox.savedAddresses.value.map((row) => row.address)).toEqual(['other@x.test'])
        expect(mailbox.viaAccount.value).toBe(false)
    })

    it('never offers all mail to someone with address credentials only', async () => {
        await saveOnDevice('a@x.test')
        await saveOnDevice('b@x.test')
        expect(mailbox.box.value).toBe('b@x.test')
        expect(mailbox.viaAccount.value).toBe(false)
        expect(mailbox.addresses.value.map((row) => row.address)).toEqual(['a@x.test', 'b@x.test'])
    })

    it('keeps the open address when the other credential no longer works', async () => {
        await saveOnDevice('a@x.test')
        await saveOnDevice('b@x.test')
        deadCredentials.add(credential('a@x.test'))
        await expect(mailbox.open('a@x.test')).rejects.toMatchObject({ status: 401 })
        expect(mailbox.box.value).toBe('b@x.test')
        expect(mailbox.jwtAddress(state.jwt.value)).toBe('b@x.test')
    })

    it('keeps one credential per address on the device', async () => {
        await saveOnDevice('a@x.test', 1)
        await saveOnDevice('a@x.test', 2)
        expect(mailbox.savedAddresses.value.map((row) => row.jwt)).toEqual([credential('a@x.test', 2)])
    })
})

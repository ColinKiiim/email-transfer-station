/** @vitest-environment jsdom */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick, ref } from 'vue'

const mocks = vi.hoisted(() => ({ logoutAdminSession: vi.fn(), state: {} }))
vi.mock('../../api', () => ({ api: { logoutAdminSession: mocks.logoutAdminSession } }))
vi.mock('../../store', () => ({ useGlobalState: () => mocks.state }))

import { signOut } from '../sign-out'

beforeEach(() => {
    localStorage.clear()
    mocks.logoutAdminSession.mockReset().mockResolvedValue(undefined)
    mocks.state.jwt = ref('address-credential')
    mocks.state.userJwt = ref('user-session')
    localStorage.setItem('jwt', 'address-credential')
    localStorage.setItem('userJwt', 'user-session')
    localStorage.setItem('LocalAddressCache', '["address-credential"]')
})

describe('signOut', () => {
    it('forgets the address mailbox together with the user session', async () => {
        const removeAccount = vi.fn().mockResolvedValue(undefined)
        await signOut(removeAccount)
        await nextTick()
        expect(removeAccount).toHaveBeenCalledOnce()
        expect(mocks.state.jwt.value).toBe('')
        expect(mocks.state.userJwt.value).toBe('')
        for (const key of ['jwt', 'userJwt', 'LocalAddressCache']) expect(localStorage.getItem(key)).toBeNull()
    })

    it('keeps the credentials when the account could not be deleted', async () => {
        await expect(signOut(() => Promise.reject(new Error('nope')))).rejects.toThrow('nope')
        expect(mocks.state.userJwt.value).toBe('user-session')
        expect(localStorage.getItem('jwt')).toBe('address-credential')
    })
})

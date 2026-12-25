import { api } from '../api'
import { useGlobalState } from '../store'
import { clearSessionStorageKeys } from './session'

/**
 * The one way out of a mailbox or an account. It ends the admin session, runs
 * `removeAccount` when the account itself is being deleted, then forgets every
 * credential in this browser: the user session and the address mailbox alike.
 * Throws, with the credentials kept, when a server call fails. The caller
 * reloads the page afterwards.
 */
export const signOut = async (removeAccount) => {
    await api.logoutAdminSession()
    await removeAccount?.()
    const { jwt, userJwt } = useGlobalState()
    jwt.value = ''
    userJwt.value = ''
    clearSessionStorageKeys()
}

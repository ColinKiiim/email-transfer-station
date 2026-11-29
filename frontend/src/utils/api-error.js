import i18n from '../i18n'

const t = (key) => i18n.global.t(`utils.apiError.${key}`)

// Raw server text, kept only for the console and tests.
export const rawApiErrorText = (data) => {
    if (typeof data === 'string') return data
    if (!data || typeof data !== 'object') return String(data || 'error')
    return data.message
        || data.error
        || data.code
        || JSON.stringify(data)
}

const CODE_KEYS = {
    credential_version_conflict: 'stateChanged',
    address_state_conflict: 'stateChanged',
    address_inbox_state_conflict: 'stateChanged',
    admin_last_role_holder_protected: 'lastAdminProtected',
    admin_current_actor_protected: 'currentAdminProtected',
    invalid_authenticator_share: 'invalidLink',
    not_found: 'notFound',
    authenticator_not_found: 'notFound',
    invalid_user: 'invalidUser',
    invalid_authenticator: 'invalidAuthenticator',
    authenticator_unavailable: 'unavailable',
    admin_managed_authenticator: 'adminManaged',
    domain_already_exists: 'domainExists',
}

const CJK = /[㐀-鿿]/
const CODE_PATTERN = /^[a-z][a-z0-9_]+$/
const TECHNICAL_WORDS = /\b(ip|jwt|json|sql|api|regex|raw|token|undefined|null|asn|fingerprint|stack)\b/i

// Server sentences that are already written for people are shown as they are;
// a trailing technical detail ("创建地址失败: Name too long") is dropped.
const readableServerText = (text) => {
    const value = String(text || '').trim()
    if (!value || CODE_PATTERN.test(value)) return ''
    if (CJK.test(value)) {
        return value
            .replace(/\s*[[{][\s\S]*$/, '')
            .replace(/\s*[:：]\s*[^㐀-鿿]*$/, '')
            .trim()
    }
    const isEnglishUi = String(i18n.global.locale.value || '').startsWith('en')
    if (isEnglishUi
        && value.length <= 120
        && /^[A-Z]/.test(value)
        && !/[_=[\]{}<>/]/.test(value)
        && !TECHNICAL_WORDS.test(value)) {
        return value
    }
    return ''
}

const statusKey = (status) => {
    if (!status) return 'network'
    if (status === 400) return 'badRequest'
    if (status === 401) return 'unauthorized'
    if (status === 403) return 'forbidden'
    if (status === 404) return 'notFound'
    if (status === 409) return 'stateChanged'
    if (status === 413) return 'tooLarge'
    if (status === 429) return 'tooManyRequests'
    if (status >= 500) return 'serverError'
    return 'requestFailed'
}

export const userErrorMessage = (status, data) => {
    const code = data && typeof data === 'object'
        ? String(data.error || data.code || '')
        : (typeof data === 'string' && CODE_PATTERN.test(data.trim()) ? data.trim() : '')
    if (CODE_KEYS[code]) return t(CODE_KEYS[code])
    const text = typeof data === 'string'
        ? data
        : (data?.message || (code && !CODE_PATTERN.test(code) ? code : ''))
    return readableServerText(text) || t(statusKey(status))
}

export class ApiRequestError extends Error {
    constructor(status, data) {
        super(userErrorMessage(status, data))
        this.name = 'ApiRequestError'
        this.status = status
        this.data = data
        this.detail = `[${status}]: ${rawApiErrorText(data)}`
    }
}

export const networkErrorMessage = () => t('network')

// The text a toast or inline error shows for any caught error.
export const errorMessage = (error) => {
    const value = typeof error === 'string' ? error : error?.message
    const text = typeof value === 'string' ? value.trim() : ''
    return text || t('requestFailed')
}

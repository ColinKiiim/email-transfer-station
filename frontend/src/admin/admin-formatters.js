import { formatSenderDisplay, stripHtmlForPreview } from '../utils/email-parser'
import { adminT } from './admin-i18n'

const t = adminT('admin.format')

export const queryValue = (value, fallback = '') => {
    const text = Array.isArray(value) ? value[0] : value
    return text == null || text === '' ? fallback : String(text)
}

export const clampNumber = (value, min, max) => Math.min(max, Math.max(min, value))

export const getDomain = (value) => {
    const text = String(value || '')
    const at = text.lastIndexOf('@')
    return at >= 0 ? text.slice(at + 1).toLowerCase() : ''
}

export const modeLabel = (mode) => {
    const labels = {
        cloudflare_email: 'Cloudflare Email Routing',
        improvmx_forward: 'ImprovMX free forwarding',
        external_webhook: 'External webhook',
        manual: 'Manual',
    }
    return labels[mode] || mode || '-'
}

export const setupLabel = (status) => {
    const labels = {
        active: t('setupVerified'),
        pending_verification: t('setupPendingVerification'),
        draft: t('setupDraft'),
        error: t('setupError'),
        disabled: t('setupDisabled'),
    }
    return labels[status] || status || t('setupUnknown')
}

/**
 * The four presentation tones a status badge can take.
 *
 * Rows should carry one of these directly (`row.<field>Tone`) rather than
 * relying on `statusClass` to guess from display text — see below.
 */
export const TONES = ['ok', 'warn', 'danger', 'neutral']

/**
 * Resolve a badge tone.
 *
 * Prefer passing a tone from `TONES`, which is returned unchanged. The text
 * heuristic below is a fallback for rows that have not been migrated yet, and
 * it is inherently fragile: it derives colour by matching the *localised*
 * display string, so a translated status silently degrades to `neutral`. Any
 * new row builder must emit an explicit tone instead of depending on it.
 */
export const statusClass = (value) => {
    const text = String(value || '')
    if (TONES.includes(text)) return text
    if (/失败|撤销|异常|删除|危险|阻止|未知地址|停用|关闭|denied|failed|revoked/i.test(text)) return 'danger'
    if (/待|需|观察|警告|复核|灰度|规划|巡检|设计|pending|draft|expired|skipped/i.test(text)) return 'warn'
    if (/可用|启用|活跃|成功|已保存|已验证|正常|通过|默认|active|success|ok/i.test(text)) return 'ok'
    return 'neutral'
}

export const cellText = (row, key) => row?.[key] == null || row?.[key] === '' ? '-' : row[key]

export const formatNumber = (value) => Number(value || 0).toLocaleString('zh-CN')
export const formatBadgeCount = (value) => Number(value || 0) > 99 ? '99+' : formatNumber(value)

// D1 CURRENT_TIMESTAMP values are UTC without a zone marker.
const parseStoredTime = (value) => {
    if (!value) return null
    const text = String(value).trim().replace(' ', 'T')
    const date = new Date(/(?:Z|[+-]\d{2}:?\d{2})$/i.test(text) ? text : `${text}Z`)
    return Number.isNaN(date.getTime()) ? null : date
}

const pad = (number) => String(number).padStart(2, '0')
// A no-break space keeps the date and the time on one line.
const NBSP = ' '

// Stored UTC times shown in the viewer's local time zone.
export const formatDate = (value) => {
    if (!value) return '-'
    const date = parseStoredTime(value)
    if (!date) return String(value)
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}${NBSP}`
        + `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}

export const formatShortDate = (value) => {
    if (!value) return '-'
    const date = parseStoredTime(value)
    if (!date) return String(value)
    return `${pad(date.getMonth() + 1)}-${pad(date.getDate())}${NBSP}${pad(date.getHours())}:${pad(date.getMinutes())}`
}

// Gmail list dates: time today, month and day this year, full date before.
export const formatMailListTime = (value, locale, now = new Date()) => {
    const date = parseStoredTime(value)
    if (!date) return formatShortDate(value)
    if (date.toDateString() === now.toDateString()) {
        return new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit', hour12: false }).format(date)
    }
    if (date.getFullYear() === now.getFullYear()) {
        return new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric' }).format(date)
    }
    return new Intl.DateTimeFormat(locale, { year: 'numeric', month: '2-digit', day: '2-digit' }).format(date)
}

const RELATIVE_UNITS = [['day', 86400], ['hour', 3600], ['minute', 60]]

// Gmail reader dates: full local time plus a relative hint within 30 days.
export const formatMailReaderTime = (value, locale, now = new Date()) => {
    const date = parseStoredTime(value)
    if (!date) return formatDate(value)
    const full = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short', hour12: false }).format(date)
    const seconds = Math.round((now.getTime() - date.getTime()) / 1000)
    if (seconds < 0 || seconds > 30 * 86400) return full
    const [unit, size] = RELATIVE_UNITS.find(([, unitSize]) => seconds >= unitSize) || ['minute', 60]
    const relative = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' }).format(-Math.floor(seconds / size), unit)
    return `${full} (${relative})`
}

export const extractHeader = (raw, name) => {
    if (!raw) return ''
    const match = String(raw).match(new RegExp(`^${name}:\\s*(.+)$`, 'im'))
    return match?.[1]?.trim() || ''
}

export const stripHtml = (html) => String(html || '')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/g, "'")

export const compactText = (value, fallback = '') => {
    const text = String(value || '')
        .replace(/\r/g, '\n')
        .replace(/\n{3,}/g, '\n\n')
        .replace(/[ \t]{2,}/g, ' ')
        .trim()
    return text || fallback
}

export const compactRaw = (raw) => {
    const text = String(raw || '')
        .replace(/\r/g, '')
        .split('\n\n')
        .slice(1)
        .join('\n\n')
        .replace(/\s+/g, ' ')
        .trim()
    return text ? text.slice(0, 240) : t('bodyRenderNotice')
}

const sanitizePreviewEntities = (str) => {
    if (!str) return ''
    return String(str)
        .replace(/&(?:zwnj|zwj)(?:;|(?![a-z0-9]))/gi, '')
        .replace(/&nbsp(?:;|(?![a-z0-9]))/gi, ' ')
        .replace(/&#820[45](?:;|(?!\d))/g, '')
        .replace(/[\u200B-\u200F\u202A-\u202E\uFEFF]/g, '')
        .replace(/\s+/g, ' ')
        .trim()
}

export const cleanMailPreview = (text, html, rawFallback = '', maxLength = 180) => {
    const fromText = text ? sanitizePreviewEntities(stripHtmlForPreview(text, maxLength)) : ''
    if (fromText) return fromText
    const fromHtml = html ? sanitizePreviewEntities(stripHtmlForPreview(html, maxLength)) : ''
    if (fromHtml) return fromHtml
    const fallback = typeof rawFallback === 'string' && rawFallback.trim() ? stripHtmlForPreview(rawFallback, maxLength) : ''
    return sanitizePreviewEntities(fallback) || ''
}

export { formatSenderDisplay }

export const normalizedAttachments = (value) => {
    if (Array.isArray(value)) return value
    if (Number.isFinite(Number(value)) && Number(value) > 0) {
        return Array.from({ length: Number(value) }, (_, index) => ({
            filename: `attachment-${index + 1}`,
            size: 0,
        }))
    }
    return []
}

export const formatAttachmentCount = (value) => {
    const count = Number(value || 0)
    return count > 0 ? t('attachmentCount', { count }) : t('noAttachment')
}

export const mailRenderLabel = (row) => {
    if (row?.html) return t('renderHtmlIsolated')
    if (row?.text) return t('renderPlainText')
    if (row?.parseStatus === 'parsed') return t('renderParsed')
    return t('renderRawOnly')
}

export const adminMailCacheKey = (row) => row?.sourceId ? String(row.sourceId) : row?.id || ''

// One row per value, so each can be copied on its own.
export const addressCredentialRows = (address, jwt, password = '', origin = '') => [
    { label: t('credentialAddress'), value: address },
    { label: t('credentialToken'), value: jwt },
    { label: t('credentialLoginLink'), value: jwt ? `${origin}/?jwt=${encodeURIComponent(jwt)}` : '' },
    { label: t('credentialPassword'), value: password },
].filter((row) => row.value)

export const toD1DateTime = (value) => {
    const normalized = String(value || '').trim().replace('T', ' ')
    if (!normalized) return null
    return normalized.length === 16 ? `${normalized}:00` : normalized
}

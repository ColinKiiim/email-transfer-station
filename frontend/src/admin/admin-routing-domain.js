import { formatDate, modeLabel, setupLabel, setupTone } from './admin-formatters'
import { adminT } from './admin-i18n'

const t = adminT('admin.routing')

export const buildAdminDomainRows = ({
    domains = [],
    overviewDomains = [],
    mailDomains = [],
    openSettings = {},
}) => {
    const overviewByDomain = new Map(overviewDomains.map((row) => [row.domain, row]))
    const mailByDomain = new Map(mailDomains.map((row) => [row.domain, row]))
    if (domains.length > 0) {
        return domains.map((row) => {
            const overviewRow = overviewByDomain.get(row.domain) || {}
            const mailRow = mailByDomain.get(row.domain) || {}
            return {
                id: `domain-${row.id || row.domain}`,
                sourceId: row.id,
                source: row.source,
                domain: row.domain,
                label: row.display_label || row.domain,
                receiveMode: row.receive_mode,
                setupStatus: row.setup_status,
                mode: modeLabel(row.receive_mode),
                setup: row.enabled ? setupLabel(row.setup_status) : t('disabled'),
                setupTone: row.enabled ? setupTone(row.setup_status) : 'neutral',
                enabled: row.enabled ? t('enabled') : t('disabled'),
                // Semantic companion to `enabled`; every condition and badge
                // colour keys off these, never off the display string.
                isEnabled: !!row.enabled,
                enabledTone: row.enabled ? 'ok' : 'danger',
                allowRandomSubdomain: !!row.allow_random_subdomain,
                configVersion: row.config_version,
                verificationAddress: row.verification_address,
                verificationExpiresAt: row.verification_expires_at,
                lastError: row.last_error,
                canAutoSetupCloudflare: !!row.can_auto_setup_cloudflare,
                missingRequirements: row.missing_requirements || [],
                creation: row.allow_address_creation ? t('creationAllowed') : t('creationAdminOnly'),
                collector: row.collector_address || '',
                addresses: overviewRow.address_count ?? mailRow.address_count ?? 0,
                mails: overviewRow.mail_count ?? mailRow.mail_count ?? 0,
                updated: formatDate(row.last_verified_at),
            }
        })
    }
    if (Array.isArray(openSettings.domainRegistry) && openSettings.domainRegistry.length > 0) {
        return openSettings.domainRegistry.map((row, index) => ({
            id: `registry-${row.domain || index}`,
            domain: row.domain,
            source: row.source,
            receiveMode: row.receive_mode,
            setupStatus: row.setup_status,
            label: row.display_label || row.label || row.domain,
            mode: modeLabel(row.receive_mode),
            setup: row.enabled === false ? t('disabled') : setupLabel(row.setup_status),
            setupTone: row.enabled === false ? 'neutral' : setupTone(row.setup_status),
            enabled: row.enabled === false ? t('disabled') : t('enabled'),
            isEnabled: row.enabled !== false,
            enabledTone: row.enabled === false ? 'danger' : 'ok',
            allowRandomSubdomain: !!row.allow_random_subdomain,
            creation: row.allow_address_creation ? t('creationAllowed') : t('creationAdminOnly'),
            collector: row.collector_address || '',
            verificationAddress: row.verification_address,
            addresses: 0,
            mails: 0,
            updated: formatDate(row.last_verified_at),
        }))
    }
    if (Array.isArray(openSettings.domains) && openSettings.domains.length > 0) {
        return openSettings.domains.map((row) => ({
            id: `open-${row.value}`,
            domain: row.value,
            label: row.label || row.value,
            mode: '-',
            setup: setupLabel(),
            setupTone: 'neutral',
            enabled: t('enabled'),
            isEnabled: true,
            enabledTone: 'ok',
            allowRandomSubdomain: false,
            creation: openSettings.defaultDomains?.includes(row.value) ? t('creationAllowed') : t('creationAdminOnly'),
            collector: '',
            addresses: 0,
            mails: 0,
            updated: '-',
        }))
    }
    return []
}

export const buildAdminDomainRail = (domain) => domain ? ({
    title: t('railTitle'),
    subtitle: domain.domain,
    tags: [domain.mode],
    kv: [
        [t('kvSetup'), domain.setup, domain.setupTone],
        ...(domain.collector ? [[t('kvForwardTo'), domain.collector]] : []),
        [t('kvLastVerified'), domain.updated],
    ],
    actions: [
        ...(domain.receiveMode === 'cloudflare_email'
            ? [
                { label: t('actionCloudflareSetup'), action: 'cloudflare-setup' },
                { label: t('actionVerifyRoute'), action: 'verify' },
            ]
            : []),
        { label: t('actionVerifyStart'), action: 'verify-start' },
        { label: t('actionVerifyCheck'), action: 'verify-check' },
        { label: t('actionDisableDomain'), action: 'domain-disable', danger: true },
    ],
}) : null

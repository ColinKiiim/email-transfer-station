import { formatDate, getDomain } from './admin-formatters'
import { adminT } from './admin-i18n'

const t = adminT('admin.identity')

export const buildAdminAddressRows = (rows = [], enableAddressPassword = false) => rows.map((row) => {
    const tags = Array.isArray(row.labels)
        ? row.labels.map((item) => typeof item === 'string' ? item : item?.name).filter(Boolean)
        : (row.display_label ? [row.display_label] : [])
    return {
        id: `addr-${row.id}`,
        sourceId: row.id,
        address: row.name,
        label: row.display_label || row.name,
        domain: getDomain(row.name),
        owner: row.user_email || '',
        tags,
        mails: row.mail_count || 0,
        sent: row.send_count || 0,
        packages: row.active_share_token_count || 0,
        credentialVersion: Number(row.credential_version || 1),
        password: enableAddressPassword ? t('passwordEnabled') : t('passwordDisabled'),
        passwordTone: enableAddressPassword ? 'ok' : 'neutral',
        note: row.owner_note || '',
        updated: row.updated_at || '-',
    }
})

export const buildAdminUserRows = (rows = []) => rows.map((row) => ({
    id: `user-${row.id}`,
    sourceId: row.id,
    userEmail: row.user_email || '',
    username: row.username || '',
    displayName: row.display_name || '',
    user: row.display_name || row.username || row.user_email || t('ownerUser', { id: row.id }),
    role: row.role_text || '-',
    roleText: row.role_text || '',
    addresses: t('addressCount', { count: row.address_count || 0 }),
    addressCount: row.address_count || 0,
    created: formatDate(row.created_at),
    updated: formatDate(row.updated_at || row.created_at),
}))

export const buildAdminUserRail = (user, boundAddresses = []) => user ? ({
    title: t('userRailTitle'),
    subtitle: user.userEmail || user.user,
    tags: user.roleText ? [user.roleText] : [t('noRoleTag')],
    kv: [
        [t('kvEmail'), user.userEmail || '-'],
        [t('kvUsername'), user.username || '-'],
        [t('kvDisplayName'), user.displayName || '-'],
        [t('kvRole'), user.roleText || t('noRoleText')],
        [t('kvAddresses'), t('addressCount', { count: user.addressCount })],
        [t('kvCreated'), user.created || '-'],
        [t('kvUpdated'), user.updated || '-'],
    ],
    boundAddresses: boundAddresses || [],
    actions: [
        { label: t('actionResetPassword'), modal: 'reset-password', primary: true },
        { label: t('actionChangeRole'), modal: 'edit-role' },
        { label: t('actionManageAddresses'), modal: 'user-addresses' },
        { label: t('actionDeleteUser'), action: 'delete-user', danger: true },
    ],
}) : null

export const buildAdminAddressRail = (address) => address ? ({
    title: t('addressRailTitle'),
    subtitle: address.address,
    tags: address.tags,
    kv: [
        [t('kvNote'), address.note || '-'],
        [t('kvReceivedSent'), `${address.mails} / ${address.sent}`],
        [t('kvSharePackages'), t('sharePackageCount', { count: address.packages })],
        [t('kvAddressPassword'), address.password, address.passwordTone],
    ],
    actions: [
        { label: t('actionShowCredential'), action: 'show-credential', primary: true },
        { label: t('actionRotateCredential'), action: 'rotate' },
        { label: t('actionCreateSharePackage'), modal: 'share-package' },
        { label: t('actionRevokeSharePackage'), action: 'revoke' },
        { label: t('actionClearInbox'), action: 'clear-inbox', danger: true },
        { label: t('actionDeleteAddress'), action: 'delete-address', danger: true },
    ],
}) : null

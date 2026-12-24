import { compactText, extractHeader, formatDate, formatShortDate } from './admin-formatters'
import { adminT } from './admin-i18n'

const t = adminT('admin.ops')

const onOff = (enabled) => ({
    status: enabled ? t('statusEnabled') : t('statusDisabled'),
    statusTone: enabled ? 'ok' : 'neutral',
})

export const buildAdminSenderAccessRows = (rows = []) => rows.map((row) => ({
    id: `sender-${row.id}`,
    address: row.address || '-',
    balance: Number(row.balance) || 0,
    ...onOff(!!row.enabled),
    created: formatDate(row.created_at),
}))

export const buildAdminSendBoxRows = (rows = []) => rows.map((row) => {
    const raw = String(row.raw || '')
    return {
        id: `sendbox-${row.id}`,
        time: formatShortDate(row.created_at),
        sender: compactText(extractHeader(raw, 'From') || row.address || '-'),
        to: compactText(extractHeader(raw, 'To') || '-'),
        subject: compactText(extractHeader(raw, 'Subject') || t('noSubject')),
    }
})

export const buildAdminNotificationRows = ({
    mailWebhook,
    telegram,
    aiSettings,
    enableSendMail,
}) => [
    { id: 'notify-send', channel: t('channelSend'), ...onOff(enableSendMail) },
    { id: 'notify-mailhook', channel: t('channelMailWebhook'), detail: mailWebhook?.url, ...onOff(mailWebhook?.enabled) },
    { id: 'notify-telegram', channel: t('channelTelegram'), ...onOff(telegram?.enabled || telegram?.ok) },
    { id: 'notify-ai', channel: t('channelAiExtract'), ...onOff(aiSettings?.enabled) },
]

export const buildAdminOpsRows = ({ workerConfig, dbVersion }) => {
    const diagnostics = workerConfig?.DIAGNOSTICS || {}
    const database = diagnostics.database || {}
    const health = (ok) => ({ status: ok ? t('statusHealthy') : t('statusProblem'), statusTone: ok ? 'ok' : 'warn' })
    const current = database.current_version || dbVersion?.current_db_version || '-'
    const needsUpgrade = !!(database.need_migration || dbVersion?.need_migration)
    return [
        { id: 'worker', name: t('opsWorkerName'), ...health(!!diagnostics.bindings) },
        {
            id: 'database',
            name: t('opsDatabaseName'),
            detail: needsUpgrade
                ? t('databaseOutdated', { current, target: database.code_version || dbVersion?.code_db_version || '-' })
                : t('databaseVersion', { version: current }),
            ...health(!needsUpgrade && database.ok !== false),
        },
        { id: 'kv', name: t('opsKvName'), ...health(!!diagnostics.bindings?.KV) },
    ]
}

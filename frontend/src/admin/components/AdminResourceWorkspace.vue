<script setup>
import { computed } from 'vue'
import { useScopedI18n } from '@/i18n/app'

import { cellText, formatNumber } from '../admin-formatters'
import AdminEmptyState from './AdminEmptyState.vue'
import AdminDomainDropdown from './AdminDomainDropdown.vue'
import AdminRefreshButton from './AdminRefreshButton.vue'
import RowActionMenu from './RowActionMenu.vue'
import MiddleEllipsis from '../../components/MiddleEllipsis.vue'

const props = defineProps({
    model: { type: Object, required: true },
    actions: { type: Object, required: true },
})

const { t: tCol } = useScopedI18n('admin.column')
const { t } = useScopedI18n('admin.resource')
const { t: tNav } = useScopedI18n('admin.nav')
const { t: tCommon } = useScopedI18n('common')

// Items for the "More" menu at the end of each row.
const rowLocked = (row) => !row.sourceId || !!props.model.actionBusy

const userMenuItems = (row) => [
    { label: t('resetPassword'), disabled: rowLocked(row), run: () => props.actions.handleUserRowAction(row, 'reset-password') },
    { label: t('editRole'), disabled: rowLocked(row), run: () => props.actions.handleUserRowAction(row, 'edit-role') },
    { label: tCommon('delete'), danger: true, disabled: rowLocked(row), run: () => props.actions.handleUserRowAction(row, 'delete') },
]

const addressMenuItems = (row) => [
    { label: t('showCredential'), disabled: rowLocked(row), run: () => props.actions.handleAddressRowAction(row, 'show-credential') },
    { label: t('rotateCredential'), disabled: rowLocked(row), run: () => props.actions.handleAddressRowAction(row, 'rotate') },
    { label: t('share'), disabled: rowLocked(row), run: () => props.actions.openSharePackage(row) },
    { label: t('clearInbox'), disabled: rowLocked(row) || !row.mails, run: () => props.actions.handleAddressRowAction(row, 'clear-inbox') },
    { label: tCommon('delete'), danger: true, disabled: rowLocked(row), run: () => props.actions.handleAddressRowAction(row, 'delete-address') },
]

const domainMenuItems = (row) => [
    ...(row.receiveMode === 'cloudflare_email'
        ? [
            { label: t('autoSetup'), disabled: rowLocked(row), run: () => props.actions.handleDomainRowAction(row, 'cloudflare-setup') },
            { label: t('checkRouting'), disabled: rowLocked(row), run: () => props.actions.handleDomainRowAction(row, 'verify') },
        ]
        : []),
    { label: t('startVerify'), disabled: rowLocked(row), run: () => props.actions.handleDomainRowAction(row, 'verify-start') },
    { label: t('checkVerify'), disabled: rowLocked(row) || !row.verificationAddress, run: () => props.actions.handleDomainRowAction(row, 'verify-check') },
    ...(row.isEnabled
        ? [{ label: t('disable'), danger: true, disabled: rowLocked(row), run: () => props.actions.handleDomainRowAction(row, 'domain-disable') }]
        : []),
]

const recentMails = computed(() => {
    return (props.model.mailRows || []).slice(0, 6)
})

const addressDomainStats = computed(() => {
    const counts = {}
    for (const row of props.model.addressRows || []) {
        const domain = row.domain || (row.address?.includes('@') ? row.address.split('@')[1] : '')
        if (domain) {
            counts[domain] = (counts[domain] || 0) + 1
        }
    }
    return Object.keys(counts).sort().map((domain) => ({
        domain,
        count: counts[domain],
    }))
})

// Lists you can add to end with a grey "New …" row; empty, that row is all they show.
const newRowFor = (panel) => {
    if (panel.id === 'addresses') return { label: t('newAddressRow'), run: () => props.actions.openActionModal('new-address') }
    if (panel.id === 'domains') return { label: t('newDomainRow'), run: () => props.actions.handleAction('new-domain') }
    if (panel.id === 'users') return { label: t('newUserRow'), run: () => props.actions.openActionModal('new-user') }
    return null
}

const isPrimaryPanel = (panel) => ['addresses', 'domains', 'channels', 'users', 'ops'].includes(panel.id)

const EMPTY_KEYS = { sender: 'emptySenderDesc', sendbox: 'emptySendboxDesc' }
const COUNT_KEYS = { addresses: 'countAddresses', domains: 'countDomains', users: 'countUsers' }
const countLabel = (panel) => COUNT_KEYS[panel.id] && t(COUNT_KEYS[panel.id], { count: panel.rows.length })

// Only these rows open a detail panel; the others hold everything they have to say.
const opensDetail = (panel) => ['identity', 'users', 'routing'].includes(panel.kind)
const isTextRight = (column) => column.type === 'number' || column.type?.endsWith('Actions')
const columnClass = (column) => [
    `col-${column.key || column.main || column.type}`,
    { num: column.type === 'number', 'text-right': isTextRight(column), 'text-center': column.type === 'status' },
]

const overviewCards = computed(() => [
    {
        view: 'flow',
        value: formatNumber(props.model.mailTotalCount ?? props.model.mailRows.length),
        note: t('unreadCount', { count: formatNumber(props.model.explicitUnreadMailCount) }),
    },
    { view: 'identity', value: formatNumber(props.model.addressTotal) },
    { view: 'routing', value: formatNumber(props.model.domainRows.length) },
    {
        view: 'ops',
        value: props.model.workerStatusLabel,
        note: props.model.dbVersionLabel && t('version', { version: props.model.dbVersionLabel }),
        warn: props.model.workerStatusTone === 'warn' || props.model.blockingLoadErrors.length > 0,
    },
])
</script>

<template>
    <div v-if="model.activeView === 'overview'" class="overview-dashboard" :aria-label="t('overviewAria')">
        <div class="overview-grid">
            <button v-for="card in overviewCards" :key="card.view" type="button" class="overview-card"
                :class="{ warn: card.warn }" @click="actions.setView(card.view)">
                <span class="card-label">{{ tNav(card.view) }}</span>
                <strong class="card-value">{{ card.value }}</strong>
                <span v-if="card.note" class="card-note">{{ card.note }}</span>
            </button>
        </div>
        <section class="panel overview-stream-panel">
            <div class="panel-head">
                <div>
                    <h2>{{ t('recentActivity') }}</h2>
                </div>
            </div>
            <div class="table-wrap">
                <table v-if="recentMails.length" class="overview-table">
                    <thead>
                        <tr>
                            <th>{{ t('tableTime') }}</th>
                            <th>{{ t('tableSender') }}</th>
                            <th>{{ t('tableRecipient') }}</th>
                            <th>{{ t('tableSubject') }}</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr v-for="mail in recentMails" :key="mail.id" tabindex="0"
                            @click="actions.selectRow('flow', mail.id)">
                            <td class="time-text">{{ mail.time }}</td>
                            <td class="cell-truncate" :title="mail.sender">{{ mail.sender || '-' }}</td>
                            <td class="cell-truncate" :title="mail.to"><strong>{{ mail.to || '-' }}</strong></td>
                            <td class="cell-truncate">{{ mail.subject || t('noSubject') }}</td>
                        </tr>
                    </tbody>
                </table>
                <div v-else-if="model.isLoaded" class="empty-pad">
                    <p class="text-muted">{{ t('noRecentLogs') }}</p>
                </div>
            </div>
        </section>
    </div>

    <!-- Regular Resource View Grid -->
    <div v-else class="view-grid">
        <section v-for="panel in model.activePanels" :key="panel.id" class="panel" :class="`panel-${panel.id}`">
            <!-- Primary Panel Toolbar: Standard 48px height across all views -->
            <div v-if="isPrimaryPanel(panel)" class="workspace-toolbar">
                <div class="toolbar-left">
                    <AdminRefreshButton
                        :disabled="!!model.actionBusy"
                        :label="tCommon('refresh')"
                        @click="actions.handleAction('refresh')" />

                    <AdminDomainDropdown
                        v-if="panel.id === 'addresses' && addressDomainStats.length"
                        :selected-domain="model.ui.domain"
                        :all-label="t('allDomains')"
                        :all-count="model.addressRows.length"
                        :domains="addressDomainStats"
                        @select="actions.setFilterDomain" />
                </div>

                <div class="panel-head-actions">
                    <span v-if="countLabel(panel)" class="toolbar-range-indicator">{{ countLabel(panel) }}</span>
                </div>
            </div>

            <!-- Secondary section header for subordinate panels -->
            <div v-else class="panel-section-head">
                <div class="panel-head-title">
                    <h3>{{ panel.title }}</h3>
                    <span v-if="panel.rows && panel.rows.length" class="panel-badge-count">{{ panel.rows.length }}</span>
                </div>
            </div>

            <div class="table-wrap">
                <table :class="['resource-table', `table-${panel.id}`]">
                    <caption class="sr-only">{{ panel.title }}</caption>
                    <thead>
                        <tr>
                            <th v-for="column in panel.columns" :key="column.labelKey" :class="columnClass(column)">
                                <template v-if="column.key === 'actions' || column.type?.endsWith?.('Actions')">
                                    <span class="sr-only">{{ tCol(column.labelKey) }}</span>
                                </template>
                                <template v-else>
                                    {{ tCol(column.labelKey) }}
                                </template>
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr v-for="row in panel.rows" :key="row.id"
                            :tabindex="opensDetail(panel) ? 0 : undefined"
                            :aria-selected="opensDetail(panel) ? actions.isSelected(panel.kind, row) : undefined"
                            :class="{ 'is-selected': actions.isSelected(panel.kind, row), 'is-static': !opensDetail(panel) }"
                            @click="opensDetail(panel) && actions.selectRow(panel.kind, row.id)"
                            @keydown="opensDetail(panel) && actions.handleRowKey($event, panel.kind, row)">
                            <td v-for="column in panel.columns" :key="column.labelKey" :class="columnClass(column)">
                                <template v-if="column.type === 'entity'">
                                    <div class="cell-main">
                                        <strong>
                                            <MiddleEllipsis v-if="column.main === 'address'" :text="cellText(row, column.main)" />
                                            <template v-else>{{ cellText(row, column.main) }}</template>
                                            <button v-if="panel.id === 'addresses' && column.main === 'address'"
                                                class="cell-copy-btn" type="button"
                                                :title="t('copyAddress')" :aria-label="t('copyAddress')"
                                                @click.stop="actions.copyText(row.address)">
                                                <svg viewBox="0 0 24 24" aria-hidden="true">
                                                    <path d="M8 8h11v11H8z" />
                                                    <path d="M5 16H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h11a1 1 0 0 1 1 1v1" />
                                                </svg>
                                            </button>
                                        </strong>
                                        <span v-if="row[column.sub] && row[column.sub] !== row[column.main]" class="cell-sub">{{ cellText(row, column.sub) }}</span>
                                        <span v-if="column.tags && row[column.tags]?.length" class="tag-row">
                                            <span v-for="tag in row[column.tags]" :key="tag" class="tag">{{ tag }}</span>
                                        </span>
                                    </div>
                                </template>

                                <span v-else-if="column.type === 'status'" class="badge" :class="`badge-${row[`${column.key}Tone`]}`">
                                    <span class="badge-dot" aria-hidden="true" />
                                    <span>{{ cellText(row, column.key) }}</span>
                                </span>

                                <div v-else-if="column.type === 'userActions'" class="row-actions user-actions cell-actions" @click.stop>
                                    <button class="btn-action primary" type="button" :disabled="!row.sourceId || !!model.actionBusy"
                                        @click="actions.handleUserRowAction(row, 'user-addresses')" :title="t('manageAddresses')">
                                        {{ t('manageAddresses') }}
                                    </button>
                                    <RowActionMenu :items="userMenuItems(row)" />
                                </div>

                                <div v-else-if="column.type === 'addressActions'" class="row-actions address-actions cell-actions" @click.stop>
                                    <button class="btn-action primary" type="button" @click="actions.openMailFromAddress(row.address)"
                                        :title="t('viewMail')" :aria-label="t('viewMail')">
                                        {{ t('viewMail') }}
                                    </button>
                                    <RowActionMenu :items="addressMenuItems(row)" />
                                </div>

                                <div v-else-if="column.type === 'domainActions'" class="row-actions domain-actions cell-actions" @click.stop>
                                    <RowActionMenu :items="domainMenuItems(row)" />
                                </div>

                                <span v-else-if="column.type === 'time'" class="time-text mono">{{ cellText(row, column.key) }}</span>
                                <span v-else-if="column.type === 'number'">
                                    {{ Number.isFinite(Number(row[column.key])) ? formatNumber(row[column.key]) : '-' }}
                                </span>
                                <span v-else>{{ cellText(row, column.key) }}</span>
                            </td>
                        </tr>
                        <tr v-if="newRowFor(panel) && !model.hasActiveFilters" class="new-item-row">
                            <td :colspan="panel.columns.length">
                                <button type="button" class="new-item-btn" :disabled="!!model.actionBusy"
                                    @click="newRowFor(panel).run()">{{ newRowFor(panel).label }}</button>
                            </td>
                        </tr>
                        <tr v-else-if="model.isLoaded && panel.rows.length === 0">
                            <td :colspan="panel.columns.length">
                                <AdminEmptyState v-if="model.hasActiveFilters" :action-label="t('clearFilters')"
                                    @action="actions.handleAction('reset-filters')" />
                                <AdminEmptyState v-else :title="EMPTY_KEYS[panel.id] && t(EMPTY_KEYS[panel.id])" />
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </section>
    </div>
</template>

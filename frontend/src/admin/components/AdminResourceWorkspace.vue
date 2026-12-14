<script setup>
import { computed } from 'vue'
import { useScopedI18n } from '@/i18n/app'

import { cellText, formatNumber, statusClass } from '../admin-formatters'
import AdminEmptyState from './AdminEmptyState.vue'
import AdminDomainDropdown from './AdminDomainDropdown.vue'
import AdminRefreshButton from './AdminRefreshButton.vue'
import RowActionMenu from './RowActionMenu.vue'

const props = defineProps({
    model: { type: Object, required: true },
    actions: { type: Object, required: true },
})

const { t: tCol } = useScopedI18n('admin.column')
const { t } = useScopedI18n('admin.resource')

// Items for the "More" menu at the end of each row.
const rowLocked = (row) => !row.sourceId || !!props.model.actionBusy

const userMenuItems = (row) => [
    { label: t('resetPassword'), disabled: rowLocked(row), run: () => props.actions.handleUserRowAction(row, 'reset-password') },
    { label: t('editRole'), disabled: rowLocked(row), run: () => props.actions.handleUserRowAction(row, 'edit-role') },
    { label: t('delete'), danger: true, disabled: rowLocked(row), run: () => props.actions.handleUserRowAction(row, 'delete') },
]

const addressMenuItems = (row) => [
    { label: t('showCredential'), disabled: rowLocked(row), run: () => props.actions.handleAddressRowAction(row, 'show-credential') },
    { label: t('rotateCredential'), disabled: rowLocked(row), run: () => props.actions.handleAddressRowAction(row, 'rotate') },
    { label: t('share'), disabled: rowLocked(row), run: () => props.actions.openSharePackage(row) },
    { label: t('clearInbox'), disabled: rowLocked(row) || !row.mails, run: () => props.actions.handleAddressRowAction(row, 'clear-inbox') },
    { label: t('delete'), danger: true, disabled: rowLocked(row), run: () => props.actions.handleAddressRowAction(row, 'delete-address') },
]

const domainMenuItems = (row) => [
    ...(row.receiveMode === 'cloudflare_email'
        ? [{ label: t('autoSetup'), disabled: rowLocked(row), run: () => props.actions.handleDomainRowAction(row, 'cloudflare-setup') }]
        : []),
    { label: t('startVerify'), disabled: rowLocked(row), run: () => props.actions.handleDomainRowAction(row, 'verify-start') },
    { label: t('checkVerify'), disabled: rowLocked(row) || !row.verificationAddress, run: () => props.actions.handleDomainRowAction(row, 'verify-check') },
    { label: t('checkRouting'), disabled: rowLocked(row), run: () => props.actions.handleDomainRowAction(row, 'verify') },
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

const scrollToChannels = (event) => {
    const el = document.getElementById('delivery-channels')
    if (el) {
        event?.preventDefault?.()
        el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
}

const isPrimaryPanel = (panel) => (
    panel.id === 'addresses' ||
    panel.id === 'domains' ||
    panel.id === 'channels' ||
    panel.id === 'users' ||
    panel.id === 'shares' ||
    panel.id === 'ops'
)
</script>

<template>
    <div v-if="model.activeView === 'overview'" class="overview-dashboard" :aria-label="t('overviewAria')">
        <!-- 4 High Impact KPI & Navigation Cards -->
        <div class="overview-grid">
            <button type="button" class="overview-card card-flow" @click="actions.setView('flow')">
                <div class="card-top">
                    <span class="card-kicker">{{ t('flowKicker') }}</span>
                    <span class="card-badge" :class="{ 'is-unread': model.explicitUnreadMailCount > 0 }">
                        {{ t('unreadCount', { count: formatNumber(model.explicitUnreadMailCount) }) }}
                    </span>
                </div>
                <div class="card-main">
                    <strong class="card-value">{{ formatNumber(model.mailRows.length) }}</strong>
                    <span class="card-unit">{{ t('mailUnit') }}</span>
                </div>
                <div class="card-action">
                    <span>{{ t('openFlow') }} &rarr;</span>
                </div>
            </button>

            <button type="button" class="overview-card" @click="actions.setView('routing')">
                <div class="card-top">
                    <span class="card-kicker">{{ t('routingKicker') }}</span>
                </div>
                <div class="card-main">
                    <strong class="card-value">{{ formatNumber(model.domainRows.length) }}</strong>
                    <span class="card-unit">{{ t('domainUnit') }}</span>
                </div>
                <div class="card-action">
                    <span>{{ t('manageDomains') }} &rarr;</span>
                </div>
            </button>

            <button type="button" class="overview-card" @click="actions.setView('identity')">
                <div class="card-top">
                    <span class="card-kicker">{{ t('identityKicker') }}</span>
                </div>
                <div class="card-main">
                    <strong class="card-value">{{ formatNumber(model.addressTotal) }}</strong>
                    <span class="card-unit">{{ t('addressUnit') }}</span>
                </div>
                <div class="card-action">
                    <span>{{ t('manageAddressesOverview') }} &rarr;</span>
                </div>
            </button>

            <button type="button" class="overview-card" @click="actions.setView('ops')">
                <div class="card-top">
                    <span class="card-kicker">{{ t('opsKicker') }}</span>
                    <span class="badge" :class="model.blockingLoadErrors.length ? 'badge-danger' : 'badge-ok'">
                        <span class="badge-dot" />
                        <span>{{ model.blockingLoadErrors.length ? t('needsReview') : model.workerStatusLabel }}</span>
                    </span>
                </div>
                <div class="card-main">
                    <strong class="card-value mono">{{ model.dbVersionLabel }}</strong>
                    <span class="card-unit">{{ t('dbVersionUnit') }}</span>
                </div>
                <div class="card-action">
                    <span>{{ t('viewOps') }} &rarr;</span>
                </div>
            </button>
        </div>

        <!-- Lower Section: Recent Inbound Stream & Runtime Health -->
        <div class="overview-sections">
            <section class="panel overview-stream-panel">
                <div class="panel-head">
                    <div>
                        <h2>{{ t('recentActivity') }}</h2>
                    </div>
                    <button class="btn small" type="button" @click="actions.setView('flow')">
                        {{ t('openFlow') }}
                    </button>
                </div>
                <div class="table-wrap">
                    <table v-if="recentMails.length">
                        <thead>
                            <tr>
                                <th>{{ t('tableTime') }}</th>
                                <th>{{ t('tableSender') }}</th>
                                <th>{{ t('tableRecipient') }}</th>
                                <th>{{ t('tableSubject') }}</th>
                                <th class="text-right">{{ t('tableStatus') }}</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr v-for="mail in recentMails" :key="mail.id" tabindex="0"
                                @click="actions.selectRow('flow', mail.id)">
                                <td class="time-text">{{ mail.time }}</td>
                                <td class="mono cell-truncate" :title="mail.sender">{{ mail.sender || '-' }}</td>
                                <td class="cell-truncate" :title="mail.to"><strong>{{ mail.to || '-' }}</strong></td>
                                <td class="cell-truncate">{{ mail.subject || t('noSubject') }}</td>
                                <td class="text-right">
                                    <span class="badge" :class="'badge-' + (statusClass(mail.resultTone || mail.result))">
                                        <span class="badge-dot" aria-hidden="true" />
                                        <span>{{ mail.result || t('statusReceived') }}</span>
                                    </span>
                                </td>
                            </tr>
                        </tbody>
                    </table>
                    <div v-else-if="model.isLoaded" class="empty-pad">
                        <p class="text-muted">{{ t('noRecentLogs') }}</p>
                    </div>
                </div>
            </section>

            <section class="panel overview-health-panel">
                <div class="panel-head">
                    <div>
                        <h2>{{ t('systemHealth') }}</h2>
                        <p>{{ t('systemHealthDesc') }}</p>
                    </div>
                </div>
                <div class="inner-pad">
                    <dl class="kv-grid">
                        <div class="kv-item">
                            <dt>{{ t('workerStatus') }}</dt>
                            <dd>
                                <span class="badge badge-ok">
                                    <span class="badge-dot" />
                                    <span>{{ model.workerStatusLabel }}</span>
                                </span>
                            </dd>
                        </div>
                        <div class="kv-item">
                            <dt>{{ t('d1Database') }}</dt>
                            <dd>
                                <span class="badge mono badge-ok">
                                    <span>{{ model.dbVersionLabel }}</span>
                                </span>
                            </dd>
                        </div>
                        <div class="kv-item">
                            <dt>{{ t('totalDomains') }}</dt>
                            <dd><strong>{{ model.domainRows.length }} {{ t('domainUnit') }}</strong></dd>
                        </div>
                        <div class="kv-item">
                            <dt>{{ t('totalAddresses') }}</dt>
                            <dd><strong>{{ model.addressTotal }} {{ t('addressUnit') }}</strong></dd>
                        </div>
                        <div class="kv-item">
                            <dt>{{ t('inboundNotify') }}</dt>
                            <dd>
                                <span class="badge" :class="model.mailWebhook?.enabled ? 'badge-ok' : 'badge-neutral'">
                                    <span>{{ model.mailWebhook?.enabled ? t('statusEnabled') : t('statusDisabled') }}</span>
                                </span>
                            </dd>
                        </div>
                        <div class="kv-item">
                            <dt>{{ t('lastSyncTime') }}</dt>
                            <dd class="mono text-muted">{{ model.lastSynced || t('realtimeSync') }}</dd>
                        </div>
                    </dl>
                </div>
            </section>
        </div>
    </div>

    <!-- Regular Resource View Grid -->
    <div v-else class="view-grid">
        <section v-for="panel in model.activePanels" :key="panel.id" class="panel"
            :id="model.activeView === 'delivery' && panel.id === 'channels' ? 'delivery-channels' : undefined"
            :class="[panel.layout, `panel-${panel.id}`]">
            <!-- Primary Panel Toolbar: Standard 48px height across all views -->
            <div v-if="isPrimaryPanel(panel)" class="workspace-toolbar">
                <div class="toolbar-left">
                    <AdminRefreshButton
                        :disabled="!!model.actionBusy"
                        :label="t('refresh')"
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
                    <span v-if="panel.id === 'addresses'" class="toolbar-range-indicator">
                        {{ t('countAddresses', { count: panel.rows ? panel.rows.length : model.addressRows.length }) }}
                    </span>
                    <span v-else-if="panel.id === 'domains'" class="toolbar-range-indicator">
                        {{ t('countDomains', { count: panel.rows ? panel.rows.length : 0 }) }}
                    </span>
                    <span v-else-if="panel.id === 'users'" class="toolbar-range-indicator">
                        {{ t('countUsers', { count: panel.rows ? panel.rows.length : 0 }) }}
                    </span>
                    <span v-else-if="panel.id === 'shares'" class="toolbar-range-indicator">
                        {{ t('countShares', { count: panel.rows ? panel.rows.length : 0 }) }}
                    </span>
                    <span v-else-if="panel.id === 'channels'" class="toolbar-range-indicator">
                        {{ t('countChannels', { count: panel.rows ? panel.rows.length : 0 }) }}
                    </span>
                    <span v-else-if="panel.id === 'ops'" class="toolbar-range-indicator">
                        {{ t('countComponents', { count: panel.rows ? panel.rows.length : 0 }) }}
                    </span>

                    <button v-if="panel.id === 'addresses'" class="btn small primary" type="button"
                        :disabled="!!model.actionBusy" @click="actions.openActionModal('new-address')">
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <line x1="12" y1="5" x2="12" y2="19" />
                            <line x1="5" y1="12" x2="19" y2="12" />
                        </svg>
                        <span>{{ t('newAddress') }}</span>
                    </button>
                    <button v-else-if="panel.id === 'domains'" class="btn small primary" type="button"
                        :disabled="!!model.actionBusy" @click="actions.handleAction('new-domain')">
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <line x1="12" y1="5" x2="12" y2="19" />
                            <line x1="5" y1="12" x2="19" y2="12" />
                        </svg>
                        <span>{{ t('newDomain') }}</span>
                    </button>
                    <button v-else-if="panel.id === 'users'" class="btn small primary" type="button"
                        :disabled="!!model.actionBusy" @click="actions.openActionModal('new-user')">
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <line x1="12" y1="5" x2="12" y2="19" />
                            <line x1="5" y1="12" x2="19" y2="12" />
                        </svg>
                        <span>{{ t('newUser') }}</span>
                    </button>
                    <button v-else-if="panel.id === 'shares'" class="btn small primary" type="button"
                        :disabled="!!model.actionBusy" @click="actions.openActionModal('share-package')">
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <line x1="12" y1="5" x2="12" y2="19" />
                            <line x1="5" y1="12" x2="19" y2="12" />
                        </svg>
                        <span>{{ t('generateAccessPackage') }}</span>
                    </button>
                    <button v-else-if="panel.id === 'ops'" class="btn small" type="button"
                        :disabled="!!model.actionBusy" @click="actions.handleAction('health-check')">
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
                        </svg>
                        <span>{{ t('healthCheck') }}</span>
                    </button>
                </div>
            </div>

            <!-- Ops Runtime Boundary Strip -->
            <div v-if="panel.id === 'ops' && model.opsBoundaryItems?.length" class="ops-boundary-strip" :aria-label="t('systemHealth')">
                <div v-for="item in model.opsBoundaryItems" :key="item.label" class="ops-boundary-item">
                    <span>{{ item.label }}</span>
                    <strong class="status" :class="statusClass(item.value)">{{ item.value }}</strong>
                </div>
            </div>

            <!-- Secondary section header for subordinate panels -->
            <div v-else-if="!isPrimaryPanel(panel)" class="panel-section-head">
                <div class="panel-head-title">
                    <h3>{{ panel.title }}</h3>
                    <span v-if="panel.rows && panel.rows.length" class="panel-badge-count">{{ panel.rows.length }}</span>
                </div>
            </div>

            <div class="table-wrap">
                <table :class="['resource-table', `table-${panel.id}`]">
                    <caption class="sr-only">{{ t('tableCaption', { title: panel.title }) }}</caption>
                    <thead>
                        <tr>
                            <th v-for="column in panel.columns" :key="column.labelKey"
                                :class="[
                                    `col-${column.key || column.main || column.type}`,
                                    {
                                        num: column.type === 'number',
                                        'text-right': column.type === 'number' || column.type === 'domainActions' || column.type === 'userActions' || column.type === 'addressActions' || column.type === 'shareActions',
                                        'text-center': column.type === 'status'
                                    }
                                ]">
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
                        <tr v-for="row in panel.rows" :key="row.id" tabindex="0"
                            :aria-selected="actions.isSelected(panel.kind, row)"
                            :class="{ 'is-selected': actions.isSelected(panel.kind, row) }"
                            @click="actions.selectRow(panel.kind, row.id)"
                            @keydown="actions.handleRowKey($event, panel.kind, row)">
                            <td v-for="column in panel.columns" :key="column.labelKey"
                                :class="[
                                    `col-${column.key || column.main || column.type}`,
                                    {
                                        num: column.type === 'number',
                                        'text-right': column.type === 'number' || column.type === 'domainActions' || column.type === 'userActions' || column.type === 'addressActions' || column.type === 'shareActions',
                                        'text-center': column.type === 'status'
                                    }
                                ]">
                                <template v-if="column.type === 'entity'">
                                    <div class="cell-main">
                                        <strong>
                                            {{ cellText(row, column.main) }}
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
                                        <span v-if="row[column.sub]" class="cell-sub">{{ cellText(row, column.sub) }}</span>
                                        <span v-if="column.tags && row[column.tags]?.length" class="tag-row">
                                            <span v-for="tag in row[column.tags]" :key="tag" class="tag">{{ tag }}</span>
                                        </span>
                                    </div>
                                </template>

                                <span v-else-if="column.type === 'status'" class="badge"
                                    :class="[
                                        'badge-' + (statusClass(row[`${column.key}Tone`] || row[column.key])),
                                        { 'badge-dotless': column.key === 'credential' || (column.key === 'password' && (row[`${column.key}Tone`] === 'neutral' || !row[`${column.key}Tone`])) }
                                    ]">
                                    <span v-if="!(column.key === 'credential' || (column.key === 'password' && (row[`${column.key}Tone`] === 'neutral' || !row[`${column.key}Tone`])))" class="badge-dot" aria-hidden="true" />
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

                                <div v-else-if="column.type === 'shareActions'" class="row-actions share-actions cell-actions" @click.stop>
                                    <button class="btn-action" type="button" @click="actions.copyText(row.path)">
                                        {{ t('copy') }}
                                    </button>
                                </div>

                                <div v-else-if="column.type === 'domainActions'" class="row-actions domain-actions cell-actions" @click.stop>
                                    <RowActionMenu :items="domainMenuItems(row)" />
                                </div>

                                <strong v-else-if="column.type === 'strong'">{{ cellText(row, column.key) }}</strong>
                                <span v-else-if="column.type === 'time'" class="time-text mono">{{ cellText(row, column.key) }}</span>
                                <span v-else-if="column.type === 'mono'" class="mono"
                                    :title="cellText(row, column.key)">{{ cellText(row, column.key) }}</span>
                                <span v-else-if="column.type === 'number'">
                                    {{ Number.isFinite(Number(row[column.key])) ? formatNumber(row[column.key]) : '-' }}
                                </span>
                                <span v-else-if="panel.kind === 'ops' && column.key === 'action'" class="ops-action-hint">
                                    {{ cellText(row, column.key) }}
                                </span>
                                <span v-else>{{ cellText(row, column.key) }}</span>
                            </td>
                        </tr>
                        <tr v-if="model.isLoaded && panel.rows.length === 0">
                            <td :colspan="panel.columns.length">
                                <AdminEmptyState v-if="model.hasActiveFilters" :action-label="t('clearFilters')"
                                    @action="actions.handleAction('reset-filters')" />
                                <AdminEmptyState v-else-if="model.activeView === 'delivery' && (panel.id === 'sender' || panel.id === 'sendbox')"
                                    :description="panel.id === 'sender' ? t('emptySenderDesc') : t('emptySendboxDesc')">
                                    <template #extra>
                                        <a href="#delivery-channels" class="empty-guide-link" @click="scrollToChannels">
                                            {{ t('configureChannelsLink') }} &rarr;
                                        </a>
                                    </template>
                                </AdminEmptyState>
                                <AdminEmptyState v-else />
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </section>

        <section v-if="model.activeView === 'routing'" class="panel split panel-routing-check">
            <div class="panel-section-head">
                <div class="panel-head-title">
                    <h3>{{ t('configCheck') }}</h3>
                </div>
            </div>
            <div class="inner-pad timeline">
                <div v-for="item in model.routingActivationRows" :key="item.code" class="timeline-row">
                    <span class="mono">{{ item.code }}</span>
                    <strong>{{ item.title }}</strong>
                    <span class="badge" :class="'badge-' + (item.tone || 'neutral')">
                        <span class="badge-dot" />
                        <span>{{ item.state }}</span>
                    </span>
                </div>
            </div>
        </section>

        <section v-if="model.activeView === 'delivery'" class="panel">
            <div class="panel-section-head">
                <div class="panel-head-title">
                    <h3>{{ t('contentProcessing') }}</h3>
                </div>
            </div>
            <div class="inner-pad">
                <dl class="kv-grid">
                    <div class="kv-item">
                        <dt>{{ t('aiExtract') }}</dt>
                        <dd><span class="badge badge-neutral"><span class="badge-dot" />{{ t('aiExtractValue') }}</span></dd>
                    </div>
                    <div class="kv-item">
                        <dt>{{ t('htmlPreview') }}</dt>
                        <dd><span class="badge badge-ok"><span class="badge-dot" />{{ t('htmlPreviewValue') }}</span></dd>
                    </div>
                    <div class="kv-item">
                        <dt>{{ t('attachmentTransfer') }}</dt>
                        <dd><span class="badge badge-neutral"><span class="badge-dot" />{{ t('attachmentTransferValue') }}</span></dd>
                    </div>
                    <div class="kv-item">
                        <dt>{{ t('autoReply') }}</dt>
                        <dd><span class="badge badge-neutral"><span class="badge-dot" />{{ t('autoReplyValue') }}</span></dd>
                    </div>
                </dl>
            </div>
        </section>
    </div>
</template>

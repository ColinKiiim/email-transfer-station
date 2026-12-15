<script setup>
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'

import { useScopedI18n } from '@/i18n/app'

import { statusClass } from '../admin-formatters'
import { useConfirmTap } from '@/utils/confirm-dialog'
import ApplePasswordInput from '../../components/ApplePasswordInput.vue'
import AppleSegmentedControl from '../../components/AppleSegmentedControl.vue'
import { dragSheetToClose } from '@/utils/sheet-drag'

const props = defineProps({
    model: { type: Object, required: true },
    actions: { type: Object, required: true },
})

const { t } = useScopedI18n('admin.overlay')
const { t: tCommon } = useScopedI18n('common')

const unbindTap = useConfirmTap()

const receiveModeOptions = [
    { value: 'cloudflare_email', label: 'Cloudflare' },
    { value: 'improvmx_forward', label: 'ImprovMX' },
]

const detailDialog = ref(null)
const domainDialog = ref(null)
const actionDialog = ref(null)
let previousFocus = null

const activeOverlay = computed(() => {
    if (props.model.actionModal) return `action:${props.model.actionModal}`
    if (props.model.domainActivationOpen) return 'domain'
    if (props.model.detailOpen) return 'detail'
    return ''
})

const activeDialog = () => {
    if (activeOverlay.value.startsWith('action:')) return actionDialog.value
    if (activeOverlay.value === 'domain') return domainDialog.value
    if (activeOverlay.value === 'detail') return detailDialog.value
    return null
}

const focusableSelector = [
    '[data-autofocus]',
    'a[href]',
    'button:not([disabled])',
    'input:not([disabled])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    '[tabindex]:not([tabindex="-1"])',
].join(',')

const focusActiveOverlay = async () => {
    await nextTick()
    const dialog = activeDialog()
    const target = dialog?.querySelector?.('[data-autofocus]')
        || dialog?.querySelector?.(focusableSelector)
        || dialog
    target?.focus?.()
}

watch(activeOverlay, async (value, previous) => {
    if (value && !previous) previousFocus = document.activeElement
    if (value) {
        await focusActiveOverlay()
        return
    }
    if (previous) {
        await nextTick()
        previousFocus?.focus?.()
        previousFocus = null
    }
})

const handleOverlayKeydown = (event, close, dialog) => {
    if (event.key === 'Escape') {
        event.preventDefault()
        event.stopPropagation()
        close()
        return
    }
    if (event.key !== 'Tab') return
    const focusable = [...(dialog?.querySelectorAll?.(focusableSelector) || [])]
        .filter((element) => !element.hasAttribute('disabled'))
    if (focusable.length === 0) {
        event.preventDefault()
        dialog?.focus?.()
        return
    }
    const first = focusable[0]
    const last = focusable[focusable.length - 1]
    const active = document.activeElement
    if (event.shiftKey && (active === first || !dialog.contains(active))) {
        event.preventDefault()
        last.focus()
    } else if (!event.shiftKey && active === last) {
        event.preventDefault()
        first.focus()
    }
}

const confirmDialog = ref(null)
const confirmButton = ref(null)
const cancelButton = ref(null)
let confirmPreviousFocus = null

const confirmBtnToneClass = computed(() => {
    const tone = props.model.confirmDialogState?.tone || 'danger'
    if (tone === 'warning') return 'warning'
    if (tone === 'info') return 'primary info'
    return 'danger'
})

const handleConfirmCancel = () => {
    props.actions.resolveConfirm?.(false)
}

const handleConfirmSubmit = () => {
    if (props.model.actionBusy) return
    props.actions.resolveConfirm?.(true)
}

const handleConfirmKeydown = (event) => {
    if (event.key === 'Escape') {
        event.preventDefault()
        event.stopPropagation()
        handleConfirmCancel()
        return
    }
    if (event.key === 'Enter') {
        if (event.target === cancelButton.value || event.target?.closest?.('.icon-btn')) {
            return
        }
        event.preventDefault()
        event.stopPropagation()
        handleConfirmSubmit()
        return
    }
    if (event.key === 'Tab') {
        handleOverlayKeydown(event, handleConfirmCancel, confirmDialog.value)
    }
}

watch(() => props.model.confirmDialogState?.open, async (isOpen, wasOpen) => {
    if (isOpen && !wasOpen) {
        confirmPreviousFocus = document.activeElement
        await nextTick()
        const dialog = confirmDialog.value
        if (!dialog) return
        const tone = props.model.confirmDialogState?.tone || 'danger'
        const autofocusOption = props.model.confirmDialogState?.autofocus
        let target = null
        if (autofocusOption === 'confirm') {
            target = confirmButton.value
        } else if (autofocusOption === 'cancel') {
            target = cancelButton.value
        } else {
            target = tone === 'danger' ? cancelButton.value : confirmButton.value
        }
        if (!target) {
            target = dialog.querySelector?.('[data-autofocus]')
                || dialog.querySelector?.(focusableSelector)
                || dialog
        }
        target?.focus?.()
    } else if (!isOpen && wasOpen) {
        await nextTick()
        if (confirmPreviousFocus && typeof confirmPreviousFocus.focus === 'function') {
            confirmPreviousFocus.focus()
        }
        confirmPreviousFocus = null
    }
}, { immediate: true })

onBeforeUnmount(() => {
    previousFocus?.focus?.()
    if (confirmPreviousFocus && typeof confirmPreviousFocus.focus === 'function') {
        confirmPreviousFocus.focus()
    }
})
</script>

<template>
    <div v-if="model.detailOpen" ref="detailDialog" class="detail-drawer-backdrop" role="dialog" aria-modal="true"
        aria-labelledby="detail-drawer-title" aria-describedby="detail-drawer-description" tabindex="-1"
        @click.self="actions.closeDetail"
        @keydown="handleOverlayKeydown($event, actions.closeDetail, detailDialog)">
        <aside class="detail-drawer" tabindex="-1" :aria-label="t('detailDrawerLabel')">
            <div class="modal-head">
                <button class="icon-btn detail-back" type="button" :aria-label="t('back')" @click="actions.closeDetail">
                    <svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7" /></svg>
                </button>
                <div class="detail-drawer-heading">
                    <h2 id="detail-drawer-title">{{ model.currentRail.title }}</h2>
                    <p id="detail-drawer-description">{{ model.currentRail.subtitle }}</p>
                </div>
                <button class="icon-btn detail-close" type="button" :aria-label="t('closeDetail')" @click="actions.closeDetail">
                    <svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18" /></svg>
                </button>
            </div>
            <div class="inner-pad detail-drawer-body">
                <div v-if="model.currentRail.tags?.length" class="tag-row rail-tags">
                    <span v-for="tag in model.currentRail.tags" :key="tag" class="tag">{{ tag }}</span>
                </div>
                <dl v-if="model.currentRail.kv" class="kv">
                    <template v-for="item in model.currentRail.kv" :key="item[0]">
                        <dt>{{ item[0] }}</dt>
                        <dd>
                            <span v-if="item[2] === 'status'" class="status"
                                :class="statusClass(item[1])">{{ item[1] }}</span>
                            <span v-else>{{ item[1] }}</span>
                        </dd>
                    </template>
                </dl>
                <p v-if="model.currentRail.body" class="quoted">{{ model.currentRail.body }}</p>
                <div v-if="model.currentRail.actions" class="tag-row rail-actions">
                    <button v-for="action in model.currentRail.actions" :key="action.label" type="button" class="btn"
                        :class="{ primary: action.primary, danger: action.danger }"
                        :disabled="!!model.actionBusy" @click="actions.runRailAction(action)">
                        {{ action.label }}
                    </button>
                </div>
                <div v-if="model.currentRail.alerts" class="timeline">
                    <div v-for="risk in model.currentRail.alerts" :key="risk.id" class="timeline-row">
                        <span class="mono">{{ risk.level }}</span>
                        <div>
                            <strong>{{ risk.title }}</strong>
                            <div class="cell-sub">{{ risk.detail }}</div>
                        </div>
                        <span class="status" :class="statusClass(risk.status)">{{ risk.status }}</span>
                    </div>
                </div>
            </div>
        </aside>
    </div>

    <div v-if="model.domainActivationOpen" ref="domainDialog" class="modal-backdrop is-open" role="dialog"
        aria-modal="true" aria-labelledby="domain-activation-title" aria-describedby="domain-activation-description"
        tabindex="-1" @click.self="actions.closeDomainActivation"
        @keydown="handleOverlayKeydown($event, actions.closeDomainActivation, domainDialog)">
        <form class="modal domain-activation-modal" data-sheet :aria-busy="model.domainActivationBusy ? 'true' : 'false'"
            @submit.prevent="actions.createAndActivateDomain">
            <div class="sheet-grabber" aria-hidden="true"
                @pointerdown="dragSheetToClose($event, actions.closeDomainActivation)"></div>
            <div class="modal-head" @pointerdown="dragSheetToClose($event, actions.closeDomainActivation)">
                <div>
                    <h2 id="domain-activation-title">{{ t('domainActivationTitle') }}</h2>
                    <p>{{ model.domainActivationForm.receiveMode === 'cloudflare_email' ? t('cloudflareSubtitle') : t('improvmxSubtitle') }}</p>
                </div>
                <button class="icon-btn" type="button" :aria-label="tCommon('close')" @click="actions.closeDomainActivation">
                    <svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18" /></svg>
                </button>
            </div>
            <div class="modal-body">
                <AppleSegmentedControl v-model="model.domainActivationForm.receiveMode"
                    :options="receiveModeOptions" :aria-label="t('activationTabsLabel')" />
                <div class="form-grid">
                    <label class="form-field full">
                        <span>{{ t('domain') }}</span>
                        <input v-model="model.domainActivationForm.domain" data-autofocus class="field"
                            placeholder="example.com" autocomplete="off" />
                    </label>
                    <label class="form-field">
                        <span>{{ t('displayLabel') }}</span>
                        <input v-model="model.domainActivationForm.displayLabel" class="field" :placeholder="t('optionalPlaceholder')"
                            autocomplete="off" />
                    </label>
                    <label v-if="model.domainActivationForm.receiveMode === 'cloudflare_email'" class="form-field">
                        <span>{{ t('zoneIdLabel') }}</span>
                        <input v-model="model.domainActivationForm.cloudflareZoneId" class="field"
                            :placeholder="t('zoneIdPlaceholder')" autocomplete="off" />
                    </label>
                    <label v-else class="form-field">
                        <span>{{ t('collectorAddress') }}</span>
                        <input v-model="model.domainActivationForm.collectorAddress" class="field"
                            :placeholder="t('collectorPlaceholder')" autocomplete="off" />
                    </label>
                </div>
                <label class="check-row">
                    <input v-model="model.domainActivationForm.allowRandomSubdomain" type="checkbox" />
                    <span>{{ t('allowRandomSubdomain') }}</span>
                </label>
                <div id="domain-activation-description" class="notice modal-notice">
                    <strong>{{ model.domainActivationForm.receiveMode === 'cloudflare_email' ? t('cloudflareScopeTitle') : t('improvmxScopeTitle') }}</strong>
                    <span v-if="model.domainActivationForm.receiveMode === 'cloudflare_email'">
                        {{ t('cloudflareScopeNote') }}
                    </span>
                    <span v-else>
                        {{ t('improvmxScopeNote') }}
                    </span>
                </div>
            </div>
            <div class="modal-actions">
                <button class="btn" type="button" :disabled="model.domainActivationBusy"
                    @click="actions.closeDomainActivation">{{ tCommon('cancel') }}</button>
                <button class="btn primary" type="submit" :disabled="model.domainActivationBusy">
                    {{ model.domainActivationBusy ? t('running') : t('createAndActivate') }}
                </button>
            </div>
        </form>
    </div>

    <div v-if="model.actionModal" ref="actionDialog" class="modal-backdrop is-open" role="dialog" aria-modal="true"
        aria-labelledby="action-modal-title" aria-describedby="action-modal-description" tabindex="-1"
        @click.self="actions.closeActionModal"
        @keydown="handleOverlayKeydown($event, actions.closeActionModal, actionDialog)">
        <form class="modal" data-sheet :aria-busy="model.actionBusy ? 'true' : 'false'"
            @submit.prevent="actions.submitActionModal">
            <div class="sheet-grabber" aria-hidden="true"
                @pointerdown="dragSheetToClose($event, actions.closeActionModal)"></div>
            <div class="modal-head" @pointerdown="dragSheetToClose($event, actions.closeActionModal)">
                <h2 id="action-modal-title">{{ model.modalTitle }}</h2>
                <button class="icon-btn" type="button" :aria-label="tCommon('close')" @click="actions.closeActionModal">
                    <svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18" /></svg>
                </button>
            </div>
            <div class="modal-body">
                <template v-if="model.actionModal === 'credential-result'">
                    <p v-if="model.credentialResult.note" id="action-modal-description" class="modal-copy">
                        {{ model.credentialResult.note }}
                    </p>
                    <dl v-if="model.credentialResult.rows.length" class="credential-rows" data-testid="credential-result">
                        <div v-for="row in model.credentialResult.rows" :key="row.label" class="credential-row">
                            <dt>{{ row.label }}</dt>
                            <dd class="mono">{{ row.value }}</dd>
                            <button class="icon-btn" type="button" :aria-label="t('copyItem', { item: row.label })"
                                :title="t('copyItem', { item: row.label })" @click="actions.copyText(row.value)">
                                <svg viewBox="0 0 24 24" aria-hidden="true">
                                    <rect x="9" y="9" width="11" height="11" rx="2" />
                                    <path d="M5 15V6a2 2 0 0 1 2-2h9" />
                                </svg>
                            </button>
                        </div>
                    </dl>
                </template>
                <template v-else-if="model.actionModal === 'new-address' || model.actionModal === 'quick-create'">
                    <div class="form-grid">
                        <label class="form-field">
                            <span>{{ t('addressName') }}</span>
                            <input v-model="model.addressCreateForm.name" data-testid="address-name" data-autofocus
                                class="field" placeholder="team-inbox" autocomplete="off" required />
                        </label>
                        <label class="form-field">
                            <span>{{ t('domain') }}</span>
                            <select v-model="model.addressCreateForm.domain" data-testid="address-domain" class="select" required>
                                <option v-for="domain in model.addressDomainOptions" :key="domain.id" :value="domain.domain">
                                    {{ domain.domain }}
                                </option>
                            </select>
                        </label>
                    </div>
                    <label v-if="model.openSettings.prefix" class="check-row">
                        <input v-model="model.addressCreateForm.enablePrefix" data-testid="address-prefix" type="checkbox" />
                        <span>{{ t('usePrefix', { prefix: model.openSettings.prefix }) }}</span>
                    </label>
                    <label v-if="model.selectedAddressDomain?.allowRandomSubdomain" class="check-row">
                        <input v-model="model.addressCreateForm.enableRandomSubdomain"
                            data-testid="address-random-subdomain" type="checkbox" />
                        <span>{{ t('randomSubdomainUnderDomain') }}</span>
                    </label>
                    <div v-if="model.addressDomainOptions.length === 0" class="notice warn">
                        <strong>{{ t('noDomainsTitle') }}</strong>
                        <span>{{ t('noDomainsNote') }}</span>
                    </div>
                </template>
                <template v-else-if="model.actionModal === 'share-package'">
                    <div class="form-grid">
                        <label class="form-field full">
                            <span>{{ t('address') }}</span>
                            <input data-testid="share-address" class="field"
                                :value="model.currentAddress?.address || '-'" readonly />
                        </label>
                        <label class="form-field">
                            <span>{{ t('label') }}</span>
                            <input v-model="model.shareCreateForm.label" data-testid="share-label" data-autofocus
                                class="field" :placeholder="t('labelPlaceholder')" autocomplete="off" />
                        </label>
                    </div>
                </template>
                <template v-else-if="model.actionModal === 'new-user'">
                    <div class="form-grid">
                        <label class="form-field full">
                            <span>{{ t('email') }}</span>
                            <input v-model="model.userCreateForm.email" data-testid="user-email" data-autofocus
                                class="field" type="email" placeholder="user@example.com" autocomplete="off" required />
                        </label>
                        <label class="form-field full">
                            <span>{{ t('password') }}</span>
                            <ApplePasswordInput v-model="model.userCreateForm.password" data-testid="user-password"
                                input-class="field" autocomplete="new-password" required />
                        </label>
                        <label class="form-field">
                            <span>{{ t('username') }}</span>
                            <input v-model="model.userCreateForm.username" data-testid="user-username"
                                class="field" :placeholder="t('optionalPlaceholder')" autocomplete="off" />
                        </label>
                        <label class="form-field">
                            <span>{{ t('displayName') }}</span>
                            <input v-model="model.userCreateForm.displayName" data-testid="user-display-name"
                                class="field" :placeholder="t('optionalPlaceholder')" autocomplete="off" />
                        </label>
                    </div>
                </template>
                <template v-else-if="model.actionModal === 'reset-password'">
                    <div class="form-grid">
                        <label class="form-field full">
                            <span>{{ t('user') }}</span>
                            <input class="field" :value="model.currentUser?.user || '-'" readonly />
                        </label>
                        <label class="form-field full">
                            <span>{{ t('newPassword') }}</span>
                            <ApplePasswordInput v-model="model.userResetPasswordForm.password" data-testid="user-new-password" data-autofocus
                                input-class="field" autocomplete="new-password" required />
                        </label>
                    </div>
                </template>
                <template v-else-if="model.actionModal === 'edit-role'">
                    <div class="form-grid">
                        <label class="form-field full">
                            <span>{{ t('user') }}</span>
                            <input class="field" :value="model.currentUser?.user || '-'" readonly />
                        </label>
                        <label class="form-field full">
                            <span>{{ t('role') }}</span>
                            <select v-model="model.userRoleForm.roleText" data-testid="user-role-select" data-autofocus class="select">
                                <option value="">{{ t('noRoleOption') }}</option>
                                <option v-for="roleItem in model.userRolesList" :key="typeof roleItem === 'string' ? roleItem : (roleItem.role_text || roleItem.name || roleItem.id)"
                                    :value="typeof roleItem === 'string' ? roleItem : (roleItem.role_text || roleItem.name || roleItem.role)">
                                    {{ typeof roleItem === 'string' ? roleItem : (roleItem.role_text || roleItem.name || roleItem.role) }}
                                </option>
                            </select>
                        </label>
                    </div>
                </template>
                <template v-else-if="model.actionModal === 'user-addresses'">
                    <div class="user-addresses-wrap">
                        <div class="form-field full">
                            <span>{{ t('user') }}</span>
                            <input class="field" :value="model.currentUser?.user || '-'" readonly />
                        </div>
                        <div class="bound-addresses-section">
                            <h4>{{ t('boundAddresses') }}</h4>
                            <div v-if="model.userBoundAddressesLoading" class="loading-text">{{ t('loadingAddresses') }}</div>
                            <div v-else-if="!model.userBoundAddresses || model.userBoundAddresses.length === 0" class="empty-note">
                                {{ t('noBoundAddresses') }}
                            </div>
                            <ul v-else class="bound-addresses-list">
                                <li v-for="item in model.userBoundAddresses" :key="item.id || item.address || item.name" class="bound-address-item">
                                    <span class="bound-addr-name">{{ item.name || item.address || item.display_label || `ID #${item.id}` }}</span>
                                    <button class="btn small danger" :class="{ 'is-armed': unbindTap.isArmed(item) }" type="button"
                                        :disabled="!!model.actionBusy"
                                        :data-confirm-armed="unbindTap.isArmed(item) ? 'true' : 'false'"
                                        @click.stop="unbindTap.tap(item, () => actions.unbindAddressFromUser(model.currentUser, item))">
                                        {{ unbindTap.isArmed(item) ? t('confirmUnbind') : t('unbind') }}
                                    </button>
                                </li>
                            </ul>
                        </div>
                        <div class="bind-new-address-section">
                            <h4>{{ t('bindNewAddress') }}</h4>
                            <div class="bind-form-row">
                                <input v-model="model.userAddressBindForm.address" data-testid="bind-address-input"
                                    class="field" :placeholder="t('addressNameOrId')" />
                                <button class="btn primary small" type="button" :disabled="!model.userAddressBindForm.address || !!model.actionBusy"
                                    @click.stop="actions.bindAddressToUser(model.currentUser)">
                                    {{ t('bind') }}
                                </button>
                            </div>
                        </div>
                    </div>
                </template>
            </div>
            <div class="modal-actions">
                <template v-if="model.actionModal === 'credential-result'">
                    <button class="btn" type="button" data-autofocus @click="actions.closeActionModal">{{ tCommon('close') }}</button>
                </template>
                <template v-else-if="model.actionModal === 'user-addresses'">
                    <button class="btn primary" data-testid="user-addresses-close" type="button" @click="actions.closeActionModal">{{ tCommon('close') }}</button>
                </template>
                <template v-else>
                    <button class="btn" type="button" :disabled="!!model.actionBusy"
                        @click="actions.closeActionModal">{{ tCommon('cancel') }}</button>
                    <button class="btn primary" data-testid="action-submit" type="submit"
                        :disabled="!!model.actionBusy || (model.actionModal === 'new-address' && model.addressDomainOptions.length === 0)">
                        {{ model.actionBusy ? t('running') : model.modalPrimaryLabel }}
                    </button>
                </template>
            </div>
        </form>
    </div>

    <div v-if="model.confirmDialogState?.open" ref="confirmDialog"
        class="modal-backdrop is-open confirm-backdrop" role="alertdialog" aria-modal="true"
        aria-labelledby="confirm-dialog-question" tabindex="-1"
        data-testid="confirm-dialog-backdrop"
        @click.self="handleConfirmCancel"
        @keydown="handleConfirmKeydown">
        <div class="modal confirm-modal" :class="`tone-${model.confirmDialogState.tone || 'danger'}`"
            :aria-busy="model.actionBusy ? 'true' : 'false'">
            <div class="modal-body">
                <p id="confirm-dialog-question" class="confirm-question">{{ model.confirmDialogState.message }}</p>
            </div>
            <div class="modal-actions">
                <button ref="cancelButton" class="btn" type="button" data-testid="confirm-cancel"
                    :disabled="!!model.actionBusy" @click="handleConfirmCancel">
                    {{ model.confirmDialogState.cancelLabel || tCommon('cancel') }}
                </button>
                <button ref="confirmButton" class="btn confirm-primary" :class="confirmBtnToneClass" type="button"
                    data-testid="confirm-submit" :disabled="!!model.actionBusy" @click="handleConfirmSubmit">
                    {{ model.actionBusy ? t('running') : (model.confirmDialogState.confirmLabel || t('confirm')) }}
                </button>
            </div>
        </div>
    </div>
</template>

import { computed, nextTick, reactive, ref, watch } from 'vue'

import { hashPassword } from '../utils'
import { errorMessage } from '../utils/api-error'
import { useCopyText } from '../utils/clipboard'
import { adminApi } from './admin-api'
import { addressCredentialRows } from './admin-formatters'
import { adminT } from './admin-i18n'
import { downloadMailsZip } from '../utils/download'

const t = adminT('admin.actions')

export const useAdminConsoleActions = ({
    activeView,
    addressRows,
    currentAddress,
    currentUser,
    currentDomain,
    currentMail,
    dbVersionLabel,
    domainRows,
    filteredMailRows,
    live,
    openSettings,
    opsRows,
    refreshAll,
    refreshUsers,
    replaceRouteQuery,
    resetMailListScroll,
    showToast,
    syncMailQueryToRoute,
    ui,
    workerStatusLabel,
}) => {
    const actionBusy = ref('')
    const actionModal = ref('')
    const domainActivationOpen = ref(false)
    const domainActivationBusy = ref(false)
    const domainActivationForm = reactive({
        domain: '',
        displayLabel: '',
        receiveMode: 'cloudflare_email',
        collectorAddress: '',
        cloudflareZoneId: '',
        allowRandomSubdomain: false,
    })
    const addressCreateForm = reactive({
        name: '',
        domain: '',
        enablePrefix: true,
        enableRandomSubdomain: false,
    })
    const shareCreateForm = reactive({
        label: '',
    })
    const userCreateForm = reactive({
        email: '',
        password: '',
        username: '',
        displayName: '',
    })
    const userResetPasswordForm = reactive({
        password: '',
    })
    const userRoleForm = reactive({
        roleText: '',
    })
    const userAddressBindForm = reactive({
        address: '',
        addressId: '',
    })
    const userBoundAddresses = ref([])
    const userBoundAddressesLoading = ref(false)
    const userRolesList = ref([])
    const credentialResult = reactive({
        title: '',
        rows: [],
        note: '',
    })
    const confirmDialogState = reactive({
        open: false,
        tone: 'danger',
        message: '',
        confirmLabel: '',
        cancelLabel: '',
        autofocus: '',
        resolve: null,
    })

    const resolveConfirm = (confirmed = false) => {
        if (!confirmDialogState.open) return
        const resolve = confirmDialogState.resolve
        confirmDialogState.open = false
        confirmDialogState.resolve = null
        if (typeof resolve === 'function') {
            resolve(Boolean(confirmed))
        }
    }

    const requestConfirm = (options = {}) => {
        if (confirmDialogState.open && typeof confirmDialogState.resolve === 'function') {
            confirmDialogState.resolve(false)
        }
        return new Promise((resolve) => {
            confirmDialogState.tone = options.tone || 'danger'
            confirmDialogState.message = options.message || ''
            confirmDialogState.confirmLabel = options.confirmLabel || ''
            confirmDialogState.cancelLabel = options.cancelLabel || ''
            confirmDialogState.autofocus = options.autofocus || ''
            confirmDialogState.resolve = resolve
            confirmDialogState.open = true
        })
    }
    const addressDomainOptions = computed(() => domainRows.value.filter((row) => row.isEnabled))
    const selectedAddressDomain = computed(() => (
        addressDomainOptions.value.find((row) => row.domain === addressCreateForm.domain)
    ))

    watch(() => addressCreateForm.domain, () => {
        if (!selectedAddressDomain.value?.allowRandomSubdomain) {
            addressCreateForm.enableRandomSubdomain = false
        }
    })

    const showError = (text) => showToast(text, 'error')
    const showSuccess = (text) => showToast(text, 'success')
    const showWarning = (text) => showToast(text, 'warning')

    const clearCredentialResult = () => {
        credentialResult.title = ''
        credentialResult.rows = []
        credentialResult.note = ''
    }

    const openActionModal = (type) => {
        clearCredentialResult()
        if (type === 'new-address' || type === 'quick-create') {
            addressCreateForm.name = ''
            addressCreateForm.domain = currentDomain.value?.isEnabled
                ? currentDomain.value.domain
                : addressDomainOptions.value[0]?.domain || ''
            addressCreateForm.enablePrefix = !!openSettings.value.prefix
            addressCreateForm.enableRandomSubdomain = false
        }
        if (type === 'share-package') {
            shareCreateForm.label = ''
        }
        if (type === 'new-user') {
            userCreateForm.email = ''
            userCreateForm.password = ''
            userCreateForm.username = ''
            userCreateForm.displayName = ''
        }
        if (type === 'reset-password') {
            userResetPasswordForm.password = ''
        }
        if (type === 'edit-role') {
            userRoleForm.roleText = currentUser?.value?.roleText || ''
            void loadAvailableRoles()
        }
        if (type === 'user-addresses') {
            userAddressBindForm.address = ''
            userAddressBindForm.addressId = ''
            if (currentUser?.value?.sourceId) {
                void loadUserBoundAddresses(currentUser.value.sourceId)
            }
        }
        actionModal.value = type
    }

    const closeActionModal = () => {
        actionModal.value = ''
        userCreateForm.password = ''
        userResetPasswordForm.password = ''
        clearCredentialResult()
    }

    const openSharePackage = (row = currentAddress.value) => {
        if (row?.id) ui.selected.identity = row.id
        openActionModal('share-package')
    }

    const copyText = useCopyText()

    const deleteMailRows = async (rows, scopeLabel = t('scopeSelectedMails')) => {
        const targets = rows
            .filter((row) => row?.sourceId)
            .map((row) => ({
                id: row.sourceId,
                label: row.subject || row.to || `Mail #${row.sourceId}`,
            }))
        if (targets.length === 0) {
            showWarning(t('noProductionMailsToDelete'))
            return
        }
        const previousSelected = ui.selected.flow
        await runProductionAction('mail-delete', {
            tone: 'danger',
            confirmLabel: t('verbDelete'),
            message: t('confirmDeleteMails', { count: targets.length, scope: scopeLabel }),
        }, async () => {
            try {
                for (const target of targets) {
                    const result = await adminApi.deleteMail(target.id)
                    if (result?.success === false) throw new Error(t('deleteMailFailed', { label: target.label }))
                }
            } finally {
                // Some may be gone even when a later one failed.
                await refreshAll()
            }
            showSuccess(t('deletedMails', { count: targets.length }))
            const remaining = filteredMailRows.value
            if (remaining.some((row) => row.id === previousSelected)) {
                ui.selected.flow = previousSelected
            } else if (remaining.length > 0) {
                ui.selected.flow = remaining[0].id
            } else {
                ui.selected.flow = ''
                ui.flowMode = 'list'
            }
            syncMailQueryToRoute({ mailId: ui.selected.flow || undefined })
        })
    }

    const deleteCurrentMail = async () => {
        if (!currentMail.value) {
            showWarning(t('selectMailFirst'))
            return
        }
        await deleteMailRows([currentMail.value], t('scopeCurrentMail'))
    }

    const deleteFilteredMails = async () => {
        await deleteMailRows(filteredMailRows.value, t('scopeFilteredMails'))
    }

    const batchSetMailReadState = async (rows, read = true) => {
        const targets = rows.filter((row) => row?.sourceId)
        if (targets.length === 0) {
            showWarning(t('noMailsSelected'))
            return
        }
        let updated = 0
        await runProductionAction(read ? 'batch-mark-read' : 'batch-mark-unread', null, async () => {
            for (const target of targets) {
                const result = await adminApi.setMailReadState(target.sourceId, read)
                if (result?.success === false) {
                    throw new Error(result?.error || t('markReadPartialFailed', { count: updated }))
                }
                const liveRow = live.mails.find((m) => String(m.id) === String(target.sourceId))
                if (liveRow) {
                    const priorUnread = liveRow.unread === true || liveRow.is_read === false || liveRow.read_at === null
                    liveRow.is_read = read
                    liveRow.unread = !read
                    liveRow.read_at = read ? (result?.read_at || new Date().toISOString()) : null

                    if (read && priorUnread) {
                        if (Number.isFinite(Number(live.mailUnreadCount))) {
                            live.mailUnreadCount = Math.max(0, Number(live.mailUnreadCount) - 1)
                        }
                    } else if (!read && !priorUnread) {
                        if (Number.isFinite(Number(live.mailUnreadCount))) {
                            live.mailUnreadCount = Number(live.mailUnreadCount) + 1
                        }
                    }
                }
                updated += 1
            }
            showSuccess(read ? t('markedMailsRead', { count: updated }) : t('markedMailsUnread', { count: updated }))
        })
    }

    const exportMailRows = async (rows) => {
        const targets = rows.filter((row) => row?.sourceId)
        if (targets.length === 0) {
            showWarning(t('noMailsToExport'))
            return
        }
        await runProductionAction('mail-export', null, async () => {
            const mails = []
            for (const target of targets) {
                const detail = target.raw ? target : await adminApi.getMail(target.sourceId)
                mails.push({ id: target.sourceId, raw: detail.raw })
            }
            await downloadMailsZip(mails, 'admin-mails')
        })
    }

    // Every admin write runs through here: the confirm (if any), one check that no
    // other write is still running, then the task, with its error shown as a toast.
    const runProductionAction = async (key, confirmOptions, task) => {
        if (confirmOptions && !(await requestConfirm(confirmOptions))) return
        if (actionBusy.value) {
            showWarning(t('busy'))
            return
        }
        actionBusy.value = key
        try {
            await task()
        } catch (error) {
            showError(resolveErrorMessage(error))
        } finally {
            actionBusy.value = ''
        }
    }

    const showCredentialResult = (title, rows, note) => {
        credentialResult.title = title
        credentialResult.rows = rows
        credentialResult.note = note
        actionModal.value = 'credential-result'
    }

    const createAddressIdentity = async () => {
        const name = addressCreateForm.name.trim()
        const domain = addressCreateForm.domain.trim().toLowerCase()
        if (!name || !domain) {
            showWarning(t('addressNameAndDomainRequired'))
            return
        }
        await runProductionAction('address-create', null, async () => {
            const result = await adminApi.createAddress({
                name,
                domain,
                enablePrefix: addressCreateForm.enablePrefix,
                enableRandomSubdomain: addressCreateForm.enableRandomSubdomain,
            })
            await refreshAll()
            const address = result?.address || `${name}@${domain}`
            const credential = formatAddressCredential(address, result?.jwt, result?.password, window.location.origin)
            showCredentialResult(
                t('addressCreatedTitle', { address }),
                addressCredentialRows(address, result?.jwt, result?.password, window.location.origin),
                result?.jwt || result?.password ? '' : t('addressCreatedNoCredential'),
            )
            showSuccess(t('addressCreated'))
        })
    }

    const createSharePackage = async () => {
        const row = currentAddress.value
        if (!row?.sourceId) {
            showWarning(t('selectProductionAddressFirst'))
            return
        }
        await runProductionAction('share-create', null, async () => {
            const result = await adminApi.createShareToken(row.sourceId, {
                label: shareCreateForm.label.trim(),
            })
            await refreshAll()
            const shareUrl = result?.token ? `${window.location.origin}/i/${encodeURIComponent(result.token)}` : ''
            showCredentialResult(
                t('sharePackageCreatedTitle', { address: row.address }),
                shareUrl ? [{ label: t('shareLink'), value: shareUrl }] : [],
                shareUrl ? '' : t('sharePackageCreatedNoToken'),
            )
            showSuccess(t('sharePackageCreated'))
        })
    }

    const deleteCurrentAddress = async () => {
        const row = currentAddress.value
        if (!row?.sourceId) {
            showWarning(t('addressNotProductionDelete'))
            return
        }
        await runProductionAction(
            'address-delete',
            {
                tone: 'danger',
                confirmLabel: t('verbDelete'),
                message: t('confirmDeleteAddress', { address: row.address, mailCount: row.mails, sentCount: row.sent }),
            },
            async () => {
                const result = await adminApi.deleteAddress(row.sourceId, {
                    credentialVersion: row.credentialVersion,
                    mailCount: row.mails,
                    sentCount: row.sent,
                    shareCount: row.packages,
                })
                if (result?.success === false) throw new Error(t('deleteAddressFailed'))
                await refreshAll()
                ui.selected.identity = addressRows.value[0]?.id || ''
                showSuccess(t('addressDeleted', { address: row.address }))
            },
        )
    }

    const disableCurrentDomain = async () => {
        const row = currentDomain.value
        if (!row?.sourceId) {
            showWarning(t('domainNotManagedDisable'))
            return
        }
        let impact = null
        await runProductionAction('domain-impact', null, async () => {
            impact = (await adminApi.getDomainImpact(row.sourceId)) || {}
        })
        if (!impact) return
        await runProductionAction('domain-disable', {
            tone: 'danger',
            confirmLabel: t('verbDisable'),
            message: t('confirmDisableDomain', {
                domain: row.domain,
                addressCount: impact.address_count ?? 0,
                mailCount: impact.mail_count ?? 0,
            }),
        }, async () => {
            const result = await adminApi.disableDomain(row.sourceId, {
                configVersion: row.configVersion,
            })
            if (result?.success === false) throw new Error(t('disableDomainFailed'))
            await refreshAll()
            showSuccess(t('domainDisabled', { domain: row.domain }))
        })
    }

    const showCurrentCredential = async () => {
        const row = currentAddress.value
        if (!row?.sourceId) {
            showWarning(t('addressNotProductionShowCredential'))
            return
        }
        await runProductionAction(
            'credential-show',
            null,
            async () => {
                const result = await adminApi.showAddressCredential(row.sourceId, row.credentialVersion)
                showCredentialResult(
                    t('credentialTitle', { address: row.address }),
                    addressCredentialRows(row.address, result?.jwt, '', window.location.origin),
                    '',
                )
            },
        )
    }

    const rotateCurrentCredential = async () => {
        const row = currentAddress.value
        if (!row?.sourceId) {
            showWarning(t('addressNotProductionRotate'))
            return
        }
        await runProductionAction(
            'rotate',
            {
                tone: 'warning',
                confirmLabel: t('verbRotate'),
                message: t('confirmRotateCredential', { address: row.address }),
            },
            async () => {
                const result = await adminApi.rotateAddressCredential(row.sourceId, row.credentialVersion)
                await refreshAll()
                if (result?.jwt) {
                    showCredentialResult(
                        t('credentialRotatedTitle', { address: row.address }),
                        addressCredentialRows(result?.address || row.address, result.jwt, '', window.location.origin),
                        '',
                    )
                } else {
                    showSuccess(t('credentialRotated', { address: row.address }))
                }
            }
        )
    }

    const revokeCurrentShareTokens = async () => {
        const row = currentAddress.value
        if (!row?.sourceId) {
            showWarning(t('addressNotProductionRevoke'))
            return
        }
        await runProductionAction(
            'revoke',
            {
                tone: 'warning',
                confirmLabel: t('verbRevoke'),
                message: t('confirmRevokeSharePackages', { address: row.address }),
            },
            async () => {
                const result = await adminApi.revokeShareTokens(row.sourceId)
                if (result?.success === false) throw new Error(t('revokeSharePackagesFailed'))
                await refreshAll()
                showSuccess(t('sharePackagesRevoked', { address: row.address }))
            }
        )
    }

    const clearCurrentAddressInbox = async () => {
        const row = currentAddress.value
        if (!row?.sourceId) {
            showWarning(t('addressNotProductionClearInbox'))
            return
        }
        await runProductionAction(
            'clear-inbox',
            {
                tone: 'danger',
                confirmLabel: t('verbClear'),
                message: t('confirmClearInbox', { address: row.address, count: row.mails }),
            },
            async () => {
                const result = await adminApi.clearAddressInbox(row.sourceId, row.mails)
                if (result?.success === false) throw new Error(t('clearInboxFailed'))
                await refreshAll()
                showSuccess(t('inboxCleared', { address: row.address }))
            }
        )
    }

    const checkCurrentDomainRoute = async () => {
        const row = currentDomain.value
        if (!row?.sourceId) {
            showWarning(t('domainFromPublicSettingsCheck'))
            return
        }
        await runProductionAction('verify', null, async () => {
            if (String(row.mode || '').includes('Cloudflare')) {
                const result = await adminApi.checkCloudflareDomain(row.sourceId)
                const ruleCount = Array.isArray(result?.rules) ? result.rules.length : 0
                showSuccess(t('cloudflareRouteCheckDone', { count: ruleCount }))
            } else {
                const result = await adminApi.getDomainImpact(row.sourceId)
                showSuccess(t('domainImpactCheckDone', { addressCount: result?.address_count ?? 0, mailCount: result?.mail_count ?? 0 }))
            }
            await refreshAll()
        })
    }

    const checkCurrentDomainImpact = async () => {
        const row = currentDomain.value
        if (!row?.sourceId) {
            showWarning(t('domainFromPublicSettingsImpact'))
            return
        }
        await runProductionAction('domain-impact', null, async () => {
            const result = await adminApi.getDomainImpact(row.sourceId)
            showSuccess(t('disableImpact', { addressCount: result?.address_count ?? 0, mailCount: result?.mail_count ?? 0 }))
        })
    }

    const resetDomainActivationForm = (mode = 'cloudflare_email') => {
        Object.assign(domainActivationForm, {
            domain: '',
            displayLabel: '',
            receiveMode: mode,
            collectorAddress: '',
            cloudflareZoneId: '',
            allowRandomSubdomain: false,
        })
    }

    const openDomainActivation = (mode = 'cloudflare_email') => {
        resetDomainActivationForm(mode)
        domainActivationOpen.value = true
    }

    const findLiveDomain = (id) => live.domains.find((row) => String(row.id) === String(id))

    const refreshAndFindDomain = async (id) => {
        await refreshAll()
        return findLiveDomain(id)
    }

    const startDomainVerification = async (domainRow, silent = false) => {
        if (!domainRow?.sourceId && !domainRow?.id) throw new Error(t('domainNotManaged'))
        const id = domainRow.sourceId || domainRow.id
        const configVersion = domainRow.configVersion || domainRow.config_version
        const result = await adminApi.startDomainVerification(id, configVersion)
        await refreshAll()
        if (!silent) {
            const target = result?.verification_address || t('verificationAddressFallback')
            showSuccess(t('verificationStarted', { target }))
        }
        return result
    }

    const checkDomainVerification = async (domainRow) => {
        if (!domainRow?.sourceId) {
            showWarning(t('domainNotManagedVerifyCheck'))
            return
        }
        await runProductionAction(
            'domain-verify-check',
            null,
            async () => {
                const result = await adminApi.checkDomainVerification(domainRow.sourceId, domainRow.configVersion)
                await refreshAll()
                if (result?.success === false) {
                    showWarning(t('verificationMailNotReceived', { address: result?.verification_address || domainRow.verificationAddress || domainRow.domain }))
                } else {
                    showSuccess(t('domainVerified', { domain: domainRow.domain }))
                }
            }
        )
    }

    const performCloudflareSetup = async (domainRow) => {
        const check = await adminApi.checkCloudflareDomain(domainRow.sourceId)
        if (!check?.automatic_setup_supported) {
            throw new Error(t('notCloudflareZoneRoot'))
        }
        let replaceCatchAll = false
        if (check?.setup_preview?.catch_all_conflict) {
            const previousBusy = actionBusy.value
            actionBusy.value = ''
            try {
                replaceCatchAll = await requestConfirm({
                    tone: 'warning',
                    confirmLabel: t('verbReplace'),
                    message: t('confirmReplaceCatchAll', { domain: domainRow.domain }),
                })
            } finally {
                actionBusy.value = previousBusy
            }
            if (!replaceCatchAll) return null
        }
        await adminApi.setupCloudflareDomain(domainRow.sourceId, {
            configVersion: domainRow.configVersion,
            confirmReplaceCatchAll: replaceCatchAll,
        })
        const updated = await refreshAndFindDomain(domainRow.sourceId)
        return updated ? await startDomainVerification({
            id: updated.id,
            config_version: updated.config_version,
        }, true) : null
    }

    const setupCloudflareDomain = async (domainRow) => {
        if (!domainRow?.sourceId) {
            showWarning(t('domainNotManagedCloudflareSetup'))
            return
        }
        if (domainRow.receiveMode && domainRow.receiveMode !== 'cloudflare_email') {
            showWarning(t('domainNotCloudflareMode'))
            return
        }
        await runProductionAction(
            'cloudflare-setup',
            {
                tone: 'warning',
                confirmLabel: t('verbSetup'),
                message: t('confirmCloudflareSetup', { domain: domainRow.domain }),
            },
            async () => {
                const verification = await performCloudflareSetup(domainRow)
                if (verification) {
                    showSuccess(verification?.verification_address
                        ? t('cloudflareConfiguredSendTest', { target: verification.verification_address })
                        : t('cloudflareConfiguredStartVerification'))
                }
            }
        )
    }

    const createAndActivateDomain = async () => {
        if (domainActivationBusy.value) return
        const domain = domainActivationForm.domain.trim().toLowerCase()
        if (!domain) {
            showWarning(t('domainRequired'))
            return
        }
        const mode = domainActivationForm.receiveMode
        domainActivationBusy.value = true
        await runProductionAction(mode === 'cloudflare_email' ? 'cloudflare-create' : 'improvmx-create', null, async () => {
            const created = await adminApi.createDomain({
                domain,
                displayLabel: domainActivationForm.displayLabel,
                receiveMode: mode,
                collectorAddress: domainActivationForm.collectorAddress,
                cloudflareZoneId: domainActivationForm.cloudflareZoneId,
                allowRandomSubdomain: domainActivationForm.allowRandomSubdomain,
            })
            const row = await refreshAndFindDomain(created?.id)
            if (!row) throw new Error(t('domainCreatedNotFound'))
            const rowRef = {
                sourceId: row.id,
                domain: row.domain,
                receiveMode: row.receive_mode,
                configVersion: row.config_version,
            }
            if (mode === 'cloudflare_email') {
                const verification = await performCloudflareSetup(rowRef)
                showSuccess(verification?.verification_address
                    ? t('cloudflareConfiguredSendTest', { target: verification.verification_address })
                    : t('cloudflareConfiguredStartVerification'))
            } else if (mode === 'improvmx_forward') {
                const verification = await startDomainVerification({
                    id: row.id,
                    config_version: row.config_version,
                }, true)
                showSuccess(t('improvmxCollectorReady', { address: verification?.collector_address || row.collector_address || t('refreshToView') }))
            }
            domainActivationOpen.value = false
        })
        domainActivationBusy.value = false
    }

    const runHealthCheck = async () => {
        await runProductionAction('health-check', null, async () => {
            await refreshAll()
            const apiState = workerStatusLabel.value
            const dbState = opsRows.value[1]?.status || dbVersionLabel.value
            showSuccess(t('healthCheckDone', { worker: apiState, database: dbState }))
        })
    }

    const handleAction = async (type) => {
        if (type === 'refresh') {
            await refreshAll()
            showSuccess(t('syncDone'))
            return
        }
        if (type === 'reset-filters') {
            ui.query = ''
            ui.domain = 'all'
            ui.address = 'all'
            ui.status = 'all'
            ui.flowMode = 'list'
            resetMailListScroll()
            replaceRouteQuery({
                q: undefined,
                domain: undefined,
                address: undefined,
                status: undefined,
                mode: undefined,
            }, ['item'])
            showSuccess(t('filtersCleared'))
            return
        }
        if (type === 'delete' && activeView.value === 'flow') {
            await deleteFilteredMails()
            return
        }
        if (type === 'delete-current') {
            await deleteCurrentMail()
            return
        }
        if (type === 'delete-address') {
            await deleteCurrentAddress()
            return
        }
        if (type === 'clear-inbox') {
            await clearCurrentAddressInbox()
            return
        }
        if (type === 'rotate') {
            await rotateCurrentCredential()
            return
        }
        if (type === 'show-credential') {
            await showCurrentCredential()
            return
        }
        if (type === 'revoke') {
            await revokeCurrentShareTokens()
            return
        }
        if (type === 'verify') {
            await checkCurrentDomainRoute()
            return
        }
        if (type === 'domain-impact') {
            await checkCurrentDomainImpact()
            return
        }
        if (type === 'domain-disable') {
            await disableCurrentDomain()
            return
        }
        if (type === 'health-check') {
            await runHealthCheck()
            return
        }
        if (type === 'new-user') {
            openActionModal('new-user')
            return
        }
        if (type === 'delete-user') {
            await deleteUserAction(currentUser?.value)
            return
        }
        if (type === 'reset-password') {
            openActionModal('reset-password')
            return
        }
        if (type === 'edit-role') {
            openActionModal('edit-role')
            return
        }
        if (type === 'user-addresses') {
            openActionModal('user-addresses')
            return
        }
        if (type === 'new-domain') {
            openDomainActivation('cloudflare_email')
            return
        }
        if (type === 'cloudflare-setup') {
            await setupCloudflareDomain(currentDomain.value)
            return
        }
        if (type === 'verify-start') {
            await runProductionAction(
                'domain-verify-start',
                {
                    tone: 'warning',
                    confirmLabel: t('verbRegenerate'),
                    message: t('confirmRegenerateVerification', { domain: currentDomain.value?.domain || t('currentDomainFallback') }),
                },
                async () => startDomainVerification(currentDomain.value)
            )
            return
        }
        if (type === 'verify-check') {
            await checkDomainVerification(currentDomain.value)
            return
        }
        showWarning(t('unsupportedAction'))
    }

    const resolveErrorMessage = (error) => {
        const code = String(error?.data?.error || error?.message || '')
        if (code.includes('admin_current_actor_protected')) {
            return t('actorProtectedConflict')
        }
        if (code.includes('admin_last_role_holder_protected')) {
            return t('lastAdminProtectedConflict')
        }
        return errorMessage(error)
    }

    const createUserAction = async () => {
        const email = userCreateForm.email.trim()
        const rawPassword = userCreateForm.password
        const username = userCreateForm.username.trim()
        const displayName = userCreateForm.displayName.trim()
        if (!email) {
            showWarning(t('emailRequired'))
            return
        }
        if (!rawPassword) {
            showWarning(t('passwordRequired'))
            return
        }
        await runProductionAction('user-create', null, async () => {
            const passwordHash = await hashPassword(rawPassword)
            await adminApi.createUser({ email, passwordHash, username, displayName })
            userCreateForm.password = ''
            userCreateForm.email = ''
            userCreateForm.username = ''
            userCreateForm.displayName = ''
            closeActionModal()
            showSuccess(t('userCreated', { user: email }))
            if (refreshUsers) await refreshUsers()
            else await refreshAll()
        })
        userCreateForm.password = ''
    }

    const resetUserPasswordAction = async () => {
        const targetUser = currentUser?.value
        if (!targetUser?.sourceId) {
            showWarning(t('selectUserFirst'))
            return
        }
        const rawPassword = userResetPasswordForm.password
        if (!rawPassword) {
            showWarning(t('passwordRequired'))
            return
        }
        await runProductionAction('user-reset-password', null, async () => {
            const passwordHash = await hashPassword(rawPassword)
            await adminApi.resetUserPassword(targetUser.sourceId, passwordHash)
            userResetPasswordForm.password = ''
            closeActionModal()
            showSuccess(t('userPasswordReset', { user: targetUser.user }))
            if (refreshUsers) await refreshUsers()
            else await refreshAll()
        })
        userResetPasswordForm.password = ''
    }

    const updateUserRoleAction = async () => {
        const targetUser = currentUser?.value
        if (!targetUser?.sourceId) {
            showWarning(t('selectUserFirst'))
            return
        }
        await runProductionAction('user-update-role', null, async () => {
            await adminApi.setUserRole(targetUser.sourceId, userRoleForm.roleText)
            closeActionModal()
            showSuccess(t('userRoleUpdated', { user: targetUser.user }))
            if (refreshUsers) await refreshUsers()
            else await refreshAll()
        })
    }

    const deleteUserAction = async (user = currentUser?.value) => {
        if (!user?.sourceId) {
            showWarning(t('selectUserFirst'))
            return
        }
        await runProductionAction('user-delete', {
            tone: 'danger',
            confirmLabel: t('verbDelete'),
            message: t('confirmDeleteUser', { user: user.user }),
        }, async () => {
            await adminApi.deleteUser(user.sourceId)
            if (ui.selected.users === user.id) {
                ui.selected.users = ''
            }
            showSuccess(t('userDeleted', { user: user.user }))
            if (refreshUsers) await refreshUsers()
            else await refreshAll()
        })
    }

    const loadUserBoundAddresses = async (userId) => {
        if (!userId) {
            userBoundAddresses.value = []
            return
        }
        userBoundAddressesLoading.value = true
        try {
            const res = await adminApi.listUserBoundAddresses(userId)
            userBoundAddresses.value = Array.isArray(res?.results) ? res.results : (Array.isArray(res) ? res : [])
        } catch (error) {
            userBoundAddresses.value = []
        } finally {
            userBoundAddressesLoading.value = false
        }
    }

    const loadAvailableRoles = async () => {
        try {
            const res = await adminApi.listUserRoles()
            const roles = Array.isArray(res?.results) ? res.results : (Array.isArray(res) ? res : [])
            if (roles.length > 0) {
                userRolesList.value = roles
            } else if (Array.isArray(openSettings.value?.userRoles)) {
                userRolesList.value = openSettings.value.userRoles
            }
        } catch (error) {
            if (Array.isArray(openSettings.value?.userRoles)) {
                userRolesList.value = openSettings.value.userRoles
            }
        }
    }

    const bindAddressToUser = async (user = currentUser?.value) => {
        if (!user?.sourceId) {
            showWarning(t('selectUserFirst'))
            return
        }
        const address = userAddressBindForm.address.trim()
        const addressId = userAddressBindForm.addressId ? Number(userAddressBindForm.addressId) : undefined
        if (!address && !addressId) {
            showWarning(t('addressRequired'))
            return
        }
        await runProductionAction('user-bind-address', null, async () => {
            await adminApi.bindUserAddress({ userId: user.sourceId, addressId, address: address || undefined })
            userAddressBindForm.address = ''
            userAddressBindForm.addressId = ''
            showSuccess(t('addressBound', { user: user.user }))
            await loadUserBoundAddresses(user.sourceId)
            if (refreshUsers) await refreshUsers()
            else await refreshAll()
        })
    }

    const unbindAddressFromUser = async (user = currentUser?.value, addressItem) => {
        if (!user?.sourceId || !addressItem) return
        await runProductionAction('user-unbind-address', null, async () => {
            await adminApi.unbindUserAddress({
                userId: user.sourceId,
                addressId: addressItem.id || undefined,
                address: addressItem.name || addressItem.address || undefined,
            })
            showSuccess(t('addressUnbound', { user: user.user }))
            await loadUserBoundAddresses(user.sourceId)
            if (refreshUsers) await refreshUsers()
            else await refreshAll()
        })
    }

    const handleAddressRowAction = async (row, type) => {
        if (!row) return
        ui.selected.identity = row.id
        await nextTick()
        await handleAction(type)
    }

    const handleDomainRowAction = async (row, type) => {
        if (!row) return
        ui.selected.routing = row.id
        await nextTick()
        await handleAction(type)
    }

    const handleUserRowAction = async (row, type) => {
        if (!row) return
        ui.selected.users = row.id
        await nextTick()
        await handleAction(type)
    }

    return {
        actionBusy,
        actionModal,
        confirmDialogState,
        requestConfirm,
        resolveConfirm,
        addressCreateForm,
        addressDomainOptions,
        selectedAddressDomain,
        shareCreateForm,
        userCreateForm,
        userResetPasswordForm,
        userRoleForm,
        userAddressBindForm,
        userBoundAddresses,
        userBoundAddressesLoading,
        userRolesList,
        credentialResult,
        domainActivationOpen,
        domainActivationBusy,
        domainActivationForm,
        openActionModal,
        closeActionModal,
        openSharePackage,
        copyText,
        deleteCurrentMail,
        createAddressIdentity,
        createSharePackage,
        createAndActivateDomain,
        createUserAction,
        resetUserPasswordAction,
        updateUserRoleAction,
        deleteUserAction,
        bindAddressToUser,
        unbindAddressFromUser,
        loadUserBoundAddresses,
        batchSetMailReadState,
        deleteMailRows,
        exportMailRows,
        handleAction,
        handleAddressRowAction,
        handleDomainRowAction,
        handleUserRowAction,
    }
}

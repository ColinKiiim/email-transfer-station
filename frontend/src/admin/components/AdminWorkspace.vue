<script setup>
import { ref } from 'vue'

import AdminMailWorkspace from './AdminMailWorkspace.vue'
import AdminResourceWorkspace from './AdminResourceWorkspace.vue'
import AdminViewFeedback from './AdminViewFeedback.vue'
import AdminAuthenticators from './AdminAuthenticators.vue'

defineProps({
    model: { type: Object, required: true },
    actions: { type: Object, required: true },
})

const mailWorkspace = ref(null)

defineExpose({
    scrollMailToTop: () => mailWorkspace.value?.scrollToTop?.(),
})
</script>

<template>
    <section class="view" :aria-busy="model.ui.syncing ? 'true' : 'false'" aria-live="polite">
        <AdminViewFeedback :syncing="model.ui.syncing" :errors="model.pageLoadErrors"
            :show-errors="model.showAdminPage" @retry="actions.handleAction('refresh')" />

        <AdminMailWorkspace v-if="model.activeView === 'flow'" ref="mailWorkspace"
            :model="model" :actions="actions" />
        <AdminAuthenticators v-else-if="model.activeView === 'authenticators'"
            :request-confirm="actions.requestConfirm" :copy-text="actions.copyText" />
        <AdminResourceWorkspace v-else :model="model" :actions="actions" />
    </section>
</template>

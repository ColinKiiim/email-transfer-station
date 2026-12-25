<script setup>
/*
 * The one application frame shared by every signed-in surface: the home page,
 * the admin console and the shared-inbox link.
 *
 * Layout (HIG sidebar + toolbar pattern):
 * - a top bar with the sidebar toggle and brand on the leading side, an
 *   optional search field, and window-level actions on the trailing side;
 * - a sidebar with at most two levels (group title → item) that collapses to
 *   an icon rail (resting the pointer on it floats the whole sidebar out) and
 *   becomes a drawer on narrow screens, or with titleMenu a menu that drops
 *   from the page title;
 * - on narrow screens the top bar names the open page, and the links to the
 *   other areas and sign-out move to the end of the drawer;
 * - one workspace card that owns the page content.
 */
import { computed, onBeforeUnmount, onMounted, ref, useSlots, watch } from 'vue'

import { useScopedI18n } from '@/i18n/app'
import { useConfirmTap } from '@/utils/confirm-dialog'

import MiddleEllipsis from './MiddleEllipsis.vue'
import ProductBrand from './ProductBrand.vue'
import ProductSurfaceLinks from './ProductSurfaceLinks.vue'
import '../styles/app-shell.css'

const props = defineProps({
    // [{ id, label?, items: [{ id, label, icon: shapes|paths, badge?, badgeLabel?, dot?, quiet? }] }]
    navGroups: { type: Array, default: () => [] },
    activeId: { type: String, default: '' },
    collapsed: { type: Boolean, default: false },
    brandTitle: { type: String, default: '' },
    brandContext: { type: String, default: '' },
    navLabel: { type: String, default: 'Navigation' },
    toggleLabel: { type: String, default: 'Toggle sidebar' },
    // Narrow screens: the page title opens the navigation as a menu instead of a drawer.
    titleMenu: { type: Boolean, default: false },
    // A page outside the navigation: its name, with a way back instead of the menu.
    subpageTitle: { type: String, default: '' },
    // The area this page belongs to; the links lead to the others. The home page links from its account menu.
    surface: { type: String, default: '' },
    canSignOut: { type: Boolean, default: false },
})

const emit = defineEmits(['select', 'toggle-sidebar', 'sign-out', 'back'])

const { t: tc } = useScopedI18n('utils.confirm')
const { t: tReader } = useScopedI18n('components.MobileReaderPage')
const logoutTap = useConfirmTap()
const signOutLabel = computed(() => (logoutTap.isArmed('logout') ? tc('confirmLogout') : tc('signOut')))

const slots = useSlots()
const hasSearch = computed(() => !!slots.search)
const hasNav = computed(() => props.navGroups.some((group) => group.items?.length))
const drawerOpen = ref(false)
const narrow = ref(false)
let mediaQuery = null

const syncNarrow = () => {
    narrow.value = !!mediaQuery?.matches
    if (!narrow.value) drawerOpen.value = false
}

onMounted(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return
    mediaQuery = window.matchMedia('(max-width: 900px)')
    syncNarrow()
    mediaQuery.addEventListener?.('change', syncNarrow)
})

onBeforeUnmount(() => {
    mediaQuery?.removeEventListener?.('change', syncNarrow)
})

// The drawer is a modal layer on narrow screens; Escape closes it.
const onKeydown = (event) => {
    if (event.key === 'Escape' && drawerOpen.value) drawerOpen.value = false
}
watch(drawerOpen, (open) => {
    if (typeof window === 'undefined') return
    if (open) window.addEventListener('keydown', onKeydown)
    else window.removeEventListener('keydown', onKeydown)
})
onBeforeUnmount(() => window.removeEventListener?.('keydown', onKeydown))

// The collapsed rail floats out in full while the pointer rests on it or the
// keyboard is inside; the page underneath does not move.
const sidebar = ref(null)
const peek = ref(false)
let peekTimer = null
const onSidebarEnter = (event) => {
    if (isCollapsed.value && event.pointerType === 'mouse') peekTimer = setTimeout(() => { peek.value = true }, 200)
}
const onSidebarLeave = () => {
    clearTimeout(peekTimer)
    if (!sidebar.value?.querySelector(':focus-visible')) peek.value = false
}
const onSidebarFocus = (event) => {
    if (isCollapsed.value && event.target.matches(':focus-visible')) peek.value = true
}
const onSidebarBlur = (event) => {
    if (!sidebar.value?.contains(event.relatedTarget) && !sidebar.value?.matches(':hover')) peek.value = false
}
onBeforeUnmount(() => clearTimeout(peekTimer))

const toggle = () => {
    peek.value = false
    if (narrow.value) {
        drawerOpen.value = !drawerOpen.value
        return
    }
    emit('toggle-sidebar')
}

const select = (id) => {
    drawerOpen.value = false
    emit('select', id)
}

// Icons come either as admin icon shapes ({ tag, attrs }) or as plain SVG path strings.
const shapesFor = (icon) => (icon || []).map((shape) => (
    typeof shape === 'string' ? { tag: 'path', attrs: { d: shape } } : shape
))

const isCollapsed = computed(() => props.collapsed && !narrow.value)
const pageTitle = computed(() => props.subpageTitle || props.navGroups.flatMap((group) => group.items).find((item) => item.id === props.activeId)?.label)
</script>

<template>
    <div class="ets-shell" :class="{
        'has-nav': hasNav,
        'has-search': hasSearch,
        'has-title-menu': titleMenu,
        'is-sidebar-collapsed': isCollapsed,
        'is-rail': isCollapsed && !peek,
        'is-drawer-open': drawerOpen,
    }">
        <div class="shell-chrome">
            <div class="shell-brand">
                <button v-if="narrow && subpageTitle" class="shell-sidebar-toggle" type="button"
                    :aria-label="tReader('back')" @click="emit('back')">
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6" /></svg>
                </button>
                <button v-else-if="narrow && titleMenu" class="shell-title-toggle" type="button"
                    :aria-expanded="drawerOpen.toString()" @click="toggle">
                    <MiddleEllipsis :text="pageTitle" />
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
                </button>
                <button v-else-if="hasNav" class="shell-sidebar-toggle" type="button" :aria-label="toggleLabel"
                    :aria-expanded="(narrow ? drawerOpen : !collapsed).toString()" @click="toggle">
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M4 7h16M4 12h16M4 17h16" />
                    </svg>
                </button>
                <strong v-if="narrow && pageTitle && (!titleMenu || subpageTitle)" class="shell-page-title">{{ pageTitle }}</strong>
                <ProductBrand v-else-if="!narrow || !titleMenu" class="shell-product-brand" :title="brandTitle" :context-label="brandContext" />
            </div>

            <header class="shell-topbar">
                <div v-if="hasSearch" class="shell-search">
                    <slot name="search" />
                </div>
                <div class="shell-actions top-actions">
                    <ProductSurfaceLinks v-if="surface !== 'home' && (!narrow || !hasNav)" :current="surface" />
                    <slot name="actions" />
                    <template v-if="canSignOut && !narrow">
                        <div class="shell-divider" role="separator"></div>
                        <button class="shell-btn is-destructive" type="button"
                            :class="{ 'is-armed': logoutTap.isArmed('logout') }"
                            :data-confirm-armed="logoutTap.isArmed('logout')"
                            @click="logoutTap.tap('logout', () => emit('sign-out'))">
                            <svg viewBox="0 0 24 24" aria-hidden="true">
                                <path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3" />
                                <path d="M10 17l-5-5 5-5M5 12h11" />
                            </svg>
                            <span>{{ signOutLabel }}</span>
                        </button>
                    </template>
                </div>
            </header>
        </div>

        <div v-if="hasNav" class="shell-scrim" aria-hidden="true" @click="drawerOpen = false"></div>

        <aside v-if="hasNav" ref="sidebar" class="shell-sidebar" :aria-label="navLabel"
            @pointerenter="onSidebarEnter" @pointerleave="onSidebarLeave"
            @focusin="onSidebarFocus" @focusout="onSidebarBlur">
            <nav class="shell-nav">
                <slot v-if="!narrow" name="nav-top" />
                <section v-for="group in navGroups" :key="group.id || group.label" class="shell-nav-group">
                    <div v-if="group.label" class="shell-nav-group-title">{{ group.label }}</div>
                    <button v-for="item in group.items" :key="item.id" class="shell-nav-link"
                        :class="{ 'is-active': activeId === item.id, 'is-quiet': item.quiet }" type="button"
                        :aria-current="activeId === item.id ? 'page' : undefined"
                        :aria-label="item.label" @click="select(item.id)">
                        <svg viewBox="0 0 24 24" aria-hidden="true">
                            <component :is="shape.tag" v-for="(shape, index) in shapesFor(item.icon)" :key="index"
                                v-bind="shape.attrs" />
                        </svg>
                        <span class="shell-nav-text"><MiddleEllipsis :text="item.label" /></span>
                        <span v-if="item.badge" class="shell-nav-badge" :aria-label="item.badgeLabel || undefined">
                            {{ item.badge }}
                        </span>
                        <span v-else-if="item.dot" class="shell-nav-dot" :aria-label="item.badgeLabel || undefined"></span>
                    </button>
                </section>
                <div v-if="narrow && !titleMenu" class="shell-drawer-links">
                    <ProductSurfaceLinks :current="surface" />
                    <button v-if="canSignOut" class="shell-nav-link is-destructive" type="button"
                        :class="{ 'is-armed': logoutTap.isArmed('logout') }"
                        :data-confirm-armed="logoutTap.isArmed('logout')"
                        @click="logoutTap.tap('logout', () => emit('sign-out'))">
                        <svg viewBox="0 0 24 24" aria-hidden="true">
                            <path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3" />
                            <path d="M10 17l-5-5 5-5M5 12h11" />
                        </svg>
                        <span class="shell-nav-text">{{ signOutLabel }}</span>
                    </button>
                </div>
            </nav>

            <div v-if="$slots['sidebar-footer']" class="shell-sidebar-foot">
                <slot name="sidebar-footer" />
            </div>
        </aside>

        <main class="shell-workspace">
            <slot />
        </main>

        <slot name="overlays" />
    </div>
</template>

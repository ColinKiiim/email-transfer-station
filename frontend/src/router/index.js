import { createRouter, createWebHistory } from 'vue-router'
import Index from '../views/Index.vue'
import UserLoginPage from '../views/user/UserLoginPage.vue'
import UserOauth2Callback from '../views/user/UserOauth2Callback.vue'
import i18n from '../i18n'
import { useGlobalState } from '../store'
import {
    getBrowserLocales,
    getLocaleRedirect,
    getPreferredLocale,
    getStoredLocale,
    resolveSupportedLocale,
} from '../i18n/utils'

const { jwt, viewAll, preferredLocale } = useGlobalState()

function getRouteSection(path) {
    const segments = path.split('/').filter(Boolean)
    const first = segments[0]
    return resolveSupportedLocale(first) ? segments[1] : first
}

function isAdminSurfacePath(path) {
    return getRouteSection(path) === 'admin'
}

const router = createRouter({
    history: createWebHistory(),
    routes: [
        {
            path: '/',
            component: Index,
            // Full-screen app shell once someone is signed in (see App.vue).
            meta: { home: true }
        },
        {
            path: '/:lang/',
            component: Index,
            // Full-screen app shell once someone is signed in (see App.vue).
            meta: { home: true }
        },
        {
            path: '/login',
            component: UserLoginPage
        },
        {
            path: '/:lang/login',
            component: UserLoginPage
        },
        // The user center became part of the home page; the sign-in page sends signed-in people there.
        {
            path: '/user',
            redirect: (to) => ({ path: to.query.jwt ? '/' : '/login', query: to.query })
        },
        {
            path: '/:lang/user',
            redirect: (to) => ({ path: `/${to.params.lang}/${to.query.jwt ? '' : 'login'}`, query: to.query })
        },
        {
            path: '/user/oauth2/callback',
            component: UserOauth2Callback
        },
        {
            path: '/:lang/user/oauth2/callback',
            component: UserOauth2Callback
        },
        {
            path: '/admin',
            meta: { fullScreen: true },
            component: () => import('../views/AdminNext.vue')
        },
        {
            path: '/:lang/admin',
            meta: { fullScreen: true },
            component: () => import('../views/AdminNext.vue')
        },
        {
            path: '/i/:token',
            component: () => import('../views/TokenInbox.vue'),
            meta: {
                shareOnly: true,
                fullScreen: true
            }
        },
        {
            path: '/:lang/i/:token',
            component: () => import('../views/TokenInbox.vue'),
            meta: {
                shareOnly: true,
                fullScreen: true
            }
        },
        {
            path: '/a/:token',
            component: () => import('../views/AuthenticatorShare.vue'),
            meta: { fullScreen: true }
        },
        {
            path: '/telegram_mail',
            component: () => import('../views/telegram/Mail.vue')
        },
        {
            path: '/:lang/telegram_mail',
            component: () => import('../views/telegram/Mail.vue')
        },
        {
            name: 'not-found',
            path: '/:pathMatch(.*)*',
            redirect: '/'
        }
    ]
});

router.beforeEach((to, from, next) => {
    const routeLocale = resolveSupportedLocale(to.path.split('/')[1])
    const resolvedLocale = routeLocale || getPreferredLocale(
        preferredLocale.value || getStoredLocale(),
        getBrowserLocales(),
    )
    i18n.global.locale.value = resolvedLocale

    if (routeLocale) {
        preferredLocale.value = routeLocale
    } else if (!preferredLocale.value) {
        preferredLocale.value = resolvedLocale
    }

    if (Object.prototype.hasOwnProperty.call(to.query, 'jwt')) {
        const jwtQuery = Array.isArray(to.query.jwt) ? to.query.jwt[0] : to.query.jwt
        if (typeof jwtQuery === 'string' && !isAdminSurfacePath(to.path)) {
            jwt.value = jwtQuery
            viewAll.value = false
        }
        const query = { ...to.query }
        delete query.jwt
        next({
            path: to.path,
            query,
            hash: to.hash,
            replace: true,
        })
        return
    }

    const localeRedirect = getLocaleRedirect(to.fullPath, routeLocale, resolvedLocale)
    return localeRedirect ? next(localeRedirect) : next()
});

export default router

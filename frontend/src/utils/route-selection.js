import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'

/*
 * Keeps the open item in the URL (?mail_id=…), so a phone reader page is a real
 * history entry: the back button and the edge swipe return to the list.
 */
export const useRouteSelection = (key) => {
    const route = useRoute()
    const router = useRouter()
    let pushedHere = false

    const selectedId = computed(() => {
        const value = route.query[key]
        return String((Array.isArray(value) ? value[0] : value) || '')
    })

    const open = async (id) => {
        if (selectedId.value === String(id)) return
        pushedHere = true
        await router.push({ query: { ...route.query, [key]: String(id) } })
    }

    const clear = async () => {
        if (!selectedId.value) return
        const rest = { ...route.query }
        delete rest[key]
        await router.replace({ query: rest })
    }

    const close = async () => {
        if (!selectedId.value) return
        if (pushedHere) {
            pushedHere = false
            router.back()
            return
        }
        await clear()
    }

    return { selectedId, open, close, clear }
}

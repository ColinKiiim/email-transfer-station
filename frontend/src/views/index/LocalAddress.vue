<script setup lang="ts">
import { useToast } from '@/utils/toast'
import { errorMessage } from '../../utils/api-error'
import { ref, h, computed, watch } from 'vue';
import { useLocalStorage } from '@vueuse/core';
import { useScopedI18n } from '@/i18n/app'
import { NButton } from 'naive-ui'
// @ts-ignore
import ConfirmTapButton from '../../components/ConfirmTapButton.vue'

// @ts-ignore
import { useGlobalState } from '../../store'
// @ts-ignore
import Login from '../common/Login.vue';

const { jwt } = useGlobalState()
// @ts-ignore
const message = useToast()

const { t } = useScopedI18n('views.index.LocalAddress')
const { t: tc } = useScopedI18n('utils.confirm')

const tabValue = ref('address')
const localAddressCache = useLocalStorage<string[]>("LocalAddressCache", []);
watch(jwt, (value: string) => {
    if (value && !localAddressCache.value.includes(value)) localAddressCache.value.push(value)
}, { immediate: true })
const data = computed(() => {
    return localAddressCache.value.map((curJwt: string) => {
        try {
            const payload = JSON.parse(
                decodeURIComponent(
                    atob(curJwt.split(".")[1]
                        .replace(/-/g, "+").replace(/_/g, "/")
                    )
                )
            );
            return {
                valid: true,
                address: payload.address,
                jwt: curJwt
            }
        } catch (e) {
            return {
                valid: false,
                address: `invalid jwt [${curJwt}]`,
                jwt: curJwt
            }
        }
    })

})

const bindAddress = async () => {
    try {
        // @ts-ignore
        if (!localAddressCache.value.includes(jwt.value)) {
            // @ts-ignore
            localAddressCache.value.push(jwt.value)
        }
        tabValue.value = 'address'
        message.success(t('bindAddressSuccess'));
    } catch (error) {
        message.error(errorMessage(error));
    }
}

const columns = [
    {
        title: t('address'),
        key: "address"
    },
    {
        title: t('actions'),
        key: 'actions',
        render(row: any) {
            return h('div', { style: 'display: flex; flex-wrap: wrap; gap: 8px' }, [
                h(NButton,
                    {
                        tertiary: true,
                        type: "primary",
                        onClick: () => {
                            jwt.value = row.jwt
                            location.reload()
                        }
                    },
                    { default: () => t('changeMailAddress') }
                ),
                h(ConfirmTapButton, {
                    tertiary: true,
                    type: "warning",
                    disabled: jwt.value === row.jwt,
                    label: t('unbindMailAddress'),
                    armedLabel: tc('confirmUnbind'),
                    onConfirm: () => {
                        if (jwt.value === row.jwt) return
                        localAddressCache.value = localAddressCache.value.filter(
                            (curJwt: string) => curJwt !== row.jwt
                        );
                    },
                })
            ])
        }
    }
]
</script>

<template>
    <div>
        <n-tabs type="segment" v-model:value="tabValue">
            <n-tab-pane name="address" :tab="t('address')">
                <div class="address-table-scroll">
                    <n-data-table :columns="columns" :data="data" :bordered="false" embedded />
                </div>
            </n-tab-pane>
            <n-tab-pane name="create_or_bind" :tab="t('create_or_bind')">
                <Login :bindUserAddress="bindAddress" />
            </n-tab-pane>
        </n-tabs>
    </div>
</template>

<style scoped>
.n-data-table {
    min-width: 640px;
}

.address-table-scroll {
    max-width: 100%;
    overflow-x: auto;
}
</style>

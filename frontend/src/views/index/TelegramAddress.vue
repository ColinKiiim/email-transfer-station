<script setup lang="ts">
import { useToast } from '@/utils/toast'
import { errorMessage } from '../../utils/api-error'
import { ref, h, onMounted } from 'vue';
import { useScopedI18n } from '@/i18n/app'
import { NButton } from 'naive-ui'
// @ts-ignore
import ConfirmTapButton from '../../components/ConfirmTapButton.vue'

// @ts-ignore
import { useGlobalState } from '../../store'
// @ts-ignore
import { api } from '../../api'
// @ts-ignore
import Login from '../common/Login.vue';

const { jwt, telegramApp } = useGlobalState()
// @ts-ignore
const message = useToast()

const { t } = useScopedI18n('views.index.TelegramAddress')
const { t: tc } = useScopedI18n('utils.confirm')

const data = ref([]);

const fetchData = async () => {
    try {
        data.value = await api.fetch(`/telegram/get_bind_address`, {
            method: 'POST',
            body: JSON.stringify({
                initData: telegramApp.value.initData
            })
        });
    } catch (error) {
        message.error(errorMessage(error));
    }
}

const newAddressPath = async (
    address_name: string,
    domain: string,
    cf_token: string,
    enableRandomSubdomain: boolean
) => {
    return await api.fetch("/telegram/new_address", {
        method: "POST",
        body: JSON.stringify({
            initData: telegramApp.value.initData,
            address: `${address_name}@${domain}`,
            cf_token: cf_token,
            enableRandomSubdomain,
        }),
    });
}

const bindAddress = async () => {
    try {
        await api.fetch(`/telegram/bind_address`, {
            method: 'POST',
            body: JSON.stringify({
                initData: telegramApp.value.initData,
                jwt: jwt.value
            })
        });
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
                    label: t('unbindMailAddress'),
                    armedLabel: tc('confirmUnbind'),
                    onConfirm: async () => {
                        try {
                            await api.fetch(`/telegram/unbind_address`, {
                                method: 'POST',
                                body: JSON.stringify({
                                    initData: telegramApp.value.initData,
                                    address: row.address
                                })
                            });
                            jwt.value = ""
                            location.reload()
                        } catch (error) {
                            message.error(errorMessage(error));
                        }
                    },
                })
            ])
        }
    }
]

onMounted(async () => {
    if (!telegramApp.value?.initData || data.value.length > 0) {
        return
    }
    await fetchData()
})
</script>

<template>
    <div>
        <n-tabs type="segment">
            <n-tab-pane name="address" :tab="t('address')">
                <div class="address-table-scroll">
                    <n-data-table :columns="columns" :data="data" :bordered="false" embedded />
                </div>
            </n-tab-pane>
            <n-tab-pane name="bind" :tab="t('bind')">
                <Login :newAddressPath="newAddressPath" :bindUserAddress="bindAddress" />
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

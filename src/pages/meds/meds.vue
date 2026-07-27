<script lang="ts" setup>
import type { Medication } from '@/utils/med'
import { getMeds, removeMed, setMedActive } from '@/utils/med'

defineOptions({ name: 'Meds' })
definePage({
  style: {
    navigationBarTitleText: '药品管理',
  },
})

const loading = ref(true)
const meds = ref<Medication[]>([])

async function load() {
  loading.value = true
  try {
    meds.value = await getMeds(false)
  }
  catch (e) {
    console.error(e)
    uni.showToast({ title: '加载失败', icon: 'none' })
  }
  finally {
    loading.value = false
  }
}

function goEdit(id?: string) {
  const url = id ? `/pages/med-edit/med-edit?id=${id}` : '/pages/med-edit/med-edit'
  uni.navigateTo({ url })
}

async function toggleActive(m: Medication) {
  try {
    await setMedActive(m._id!, !m.active)
    m.active = !m.active
  }
  catch (e) {
    console.error(e)
    uni.showToast({ title: '操作失败', icon: 'none' })
  }
}

function confirmRemove(m: Medication) {
  uni.showModal({
    title: '删除药品',
    content: `确定删除「${m.name}」吗？已产生的打卡历史不受影响。`,
    confirmColor: '#e54d42',
    success: async (res) => {
      if (!res.confirm)
        return
      try {
        await removeMed(m._id!)
        meds.value = meds.value.filter(x => x._id !== m._id)
      }
      catch (e) {
        console.error(e)
        uni.showToast({ title: '删除失败', icon: 'none' })
      }
    },
  })
}

onShow(() => {
  load()
})
</script>

<template>
  <view class="min-h-screen bg-[#f5f6f8] px-4 pb-24 pt-3">
    <view v-if="loading" class="mt-20 text-center text-gray-400">
      加载中…
    </view>

    <template v-else>
      <view v-if="meds.length === 0" class="mt-20 flex flex-col items-center text-gray-400">
        <view class="i-carbon-medication mb-3 text-5xl" />
        <view>还没有药品，点右下角 + 添加</view>
      </view>

      <view
        v-for="m in meds"
        :key="m._id"
        class="mb-3 rounded-2xl bg-white p-4"
        :class="m.active ? '' : 'opacity-60'"
      >
        <view class="min-w-0 flex-1">
          <view class="flex items-center">
            <text class="truncate text-base font-medium text-gray-800">{{ m.name }}</text>
            <text v-if="!m.active" class="ml-2 rounded bg-gray-200 px-1.5 py-0.5 text-2xs text-gray-500">已停用</text>
          </view>
          <view class="mt-1 text-sm text-gray-500">
            <text v-if="m.dosage">每次 {{ m.dosage }}{{ m.unit }}</text>
            <text v-if="m.timing && m.timing !== '不限'"> · {{ m.timing }}</text>
          </view>
          <view class="mt-1 text-sm text-[#018d71]">
            {{ m.times && m.times.length ? m.times.join('   ') : '全天（未设时段）' }}
          </view>
        </view>

        <view class="mt-3 flex border-t border-gray-100 pt-2 text-sm">
          <view class="flex-1 text-center text-gray-600" @click="goEdit(m._id)">
            编辑
          </view>
          <view class="flex-1 text-center text-gray-600" @click="toggleActive(m)">
            {{ m.active ? '停用' : '启用' }}
          </view>
          <view class="flex-1 text-center text-[#e54d42]" @click="confirmRemove(m)">
            删除
          </view>
        </view>
      </view>
    </template>

    <!-- 悬浮添加按钮 -->
    <view
      class="center fixed bottom-20 right-6 h-14 w-14 rounded-full bg-[#018d71] text-3xl text-white shadow-lg"
      @click="goEdit()"
    >
      +
    </view>
  </view>
</template>

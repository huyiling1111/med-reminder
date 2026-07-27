<script lang="ts" setup>
import type { MedRecord } from '@/utils/med'
import { formatClock, getRecentRecords } from '@/utils/med'

defineOptions({ name: 'Records' })
definePage({
  style: {
    navigationBarTitleText: '打卡记录',
  },
})

const loading = ref(true)
const groups = ref<{ date: string, items: MedRecord[] }[]>([])

async function load() {
  loading.value = true
  try {
    const records = await getRecentRecords(200)
    const map = new Map<string, MedRecord[]>()
    records.forEach((r) => {
      if (!map.has(r.date))
        map.set(r.date, [])
      map.get(r.date)!.push(r)
    })
    groups.value = Array.from(map.entries())
      .map(([date, items]) => ({ date, items }))
      .sort((a, b) => (a.date < b.date ? 1 : -1))
  }
  catch (e) {
    console.error(e)
    uni.showToast({ title: '加载失败', icon: 'none' })
  }
  finally {
    loading.value = false
  }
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
      <view v-if="groups.length === 0" class="mt-20 flex flex-col items-center text-gray-400">
        <view class="i-carbon-catalog mb-3 text-5xl" />
        <view>还没有打卡记录</view>
      </view>

      <view v-for="g in groups" :key="g.date" class="mb-4">
        <view class="mb-2 text-sm text-gray-400">
          {{ g.date }}
        </view>
        <view class="rounded-2xl bg-white">
          <view
            v-for="(r, idx) in g.items"
            :key="r._id"
            class="flex items-center px-4 py-3"
            :class="idx < g.items.length - 1 ? 'border-b border-gray-100' : ''"
          >
            <view class="i-carbon-checkmark-filled mr-3 text-xl text-[#018d71]" />
            <view class="min-w-0 flex-1">
              <view class="truncate text-gray-800">
                {{ r.med_name }}
              </view>
              <view class="text-sm text-gray-400">
                <text v-if="r.dosage">{{ r.dosage }}{{ r.unit }} · </text>{{ r.slot }} 时段
              </view>
            </view>
            <view class="text-sm text-gray-400">
              {{ formatClock(r.taken_at) }}
            </view>
          </view>
        </view>
      </view>
    </template>
  </view>
</template>

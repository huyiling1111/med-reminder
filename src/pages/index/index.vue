<script lang="ts" setup>
import type { TodoSlot } from '@/utils/med'
import { buildTodaySlots, checkIn, getMeds, getRecordsByDate, todayStr, undoCheckIn } from '@/utils/med'

defineOptions({ name: 'Today' })
definePage({
  // 首页
  type: 'home',
  style: {
    navigationBarTitleText: '今日服药',
  },
})

const loading = ref(true)
const slots = ref<TodoSlot[]>([])
const today = todayStr()

const takenCount = computed(() => slots.value.filter(s => s.taken).length)
const totalCount = computed(() => slots.value.length)
const percent = computed(() => (totalCount.value ? Math.round((takenCount.value / totalCount.value) * 100) : 0))
const allDone = computed(() => totalCount.value > 0 && takenCount.value === totalCount.value)

async function load() {
  loading.value = true
  try {
    const [meds, records] = await Promise.all([getMeds(true), getRecordsByDate(today)])
    slots.value = buildTodaySlots(meds, records)
  }
  catch (e) {
    console.error(e)
    uni.showToast({ title: '加载失败，请检查云空间是否关联', icon: 'none' })
  }
  finally {
    loading.value = false
  }
}

async function onCheck(item: TodoSlot) {
  try {
    const id = await checkIn({
      med_id: item.med_id,
      med_name: item.med_name,
      dosage: item.dosage,
      unit: item.unit,
      date: today,
      slot: item.slot,
      status: 'taken',
    })
    const target = slots.value.find(s => s.key === item.key)
    if (target) {
      target.taken = true
      target.record_id = id
      target.taken_at = Date.now()
    }
    uni.showToast({ title: '已打卡', icon: 'success' })
  }
  catch (e) {
    console.error(e)
    uni.showToast({ title: '打卡失败', icon: 'none' })
  }
}

async function onUndo(item: TodoSlot) {
  if (!item.record_id)
    return
  try {
    await undoCheckIn(item.record_id)
    const target = slots.value.find(s => s.key === item.key)
    if (target) {
      target.taken = false
      target.record_id = undefined
      target.taken_at = undefined
    }
    uni.showToast({ title: '已撤销', icon: 'none' })
  }
  catch (e) {
    console.error(e)
    uni.showToast({ title: '撤销失败', icon: 'none' })
  }
}

function goMeds() {
  uni.switchTab({ url: '/pages/meds/meds' })
}

onShow(() => {
  load()
})
</script>

<template>
  <view class="min-h-screen bg-[#f5f6f8] px-4 pb-24 pt-safe">
    <!-- 顶部进度卡 -->
    <view class="mb-4 mt-3 rounded-2xl bg-[#018d71] p-5 text-white">
      <view class="text-sm opacity-90">
        今日服药 · {{ today }}
      </view>
      <view class="mt-2 flex items-end">
        <text class="text-4xl font-bold leading-none">{{ takenCount }}</text>
        <text class="mb-1 ml-1 text-lg opacity-90">/ {{ totalCount }}</text>
        <text class="mb-1 ml-auto text-sm opacity-90">完成 {{ percent }}%</text>
      </view>
      <view class="mt-3 h-2 overflow-hidden rounded-full bg-white/30">
        <view class="h-full rounded-full bg-white transition-all" :style="{ width: `${percent}%` }" />
      </view>
    </view>

    <view v-if="loading" class="mt-20 text-center text-gray-400">
      加载中…
    </view>

    <template v-else>
      <!-- 空状态 -->
      <view v-if="totalCount === 0" class="mt-20 flex flex-col items-center text-gray-400">
        <view class="i-carbon-medication mb-3 text-5xl" />
        <view>还没有添加药品</view>
        <view class="mt-4 rounded-full bg-[#018d71] px-6 py-2 text-white" @click="goMeds">
          去添加药品
        </view>
      </view>

      <template v-else>
        <view v-if="allDone" class="mb-3 rounded-2xl bg-white p-4 text-center text-green-600">
          🎉 今天的药都吃完啦
        </view>
        <med-card
          v-for="item in slots"
          :key="item.key"
          :item="item"
          @check="onCheck"
          @undo="onUndo"
        />
      </template>
    </template>
  </view>
</template>

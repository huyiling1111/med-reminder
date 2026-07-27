<script lang="ts" setup>
import type { Medication } from '@/utils/med'
import { addMed, getMedById, TIMING_OPTIONS, UNIT_OPTIONS, updateMed } from '@/utils/med'

defineOptions({ name: 'MedEdit' })
definePage({
  style: {
    navigationBarTitleText: '药品',
  },
})

const id = ref('')
const isEdit = computed(() => !!id.value)

const form = reactive<Medication>({
  name: '',
  dosage: '',
  unit: UNIT_OPTIONS[0],
  times: ['08:00'],
  timing: TIMING_OPTIONS[0],
  remark: '',
  active: true,
})

const unitIndex = computed(() => Math.max(0, UNIT_OPTIONS.indexOf(form.unit)))
const timingIndex = computed(() => Math.max(0, TIMING_OPTIONS.indexOf(form.timing)))

function onUnitChange(e: any) {
  form.unit = UNIT_OPTIONS[e.detail.value]
}
function onTimingChange(e: any) {
  form.timing = TIMING_OPTIONS[e.detail.value]
}
function onTimeChange(idx: number, e: any) {
  form.times[idx] = e.detail.value
}
function addTime() {
  form.times.push('12:00')
}
function removeTime(idx: number) {
  form.times.splice(idx, 1)
}

async function loadForEdit(theId: string) {
  try {
    const med = await getMedById(theId)
    if (med) {
      form.name = med.name
      form.dosage = med.dosage
      form.unit = med.unit || UNIT_OPTIONS[0]
      form.times = med.times && med.times.length ? [...med.times] : ['08:00']
      form.timing = med.timing || TIMING_OPTIONS[0]
      form.remark = med.remark
      form.active = med.active !== false
    }
  }
  catch (e) {
    console.error(e)
    uni.showToast({ title: '读取失败', icon: 'none' })
  }
}

async function onSave() {
  if (!form.name.trim()) {
    uni.showToast({ title: '请填写药品名称', icon: 'none' })
    return
  }
  uni.showLoading({ title: '保存中', mask: true })
  try {
    // 时段去重 + 升序
    const times = Array.from(new Set(form.times)).sort()
    const payload: Partial<Medication> = {
      name: form.name,
      dosage: form.dosage,
      unit: form.unit,
      times,
      timing: form.timing,
      remark: form.remark,
      active: form.active,
    }
    if (isEdit.value)
      await updateMed(id.value, payload)
    else
      await addMed(payload)
    uni.hideLoading()
    uni.showToast({ title: '已保存', icon: 'success' })
    setTimeout(() => uni.navigateBack(), 500)
  }
  catch (e) {
    uni.hideLoading()
    console.error(e)
    uni.showToast({ title: '保存失败', icon: 'none' })
  }
}

onLoad((query) => {
  if (query?.id) {
    id.value = query.id
    loadForEdit(query.id)
  }
})
</script>

<template>
  <view class="min-h-screen bg-[#f5f6f8] px-4 pb-28 pt-3">
    <view class="rounded-2xl bg-white px-4">
      <!-- 药名 -->
      <view class="flex items-center border-b border-gray-100 py-3">
        <text class="w-20 text-gray-500">药品名称</text>
        <input v-model="form.name" class="flex-1 text-gray-800" placeholder="如 二甲双胍" placeholder-class="text-gray-300">
      </view>
      <!-- 剂量 + 单位 -->
      <view class="flex items-center border-b border-gray-100 py-3">
        <text class="w-20 text-gray-500">单次剂量</text>
        <input v-model="form.dosage" type="digit" class="flex-1 text-gray-800" placeholder="如 1 / 0.5" placeholder-class="text-gray-300">
        <picker mode="selector" :range="UNIT_OPTIONS" :value="unitIndex" @change="onUnitChange">
          <view class="rounded-lg bg-gray-100 px-3 py-1 text-gray-700">
            {{ form.unit }} ▾
          </view>
        </picker>
      </view>
      <!-- 时机 -->
      <view class="flex items-center border-b border-gray-100 py-3">
        <text class="w-20 text-gray-500">服用时机</text>
        <picker class="flex-1" mode="selector" :range="TIMING_OPTIONS" :value="timingIndex" @change="onTimingChange">
          <view class="text-gray-800">
            {{ form.timing }} ▾
          </view>
        </picker>
      </view>
      <!-- 备注 -->
      <view class="flex items-start py-3">
        <text class="w-20 text-gray-500">备注</text>
        <textarea v-model="form.remark" class="flex-1 text-gray-800" auto-height placeholder="可选" placeholder-class="text-gray-300" />
      </view>
    </view>

    <!-- 服用时段 -->
    <view class="mt-3 rounded-2xl bg-white px-4 py-2">
      <view class="flex items-center py-2">
        <text class="text-gray-500">每日服用时段</text>
        <text class="ml-auto text-sm text-[#018d71]" @click="addTime">+ 添加时段</text>
      </view>
      <view
        v-for="(t, idx) in form.times"
        :key="idx"
        class="flex items-center border-t border-gray-100 py-3"
      >
        <picker class="flex-1" mode="time" :value="t" @change="onTimeChange(idx, $event)">
          <view class="text-lg text-gray-800">
            {{ t }}
          </view>
        </picker>
        <text v-if="form.times.length > 1" class="text-sm text-[#e54d42]" @click="removeTime(idx)">
          删除
        </text>
      </view>
      <view class="py-2 text-2xs text-gray-400">
        不设时段的药品会在今日列表以「全天」显示
      </view>
    </view>

    <!-- 启用开关（仅编辑时） -->
    <view v-if="isEdit" class="mt-3 flex items-center rounded-2xl bg-white px-4 py-3">
      <text class="text-gray-500">启用</text>
      <switch class="ml-auto" :checked="form.active" color="#018d71" @change="form.active = $event.detail.value" />
    </view>

    <!-- 保存 -->
    <view class="fixed inset-x-4 bottom-6">
      <view class="center rounded-full bg-[#018d71] py-3 text-white" @click="onSave">
        保存
      </view>
    </view>
  </view>
</template>

<script lang="ts" setup>
import type { TodoSlot } from '@/utils/med'
import { formatClock } from '@/utils/med'

const props = defineProps<{ item: TodoSlot }>()
const emit = defineEmits<{
  (e: 'check', item: TodoSlot): void
  (e: 'undo', item: TodoSlot): void
}>()
</script>

<template>
  <view
    class="mb-3 flex items-center rounded-2xl bg-white p-4"
    :class="props.item.taken ? 'opacity-70' : ''"
  >
    <!-- 时段 -->
    <view class="mr-3 w-16 flex-shrink-0 text-center">
      <view class="text-lg font-semibold" :class="props.item.taken ? 'text-gray-400' : 'text-[#018d71]'">
        {{ props.item.slot }}
      </view>
      <view v-if="props.item.timing && props.item.timing !== '不限'" class="mt-1 text-2xs text-gray-400">
        {{ props.item.timing }}
      </view>
    </view>

    <!-- 药品信息 -->
    <view class="min-w-0 flex-1">
      <view
        class="truncate text-base font-medium"
        :class="props.item.taken ? 'text-gray-400 line-through' : 'text-gray-800'"
      >
        {{ props.item.med_name }}
      </view>
      <view class="mt-1 text-sm text-gray-500">
        <text v-if="props.item.dosage">每次 {{ props.item.dosage }}{{ props.item.unit }}</text>
        <text v-if="props.item.taken && props.item.taken_at" class="ml-1 text-green-500">
          · 已服 {{ formatClock(props.item.taken_at) }}
        </text>
      </view>
    </view>

    <!-- 打卡按钮 -->
    <view class="ml-2 flex-shrink-0">
      <view
        v-if="!props.item.taken"
        class="rounded-full bg-[#018d71] px-4 py-2 text-sm text-white"
        @click="emit('check', props.item)"
      >
        已服
      </view>
      <view
        v-else
        class="rounded-full border border-gray-300 px-4 py-2 text-sm text-gray-500"
        @click="emit('undo', props.item)"
      >
        撤销
      </view>
    </view>
  </view>
</template>

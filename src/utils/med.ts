/**
 * 服药打卡 —— 数据层与工具
 *
 * 数据存储在 uniCloud 云数据库（clientDB，前端直连），两张表：
 *  - medications 药品表
 *  - records     打卡记录表
 * schema 见 /uniCloud-aliyun/database/*.schema.json
 *
 * 服务空间的绑定在 ./cloud.ts 中通过 uniCloud.init() 完成
 */

import { getDb } from './cloud'

// ---------------- 类型 ----------------
export interface Medication {
  _id?: string
  name: string
  dosage: string
  unit: string
  times: string[]
  timing: string
  remark: string
  active: boolean
  create_date?: number
}

export interface MedRecord {
  _id?: string
  med_id: string
  med_name: string
  dosage: string
  unit: string
  date: string
  slot: string
  status: string
  taken_at?: number
}

/** 今日打卡的一条待办（由「药品 × 服用时段」展开而来，合并当天打卡状态） */
export interface TodoSlot {
  key: string
  med_id: string
  med_name: string
  dosage: string
  unit: string
  slot: string
  timing: string
  remark: string
  taken: boolean
  record_id?: string
  taken_at?: number
}

// ---------------- 常量 ----------------
export const UNIT_OPTIONS = ['片', '粒', '袋', '滴', 'mg', 'g', 'ml', 'IU', '喷', '支']
export const TIMING_OPTIONS = ['不限', '饭前', '饭后', '随餐', '睡前', '空腹']

// ---------------- 日期工具 ----------------
export function todayStr(date: Date = new Date()): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/** 时间戳 -> HH:mm */
export function formatClock(ts?: number): string {
  if (!ts)
    return ''
  const d = new Date(ts)
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

// ---------------- clientDB 增删改查 ----------------
function db() {
  return getDb()
}

/** 获取药品列表；onlyActive=true 只返回启用中的 */
export async function getMeds(onlyActive = false): Promise<Medication[]> {
  const col = db().collection('medications')
  const query = onlyActive ? col.where({ active: true }) : col
  const res = await query.orderBy('create_date', 'desc').get()
  return (res.result.data || []) as Medication[]
}

export async function getMedById(id: string): Promise<Medication | null> {
  const res = await db().collection('medications').doc(id).get()
  const arr = res.result.data || []
  return arr.length ? (arr[0] as Medication) : null
}

export async function addMed(data: Partial<Medication>): Promise<string> {
  const res = await db().collection('medications').add({
    name: (data.name || '').trim(),
    dosage: data.dosage || '',
    unit: data.unit || '',
    times: data.times || [],
    timing: data.timing || '不限',
    remark: data.remark || '',
    active: data.active !== false,
  })
  return res.result.id
}

export async function updateMed(id: string, data: Partial<Medication>): Promise<void> {
  const payload: Record<string, any> = { ...data }
  delete payload._id
  delete payload.create_date
  await db().collection('medications').doc(id).update(payload)
}

export async function setMedActive(id: string, active: boolean): Promise<void> {
  await db().collection('medications').doc(id).update({ active })
}

export async function removeMed(id: string): Promise<void> {
  await db().collection('medications').doc(id).remove()
}

export async function getRecordsByDate(date: string): Promise<MedRecord[]> {
  const res = await db().collection('records').where({ date }).get()
  return (res.result.data || []) as MedRecord[]
}

/** 最近的打卡记录（按日期、打卡时间倒序） */
export async function getRecentRecords(limit = 100): Promise<MedRecord[]> {
  const res = await db()
    .collection('records')
    .orderBy('date', 'desc')
    .orderBy('taken_at', 'desc')
    .limit(limit)
    .get()
  return (res.result.data || []) as MedRecord[]
}

export async function checkIn(rec: Omit<MedRecord, '_id' | 'taken_at'>): Promise<string> {
  const res = await db().collection('records').add({
    med_id: rec.med_id,
    med_name: rec.med_name,
    dosage: rec.dosage,
    unit: rec.unit,
    date: rec.date,
    slot: rec.slot,
    status: rec.status || 'taken',
  })
  return res.result.id
}

export async function undoCheckIn(recordId: string): Promise<void> {
  await db().collection('records').doc(recordId).remove()
}

// ---------------- 今日待办拼装 ----------------
/**
 * 把「启用中的药品」按其服用时段展开成今日待办，并合并当天已打卡状态。
 * 不预生成记录，进入首页时实时计算。
 */
export function buildTodaySlots(meds: Medication[], records: MedRecord[]): TodoSlot[] {
  const recMap = new Map<string, MedRecord>()
  records.forEach((r) => {
    recMap.set(`${r.med_id}__${r.slot}`, r)
  })

  const slots: TodoSlot[] = []
  meds.forEach((m) => {
    const times = m.times && m.times.length ? m.times : ['全天']
    times.forEach((slot) => {
      const key = `${m._id}__${slot}`
      const rec = recMap.get(key)
      slots.push({
        key,
        med_id: m._id!,
        med_name: m.name,
        dosage: m.dosage,
        unit: m.unit,
        slot,
        timing: m.timing,
        remark: m.remark,
        taken: !!rec,
        record_id: rec?._id,
        taken_at: rec?.taken_at,
      })
    })
  })

  // 按时段升序，"全天" 排最后
  slots.sort((a, b) => {
    if (a.slot === b.slot)
      return a.med_name.localeCompare(b.med_name)
    if (a.slot === '全天')
      return 1
    if (b.slot === '全天')
      return -1
    return a.slot < b.slot ? -1 : 1
  })
  return slots
}

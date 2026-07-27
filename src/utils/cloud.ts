/**
 * uniCloud 服务空间初始化（阿里云）
 *
 * unibest 是 Vite/CLI 项目，没有 HBuilderX 的可视化「服务空间关联」，
 * 因此需要在运行时用 uniCloud.init() 显式绑定服务空间，之后才能使用 clientDB。
 *
 * 凭证来自 env/.env.local（被 .gitignore 的 *.local 规则忽略，不会提交到 git）：
 *   VITE_UNICLOUD_SPACE_ID       —— 服务空间 SpaceId
 *   VITE_UNICLOUD_CLIENT_SECRET  —— 空间 ClientSecret（概览页可查看）
 */

// uniCloud 为 uni-app 运行时注入的全局对象
declare const uniCloud: any

const spaceId = (import.meta.env as any).VITE_UNICLOUD_SPACE_ID
const clientSecret = (import.meta.env as any).VITE_UNICLOUD_CLIENT_SECRET

let _space: any = null

/** 获取（并懒初始化）已绑定的 uniCloud 服务空间实例 */
export function getSpace() {
  if (_space)
    return _space
  if (!spaceId || !clientSecret) {
    throw new Error(
      '未配置 uniCloud 服务空间：请在 env/.env.local 填写 VITE_UNICLOUD_SPACE_ID / VITE_UNICLOUD_CLIENT_SECRET',
    )
  }
  _space = uniCloud.init({
    provider: 'aliyun',
    spaceId,
    clientSecret,
    endpoint: 'https://api.next.bspapp.com',
  })
  return _space
}

/** 获取绑定空间的云数据库实例（clientDB） */
export function getDb() {
  return getSpace().database()
}

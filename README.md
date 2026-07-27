# 服药打卡小程序

一个记录每日服药、支持剂量管理与打卡历史的微信小程序。基于 **unibest(uni-app + Vue3 + Vite5 + TS + UnoCSS)** 开发，数据存储在 **uniCloud 云数据库**，一套代码可编译到微信小程序 / H5 / App 等多端。

## 功能

- **今日服药**：进入首页自动把「启用中的药品 × 服用时段」展开成今日待办，一键「已服」打卡，可撤销，顶部显示当日完成进度。
- **药品管理**：新增/编辑药品，记录药名、单次剂量、单位、每日服用时段（可多个）、服用时机（饭前/饭后等）、备注；支持停用与删除。
- **打卡记录**：按日期分组查看历史打卡。

## 技术栈

| 项 | 版本/说明 |
|---|---|
| 框架 | unibest (uni-app + Vue3 `<script setup>`) |
| 构建 | Vite 5 |
| 样式 | UnoCSS |
| 语言 | TypeScript |
| 云端 | uniCloud（阿里云 serverless，clientDB 前端直连） |
| Node | **≥ 18（推荐 20）** |
| 包管理 | pnpm ≥ 9 |

---

## 一、本地运行

```bash
# 1. 确保 Node ≥ 18（推荐 20）
node -v

# 2. 安装依赖（必须用 pnpm）
pnpm install

# 3. 编译到微信小程序（生成 dist/build/mp-weixin）
pnpm build:mp
# 或开发模式（会尝试自动拉起微信开发者工具）
pnpm dev:mp
```

然后打开**微信开发者工具** → 导入项目 → 选择 `dist/build/mp-weixin`(build) 或 `dist/dev/mp-weixin`(dev) 目录即可预览。

> 开发阶段可用**测试号**（微信开发者工具「小程序模式 → 使用测试号」），无需先注册 AppID。正式上架时在 `env/.env` 的 `VITE_WX_APPID` 填入你自己的小程序 AppID。

---

## 二、⭐ 配置 uniCloud 云空间（必做，否则读写数据会失败）

数据存在 uniCloud，需先创建并关联一个云服务空间：

1. **注册 DCloud 账号**：https://dev.dcloud.net.cn/
2. **创建服务空间**：登录 [uniCloud 控制台](https://unicloud.dcloud.net.cn/) → 新建服务空间 → 选择 **阿里云（有免费额度）**。
3. **关联空间 + 上传数据库 schema**（二选一）：
   - **方式 A（最省事，推荐）**：用 HBuilderX 打开本项目 → 右键 `uniCloud-aliyun` 目录 → **关联云服务空间** → 选择上一步创建的空间 → 再右键 `database` 目录 → **上传所有 DB Schema**。
     > 说明：unibest「无需 HBuilderX」指的是日常写代码；uniCloud 的空间关联/上传 schema 用 HBuilderX 最稳妥，只需一次。
   - **方式 B（纯 Web 控制台）**：在 uniCloud 控制台的「云数据库」里手动创建 `medications`、`records` 两个表，并把本仓库 `uniCloud-aliyun/database/*.schema.json` 的内容分别粘贴到对应表的「表结构（schema）」中保存。

4. 关联成功后，重新 `pnpm build:mp`，在开发者工具里即可正常增删改查。

数据表结构见 [`uniCloud-aliyun/database/`](uniCloud-aliyun/database/)：
- `medications.schema.json` —— 药品（名称、剂量、单位、时段、时机、备注、启用）
- `records.schema.json` —— 打卡记录（药品快照、日期、时段、状态、打卡时间）

### ⚠️ 安全提示（上线前必读）

为方便首版直接在开发者工具跑通，两个 schema 的 `permission` 暂时设为**全部公开**（`read/create/update/delete: true`）。**正式上线前请务必：**

1. 接入 [uni-id](https://doc.dcloud.net.cn/uniCloud/uni-id/) 实现微信登录；
2. 把 schema 权限改为按用户隔离，例如：
   ```json
   "permission": {
     "read": "doc.user_id == auth.uid",
     "create": "auth.uid != null",
     "update": "doc.user_id == auth.uid",
     "delete": "doc.user_id == auth.uid"
   }
   ```
   两个表都已预留 `user_id` 字段并用 `forceDefaultValue: {"$env":"uid"}` 自动写入创建者，改完权限即可实现「仅本人可读写」。

---

## 三、上架微信小程序流程

1. **注册小程序**：[mp.weixin.qq.com](https://mp.weixin.qq.com) 注册，拿到 **AppID**，填入 `env/.env` 的 `VITE_WX_APPID`。
2. **配置服务器域名**：小程序后台「开发管理 → 开发设置 → 服务器域名」，把 uniCloud 云函数 URL 化后的 `https://xxx.bspapp.com` 加入 **request 合法域名**（clientDB 也走该域名）。
3. **选择服务类目**：服药相关建议归到「工具 / 健康管理」，定位为**个人服药记录工具**，不提供诊疗/用药建议，个人主体通常可过审；若涉及卖药、诊疗则需医疗资质。
4. **上传代码**：`pnpm build:mp` 后，在微信开发者工具点「上传」，填版本号 → 进入后台「版本管理」。
5. **提交审核**：后台填写截图、测试说明等提交，审核通过后点「发布」上线。

---

## 四、目录结构（关键部分）

```
med-reminder/
├── env/.env                          # VITE_APP_TITLE / VITE_WX_APPID 等
├── pages.config.ts                   # 全局样式 + tabBar 入口
├── uniCloud-aliyun/database/         # 云数据库 schema（需上传到云空间）
│   ├── medications.schema.json
│   └── records.schema.json
└── src/
    ├── utils/med.ts                  # 数据层：类型 + clientDB 增删改查 + 今日待办拼装
    ├── components/med-card/          # 今日打卡卡片组件
    ├── tabbar/config.ts              # 自定义 tabBar：今日 / 药品 / 记录
    └── pages/
        ├── index/index.vue           # 今日服药（首页）
        ├── meds/meds.vue             # 药品管理
        ├── med-edit/med-edit.vue     # 新增 / 编辑药品
        └── records/records.vue       # 打卡记录
```

> tabBar 使用 UnoCSS 图标（`i-carbon-*`），已在 `uno.config.ts` 的 `safelist` 注册，改图标时记得同步更新 safelist，否则小程序端会被 purge 掉。

---

## 五、后续可迭代

- 订阅消息定时提醒（到点推送该吃药）
- 药品库存 / 续药提醒
- 服药依从率统计图表
- 接入 uni-id 登录 + 收紧数据权限（见上文安全提示）

---

本项目基于开源模板 [unibest](https://unibest.tech/) 构建。

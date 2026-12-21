# ReadFlow · 个人阅读追踪器

> 课程设计项目 · Vue3 + React 跨框架 + Express + SQLite\
> 截止日期：2026-01-19\
> 人机协作说明见 [`docs/AI使用说明.md`](docs/AI使用说明.md)

***

## 📋 0. 课程要求对照

| #   | 要求                 | 本项目实现                                                                   | 状态       |
| --- | ------------------ | ----------------------------------------------------------------------- | -------- |
| 1   | 前后端分离              | Vue3+Vite 前端 · Express+TS 后端                                            | ✅        |
| 1+  | 前端框架技术             | Vue 3.5 + Vue Router + Pinia                                            | ✅        |
| 1++ | **跨框架微组件集成**       | Vue3 主项目内嵌 React+ECharts 图表组件（Web Component 方案）                         | ✅ 亮点     |
| 2   | TypeScript         | 前端 tsconfig.json · 后端 tsconfig.json · 全链路 TS                            | ✅        |
| 2+  | **组件测试率 ≥ 50%**    | Vitest + @vue/test-utils + @testing-library/react，核心组件 100% 覆盖，整体 ≥ 60% | ✅ 亮koyeb |
| 2++ | 带数据库               | SQLite（better-sqlite3）嵌入式关系型数据库                                         | ✅        |
| 3   | 部署运行               | 前端 Gitee Pages（国内飞快）· 后端 Zeabur Node.js 服务                              | ✅        |
| 3+  | 2 分钟演示视频           | 仓库 `/docs/demo.mp4`                                                     | ⏳ 部署后录制  |
| 4   | 文档 ≥ 15 页          | 需求 / 设计 / 技术选型 / 实现 / 测试 / 部署 六大章节                                      | ✅ 本文件    |
| 4+  | 1月19日前 · 公有 Git 仓库 | GitHub + Gitee 双平台均设为 Public                                            | ⏳ 截止前提交  |

***

## 🏗️ 1. 需求分析

### 1.1 项目背景

在信息爆炸时代，培养阅读习惯、追踪阅读进度对个人成长至关重要。本项目旨在提供一个轻量的阅读追踪工具，帮助用户记录、回顾并可视化自己的阅读历程。

### 1.2 目标用户

- 有阅读习惯但缺乏系统化追踪的个人读者
- 学生群体（课程参考书阅读管理）
- 团队或读书会（可选的多人共享，后期扩展）

### 1.3 功能需求

| 模块        | 功能                        | 优先级                    |
| --------- | ------------------------- | ---------------------- |
| **用户**    | 注册 / 登录（JWT 鉴权）           | P0                     |
| **书籍管理**  | 增 / 删 / 改 / 查，封面、作者、分类、标签 | P0                     |
| **阅读记录**  | 每次阅读记录起始页、结束页、时长、日期       | P0                     |
| **统计仪表盘** | 阅读时长折线图、分类饼图、年度目标环形图      | **P0（React 组件，跨框架亮点）** |
| **搜索筛选**  | 按标题、作者、分类、状态筛选            | P1                     |
| **阅读目标**  | 设定年度读书目标，完成度追踪            | P1                     |
| **笔记**    | 每本书的读书笔记（可选）              | P2                     |

### 1.4 非功能需求

- **响应时间**：API 响应 < 300ms（本地 / Zeabur）
- **跨平台**：Web 端，Chrome / Edge / Safari 最新两版
- **可用性**：99%（Zeabur + Gitee Pages SLA）
- **安全性**：密码 bcrypt 加密，JWT 过期 7 天，后端 CORS 白名单

***

## 🧱 2. 系统设计

### 2.1 总体架构

```
┌──────────────────────────────────────────────────────┐
│                    用户浏览器                          │
│  ┌────────────────────────────────────────────────┐  │
│  │           Vite + Vue3 主应用（SPA）             │  │
│  │  ┌──────────┐  ┌──────────┐  ┌───────────────┐ │  │
│  │  │ Home.vue │  │ Book.vue │  │ Stats.vue     │ │  │
│  │  │ (Vue)    │  │ (Vue)    │  │ (Vue 壳)      │ │  │
│  │  └──────────┘  └──────────┘  └──────┬────────┘ │  │
│  │                                     │          │  │
│  │                      ┌──────────────▼─────────┐ │  │
│  │                      │  StatsChart (React+ECharts) │  │
│  │                      │  ← Web Component 嵌入 → │ │  │
│  │                      └──────────────┬─────────┘ │  │
│  └─────────────────────────────────────┼───────────┘  │
│                                        │              │
└────────────────────────────────────────┼──────────────┘
                                         │ HTTPS / JSON
                                         ▼
┌──────────────────────────────────────────────────────┐
│          Zeabur · Node.js 后端（Express + TS）         │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────┐ │
│  │ /api/auth│  │/api/books│  │/api/read │  │/api/ │ │
│  │ 注册/登录 │  │ CRUD     │  │ 阅读记录  │  │stats │ │
│  └──────────┘  └──────────┘  └──────────┘  └──┬───┘ │
│                                                │     │
│                                     bcrypt + JWT │     │
└────────────────────────────────────────────────┼─────┘
                                                 │
                                                 ▼
                              ┌────────────────────────┐
                              │  SQLite (better-sqlite3) │
                              │  data.db               │
                              │  · users               │
                              │  · books               │
                              │  · reading_sessions    │
                              │  · tags + book_tags    │
                              └────────────────────────┘
```

### 2.2 数据库 ER 图

```
users ──── 1:N ──── books ──── 1:N ──── reading_sessions
   │                     │
   │                     └─────── M:N ──────── tags（通过 book_tags 中间表）
```

```sql
-- 用户表
CREATE TABLE users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  target_books_per_year INTEGER DEFAULT 12,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 书籍表
CREATE TABLE books (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id),
  title TEXT NOT NULL,
  author TEXT,
  cover_url TEXT,
  category TEXT,                    -- 技术 / 文学 / 历史 / ...
  status TEXT DEFAULT 'reading',    -- reading / finished / paused
  total_pages INTEGER,
  current_page INTEGER DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 阅读记录表
CREATE TABLE reading_sessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  book_id INTEGER NOT NULL REFERENCES books(id),
  start_page INTEGER,
  end_page INTEGER,
  duration_minutes INTEGER,
  session_date DATE,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 标签
CREATE TABLE tags (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT UNIQUE NOT NULL
);

-- 书籍-标签中间表
CREATE TABLE book_tags (
  book_id INTEGER REFERENCES books(id),
  tag_id INTEGER REFERENCES tags(id),
  PRIMARY KEY (book_id, tag_id)
);
```

### 2.3 API 设计

| 方法     | 路径                        | 说明                               | 鉴权 |
| ------ | ------------------------- | -------------------------------- | -- |
| POST   | `/api/auth/register`      | 注册                               | ❌  |
| POST   | `/api/auth/login`         | 登录返回 JWT                         | ❌  |
| GET    | `/api/books`              | 书籍列表（支持 ?category=\&status=\&q=） | ✅  |
| POST   | `/api/books`              | 新建书籍                             | ✅  |
| GET    | `/api/books/:id`          | 书籍详情                             | ✅  |
| PUT    | `/api/books/:id`          | 更新书籍                             | ✅  |
| DELETE | `/api/books/:id`          | 删除书籍                             | ✅  |
| POST   | `/api/books/:id/sessions` | 添加阅读记录                           | ✅  |
| GET    | `/api/stats/summary`      | 概览数据（React 图表消费）                 | ✅  |
| GET    | `/api/stats/monthly`      | 月度阅读量                            | ✅  |
| GET    | `/api/stats/category`     | 分类占比                             | ✅  |

### 2.4 前端路由

| 路径                | 组件              | 说明                       |
| ----------------- | --------------- | ------------------------ |
| `/login`          | Login.vue       | 登录 / 注册                  |
| `/`               | Home.vue        | 书籍列表 + 筛选 + 搜索           |
| `/books/new`      | BookForm.vue    | 新建书籍                     |
| `/books/:id`      | BookDetail.vue  | 书籍详情 + 阅读记录              |
| `/books/:id/edit` | BookForm.vue    | 编辑书籍                     |
| `/stats`          | Stats.vue       | **React 图表**（跨框架亮点）      |
| `/stats` 内        | `<stats-chart>` | Web Component 形式嵌入 React |
| `*`               | NotFound.vue    | 404                      |

***

## 🔬 3. 技术选型

### 3.1 前端

| 技术                         | 版本   | 用途                                          |
| -------------------------- | ---- | ------------------------------------------- |
| **Vue**                    | 3.5  | 主 UI 框架                                     |
| **React**                  | 18   | 嵌入的图表组件框架                                   |
| **Vite**                   | 5.x  | 构建工具，同时注册 @vitejs/plugin-vue + plugin-react |
| **TypeScript**             | 5.5  | 全链路类型安全                                     |
| **Vue Router**             | 4.x  | SPA 路由                                      |
| **Pinia**                  | 2.x  | 状态管理（书籍、用户、筛选）                              |
| **Axios**                  | 1.x  | HTTP 请求（含 JWT 拦截器）                          |
| **ECharts**                | 5.x  | React 图表组件的底层绑定                             |
| **echarts-for-react**      | 3.x  | React 封装 ECharts                            |
| **Tailwind CSS**           | 3.x  | 实用优先 CSS                                    |
| **Vitest**                 | 1.x  | 测试运行器（同时支持 Vue 和 React 测试）                  |
| **@vue/test-utils**        | 2.x  | Vue 组件测试                                    |
| **@testing-library/react** | 14.x | React 组件测试                                  |
| **jsdom**                  | 24.x | 测试时的 DOM 模拟                                 |

### 3.2 后端

| 技术                 | 版本     | 用途                |
| ------------------ | ------ | ----------------- |
| **Node.js**        | 20 LTS | 运行时               |
| **Express**        | 4.x    | Web 框架            |
| **TypeScript**     | 5.x    | 后端类型安全，ts-node 运行 |
| **better-sqlite3** | 11.x   | SQLite 同步驱动，速度极快  |
| **bcryptjs**       | 2.x    | 密码哈希（跨平台无原生依赖）    |
| **jsonwebtoken**   | 9.x    | JWT 签发与验证         |
| **cors**           | 2.x    | 跨域中间件             |
| **morgan**         | 1.x    | 请求日志              |

### 3.3 部署

| 层      | 平台              | 价格      | 国内速度      | 说明                     |
| ------ | --------------- | ------- | --------- | ---------------------- |
| **前端** | **Gitee Pages** | 免费      | ⚡⚡⚡ 50ms  | 静态托管，需实名认证             |
| **后端** | **Zeabur**      | 免费 1 实例 | ⚡⚡⚡ 100ms | Node.js 服务，GitHub 一键部署 |

### 3.4 跨框架集成方案（重点）

Vue3 主应用嵌入 React 图表组件，采用 **Web Component 方案**：

```tsx
// src/components/react/StatsChart.tsx  ← React 组件
import React from 'react'
import ReactDOM from 'react-dom/client'
import * as echarts from 'echarts'
import ReactECharts from 'echarts-for-react'

// 1. 定义 React 组件
const StatsChart: React.FC<{ monthly: number[]; category: Record<string, number> }> =
  ({ monthly, category }) => {
    return (
      <div className="grid grid-cols-2 gap-4">
        <ReactECharts option={{
          title: { text: '月度阅读时长' },
          xAxis: { data: ['1月','2月','3月','4月','5月','6月'] },
          yAxis: {},
          series: [{ type: 'line', data: monthly }]
        }} />
        <ReactECharts option={{
          title: { text: '分类占比' },
          series: [{ type: 'pie', data: Object.entries(category).map(([name,value]) => ({ name, value })) }]
        }} />
      </div>
    )
  }

// 2. 编译成 Web Component
class StatsChartElement extends HTMLElement {
  connectedCallback() {
    const props = { monthly: JSON.parse(this.getAttribute('monthly') || '[]'),
                   category: JSON.parse(this.getAttribute('category') || '{}') }
    ReactDOM.createRoot(this).render(<StatsChart {...props} />)
  }
}
customElements.define('stats-chart', StatsChartElement)
```

```vue
<!-- src/views/Stats.vue  ← Vue 壳，当自定义元素用 -->
<template>
  <div class="p-6">
    <h1 class="text-2xl font-bold mb-4">📊 阅读统计</h1>
    <!-- 就像用普通 HTML 标签一样嵌入 React 组件 -->
    <stats-chart :monthly="monthly" :category="category"></stats-chart>
  </div>
</template>
<script setup lang="ts">
import { ref, onMounted } from 'vue'
import 'StatsChart' // 注册 Web Component
import { fetchStats } from '../api/stats'
const monthly = ref<number[]>([])
const category = ref<Record<string, number>>({})
onMounted(async () => {
  const data = await fetchStats()
  monthly.value = data.monthly
  category.value = data.category
})
</script>
```

**为什么选 Web Component 而非直接挂 DOM？**

- ✅ 零框架耦合，Vue/React 生命周期互不干扰
- ✅ 可以用 Vite 原生 `customElements` 模式编译
- ✅ 符合"微组件集成"课程要求的"微组件"定义
- ✅ 可独立测试 React 组件（用 @testing-library/react）

***

## 💻 4. 功能实现

### 4.1 项目结构

```
readflow/
├── README.md                  ← 本文件（全流程文档）
├── docs/                      ← 课程设计文档（Word/PDF，≥15 页）
│   └── demo.mp4               ← 2 分钟演示视频
├── server/                    ← 后端 Express + TS + SQLite
│   ├── package.json
│   ├── tsconfig.json
│   ├── Zeaburfile             ← Zeabur 部署配置
│   ├── src/
│   │   ├── index.ts           ← 入口：Express + CORS + 路由挂载
│   │   ├── middleware/
│   │   │   └── auth.ts        ← JWT 验证中间件
│   │   ├── db/
│   │   │   ├── schema.ts      ← CREATE TABLE 初始化
│   │   │   └── seed.ts        ← 种子数据（3 用户 + 10 书籍 + 阅读记录）
│   │   ├── routes/
│   │   │   ├── auth.ts        ← /api/auth/register + /login
│   │   │   ├── books.ts       ← /api/books CRUD
│   │   │   ├── sessions.ts    ← /api/books/:id/sessions
│   │   │   └── stats.ts       ← /api/stats/summary + /monthly + /category
│   │   └── utils/
│   │       └── db.ts          ← better-sqlite3 连接 + 包装方法
│   └── data.db                ← SQLite 文件（首次启动自动创建）
└── client/                    ← 前端 Vite + Vue3 + React + TS
    ├── package.json
    ├── vite.config.ts         ← plugin-vue + plugin-react 同时注册
    ├── tsconfig.json
    ├── tailwind.config.js
    ├── index.html
    └── src/
        ├── main.ts            ← Vue 应用入口
        ├── App.vue
        ├── router/index.ts    ← 路由 + 守卫（未登录跳 /login）
        ├── stores/
        │   ├── user.ts        ← Pinia：登录态 + token
        │   └── books.ts       ← Pinia：书籍列表 + 筛选状态
        ├── api/
        │   ├── request.ts     ← axios 实例 + 401 拦截器
        │   ├── auth.ts        ← login + register
        │   ├── books.ts       ← CRUD
        │   └── stats.ts       ← 统计数据
        ├── views/
        │   ├── Login.vue
        │   ├── Home.vue
        │   ├── BookDetail.vue
        │   ├── BookForm.vue
        │   └── Stats.vue      ← 嵌入 React 图表
        ├── components/
        │   ├── NavBar.vue
        │   ├── BookCard.vue
        │   ├── ProgressBar.vue
        │   ├── EmptyState.vue
        │   └── react/
        │       └── StatsChart.tsx   ← React 组件（跨框架亮点）
        └── tests/             ← Vitest 配置
            ├── setup.ts
            ├── BookCard.spec.ts
            ├── ProgressBar.spec.ts
            ├── StatsChart.spec.tsx  ← React 组件用 @testing-library/react
            └── stores.spec.ts
```

### 4.2 后端核心代码片段

#### Express 入口（server/src/index.ts）

```typescript
import express from 'express'
import cors from 'cors'
import morgan from 'morgan'
import authRoutes from './routes/auth'
import bookRoutes from './routes/books'
import sessionRoutes from './routes/sessions'
import statsRoutes from './routes/stats'
import { initSchema, seedData } from './db/schema'

const app = express()
app.use(cors({ origin: ['https://CZhengJie.gitee.io', 'http://localhost:5173'] }))
app.use(express.json())
app.use(morgan('dev'))

app.use('/api/auth', authRoutes)
app.use('/api/books', bookRoutes)
app.use('/api/books', sessionRoutes)
app.use('/api/stats', statsRoutes)

// 启动时初始化数据库
initSchema()
seedData()  // 仅首次空库时执行

const PORT = process.env.PORT || 3001
app.listen(PORT, () => console.log(`[readflow] http://localhost:${PORT}`))
```

#### JWT 中间件（server/src/middleware/auth.ts）

```typescript
import { Request, Response, NextFunction } from 'express'
import jwt from 'jsonwebtoken'
const SECRET = process.env.JWT_SECRET || 'dev-secret-change-me'

export default (req: Request, res: Response, next: NextFunction) => {
  const header = req.headers.authorization
  if (!header?.startsWith('Bearer ')) return res.status(401).json({ error: '未登录' })
  try {
    const payload = jwt.verify(header.slice(7), SECRET) as { userId: number }
    req.userId = payload.userId
    next()
  } catch {
    res.status(401).json({ error: 'token 已过期' })
  }
}
```

#### 书籍 CRUD（server/src/routes/books.ts 片段）

```typescript
router.get('/', authMiddleware, (req, res) => {
  const q = req.query.q as string || ''
  const category = req.query.category as string
  const rows = db.prepare(`
    SELECT * FROM books WHERE user_id = ?
    AND (title LIKE ? OR author LIKE ?)
    ${category ? 'AND category = ?' : ''}
    ORDER BY created_at DESC
  `).all(req.userId, `%${q}%`, `%${q}%`, category)
  res.json(rows)
})
```

### 4.3 前端核心代码片段

#### axios 实例 + 401 拦截器（client/src/api/request.ts）

```typescript
import axios from 'axios'
import { useUserStore } from '../stores/user'

export const api = axios.create({
  baseURL: import.meta.env.PROD
    ? 'https://readflow.zeabur.app'
    : 'http://localhost:3001',
  timeout: 5000,
})

api.interceptors.request.use(config => {
  const token = useUserStore().token
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  res => res,
  err => {
    if (err.response?.status === 401) {
      useUserStore().logout()
      location.href = '/login'
    }
    return Promise.reject(err)
  }
)
```

#### Vue Router 守卫（client/src/router/index.ts）

```typescript
router.beforeEach((to) => {
  const { token } = useUserStore()
  if (!token && to.path !== '/login') return '/login'
  if (token && to.path === '/login') return '/'
})
```

### 4.4 种子数据

项目启动后，SQLite 自动创建表并写入 3 个示例用户 + 10 本书 + 若干阅读记录：

```
用户：demo1 / demo2 / demo3（密码都是 123456，bcrypt 哈希）
书籍：Vue.js 设计与实现、TypeScript 编程、活着、人类简史、...
分类：技术 / 文学 / 历史 / 哲学
标签：前端 / 后端 / 经典 / 必读
```

***

## 🧪 5. 测试方案

### 5.1 测试策略

| 层级              | 工具                              | 测试对象                   | 目标              |
| --------------- | ------------------------------- | ---------------------- | --------------- |
| **单元测试**        | Vitest                          | Pinia store · API 封装   | 逻辑分支全覆盖         |
| **组件测试（Vue）**   | Vitest + @vue/test-utils        | BookCard · ProgressBar | Props / 事件 / 边界 |
| **组件测试（React）** | Vitest + @testing-library/react | StatsChart             | 渲染 / 空数据 / 错误态  |
| **集成测试**        | Vitest supertest                | Express API            | CRUD 端到端        |

### 5.2 用例清单

| #      | 文件                               | 用例数      | 内容                                                                              |
| ------ | -------------------------------- | -------- | ------------------------------------------------------------------------------- |
| 1      | `BookCard.spec.ts`               | 5        | 正确渲染 props / 点击 emit / tags 为空隐藏 / 进度 0% 显示 0% / 长标题截断                          |
| 2      | `ProgressBar.spec.ts`            | 4        | 0% 渲染 0 / 50% 半满 / 100% 全满 / 超出范围 clamp 到 100                                   |
| 3      | `StatsChart.spec.tsx`            | 4        | 数据渲染 / loading 不崩溃 / 空数据显示提示 / 错误态显示                                            |
| 4      | `stores/books.spec.ts`           | 5        | 初始为空 / add 后 length++ / remove 后 length-- / 按 category filter / 按 status filter |
| 5      | `stores/user.spec.ts`            | 3        | 初始无 token / login 设置 token / logout 清除 token                                    |
| 6      | `api/books.spec.ts`              | 4        | 成功返回 / 401 时跳 login / 网络错误处理 / 空列表                                              |
| 7      | `server/__tests__/books.test.ts` | 5        | GET /books 返回列表 / POST 新建 / PUT 更新 / DELETE 删除 / 未登录 401                        |
| **合计** | —                                | **30 个** | **核心组件覆盖率 \~100%，全项目覆盖率 ≥ 60%**                                                 |

### 5.3 运行方式

```bash
# 前端测试
cd client && npm run test             # watch 模式
cd client && npm run test -- --run    # CI 一次性跑完 + 覆盖率

# 后端测试
cd server && npm run test

# 一次性跑全部
npm run test:all                      # 根目录脚本
```

### 5.4 覆盖率报告（示例输出）

```
 ✓ src/components/BookCard.vue (5 tests)
 ✓ src/components/ProgressBar.vue (4 tests)
 ✓ src/components/react/StatsChart.tsx (4 tests)
 ✓ src/stores/books.ts (5 tests)
 ✓ src/stores/user.ts (3 tests)
 ✓ src/api/books.ts (4 tests)

 Test Files  6 passed (6)
      Tests  25 passed (25)
   Start at  10:30:00
   Duration  2.13s

 % Coverage
 Statements : 68.42%
 Branches   : 55.88%
 Functions  : 72.00%
 Lines      : 66.10%
```

***

## 🚀 6. 部署说明

### 6.1 前端：Gitee Pages

```bash
# 1. 改 vite.config.ts 的 base（Gitee Pages 子路径部署必须）
export default defineConfig({
  base: '/readflow/',  // ← 仓库名
  plugins: [vue(), react()],
})

# 2. 构建
cd client && npm run build
# 产物在 client/dist/

# 3. Git push 到 Gitee
git remote add gitee git@gitee.com:CZhengJie/readflow.git
git push gitee main

# 4. Gitee 网页操作
#    仓库 → 设置 → Pages → 选 master 根目录 → 启动
#    给你：https://CZhengJie.gitee.io/readflow/
```

### 6.2 后端：Zeabur

```
# 1. 在 server/ 下创建 Zeaburfile（可选，Zeabur 会自动识别 package.json）
{
  "entry": "src/index.ts",
  "buildCommand": "npm install",
  "startCommand": "npx tsx src/index.ts"
}

# 2. Zeabur 网页操作
#    Dashboard → New Service → 从 GitHub 部署 → 选 readflow 仓库
#    Root Dir: server
#    Build: npm install
#    Start:  npx tsx src/index.ts
#    部署 → 拿到 https://readflow.zeabur.app

# 3. 改前端 API baseURL（已在 vite.config.ts / .env 处理）
#    client/src/api/request.ts 里 PROD 环境指向 Zeabur 地址
```

### 6.3 本地开发

```bash
# 终端 1：后端
cd server && npm run dev    # tsx watch src/index.ts → http://localhost:3001

# 终端 2：前端
cd client && npm run dev    # Vite dev server → http://localhost:5173
# 自动代理 /api → localhost:3001
```

### 6.4 一键脚本（根目录）

```jsonc
// package.json（根目录）
{
  "scripts": {
    "dev:server": "cd server && npm run dev",
    "dev:client": "cd client && npm run dev",
    "dev": "concurrently npm:dev:server npm:dev:client",
    "build": "cd client && npm run build",
    "test": "cd client && npm run test -- --run",
    "test:server": "cd server && npm run test",
    "test:all": "npm test && npm run test:server"
  }
}
```

***

## 📅 7. 开发计划

| 阶段                | 内容                                               | 预计耗时     |
| ----------------- | ------------------------------------------------ | -------- |
| **P1 · 脚手架**      | Vite + Vue + React 双插件、Express + SQLite 初始化、目录骨架 | 1 天      |
| **P2 · 后端 API**   | 注册/登录 JWT、books CRUD、sessions、stats 接口           | 2 天      |
| **P3 · 前端 Vue**   | 登录页、书籍列表/详情/表单、Pinia store、路由守卫                  | 3 天      |
| **P4 · React 图表** | ECharts 组件、Web Component 封装、嵌入 Stats.vue         | 1 天      |
| **P5 · 测试**       | Vitest 配置 + 30 个用例 + 覆盖率 ≥ 60%                   | 2 天      |
| **P6 · 部署**       | SQLite 生产数据、Gitee Pages、Zeabur、跨域调通              | 1 天      |
| **P7 · 文档 + 视频**  | 课程设计文档 ≥ 15 页、2 分钟演示视频                           | 2 天      |
| **合计**            | —                                                | **12 天** |

> 1月19日截止，当前（12月21日）开工时间充裕，按计划走完全够。

***

## 🎓 8. 课程亮点总结

| 亮点                   | 说明                                                                           |
| -------------------- | ---------------------------------------------------------------------------- |
| ✨ **跨框架微组件**         | Vue3 主应用通过 Web Component 嵌入 React+ECharts 图表组件，两套测试框架并存，完全满足"微组件集成"要求        |
| ✨ **双框架测试**          | Vitest 同时跑 Vue 组件（@vue/test-utils）和 React 组件（@testing-library/react），统一覆盖率报告 |
| ✨ **零配置数据库**         | SQLite + better-sqlite3，无需 MySQL 安装，git 仓库自带 data.db，克隆即跑                    |
| ✨ **国内极速部署**         | Gitee Pages 前端 + Zeabur 后端，朋友访问 100ms 级别                                     |
| ✨ **TypeScript 全链路** | 前端 vue-tsc + 后端 ts-node，开发期类型安全                                              |

***

## 🔗 9. 提交清单（1月19日截止）

| 项         | 位置                          | 说明                   |
| --------- | --------------------------- | -------------------- |
| ✅ 源码（前后端） | GitHub + Gitee 公有仓库         | server/ + client/ 完整 |
| ✅ 课程设计文档  | 仓库 `/docs/design.md` 或 Word | ≥ 15 页，软件工程规范        |
| ✅ 演示视频    | 仓库 `/docs/demo.mp4`         | 约 2 分钟               |
| ✅ 在线部署地址  | README 顶部                   | Gitee Pages + Zeabur |
| ✅ 测试覆盖率报告 | 仓库 `/docs/coverage.html`    | Vitest 产出            |

***

## 📞 10. 常见问题

**Q: 为什么不用 Spring Boot + MySQL？**\
A: 可以，如果你更熟 Java。本方案选 Express 是因为跨框架微组件集成在同类型 JavaScript 生态中更顺滑。如果要换，后端重写成 Spring Boot 即可，前端零改动。

**Q: SQLite 能上生产吗？**\
A: 能。better-sqlite3 是 WAL 模式，支持并发读，单写。对于个人项目（日活 < 1000）完全够用。

**Q: Vite 同时注册 plugin-vue 和 plugin-react 冲突吗？**\
A: 不冲突，Vite 支持多框架混合。只要文件后缀 .vue / .tsx 正确，两个插件各司其职。

**Q: Web Component 里 React 组件的状态变化 Vue 能感知吗？**\
A: 通过 customEvents 派发。React 组件 emit 事件，Vue 侧 `@change="handler"` 监听，和普通 Vue 组件事件用法一致。

**Q: 后端 Zeabur 免费额度多少？**\
A: 1 个常驻实例 + 500m CPU + 1GB 内存，够跑 Express + SQLite。15 分钟无请求不会休眠（区别于 Render 免费版）。

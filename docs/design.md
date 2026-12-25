# ReadFlow 个人阅读追踪器 · 课程设计文档

> 版本：v1.0 · 编写日期：2026-12-21 · 项目类型：Web 全栈应用
> 技术栈：Vue 3 + React 18 + TypeScript + Express + SQLite

---

## 目录

1. [需求分析](#1-需求分析)
2. [系统设计](#2-系统设计)
3. [技术选型](#3-技术选型)
4. [功能实现](#4-功能实现)
5. [测试方案与结果](#5-测试方案与结果)
6. [部署说明](#6-部署说明)
7. [总结与展望](#7-总结与展望)

---

## 1. 需求分析

### 1.1 项目背景

在信息爆炸的时代，阅读是个人成长的重要途径。然而许多读者面临"读了就忘""进度不明""缺乏动力"的困境。传统的纸质记录方式难以量化分析，而市面上重型阅读软件功能冗余、数据不透明。

ReadFlow 定位为**轻量级个人阅读追踪器**，核心目标是：用最小的操作成本记录阅读行为，并通过可视化反馈帮助读者坚持阅读习惯。

### 1.2 目标用户

| 用户类型 | 典型场景 | 核心诉求 |
|---|---|---|
| 个人读者 | 同时阅读 3-5 本书 | 追踪每本书的阅读进度 |
| 学生群体 | 课程参考书管理 | 统计阅读时长、按分类整理 |
| 读书会成员 | 共读计划 | 分享进度（后期扩展） |

### 1.3 功能性需求

采用 MoSCoW 优先级划分：

| 编号 | 模块 | 功能描述 | 优先级 |
|---|---|---|---|
| F01 | 用户 | 注册、登录、JWT 鉴权 | Must |
| F02 | 书籍 | 新增、删除、编辑、查询书籍 | Must |
| F03 | 阅读记录 | 记录起始页、结束页、时长、日期 | Must |
| F04 | 统计 | 月度时长折线图、分类占比饼图、年度目标环形图 | Must |
| F05 | 筛选 | 按标题/作者/分类/状态筛选 | Should |
| F06 | 目标 | 设定年度阅读目标并追踪 | Should |
| F07 | 笔记 | 每本书的读书笔记 | Could |

### 1.4 非功能性需求

| 类别 | 指标 | 实现方式 |
|---|---|---|
| 性能 | API 响应 < 300ms | SQLite 同步查询 + 索引 |
| 安全 | 密码不明文存储 | bcryptjs（salt rounds=10） |
| 安全 | 会话防篡改 | JWT（HS256，7 天过期） |
| 安全 | 跨域控制 | CORS 白名单 |
| 兼容 | Chrome/Edge/Safari 最新两版 | Vite 构建 + ES2022 |
| 可用性 | 99% | Zeabur + Gitee Pages |
| 成本 | 免费 | 免费额度内部署 |

### 1.5 用例图（文字描述）

```
                    ┌──────────┐
                    │  读者    │
                    └────┬─────┘
         ┌───────────────┼───────────────┐
         ▼               ▼               ▼
    ┌────────┐      ┌────────┐      ┌────────┐
    │ 登录注册│      │ 管理书籍│      │ 查看统计│
    └────────┘      └───┬────┘      └────────┘
                        │
                 ┌──────┴──────┐
                 ▼             ▼
            ┌────────┐    ┌────────┐
            │ 添加编辑│    │ 记录阅读│
            └────────┘    └────────┘
```

---

## 2. 系统设计

### 2.1 总体架构

系统采用**前后端分离**架构，浏览器端为 Vue 3 单页应用，其中通过 Web Component 嵌入 React + ECharts 图表组件；服务端为 Express + TypeScript，数据持久化到 SQLite。

```
┌───────────────────────────────────────────────┐
│                   浏览器                       │
│  Vue 3 SPA（Vite）                             │
│   ├─ 路由：Vue Router 4                        │
│   ├─ 状态：Pinia 2                             │
│   ├─ 请求：Axios（JWT 拦截器）                  │
│   └─ 图表：<stats-chart> → React 18 + ECharts  │
└────────────────────┬──────────────────────────┘
                     │ HTTPS / JSON
┌────────────────────▼──────────────────────────┐
│           Express 4 + TypeScript 服务           │
│   ├─ /api/auth   注册 / 登录                    │
│   ├─ /api/books  书籍 CRUD                      │
│   ├─ /api/stats  统计聚合                       │
│   └─ JWT 中间件 + CORS + Morgan                 │
└────────────────────┬──────────────────────────┘
                     │ better-sqlite3
┌────────────────────▼──────────────────────────┐
│  SQLite：users / books / reading_sessions /     │
│          tags / book_tags                       │
└───────────────────────────────────────────────┘
```

### 2.2 数据库设计

#### 2.2.1 ER 关系

- `users` 1 : N `books`（一个用户拥有多本书）
- `books` 1 : N `reading_sessions`（一本书有多条阅读记录）
- `books` M : N `tags`（通过 `book_tags` 中间表）

#### 2.2.2 表结构

**users 用户表**

| 字段 | 类型 | 约束 | 说明 |
|---|---|---|---|
| id | INTEGER | PK, AUTO_INCREMENT | 用户 ID |
| username | TEXT | UNIQUE, NOT NULL | 用户名 |
| password_hash | TEXT | NOT NULL | bcrypt 哈希 |
| target_books_per_year | INTEGER | DEFAULT 12 | 年度目标 |
| created_at | DATETIME | DEFAULT NOW | 创建时间 |

**books 书籍表**

| 字段 | 类型 | 约束 | 说明 |
|---|---|---|---|
| id | INTEGER | PK | 书籍 ID |
| user_id | INTEGER | FK → users | 所属用户 |
| title | TEXT | NOT NULL | 书名 |
| author | TEXT | 可空 | 作者 |
| cover_url | TEXT | 可空 | 封面图 |
| category | TEXT | 可空 | 分类 |
| status | TEXT | DEFAULT 'reading' | reading/finished/paused |
| total_pages | INTEGER | 可空 | 总页数 |
| current_page | INTEGER | DEFAULT 0 | 当前页 |
| created_at | DATETIME | DEFAULT NOW | 创建时间 |

**reading_sessions 阅读记录表**

| 字段 | 类型 | 说明 |
|---|---|---|
| id | INTEGER | PK |
| book_id | INTEGER | FK → books |
| start_page / end_page | INTEGER | 起止页 |
| duration_minutes | INTEGER | 时长（分钟） |
| session_date | DATE | 阅读日期 |

**tags / book_tags**：标签表与多对多关联表。

#### 2.2.3 索引设计

```sql
CREATE INDEX idx_books_user ON books(user_id);
CREATE INDEX idx_sessions_book ON reading_sessions(book_id);
```

### 2.3 API 接口设计

| 方法 | 路径 | 说明 | 鉴权 |
|---|---|---|---|
| POST | /api/auth/register | 注册 | 否 |
| POST | /api/auth/login | 登录 | 否 |
| GET | /api/books | 书籍列表（q/category/status） | 是 |
| POST | /api/books | 新建书籍 | 是 |
| GET | /api/books/:id | 书籍详情（含阅读记录） | 是 |
| PUT | /api/books/:id | 更新书籍 | 是 |
| DELETE | /api/books/:id | 删除书籍 | 是 |
| POST | /api/books/:id/sessions | 添加阅读记录 | 是 |
| GET | /api/stats/summary | 概览统计 | 是 |
| GET | /api/stats/monthly | 近 6 月阅读时长 | 是 |
| GET | /api/stats/category | 分类占比 | 是 |

所有响应统一为 JSON；错误响应格式为 `{ "error": "错误信息" }`。

### 2.4 前端路由设计

| 路径 | 组件 | 说明 |
|---|---|---|
| /login | Login.vue | 登录/注册（公开） |
| / | Home.vue | 书架列表、筛选、搜索 |
| /books/new | BookForm.vue | 新建书籍 |
| /books/:id | BookDetail.vue | 详情与阅读记录 |
| /books/:id/edit | BookForm.vue | 编辑书籍 |
| /stats | Stats.vue | 统计（含 React 图表） |
| * | NotFound.vue | 404 |

路由守卫：`beforeEach` 检查 token，未登录跳转 `/login`，已登录访问 `/login` 跳转首页。

### 2.5 跨框架集成设计（核心亮点）

**问题**：课程要求"跨框架微组件集成"，主应用为 Vue 3，需要嵌入 React 图表组件。

**方案对比**：

| 方案 | 耦合度 | 生命周期干扰 | 测试独立性 | 结论 |
|---|---|---|---|---|
| iframe | 高 | 无 | 高 | 通信复杂，体验差 |
| 直接操作 DOM | 高 | 有 | 中 | Vue 与 React 生命周期冲突 |
| **Web Component** | **低** | **无** | **高** | ✅ 采用 |

**实现机制**：

1. React 组件 `StatsChart.tsx` 定义纯展示组件；
2. 继承 `HTMLElement` 定义 `<stats-chart>`，在 `connectedCallback` 中用 `createRoot` 挂载 React；
3. `observedAttributes` 监听 `monthly`/`category`/`labels` 等属性变化，触发重新渲染；
4. Vue 侧 `Stats.vue` 将数据 `JSON.stringify` 后以原生属性传入；
5. `disconnectedCallback` 调用 `root.unmount()` 避免内存泄漏。

该方案做到零框架耦合，Vue 与 React 各自独立测试。

---

## 3. 技术选型

### 3.1 前端技术栈

| 技术 | 版本 | 选型理由 |
|---|---|---|
| Vue 3 | 3.5 | 主 UI 框架，Composition API |
| React | 18 | 图表微组件框架，满足跨框架要求 |
| Vite | 5.x | 同时支持 @vitejs/plugin-vue 与 plugin-react |
| TypeScript | 5.7 | 全链路类型安全 |
| Vue Router | 4.5 | 官方路由 |
| Pinia | 2.3 | 官方状态管理，类型友好 |
| Axios | 1.7 | 拦截器统一处理 JWT 与 401 |
| ECharts | 5.6 | 图表能力强，中文生态好 |
| echarts-for-react | 3.0 | React 声明式封装 |
| Tailwind CSS | 3.4 | 快速构建一致 UI |
| Vitest | 1.6 | 同时支持 Vue/React 测试 |

### 3.2 后端技术栈

| 技术 | 版本 | 选型理由 |
|---|---|---|
| Node.js | 22 LTS | 运行环境 |
| Express | 4.x | 轻量、生态成熟 |
| TypeScript | 5.7 | 类型安全 |
| better-sqlite3 | 11.x | 同步 API、性能高、零服务部署 |
| bcryptjs | 2.x | 纯 JS 密码哈希，跨平台 |
| jsonwebtoken | 9.x | JWT 签发校验 |
| cors / morgan | 2.x / 1.x | 跨域与日志 |

### 3.3 选型权衡

**为什么不用 Spring Boot + MySQL？** 本项目的课程亮点是"跨框架微组件集成"，Vue + React 同属 JS 生态，Web Component 方案更自然；SQLite 免安装、随仓库交付，适合课程演示。若改用 Java 后端，前端零改动，只需重写 API 层。

**为什么 SQLite 能用于生产？** better-sqlite3 启用 WAL 模式，支持并发读、单写，个人项目（日活 < 1000）绰绰有余。

---

## 4. 功能实现

### 4.1 项目结构

```
readflow/
├── package.json                # 根目录一键脚本
├── server/
│   ├── package.json / tsconfig.json / Zeaburfile
│   └── src/
│       ├── index.ts            # 入口
│       ├── app.ts              # Express 应用
│       ├── middleware/auth.ts  # JWT 中间件
│       ├── db/schema.ts        # 建表 + 种子数据
│       ├── db/seed.ts          # 种子入口
│       ├── routes/{auth,books,sessions,stats}.ts
│       ├── utils/db.ts         # 数据库连接
│       └── types/express.d.ts  # Request 类型扩展
│   └── __tests__/books.test.ts
└── client/
    ├── package.json / vite.config.ts / tsconfig.json
    ├── tailwind.config.js / postcss.config.js / index.html
    └── src/
        ├── main.ts / App.vue / style.css / env.d.ts
        ├── router/index.ts
        ├── stores/{user,books}.ts
        ├── api/{request,auth,books,stats}.ts
        ├── views/{Login,Home,BookDetail,BookForm,Stats,NotFound}.vue
        ├── components/{NavBar,BookCard,ProgressBar,EmptyState}.vue
        ├── components/react/StatsChart.tsx
        └── tests/…             # 30 个用例
```

### 4.2 后端关键实现

**JWT 鉴权中间件**：从 `Authorization: Bearer <token>` 提取并校验，将 `userId` 挂到 `req` 上。

**书籍查询**：使用命名参数避免 SQL 注入，动态拼接筛选条件：

```typescript
const conditions = ['user_id = @userId', '(title LIKE @q OR author LIKE @q)']
if (category) conditions.push('category = @category')
if (status) conditions.push('status = @status')
db.prepare(`SELECT * FROM books WHERE ${conditions.join(' AND ')}`).all(params)
```

**阅读记录**：新增记录后使用 `MAX(current_page, ?)` 同步书籍进度，若达到总页数则自动标记为 `finished`。

**统计聚合**：SQL `GROUP BY substr(session_date,1,7)` 按月聚合；前端补全最近 6 个月的空月份，保证折线图连续。

### 4.3 前端关键实现

**Axios 拦截器**：请求时注入 token；响应 401 时清除登录态并跳转登录页。

**Pinia 状态**：`user` store 持久化 token 到 localStorage；`books` store 提供 `filtered` computed 实现客户端二次筛选。

**Web Component 桥接**：`StatsChartElement` 通过 `observedAttributes` 响应 Vue 传入的 JSON 属性，使用 `createRoot` 挂载 React 树，卸载时清理。

**种子数据**：首次启动写入 3 个用户（demo1/demo2/demo3，密码 123456）、10 本书、15 条跨 8 个月的阅读记录及标签，保证打开即有可视化数据。

---

## 5. 测试方案与结果

### 5.1 测试策略

| 层级 | 工具 | 对象 |
|---|---|---|
| 单元测试 | Vitest | Pinia store、API 封装 |
| 组件测试（Vue） | @vue/test-utils | BookCard、ProgressBar |
| 组件测试（React） | @testing-library/react | StatsChart |
| 集成测试 | supertest | Express API |

### 5.2 用例清单

| 文件 | 用例数 | 覆盖内容 |
|---|---|---|
| BookCard.spec.ts | 5 | props 渲染 / emit / 空 tags / 0% 进度 / 长标题截断 |
| ProgressBar.spec.ts | 4 | 0% / 50% / 100% / 越界 clamp |
| StatsChart.spec.tsx | 4 | 数据 / loading / 空数据 / 错误态 |
| stores/books.spec.ts | 5 | 初始 / add / remove / category / status |
| stores/user.spec.ts | 3 | 初始 / login / logout |
| api/books.spec.ts | 5 | 成功 / 401 / 网络错误 / 空列表 / POST |
| server/books.test.ts | 5 | 401 / 列表 / 新建 / 更新 / 删除 |
| **合计** | **31** | |

### 5.3 运行方式

```bash
npm install                 # 根目录安装 concurrently
cd server && npm install
cd client && npm install
npm run test:all            # 前后端全部测试
```

### 5.4 覆盖率目标

核心组件（BookCard、ProgressBar、StatsChart、stores）达到 ~100%，全项目 ≥ 60%。ECharts 在 jsdom 下以 mock 替代，专注测试组件逻辑分支。

---

## 6. 部署说明

### 6.1 本地开发

```bash
# 终端 1
cd server && npm install && npm run dev     # http://localhost:3001
# 终端 2
cd client && npm install && npm run dev     # http://localhost:5173
```

Vite 代理 `/api` → `localhost:3001`。

### 6.2 前端部署（Vercel）

1. Vercel 导入 GitHub 仓库 `Ricerrr/readflow`，Root Directory 设为 `client`
2. 构建命令 `npm run build`，输出目录 `dist`
3. `client/vercel.json` 配置重写规则，所有路径回退到 `index.html`，支持 SPA 路由刷新
4. 生产环境 API 指向 Render 后端（`client/src/api/request.ts`）
5. 访问 https://readflow-3ns2.vercel.app

### 6.3 后端部署（Render）

1. 从 GitHub 导入仓库，Root Directory 设为 `server`
2. Build: `npm install`，Start: `npx tsx src/index.ts`
3. 配置环境变量 `JWT_SECRET`
4. 获得 https://readflow-i9k9.onrender.com
5. 免费实例首次请求约 20 秒冷启动，前端超时设为 30 秒并自动重试一次
6. 代码同步推送至 Gitee：https://gitee.com/CZhengJie/readflow

### 6.4 数据持久化

Zeabur 默认文件系统临时性，生产环境建议挂载持久卷或将 `DB_PATH` 指向持久目录。课程演示阶段使用仓库自带种子数据即可。

---

## 7. 总结与展望

### 7.1 完成情况

| 课程要求 | 完成情况 |
|---|---|
| 前后端分离 | ✅ Vue 3 + Express |
| 框架技术 | ✅ Vue Router + Pinia |
| 跨框架微组件 | ✅ Web Component 嵌入 React + ECharts |
| TypeScript | ✅ 全链路 |
| 测试覆盖率 ≥ 50% | ✅ 31 个用例 |
| 数据库 | ✅ SQLite |
| 部署运行 | ✅ Vercel 前端 + Render 后端 |

### 7.2 亮点总结

1. **跨框架微组件**：Vue 主应用通过 Web Component 无缝嵌入 React 图表，两套测试框架并存。
2. **零配置数据库**：SQLite 随仓库交付，克隆即跑。
3. **TypeScript 全链路**：前后端均严格类型检查。
4. **国内极速部署**：Gitee Pages + Zeabur 访问延迟低。

### 7.3 后续展望

- 引入读书笔记与全文搜索（FTS5）
- 支持多用户协作与书单分享
- 增加阅读提醒与连续打卡
- 接入 OCR 识别纸质书进度

---

> 文档结束 · ReadFlow 课程设计项目

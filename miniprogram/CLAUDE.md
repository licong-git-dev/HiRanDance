# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 项目概述

**Hi~燃舞舞** (hi-ran-dance) 是一个舞蹈工作室微信小程序，支持课程浏览、预约、课时充值/消费、以及多角色管理（学生、老师、管理员）。

- **AppID**: `wx1224fb41271c31b5`
- **云开发环境**: `cloudbase-8g8b37buhfrya6ac`
- **技术栈**: JavaScript (ES6)、WXML 模板、WXSS 样式
- **基础库版本**: 3.7.0

## 开发环境

本项目完全在**微信开发者工具**中运行，无 npm、无打包工具、无 CLI 构建流程。

- **编译**: 微信开发者工具中点击「编译」按钮
- **预览**: 点击「预览」生成二维码，用微信扫码查看
- **部署云函数**: 右键点击云函数文件夹 → 「上传并部署：云端安装依赖」
- **调试**: 使用微信开发者工具内置的 DevTools 面板

项目未配置测试命令、代码检查工具或 CI 流水线。

## 架构

### 三层结构

1. **前端（小程序页面）** — `pages/` 下共 21 个页面，每个页面一个目录，包含 `.js`、`.wxml`、`.wxss`、`.json` 四个文件
2. **后端（云函数）** — `cloudfunctions/` 下共 17 个 Serverless 函数，每个包含 `index.js` + `package.json`，使用 `wx-server-sdk`
3. **数据库** — 微信云数据库，7 个集合：`users`、`orders`、`credits_history`、`courses`、`schedules`、`bookings`、`packages`

### 页面按角色划分

- **学生页面**（含 TabBar 页和详情页）：`home`、`courses`、`course-detail`、`booking`、`my-bookings`、`membership`、`credits`、`profile`
- **老师页面**：`pages/teacher/{schedule,students,checkin,income,course-edit,profile}/`
- **管理员页面**：`pages/admin/{dashboard,users,courses,finance,settings}/`

### TabBar（4 个标签）

首页 (`pages/home/home`) → 约课 (`pages/courses/courses`) → 会员卡 (`pages/membership/membership`) → 我的 (`pages/profile/profile`)

### 全局入口 (`app.js`)

`app.js` 是应用入口，核心职责：
- 云开发初始化（`wx.cloud.init`）
- 登录认证：`login()`、`phoneLogin()`、`mockLogin()`（云开发不可用时的降级方案）
- 角色管理：`switchRole()`、`isTeacher()`、`isAdmin()`
- 云函数调用封装：`callFunction(name, data)` 对 `wx.cloud.callFunction` 做了统一的 `{code: 0, data}` 响应处理
- 旧接口兼容：`request(options)` 将 URL 路径映射到对应的云函数名称

### 全局数据 (`app.globalData`)

- `userInfo` — 当前用户对象
- `openid` — 微信用户标识
- `userRole` — `'student'` | `'teacher'` | `'admin'`
- `cloudReady` — 云开发 SDK 是否初始化成功
- `db` — 云数据库引用

### 云函数规范

`cloudfunctions/<name>/index.js` 统一遵循以下模式：
```javascript
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  // ... 业务逻辑
  return { code: 0, data: { ... } }  // 成功
  // 或: return { code: -1, message: '...' }  // 失败
}
```

### 工具函数 (`utils/util.js`)

各页面共用的辅助函数：
- 日期格式化：`formatDate()`、`getFriendlyDate()`、`getWeekDay()`
- 数据映射：`categoryMap`（少儿/成人/中老年）、`difficultyMap`（入门/进阶/高阶）、`bookingStatusMap`
- UI 提示封装：`showLoading()`、`showSuccess()`、`showError()`、`showConfirm()`
- 价格转换：`fenToYuan()` — 分转元

## 核心业务概念

- **课时（Credits）**：应用内货币。用户购买课时套餐后，用课时预约课程。新用户注册赠送 2 课时。
- **订单（Orders）**：购买请求，经历 `pending → confirmed/rejected` 流程。管理员手动确认订单后系统自动发放课时。
- **预约（Bookings）**：课程预约，扣减课时。取消预约退还课时。老师可标记签到（出勤）。
- **管理员密钥**：通过云函数环境变量 `ADMIN_SECRET` 配置；不要在代码或文档中保存真实密钥。

## 主题配色

深色主题 + 粉色强调色：
- 导航栏背景：`#1e293b`
- 页面背景：`#0f172a`
- 强调色/选中色：`#ec4899`

## 相关文档

- `API_CONFIG.md` — 微信支付集成配置、后端 API 接口规范、环境变量说明
- `CLOUD_SETUP.md` — 云数据库集合结构、权限规则、云函数部署步骤、管理员账号创建
- `TEST_PLAN.md` — 覆盖所有用户流程的手动测试清单

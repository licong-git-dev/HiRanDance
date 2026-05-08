# Hi~燃舞舞 云开发部署指南

## 一、开通云开发

### 1.1 在微信开发者工具中开通

1. 打开微信开发者工具
2. 点击工具栏「云开发」按钮
3. 点击「开通」
4. 填写环境名称，如 `hi-ran-dance`
5. 选择「按量付费」（有免费额度）

### 1.2 获取环境ID

开通后会生成一个环境ID，格式类似：`hi-ran-dance-xxxxx`

**重要：将环境ID填入 app.js:**

```javascript
// app.js 第9行
cloudEnv: 'hi-ran-dance-xxxxx', // 替换为您的环境ID
```

---

## 二、创建数据库集合

在云开发控制台 → 数据库，创建以下集合：

### 2.1 users（用户表）

点击「添加集合」，名称填 `users`

**数据结构：**
```json
{
  "_id": "自动生成",
  "openid": "用户微信openid",
  "unionid": "用户unionid（可选）",
  "nickname": "用户昵称",
  "avatar": "头像URL",
  "phone": "手机号",
  "role": "student/teacher/admin",
  "balance": 10,
  "points": 0,
  "membershipLevel": "普通会员",
  "membershipExpiry": null,
  "createdAt": "创建时间",
  "updatedAt": "更新时间"
}
```

### 2.2 orders（订单表）

点击「添加集合」，名称填 `orders`

**数据结构：**
```json
{
  "_id": "自动生成",
  "orderNo": "ORD1234567890",
  "userId": "用户ID",
  "openid": "用户openid",
  "userName": "用户昵称",
  "userPhone": "用户手机",
  "packageId": 1,
  "packageName": "月卡套餐",
  "credits": 12,
  "price": 599,
  "status": "pending/confirmed/rejected/cancelled",
  "createdAt": "创建时间",
  "confirmedAt": "确认时间",
  "confirmedBy": "确认人openid"
}
```

### 2.3 credits_history（课时记录表）

点击「添加集合」，名称填 `credits_history`

**数据结构：**
```json
{
  "_id": "自动生成",
  "userId": "用户ID",
  "openid": "用户openid",
  "type": "add/consume/gift",
  "amount": 10,
  "balance": 20,
  "title": "购买课时包",
  "reason": "月卡套餐",
  "orderNo": "关联订单号",
  "teacher": "老师名",
  "createdAt": "创建时间"
}
```

### 2.4 courses（课程表）

点击「添加集合」，名称填 `courses`

### 2.5 schedules（排课表）

点击「添加集合」，名称填 `schedules`

### 2.6 bookings（预约表）

点击「添加集合」，名称填 `bookings`

### 2.7 packages（课时套餐表）

点击「添加集合」，名称填 `packages`

---

## 三、设置数据库权限

对每个集合，点击「权限设置」，选择以下规则：

### users 集合权限
```json
{
  "read": "auth.openid == doc.openid || doc.role == 'admin'",
  "write": "auth.openid == doc.openid"
}
```

### orders 集合权限
```json
{
  "read": true,
  "write": true
}
```

### credits_history 集合权限
```json
{
  "read": "auth.openid == doc.openid",
  "write": false
}
```

### 其他集合（courses, schedules, bookings）
```json
{
  "read": true,
  "write": true
}
```

---

## 四、部署云函数

### 4.1 在开发者工具中部署

1. 在项目目录中找到 `cloudfunctions` 文件夹
2. 右键点击每个云函数文件夹
3. 选择「上传并部署：云端安装依赖」

### 4.2 云函数列表（共17个）

| 云函数名 | 功能 | 说明 |
|---------|------|------|
| **用户相关** | | |
| login | 用户登录/注册 | 自动创建新用户，赠送2课时 |
| setAdmin | 设置管理员 | 必须通过云函数环境变量 `ADMIN_SECRET` 配置密钥，禁止使用或提交默认密钥 |
| getCredits | 获取课时信息 | 余额、历史、统计 |
| **订单相关** | | |
| createOrder | 创建待确认订单 | 用户购买课时后调用 |
| getPendingOrders | 获取待确认订单 | 管理员查看 |
| adminConfirmOrder | 确认/拒绝订单 | 管理员操作，自动发放课时 |
| issueCredits | 手动发放课时 | 管理员给用户发课时 |
| **课程相关** | | |
| getCourses | 获取课程列表 | 支持分类筛选 |
| getPackages | 获取课时套餐 | 购买页面使用 |
| getSchedules | 获取排课列表 | 按日期查看课程 |
| createSchedule | 发布排课 | 老师/管理员创建 |
| **预约相关** | | |
| createBooking | 创建预约 | 自动扣减课时 |
| getBookings | 获取预约列表 | 我的预约 |
| cancelBooking | 取消预约 | 自动退还课时 |
| checkin | 签到管理 | 老师标记出勤 |
| **数据初始化** | | |
| initData | 初始化测试数据 | 创建示例课程和套餐 |
| getUsers | 获取用户列表 | 管理员查看 |

---

## 五、创建管理员账号

首次部署后，需要手动创建管理员账号：

### 方法1：通过云开发控制台

1. 进入云开发控制台 → 数据库 → users
2. 点击「添加记录」
3. 输入以下数据：

```json
{
  "openid": "管理员的openid",
  "nickname": "管理员",
  "avatar": "",
  "phone": "13888888888",
  "role": "admin",
  "balance": 999,
  "points": 0,
  "membershipLevel": "管理员",
  "createdAt": "2024-01-01T00:00:00.000Z",
  "updatedAt": "2024-01-01T00:00:00.000Z"
}
```

### 方法2：通过小程序设置

1. 用您的微信扫码登录小程序
2. 在云开发控制台查看 users 集合，找到您的用户记录
3. 编辑该记录，将 `role` 改为 `admin`

---

## 六、验证部署

### 6.1 测试登录

1. 在开发者工具中预览小程序
2. 进入「我的」页面
3. 点击登录按钮
4. 检查云开发控制台 → 数据库 → users，应该有新记录

### 6.2 测试购买流程

1. 进入「课时」页面 → 「购买课时」
2. 选择套餐，点击购买
3. 扫码支付后点击「我已支付」
4. 检查 orders 表是否有新订单

### 6.3 测试管理员功能

1. 将您的账号设为管理员（修改 role 为 admin）
2. 进入「我的」→ 切换到管理员视角
3. 进入「财务管理」→「待确认」
4. 确认订单，检查用户课时是否增加

---

## 七、免费额度说明

微信云开发提供免费额度：

| 资源 | 免费额度 |
|------|---------|
| 云函数调用 | 100万次/月 |
| 云数据库存储 | 2GB |
| 云数据库读取 | 5万次/天 |
| 云数据库写入 | 3万次/天 |
| 云存储容量 | 5GB |

对于小型舞蹈工作室，免费额度完全够用。

---

## 八、常见问题

### Q1: 云函数调用失败

检查：
1. 环境ID是否正确填写
2. 云函数是否已部署
3. 数据库集合是否已创建

### Q2: 登录后用户信息为空

检查：
1. users 集合权限是否正确
2. login 云函数是否正常运行（查看云开发日志）

### Q3: 管理员无法确认订单

检查：
1. 您的用户 role 是否为 admin
2. orders 集合权限是否允许写入

---

## 九、联系支持

如有问题，请在微信开发者社区提问或联系开发者。

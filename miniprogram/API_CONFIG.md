# Hi~燃舞舞 API 配置指南

## 一、微信小程序配置

### 1.1 小程序基础配置
在 [微信公众平台](https://mp.weixin.qq.com) 获取：

| 配置项 | 当前值 | 说明 |
|--------|--------|------|
| AppID | `wx1224fb41271c31b5` | 已配置在 project.config.json |
| AppSecret | `需要填写` | 后端服务器需要，用于换取 openid |

### 1.2 服务器域名配置
在微信公众平台 → 开发管理 → 开发设置 → 服务器域名，添加：

```
request合法域名: https://my-coco-app.com
```

---

## 二、微信支付配置

### 2.1 开通微信支付
1. 登录 [微信支付商户平台](https://pay.weixin.qq.com)
2. 申请开通"小程序支付"

### 2.2 需要的密钥信息

| 配置项 | 获取位置 | 用途 |
|--------|----------|------|
| 商户号 (mchid) | 商户平台 → 账户中心 → 商户信息 | 支付接口必需 |
| API密钥 (API Key) | 商户平台 → 账户中心 → API安全 | 签名验证 |
| APIv3密钥 | 商户平台 → 账户中心 → API安全 | V3接口签名 |
| 商户证书 | 商户平台 → 账户中心 → API安全 → 申请证书 | HTTPS双向认证 |

### 2.3 证书文件
下载后放入后端服务器：
- `apiclient_cert.pem` - 商户证书
- `apiclient_key.pem` - 商户私钥
- `apiclient_cert.p12` - 证书PKCS12格式

---

## 三、后端 API 接口

### 3.1 认证接口

#### POST /auth/wechat-login
微信登录，用 code 换取 openid 和 token

**请求参数:**
```json
{
  "code": "微信登录返回的code"
}
```

**后端处理:**
```python
# 调用微信接口获取 openid
url = f"https://api.weixin.qq.com/sns/jscode2session?appid={APPID}&secret={APPSECRET}&js_code={code}&grant_type=authorization_code"
```

**返回:**
```json
{
  "access_token": "JWT_TOKEN",
  "openid": "用户openid",
  "user": {
    "id": 1,
    "nickname": "用户昵称",
    "phone": "138****1234",
    "balance": 10,
    "role": "student"
  }
}
```

#### POST /auth/phone-login
手机号快捷登录

**请求参数:**
```json
{
  "code": "微信登录code",
  "encryptedData": "加密数据",
  "iv": "解密向量"
}
```

### 3.2 支付接口

#### POST /orders/create
创建订单并返回支付参数

**请求参数:**
```json
{
  "package_id": 1,
  "amount": 599,
  "credits": 12,
  "description": "购买月卡套餐"
}
```

**后端处理流程:**
1. 创建本地订单记录
2. 调用微信支付统一下单接口
3. 返回支付参数给前端

**后端调用微信支付示例 (Python):**
```python
import hashlib
import time
import random
import string
from Crypto.PublicKey import RSA
from Crypto.Signature import PKCS1_v1_5
from Crypto.Hash import SHA256
import base64
import requests

def create_wechat_order(openid, amount, description, out_trade_no):
    """
    创建微信支付订单
    """
    url = "https://api.mch.weixin.qq.com/v3/pay/transactions/jsapi"

    data = {
        "appid": "wx1224fb41271c31b5",
        "mchid": "YOUR_MCH_ID",  # 商户号
        "description": description,
        "out_trade_no": out_trade_no,
        "notify_url": "https://my-coco-app.com/api/v1/pay/callback",
        "amount": {
            "total": int(amount * 100),  # 分为单位
            "currency": "CNY"
        },
        "payer": {
            "openid": openid
        }
    }

    # 签名并发送请求...
    # 返回 prepay_id

    # 生成前端支付参数
    timestamp = str(int(time.time()))
    nonce_str = ''.join(random.choices(string.ascii_letters + string.digits, k=32))
    package = f"prepay_id={prepay_id}"

    # 签名
    sign_str = f"{APPID}\n{timestamp}\n{nonce_str}\n{package}\n"
    # 使用商户私钥签名...

    return {
        "timeStamp": timestamp,
        "nonceStr": nonce_str,
        "package": package,
        "signType": "RSA",
        "paySign": pay_sign
    }
```

**返回给前端:**
```json
{
  "timeStamp": "1704067200",
  "nonceStr": "随机字符串",
  "package": "prepay_id=wx201410272009395522657a690389285100",
  "signType": "RSA",
  "paySign": "签名值"
}
```

#### POST /pay/callback
微信支付结果回调（微信服务器调用）

**处理流程:**
1. 验证签名
2. 更新订单状态为已支付
3. 增加用户课时余额
4. 返回成功

---

## 四、关于支付宝支付

微信小程序内**无法直接集成支付宝支付**。如需支持支付宝，有以下方案：

### 方案1: 聚合支付
使用第三方聚合支付平台：
- [Ping++](https://www.pingxx.com/)
- [连连支付](https://www.lianlianpay.com/)
- [收钱吧](https://shouqianba.com/)

### 方案2: 开发支付宝小程序
同时开发支付宝版本小程序，在支付宝小程序内使用支付宝支付。

### 方案3: H5支付页面
通过 webview 跳转到 H5 支付页面，但用户体验较差。

---

## 五、环境变量配置示例

后端 `.env` 文件：

```env
# 微信小程序
WECHAT_APPID=wx1224fb41271c31b5
WECHAT_APPSECRET=your_app_secret_here

# 微信支付
WECHAT_MCH_ID=your_mch_id
WECHAT_API_KEY=your_api_key
WECHAT_APIV3_KEY=your_apiv3_key
WECHAT_CERT_PATH=/path/to/apiclient_cert.pem
WECHAT_KEY_PATH=/path/to/apiclient_key.pem
WECHAT_SERIAL_NO=your_cert_serial_no

# 支付回调地址
WECHAT_PAY_NOTIFY_URL=https://my-coco-app.com/api/v1/pay/callback

# 数据库
DATABASE_URL=mysql://user:pass@localhost:3306/hi_ran_dance

# JWT
JWT_SECRET=your_jwt_secret_key
```

---

## 六、快速开始清单

### 您需要提供：

- [ ] **微信小程序 AppSecret**
  - 位置：微信公众平台 → 开发管理 → 开发设置

- [ ] **微信支付商户号 (mchid)**
  - 位置：微信支付商户平台 → 账户中心

- [ ] **微信支付 API 密钥**
  - 位置：微信支付商户平台 → 账户中心 → API安全

- [ ] **微信支付证书**
  - 位置：微信支付商户平台 → 账户中心 → API安全 → 申请证书

- [ ] **后端服务器域名** (需已备案 + HTTPS)
  - 当前配置：https://my-coco-app.com

---

## 七、测试阶段

在配置完成前，小程序支持**开发模式模拟支付**：
- 点击购买时会提示"是否模拟支付成功"
- 可用于功能测试和演示

配置完成后，真实支付将自动生效。

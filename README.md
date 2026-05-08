# Happy燃舞 舞蹈约课小程序

舞蹈工作室课程预约微信小程序，包含完整的后端API和原生微信小程序前端。

## 当前状态 (2025-12-08)

| 项目 | 状态 |
|------|------|
| 网站 | ✅ 已上线 https://my-coco-app.com |
| 后端API | ✅ 运行中 |
| HTTPS | ✅ 已配置 |
| ICP备案 | ✅ 已通过 |
| 小程序认证 | ✅ 已通过 |
| 小程序备案 | ✅ 已通过 |
| **小程序上传** | ⏳ **进行中** |

---

## 网站信息

| 项目 | 信息 |
|------|------|
| 网站名称 | 燃舞：个人分享 |
| 网站地址 | https://my-coco-app.com |
| 备案号 | 鄂ICP备2025162056号-1 |
| 网站文件 | /var/www/hirandance/website/index.html |

---

## 下次继续的操作 (小程序上传)

1. **配置服务器域名** (微信公众平台)
   - https://mp.weixin.qq.com → 开发管理 → 开发设置 → 服务器域名
   - request合法域名: `https://my-coco-app.com`
   - uploadFile合法域名: `https://my-coco-app.com`
   - downloadFile合法域名: `https://my-coco-app.com`

2. **上传小程序代码**
   - 微信开发者工具打开 `miniprogram` 目录
   - 点击"上传"按钮
   - 填写版本号和备注

3. **提交小程序审核上线**
   - 微信公众平台 → 版本管理 → 提交审核

---

## 项目进度

### 已完成
- [x] 后端API开发 (FastAPI + SQLite)
- [x] 微信小程序前端框架
- [x] 服务器部署 (阿里云 43.98.170.184)
- [x] 域名购买 (my-coco-app.com)
- [x] ICP备案通过 (2025-12-03)
- [x] DNS解析配置
- [x] SSL证书配置 (Let's Encrypt, 有效期至2026-03-03)
- [x] 小程序API地址更新为HTTPS
- [x] 提交小程序认证 (2025-12-03 14:13)
- [x] 个人网站部署上线
- [x] 微信小程序认证通过
- [x] 微信小程序备案通过 (2025-12-08)

### 进行中
- [ ] 微信公众平台配置服务器域名
- [ ] 小程序代码上传

### 待完成
- [ ] 小程序提交审核
- [ ] 正式上线

---

## 项目信息

| 项目 | 信息 |
|------|------|
| 小程序名称 | Happy燃舞 |
| 服务器IP | 43.98.170.184 |
| 域名 | my-coco-app.com |
| API地址 (HTTPS) | https://my-coco-app.com/api/v1 |
| API文档 | https://my-coco-app.com/docs |
| 微信AppID | wx1224fb41271c31b5 |

## 认证信息

| 项目 | 信息 |
|------|------|
| ICP备案 | ✅ 已通过 (2025-12-03) |
| 备案号 | 鄂ICP备2025162056号-1 |
| 公安备案数据码 | 137af1ddbc8e53c34dd1eeae2af5cab7 |
| 公安备案有效期 | 2026-01-02 10:28:42 |
| 小程序认证订单 | 15528952824197340348 |
| 认证提交时间 | 2025-12-03 14:13:09 |
| 认证费用 | 30.00 CNY |
| 认证状态 | ✅ 已通过 |
| 小程序备案 | ✅ 已通过 (2025-12-08) |
| 小程序备案号 | 鄂ICP备2025162056号-2X |

## 服务器信息

| 项目 | 信息 |
|------|------|
| 公网IP | 43.98.170.184 |
| 内网IP | 172.17.54.188 |
| 实例ID | a0909276fc6645ea9eb16f59138e8c82 |
| 系统 | Alibaba Cloud Linux 3 |
| SSH端口 | 22 |
| 用户 | root |
| 密码 | （见本地密码管理器，未入库） |

### 服务管理命令

```bash
# SSH连接
ssh root@43.98.170.184

# 查看后端服务状态
systemctl status hirandance

# 查看后端日志
journalctl -u hirandance -f

# 重启后端服务
systemctl restart hirandance

# 编辑后端配置
vim /var/www/hirandance/backend/.env

# 编辑网站页面
vim /var/www/hirandance/website/index.html

# 查看Nginx配置
cat /etc/nginx/conf.d/hirandance.conf

# 重载Nginx
systemctl reload nginx
```

### SSL证书信息

```
证书路径: /etc/letsencrypt/live/my-coco-app.com/
有效期至: 2026-03-03
自动续期: 已配置 (每天凌晨3点检查)
```

---

## 项目结构

```
HiRanDance/
├── backend/                 # 后端API (FastAPI)
│   ├── app/
│   │   ├── api/            # API路由
│   │   ├── core/           # 核心配置
│   │   ├── models/         # 数据库模型
│   │   ├── schemas/        # Pydantic验证
│   │   ├── services/       # 业务服务
│   │   └── main.py         # 应用入口
│   └── requirements.txt    # Python依赖
│
├── miniprogram/            # 微信小程序前端
│   ├── pages/              # 页面
│   ├── app.js              # 小程序入口 (baseUrl: https://my-coco-app.com/api/v1)
│   ├── app.json            # 小程序配置
│   └── project.config.json # 项目配置
│
├── website/                # 个人网站
│   └── index.html          # 网站首页 (已部署)
│
├── deploy/                 # 部署脚本
│   ├── auto_deploy.py      # Python自动化部署
│   ├── full_deploy.sh      # 完整部署脚本
│   └── setup_ssl.sh        # SSL证书配置
│
└── README.md
```

## 快速开始

### 1. 后端本地运行

```bash
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload --port 8000
```

访问 http://localhost:8000/docs 查看API文档

### 2. 小程序本地调试

1. 下载 [微信开发者工具](https://developers.weixin.qq.com/miniprogram/dev/devtools/download.html)
2. 导入项目，选择 `miniprogram` 目录
3. AppID: `wx24cfdf1dfb9ae33b`
4. 在 **详情 → 本地设置** 中勾选 "不校验合法域名"

## API接口

| 接口 | 方法 | 说明 |
|------|------|------|
| /health | GET | 健康检查 |
| /api/v1/auth/wechat-login | POST | 微信登录 |
| /api/v1/courses | GET | 获取课程列表 |
| /api/v1/courses/{id}/schedules | GET | 获取课程排期 |
| /api/v1/bookings | GET/POST | 预约管理 |
| /api/v1/membership/cards | GET | 获取会员卡 |
| /api/v1/membership/my-cards | GET | 我的会员卡 |

完整API文档: https://my-coco-app.com/docs

---

## 小程序认证备注 (已提交)

```
Happy燃舞是一款舞蹈课程预约服务小程序，为舞蹈爱好者提供在线约课服务。主要功能包括：1.课程浏览，展示K-POP、街舞、中国舞、爵士舞等多种舞蹈课程信息；2.在线预约，用户可查看课程排期并预约心仪课程；3.会员服务，提供会员卡购买及会员权益管理；4.个人中心，管理预约记录及个人信息。本小程序旨在为用户提供便捷的舞蹈课程预约体验，促进全民健身。
```

---

## 协作工作流

仓库地址：https://github.com/licong-git-dev/HiRanDance （branch: `main`）

**双端同步流程**：

```bash
# 您电脑端（微信开发者工具机器）
git clone https://github.com/licong-git-dev/HiRanDance.git
# 用开发者工具打开/编辑 miniprogram/，改完:
git add miniprogram/ && git commit -m "..." && git push

# 服务器端
cd /home/yake/HiRanDance && git pull
```

## 环境变量

部署脚本（`deploy/*.py`、`deploy/full_deploy.sh`）的密钥已改为读环境变量。复制模板填入真实值后再使用：

```bash
cp deploy/.env.example deploy/.env
# 编辑 deploy/.env 填入 SERVER_PASSWORD / WECHAT_APP_ID / WECHAT_APP_SECRET
source deploy/.env && python deploy/auto_deploy.py
```

后端服务的环境变量见 `backend/.env.example`。

## 安全：预提交钩子

为防止以后再误提密钥/证书/Token，仓库提供本地钩子：

```bash
bash scripts/install-hooks.sh
```

安装后每次 `git commit` 会自动扫描：
- `*.key` / `*.pem` / `.env*` 文件
- PEM / OpenSSH / PGP 私钥头部
- GitHub PAT (`ghp_*` / `gho_*`)、AWS Access Key、Google API Key

确属误报时可 `git commit --no-verify` 跳过。

---

## 联系方式

- 微信公众平台: https://mp.weixin.qq.com
- 登录邮箱: 947869760@qq.com

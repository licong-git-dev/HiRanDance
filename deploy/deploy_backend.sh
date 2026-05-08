#!/bin/bash
#============================================
# Hi~燃舞舞 后端应用部署脚本
# 在环境配置完成、代码上传后执行
#============================================

set -e

GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

APP_DIR="/var/www/hirandance"
BACKEND_DIR="$APP_DIR/backend"

echo -e "${GREEN}"
echo "============================================"
echo "   Hi~燃舞舞 后端应用部署"
echo "============================================"
echo -e "${NC}"

# 检查代码是否存在
if [ ! -d "$BACKEND_DIR" ]; then
    echo -e "${RED}错误: 未找到 backend 目录${NC}"
    echo "请先上传代码到 $APP_DIR"
    exit 1
fi

cd $BACKEND_DIR

#============================================
# 1. 创建虚拟环境
#============================================
echo -e "\n${GREEN}>>> [1/5] 创建 Python 虚拟环境...${NC}"
python3 -m venv venv
source venv/bin/activate

#============================================
# 2. 安装依赖
#============================================
echo -e "\n${GREEN}>>> [2/5] 安装 Python 依赖...${NC}"
pip install --upgrade pip
pip install -r requirements.txt

#============================================
# 3. 配置环境变量
#============================================
echo -e "\n${GREEN}>>> [3/5] 配置环境变量...${NC}"

# 数据库密码
DB_PASSWORD="HiRanDance2024!"

# 生成随机密钥
SECRET_KEY=$(python3 -c "import secrets; print(secrets.token_urlsafe(32))")

# 获取服务器IP
SERVER_IP=$(curl -s ifconfig.me 2>/dev/null || hostname -I | awk '{print $1}')

# 创建 .env 文件
cat > $BACKEND_DIR/.env << EOF
# 数据库配置
DATABASE_URL=mysql+pymysql://hirandance:${DB_PASSWORD}@localhost:3306/hirandance

# JWT 密钥
SECRET_KEY=${SECRET_KEY}
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=10080

# 微信小程序配置（请替换为实际值）
WECHAT_APP_ID=your_wechat_app_id
WECHAT_APP_SECRET=your_wechat_app_secret

# 微信支付配置（可选）
WECHAT_MCH_ID=
WECHAT_API_KEY=
WECHAT_NOTIFY_URL=

# 调试模式
DEBUG=True
EOF

echo -e "${YELLOW}环境变量已配置，请稍后编辑 .env 文件填入微信配置${NC}"

#============================================
# 4. 创建 systemd 服务
#============================================
echo -e "\n${GREEN}>>> [4/5] 配置系统服务...${NC}"

cat > /etc/systemd/system/hirandance.service << EOF
[Unit]
Description=Hi~燃舞舞 API Service
After=network.target mysql.service

[Service]
Type=simple
User=root
WorkingDirectory=${BACKEND_DIR}
Environment="PATH=${BACKEND_DIR}/venv/bin"
ExecStart=${BACKEND_DIR}/venv/bin/uvicorn app.main:app --host 0.0.0.0 --port 8000
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
EOF

systemctl daemon-reload
systemctl enable hirandance
systemctl start hirandance

# 等待服务启动
sleep 3

# 检查服务状态
if systemctl is-active --quiet hirandance; then
    echo -e "${GREEN}服务启动成功！${NC}"
else
    echo -e "${RED}服务启动失败，请检查日志: journalctl -u hirandance -f${NC}"
fi

#============================================
# 5. 配置 Nginx 反向代理
#============================================
echo -e "\n${GREEN}>>> [5/5] 配置 Nginx...${NC}"

cat > /etc/nginx/sites-available/hirandance << EOF
server {
    listen 80;
    server_name ${SERVER_IP};  # 备案后替换为域名

    # API 代理
    location /api {
        proxy_pass http://127.0.0.1:8000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_cache_bypass \$http_upgrade;
        proxy_read_timeout 300s;
        proxy_connect_timeout 75s;
    }

    # API 文档
    location /docs {
        proxy_pass http://127.0.0.1:8000/docs;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
    }

    location /openapi.json {
        proxy_pass http://127.0.0.1:8000/openapi.json;
        proxy_set_header Host \$host;
    }

    # 健康检查
    location /health {
        proxy_pass http://127.0.0.1:8000/health;
    }

    # 根路径
    location / {
        proxy_pass http://127.0.0.1:8000;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
    }
}
EOF

# 创建 sites-enabled 目录（如果不存在）
mkdir -p /etc/nginx/sites-enabled

# 启用站点
ln -sf /etc/nginx/sites-available/hirandance /etc/nginx/sites-enabled/

# 检查 nginx 配置中是否包含 sites-enabled
if ! grep -q "sites-enabled" /etc/nginx/nginx.conf; then
    # 在 http 块末尾添加 include
    sed -i '/http {/a \    include /etc/nginx/sites-enabled/*;' /etc/nginx/nginx.conf
fi

# 测试并重载 Nginx
nginx -t && systemctl reload nginx

#============================================
# 完成
#============================================
echo -e "\n${GREEN}"
echo "============================================"
echo "   部署完成！"
echo "============================================"
echo -e "${NC}"

echo -e "API 地址: ${YELLOW}http://${SERVER_IP}/api/v1${NC}"
echo -e "API 文档: ${YELLOW}http://${SERVER_IP}/docs${NC}"
echo ""
echo "常用命令："
echo "  查看日志: journalctl -u hirandance -f"
echo "  重启服务: systemctl restart hirandance"
echo "  查看状态: systemctl status hirandance"
echo ""
echo -e "${YELLOW}重要：请编辑 .env 文件，填入微信小程序配置：${NC}"
echo "  vim $BACKEND_DIR/.env"
echo ""
echo "测试 API："
echo "  curl http://${SERVER_IP}/health"
echo "  curl http://${SERVER_IP}/api/v1/courses"

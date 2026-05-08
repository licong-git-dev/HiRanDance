#!/bin/bash
#============================================
# Hi~燃舞舞 完整部署脚本
# 服务器: 阿里云 43.98.170.184
# 域名: my-coco-app.com
#============================================

set -e

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
NC='\033[0m'

# 配置变量
APP_DIR="/var/www/hirandance"
BACKEND_DIR="$APP_DIR/backend"
DOMAIN="my-coco-app.com"
SERVER_IP="43.98.170.184"

# 微信配置 (通过环境变量注入，避免入库)
WECHAT_APP_ID="${WECHAT_APP_ID:-}"
WECHAT_APP_SECRET="${WECHAT_APP_SECRET:-}"

echo -e "${CYAN}"
echo "============================================"
echo "   Hi~燃舞舞 完整部署脚本"
echo "   服务器: $SERVER_IP"
echo "   域名: $DOMAIN"
echo "============================================"
echo -e "${NC}"

#============================================
# 1. 检测操作系统
#============================================
echo -e "\n${GREEN}>>> [1/10] 检测系统环境...${NC}"

if [ -f /etc/os-release ]; then
    . /etc/os-release
    OS=$ID
    echo -e "操作系统: ${YELLOW}$PRETTY_NAME${NC}"
fi

# 检测包管理器
if command -v dnf &> /dev/null; then
    PKG_MANAGER="dnf"
elif command -v yum &> /dev/null; then
    PKG_MANAGER="yum"
elif command -v apt &> /dev/null; then
    PKG_MANAGER="apt"
else
    echo -e "${RED}未找到支持的包管理器${NC}"
    exit 1
fi
echo -e "包管理器: ${YELLOW}$PKG_MANAGER${NC}"

#============================================
# 2. 安装基础依赖
#============================================
echo -e "\n${GREEN}>>> [2/10] 安装基础依赖...${NC}"

if [ "$PKG_MANAGER" = "dnf" ] || [ "$PKG_MANAGER" = "yum" ]; then
    $PKG_MANAGER install -y python3 python3-pip python3-devel nginx git curl wget
elif [ "$PKG_MANAGER" = "apt" ]; then
    apt update
    apt install -y python3 python3-pip python3-venv nginx git curl wget
fi

# 验证Python版本
PYTHON_VERSION=$(python3 --version 2>&1 | awk '{print $2}')
echo -e "Python版本: ${YELLOW}$PYTHON_VERSION${NC}"

#============================================
# 3. 创建项目目录
#============================================
echo -e "\n${GREEN}>>> [3/10] 创建项目目录...${NC}"

mkdir -p $APP_DIR
mkdir -p $BACKEND_DIR
echo -e "项目目录: ${YELLOW}$APP_DIR${NC}"

#============================================
# 4. 检查代码是否存在
#============================================
echo -e "\n${GREEN}>>> [4/10] 检查项目代码...${NC}"

if [ ! -f "$BACKEND_DIR/app/main.py" ]; then
    echo -e "${YELLOW}警告: 后端代码不存在，请先上传代码${NC}"
    echo "在本地Windows执行:"
    echo "  scp -r backend root@$SERVER_IP:$APP_DIR/"
    echo ""
    echo "或继续执行，稍后手动上传代码"
fi

#============================================
# 5. 创建Python虚拟环境
#============================================
echo -e "\n${GREEN}>>> [5/10] 创建Python虚拟环境...${NC}"

cd $BACKEND_DIR

# 创建虚拟环境
if [ ! -d "venv" ]; then
    python3 -m venv venv
    echo -e "${YELLOW}虚拟环境已创建${NC}"
else
    echo -e "${YELLOW}虚拟环境已存在${NC}"
fi

# 激活虚拟环境并安装依赖
source venv/bin/activate
pip install --upgrade pip

if [ -f "requirements.txt" ]; then
    pip install -r requirements.txt
    echo -e "${GREEN}Python依赖安装完成${NC}"
else
    echo -e "${YELLOW}警告: requirements.txt不存在${NC}"
fi

#============================================
# 6. 配置环境变量
#============================================
echo -e "\n${GREEN}>>> [6/10] 配置环境变量...${NC}"

# 生成随机密钥
SECRET_KEY=$(python3 -c "import secrets; print(secrets.token_urlsafe(32))" 2>/dev/null || openssl rand -base64 32)

cat > $BACKEND_DIR/.env << EOF
# 数据库配置 (使用SQLite)
DATABASE_URL=sqlite:///./hirandance.db

# JWT 密钥
SECRET_KEY=$SECRET_KEY
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=10080

# 微信小程序配置
WECHAT_APP_ID=$WECHAT_APP_ID
WECHAT_APP_SECRET=$WECHAT_APP_SECRET

# 调试模式 (生产环境设为False)
DEBUG=True
EOF

echo -e "${YELLOW}环境变量配置完成${NC}"

#============================================
# 7. 创建systemd服务
#============================================
echo -e "\n${GREEN}>>> [7/10] 配置系统服务...${NC}"

cat > /etc/systemd/system/hirandance.service << EOF
[Unit]
Description=Hi~燃舞舞 API Service
After=network.target

[Service]
Type=simple
User=root
WorkingDirectory=$BACKEND_DIR
Environment="PATH=$BACKEND_DIR/venv/bin"
ExecStart=$BACKEND_DIR/venv/bin/uvicorn app.main:app --host 0.0.0.0 --port 8000
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
EOF

systemctl daemon-reload
systemctl enable hirandance

echo -e "${YELLOW}systemd服务配置完成${NC}"

#============================================
# 8. 配置Nginx (HTTP)
#============================================
echo -e "\n${GREEN}>>> [8/10] 配置Nginx (HTTP)...${NC}"

# 备份原有配置
if [ -f /etc/nginx/conf.d/hirandance.conf ]; then
    cp /etc/nginx/conf.d/hirandance.conf /etc/nginx/conf.d/hirandance.conf.bak
fi

cat > /etc/nginx/conf.d/hirandance.conf << 'EOF'
server {
    listen 80;
    server_name my-coco-app.com www.my-coco-app.com 43.98.170.184;

    # 安全头
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;

    # API代理
    location /api {
        proxy_pass http://127.0.0.1:8000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 300s;
        proxy_connect_timeout 75s;
    }

    # API文档
    location /docs {
        proxy_pass http://127.0.0.1:8000/docs;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }

    location /openapi.json {
        proxy_pass http://127.0.0.1:8000/openapi.json;
        proxy_set_header Host $host;
    }

    # 健康检查
    location /health {
        proxy_pass http://127.0.0.1:8000/health;
    }

    # 根路径
    location / {
        proxy_pass http://127.0.0.1:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
EOF

# 测试nginx配置
nginx -t

# 重载nginx
systemctl enable nginx
systemctl reload nginx || systemctl start nginx

echo -e "${GREEN}Nginx配置完成${NC}"

#============================================
# 9. 启动服务
#============================================
echo -e "\n${GREEN}>>> [9/10] 启动后端服务...${NC}"

# 重启服务
systemctl restart hirandance

# 等待启动
sleep 3

# 检查状态
if systemctl is-active --quiet hirandance; then
    echo -e "${GREEN}服务启动成功!${NC}"
else
    echo -e "${RED}服务启动失败，查看日志:${NC}"
    journalctl -u hirandance --no-pager -n 20
fi

#============================================
# 10. 配置防火墙
#============================================
echo -e "\n${GREEN}>>> [10/10] 配置防火墙...${NC}"

# 阿里云Linux通常使用firewalld或没有防火墙
if command -v firewall-cmd &> /dev/null; then
    firewall-cmd --permanent --add-port=80/tcp 2>/dev/null || true
    firewall-cmd --permanent --add-port=443/tcp 2>/dev/null || true
    firewall-cmd --permanent --add-port=8000/tcp 2>/dev/null || true
    firewall-cmd --reload 2>/dev/null || true
    echo -e "${YELLOW}firewalld规则已添加${NC}"
fi

#============================================
# 完成
#============================================
echo -e "\n${CYAN}"
echo "============================================"
echo "   部署完成!"
echo "============================================"
echo -e "${NC}"

echo -e "服务器IP: ${YELLOW}$SERVER_IP${NC}"
echo -e "域名: ${YELLOW}$DOMAIN${NC}"
echo ""
echo "访问地址 (HTTP):"
echo -e "  API: ${YELLOW}http://$SERVER_IP/api/v1${NC}"
echo -e "  文档: ${YELLOW}http://$SERVER_IP/docs${NC}"
echo -e "  健康检查: ${YELLOW}http://$SERVER_IP/health${NC}"
echo ""
echo "管理命令:"
echo "  查看状态: systemctl status hirandance"
echo "  查看日志: journalctl -u hirandance -f"
echo "  重启服务: systemctl restart hirandance"
echo ""
echo -e "${YELLOW}重要提醒:${NC}"
echo "1. ICP备案通过后，配置DNS解析指向 $SERVER_IP"
echo "2. 运行 SSL 证书配置脚本启用 HTTPS"
echo "3. 微信小程序需要 HTTPS 域名才能正式上线"
echo ""

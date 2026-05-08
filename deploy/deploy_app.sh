#!/bin/bash
# Hi~燃舞舞 应用部署脚本

APP_DIR="/var/www/hirandance"
BACKEND_DIR="$APP_DIR/backend"

echo "=========================================="
echo "Hi~燃舞舞 应用部署"
echo "=========================================="

# 进入项目目录
cd $BACKEND_DIR || { echo "请先上传代码到 $APP_DIR"; exit 1; }

# 创建虚拟环境
echo ">>> 创建 Python 虚拟环境..."
python3 -m venv venv
source venv/bin/activate

# 安装依赖
echo ">>> 安装 Python 依赖..."
pip install --upgrade pip
pip install -r requirements.txt

# 复制环境变量文件
if [ ! -f .env ]; then
    cp .env.example .env
    echo ">>> 请编辑 .env 文件配置数据库和微信参数"
    echo ">>> vim $BACKEND_DIR/.env"
fi

# 创建 systemd 服务
echo ">>> 配置系统服务..."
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

# 重新加载并启动服务
systemctl daemon-reload
systemctl enable hirandance
systemctl start hirandance

# 配置 Nginx
echo ">>> 配置 Nginx..."
cat > /etc/nginx/sites-available/hirandance << EOF
server {
    listen 80;
    server_name your-domain.com;  # 替换为你的域名

    location / {
        proxy_pass http://127.0.0.1:8000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_cache_bypass \$http_upgrade;
    }
}
EOF

# 启用站点配置
ln -sf /etc/nginx/sites-available/hirandance /etc/nginx/sites-enabled/
nginx -t && systemctl reload nginx

echo "=========================================="
echo "部署完成！"
echo "=========================================="
echo ""
echo "API 地址: http://your-server-ip:8000"
echo "API 文档: http://your-server-ip:8000/docs"
echo ""
echo "查看日志: journalctl -u hirandance -f"
echo "重启服务: systemctl restart hirandance"

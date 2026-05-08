#!/bin/bash
#============================================
# SSL证书配置脚本 (备案通过后使用)
# 使用Let's Encrypt免费证书
#============================================

set -e

GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
CYAN='\033[0;36m'
NC='\033[0m'

DOMAIN="my-coco-app.com"
EMAIL="947869760@qq.com"

echo -e "${CYAN}"
echo "============================================"
echo "   SSL证书配置 (Let's Encrypt)"
echo "   域名: $DOMAIN"
echo "============================================"
echo -e "${NC}"

#============================================
# 1. 安装Certbot
#============================================
echo -e "\n${GREEN}>>> [1/4] 安装Certbot...${NC}"

if command -v dnf &> /dev/null; then
    dnf install -y certbot python3-certbot-nginx
elif command -v yum &> /dev/null; then
    yum install -y certbot python3-certbot-nginx
elif command -v apt &> /dev/null; then
    apt update
    apt install -y certbot python3-certbot-nginx
fi

echo -e "${GREEN}Certbot安装完成${NC}"

#============================================
# 2. 申请SSL证书
#============================================
echo -e "\n${GREEN}>>> [2/4] 申请SSL证书...${NC}"

# 确保nginx正在运行
systemctl start nginx

# 申请证书
certbot --nginx -d $DOMAIN -d www.$DOMAIN --email $EMAIL --agree-tos --non-interactive

echo -e "${GREEN}SSL证书申请成功${NC}"

#============================================
# 3. 配置Nginx HTTPS
#============================================
echo -e "\n${GREEN}>>> [3/4] 更新Nginx配置...${NC}"

cat > /etc/nginx/conf.d/hirandance.conf << 'EOF'
# HTTP重定向到HTTPS
server {
    listen 80;
    server_name my-coco-app.com www.my-coco-app.com;
    return 301 https://$server_name$request_uri;
}

# HTTPS配置
server {
    listen 443 ssl http2;
    server_name my-coco-app.com www.my-coco-app.com;

    # SSL证书
    ssl_certificate /etc/letsencrypt/live/my-coco-app.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/my-coco-app.com/privkey.pem;

    # SSL安全配置
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_prefer_server_ciphers on;
    ssl_ciphers ECDHE-ECDSA-AES128-GCM-SHA256:ECDHE-RSA-AES128-GCM-SHA256:ECDHE-ECDSA-AES256-GCM-SHA384:ECDHE-RSA-AES256-GCM-SHA384;
    ssl_session_cache shared:SSL:10m;
    ssl_session_timeout 1d;

    # 安全头
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;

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

# 测试配置
nginx -t
systemctl reload nginx

echo -e "${GREEN}Nginx HTTPS配置完成${NC}"

#============================================
# 4. 配置证书自动续期
#============================================
echo -e "\n${GREEN}>>> [4/4] 配置证书自动续期...${NC}"

# 创建定时任务
(crontab -l 2>/dev/null; echo "0 3 * * * certbot renew --quiet --post-hook 'systemctl reload nginx'") | crontab -

echo -e "${GREEN}自动续期已配置 (每天凌晨3点检查)${NC}"

#============================================
# 完成
#============================================
echo -e "\n${CYAN}"
echo "============================================"
echo "   SSL配置完成!"
echo "============================================"
echo -e "${NC}"

echo -e "HTTPS访问地址:"
echo -e "  API: ${YELLOW}https://$DOMAIN/api/v1${NC}"
echo -e "  文档: ${YELLOW}https://$DOMAIN/docs${NC}"
echo ""
echo -e "${YELLOW}下一步操作:${NC}"
echo "1. 微信公众平台配置服务器域名:"
echo "   https://mp.weixin.qq.com -> 开发管理 -> 开发设置"
echo "   request合法域名: https://$DOMAIN"
echo ""
echo "2. 更新小程序API地址:"
echo "   miniprogram/app.js 中 baseUrl 改为:"
echo "   https://$DOMAIN/api/v1"
echo ""
echo "3. 提交小程序审核上线"
echo ""

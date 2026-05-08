#!/bin/bash
#============================================
# Hi~燃舞舞 一键部署脚本
# 适用于：阿里云 CentOS 7/8 或 Ubuntu 服务器
#============================================

set -e

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${GREEN}"
echo "============================================"
echo "   Hi~燃舞舞 小程序后端 一键部署"
echo "============================================"
echo -e "${NC}"

# 检测操作系统
if [ -f /etc/redhat-release ]; then
    OS="centos"
    PKG_MANAGER="yum"
elif [ -f /etc/lsb-release ]; then
    OS="ubuntu"
    PKG_MANAGER="apt"
else
    echo -e "${RED}不支持的操作系统${NC}"
    exit 1
fi

echo -e "${YELLOW}检测到操作系统: $OS${NC}"

#============================================
# 1. 更新系统
#============================================
echo -e "\n${GREEN}>>> [1/8] 更新系统包...${NC}"
if [ "$OS" = "centos" ]; then
    yum update -y
else
    apt update && apt upgrade -y
fi

#============================================
# 2. 安装基础工具
#============================================
echo -e "\n${GREEN}>>> [2/8] 安装基础工具...${NC}"
if [ "$OS" = "centos" ]; then
    yum install -y curl wget git vim unzip epel-release
else
    apt install -y curl wget git vim unzip software-properties-common
fi

#============================================
# 3. 安装 Python 3.11
#============================================
echo -e "\n${GREEN}>>> [3/8] 安装 Python 3.11...${NC}"
if [ "$OS" = "centos" ]; then
    yum install -y python3 python3-pip python3-devel
else
    add-apt-repository -y ppa:deadsnakes/ppa
    apt update
    apt install -y python3.11 python3.11-venv python3-pip
fi

# 验证 Python
python3 --version

#============================================
# 4. 安装 MySQL 8.0
#============================================
echo -e "\n${GREEN}>>> [4/8] 安装 MySQL 8.0...${NC}"
if [ "$OS" = "centos" ]; then
    yum install -y mysql-server
    systemctl start mysqld
    systemctl enable mysqld
else
    apt install -y mysql-server
    systemctl start mysql
    systemctl enable mysql
fi

# 检查 MySQL 状态
systemctl status mysql --no-pager || systemctl status mysqld --no-pager

#============================================
# 5. 配置 MySQL
#============================================
echo -e "\n${GREEN}>>> [5/8] 配置 MySQL 数据库...${NC}"

# 设置数据库密码（可以修改）
DB_PASSWORD="HiRanDance2024!"

# 创建数据库和用户
mysql -e "CREATE DATABASE IF NOT EXISTS hirandance CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
mysql -e "CREATE USER IF NOT EXISTS 'hirandance'@'localhost' IDENTIFIED BY '${DB_PASSWORD}';"
mysql -e "GRANT ALL PRIVILEGES ON hirandance.* TO 'hirandance'@'localhost';"
mysql -e "FLUSH PRIVILEGES;"

echo -e "${YELLOW}数据库创建成功！${NC}"
echo "数据库名: hirandance"
echo "用户名: hirandance"
echo "密码: ${DB_PASSWORD}"

#============================================
# 6. 安装 Nginx
#============================================
echo -e "\n${GREEN}>>> [6/8] 安装 Nginx...${NC}"
if [ "$OS" = "centos" ]; then
    yum install -y nginx
else
    apt install -y nginx
fi
systemctl start nginx
systemctl enable nginx

#============================================
# 7. 创建项目目录并下载代码
#============================================
echo -e "\n${GREEN}>>> [7/8] 创建项目目录...${NC}"

APP_DIR="/var/www/hirandance"
mkdir -p $APP_DIR
cd $APP_DIR

# 如果代码已存在则跳过
if [ ! -d "$APP_DIR/backend" ]; then
    echo -e "${YELLOW}请手动上传 backend 目录到 $APP_DIR${NC}"
    echo "可以使用以下命令从本地上传："
    echo "scp -r backend root@$(curl -s ifconfig.me):$APP_DIR/"
else
    echo "代码目录已存在"
fi

#============================================
# 8. 配置防火墙
#============================================
echo -e "\n${GREEN}>>> [8/8] 配置防火墙...${NC}"
if command -v ufw &> /dev/null; then
    ufw allow 22/tcp
    ufw allow 80/tcp
    ufw allow 443/tcp
    ufw allow 8000/tcp
    ufw --force enable
elif command -v firewall-cmd &> /dev/null; then
    firewall-cmd --permanent --add-port=22/tcp
    firewall-cmd --permanent --add-port=80/tcp
    firewall-cmd --permanent --add-port=443/tcp
    firewall-cmd --permanent --add-port=8000/tcp
    firewall-cmd --reload
fi

#============================================
# 完成
#============================================
echo -e "\n${GREEN}"
echo "============================================"
echo "   环境配置完成！"
echo "============================================"
echo -e "${NC}"

# 获取服务器IP
SERVER_IP=$(curl -s ifconfig.me 2>/dev/null || hostname -I | awk '{print $1}')

echo -e "服务器IP: ${YELLOW}${SERVER_IP}${NC}"
echo ""
echo "数据库信息："
echo "  - 数据库名: hirandance"
echo "  - 用户名: hirandance"
echo "  - 密码: ${DB_PASSWORD}"
echo ""
echo -e "${YELLOW}下一步操作：${NC}"
echo "1. 上传代码: scp -r backend root@${SERVER_IP}:/var/www/hirandance/"
echo "2. 部署应用: bash /var/www/hirandance/deploy_backend.sh"
echo ""

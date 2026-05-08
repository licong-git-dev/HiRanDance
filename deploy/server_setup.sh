#!/bin/bash
# Hi~燃舞舞 服务器环境配置脚本
# 适用于：阿里云 CentOS / Ubuntu 服务器

echo "=========================================="
echo "Hi~燃舞舞 服务器环境配置"
echo "=========================================="

# 更新系统
echo ">>> 更新系统包..."
apt update && apt upgrade -y || yum update -y

# 安装基础工具
echo ">>> 安装基础工具..."
apt install -y curl wget git vim unzip || yum install -y curl wget git vim unzip

# 安装 Python 3.11
echo ">>> 安装 Python 3.11..."
apt install -y python3.11 python3.11-venv python3-pip || {
    # CentOS
    yum install -y python311 python311-pip
}

# 安装 MySQL 8.0
echo ">>> 安装 MySQL 8.0..."
apt install -y mysql-server || {
    # CentOS
    yum install -y mysql-server
    systemctl start mysqld
    systemctl enable mysqld
}

# 启动 MySQL
systemctl start mysql
systemctl enable mysql

# 安装 Nginx
echo ">>> 安装 Nginx..."
apt install -y nginx || yum install -y nginx
systemctl start nginx
systemctl enable nginx

# 安装 Redis（可选）
echo ">>> 安装 Redis..."
apt install -y redis-server || yum install -y redis
systemctl start redis
systemctl enable redis

# 配置防火墙
echo ">>> 配置防火墙..."
ufw allow 22/tcp
ufw allow 80/tcp
ufw allow 443/tcp
ufw allow 8000/tcp
ufw --force enable || {
    # CentOS firewalld
    firewall-cmd --permanent --add-port=22/tcp
    firewall-cmd --permanent --add-port=80/tcp
    firewall-cmd --permanent --add-port=443/tcp
    firewall-cmd --permanent --add-port=8000/tcp
    firewall-cmd --reload
}

echo "=========================================="
echo "基础环境安装完成！"
echo "=========================================="
echo ""
echo "接下来请执行以下步骤："
echo "1. 配置 MySQL 密码: mysql_secure_installation"
echo "2. 创建数据库: mysql -u root -p -e 'CREATE DATABASE hirandance CHARACTER SET utf8mb4;'"
echo "3. 上传项目代码到 /var/www/hirandance/"
echo "4. 执行 deploy_app.sh 部署应用"

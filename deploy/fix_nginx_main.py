#!/usr/bin/env python3
"""修复Nginx主配置"""
import os
import paramiko

# 服务器信息
HOST = "43.98.170.184"
USER = "root"
PASSWORD = os.environ.get("SERVER_PASSWORD", "")

def run_command(ssh, cmd, timeout=30):
    """执行命令并返回结果"""
    stdin, stdout, stderr = ssh.exec_command(cmd, timeout=timeout)
    out = stdout.read().decode('utf-8', errors='ignore')
    err = stderr.read().decode('utf-8', errors='ignore')
    return out, err

def main():
    ssh = paramiko.SSHClient()
    ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())

    print("Connecting to server...")
    ssh.connect(HOST, username=USER, password=PASSWORD, timeout=30)
    print("Connected!")

    sftp = ssh.open_sftp()

    # 新的nginx.conf - 不包含默认server块
    nginx_main_conf = '''# For more information on configuration, see:
#   * Official English Documentation: http://nginx.org/en/docs/
#   * Official Russian Documentation: http://nginx.org/ru/docs/

user nginx;
worker_processes auto;
error_log /var/log/nginx/error.log;
pid /run/nginx.pid;

# Load dynamic modules. See /usr/share/doc/nginx/README.dynamic.
include /usr/share/nginx/modules/*.conf;

events {
    worker_connections 1024;
}

http {
    log_format  main  '$remote_addr - $remote_user [$time_local] "$request" '
                      '$status $body_bytes_sent "$http_referer" '
                      '"$http_user_agent" "$http_x_forwarded_for"';

    access_log  /var/log/nginx/access.log  main;

    sendfile            on;
    tcp_nopush          on;
    tcp_nodelay         on;
    keepalive_timeout   65;
    types_hash_max_size 4096;

    include             /etc/nginx/mime.types;
    default_type        application/octet-stream;

    # Load modular configuration files from the /etc/nginx/conf.d directory.
    # See http://nginx.org/en/docs/ngx_core_module.html#include
    # for more information.
    include /etc/nginx/conf.d/*.conf;
}
'''

    print("\n1. Backing up original nginx.conf...")
    out, err = run_command(ssh, "cp /etc/nginx/nginx.conf /etc/nginx/nginx.conf.backup")
    print("  Backup created!")

    print("\n2. Writing new nginx.conf...")
    with sftp.open("/etc/nginx/nginx.conf", "w") as f:
        f.write(nginx_main_conf)
    print("  nginx.conf updated!")

    # 确保hirandance.conf是正确的
    hirandance_conf = '''server {
    listen 80;
    server_name _;

    # Health check
    location /health {
        proxy_pass http://127.0.0.1:8000/health;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }

    # API v1
    location /api/ {
        proxy_pass http://127.0.0.1:8000/api/;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 300s;
        proxy_connect_timeout 75s;
    }

    # API Docs
    location /docs {
        proxy_pass http://127.0.0.1:8000/docs;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }

    location /openapi.json {
        proxy_pass http://127.0.0.1:8000/openapi.json;
        proxy_set_header Host $host;
    }

    location /redoc {
        proxy_pass http://127.0.0.1:8000/redoc;
        proxy_set_header Host $host;
    }

    # Root - proxy to FastAPI
    location / {
        proxy_pass http://127.0.0.1:8000/;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
}
'''

    print("\n3. Updating hirandance.conf...")
    with sftp.open("/etc/nginx/conf.d/hirandance.conf", "w") as f:
        f.write(hirandance_conf)
    print("  hirandance.conf updated!")

    # 删除可能的其他配置
    print("\n4. Removing other configs...")
    out, err = run_command(ssh, "rm -f /etc/nginx/conf.d/mindpal.conf")
    print("  Removed mindpal.conf")

    # 测试nginx配置
    print("\n5. Testing nginx config...")
    out, err = run_command(ssh, "nginx -t 2>&1")
    print(out)

    if "successful" in out:
        # 重启nginx (不仅仅是reload)
        print("\n6. Restarting nginx...")
        out, err = run_command(ssh, "systemctl restart nginx")
        print("  Nginx restarted!")

        # 测试
        print("\n7. Testing via nginx...")
        import time
        time.sleep(2)

        endpoints = ["/health", "/api/v1/courses", "/api/v1/membership/cards", "/docs"]
        for ep in endpoints:
            out, err = run_command(ssh, f"curl -s http://localhost{ep} | head -c 80")
            print(f"  {ep}: {out}")
    else:
        print("Nginx config test failed! Restoring backup...")
        out, err = run_command(ssh, "cp /etc/nginx/nginx.conf.backup /etc/nginx/nginx.conf")

    sftp.close()
    ssh.close()
    print("\nDone!")

if __name__ == "__main__":
    main()

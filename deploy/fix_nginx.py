#!/usr/bin/env python3
"""修复Nginx配置"""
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

    # 1. 检查当前nginx配置
    print("\n1. Checking current nginx configuration...")
    out, err = run_command(ssh, "ls -la /etc/nginx/conf.d/")
    print(out)

    out, err = run_command(ssh, "ls -la /etc/nginx/sites-enabled/ 2>/dev/null || echo 'No sites-enabled dir'")
    print(out)

    # 2. 检查默认配置
    print("\n2. Checking default nginx configs...")
    out, err = run_command(ssh, "cat /etc/nginx/nginx.conf | head -50")
    print(out)

    # 3. 删除可能的默认配置
    print("\n3. Removing conflicting configs...")
    commands = [
        "rm -f /etc/nginx/conf.d/default.conf",
        "rm -f /etc/nginx/sites-enabled/default",
        "rm -f /etc/nginx/sites-enabled/hirandance",  # 旧配置
    ]
    for cmd in commands:
        out, err = run_command(ssh, cmd)
        print(f"  {cmd}")

    # 4. 确保只有我们的配置文件
    sftp = ssh.open_sftp()

    nginx_config = '''server {
    listen 80 default_server;
    server_name _;

    # Health check
    location /health {
        proxy_pass http://127.0.0.1:8000/health;
        proxy_set_header Host $host;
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
}'''

    print("\n4. Writing new nginx config...")
    with sftp.open("/etc/nginx/conf.d/hirandance.conf", "w") as f:
        f.write(nginx_config)
    print("  Config written!")

    # 5. 测试nginx配置
    print("\n5. Testing nginx config...")
    out, err = run_command(ssh, "nginx -t 2>&1")
    print(out)

    # 6. 重载nginx
    print("\n6. Reloading nginx...")
    out, err = run_command(ssh, "systemctl reload nginx")
    print("  Nginx reloaded!")

    # 7. 测试内部API
    print("\n7. Testing internal API...")
    endpoints = ["/health", "/api/v1/courses", "/api/v1/membership/cards"]
    for ep in endpoints:
        out, err = run_command(ssh, f"curl -s http://127.0.0.1:8000{ep} | head -c 100")
        print(f"  Internal {ep}: {out}")

    # 8. 通过nginx测试
    print("\n8. Testing via nginx...")
    for ep in endpoints:
        out, err = run_command(ssh, f"curl -s http://localhost{ep} | head -c 100")
        print(f"  Via Nginx {ep}: {out}")

    sftp.close()
    ssh.close()
    print("\nDone!")

if __name__ == "__main__":
    main()

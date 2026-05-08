#!/usr/bin/env python3
"""上传修复后的文件并重启服务"""
import paramiko
import os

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

    print("连接服务器...")
    ssh.connect(HOST, username=USER, password=PASSWORD, timeout=30)
    print("连接成功!")

    sftp = ssh.open_sftp()

    # 上传修复后的 course.py
    print("\n上传修复后的 course.py...")
    local_file = r"D:\app\PythonFiles\HiRanDance\backend\app\models\course.py"
    remote_file = "/var/www/hirandance/backend/app/models/course.py"
    sftp.put(local_file, remote_file)
    print("上传成功!")

    # 删除旧的数据库文件，让程序重新创建
    print("\n删除旧的数据库文件...")
    out, err = run_command(ssh, "rm -f /var/www/hirandance/backend/hirandance.db")
    print("删除成功!")

    # 重启服务
    print("\n重启服务...")
    out, err = run_command(ssh, "systemctl restart hirandance")

    import time
    time.sleep(5)

    # 检查服务状态
    print("\n检查服务状态...")
    out, err = run_command(ssh, "systemctl status hirandance --no-pager")
    print(out[:500])

    # 测试API
    print("\n" + "="*50)
    print("测试API端点")
    print("="*50)
    endpoints = [
        "/health",
        "/api/v1/courses",
        "/api/v1/membership/cards"
    ]
    for ep in endpoints:
        out, err = run_command(ssh, f"curl -s http://127.0.0.1:8000{ep}")
        print(f"\n{ep}:")
        print(out[:300] if len(out) > 300 else out)

    # 配置 Nginx
    print("\n" + "="*50)
    print("配置Nginx反向代理")
    print("="*50)

    nginx_config = '''server {
    listen 80;
    server_name _;

    location / {
        proxy_pass http://127.0.0.1:8000;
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
}'''

    # 写入Nginx配置文件
    with sftp.open("/etc/nginx/conf.d/hirandance.conf", "w") as f:
        f.write(nginx_config)
    print("Nginx配置写入成功!")

    # 测试Nginx配置
    out, err = run_command(ssh, "nginx -t 2>&1")
    print(f"Nginx配置测试: {out}")

    if "successful" in out or "ok" in out:
        # 重载Nginx
        out, err = run_command(ssh, "systemctl reload nginx")
        print("Nginx重载成功!")
    else:
        print(f"Nginx配置错误: {err}")

    # 从外部测试
    print("\n" + "="*50)
    print("从外部测试API")
    print("="*50)
    out, err = run_command(ssh, f"curl -s http://43.98.170.184/health")
    print(f"外部访问 /health: {out}")

    sftp.close()
    ssh.close()
    print("\n修复完成!")

if __name__ == "__main__":
    main()

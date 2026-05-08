#!/usr/bin/env python3
"""调试API错误并修复Nginx配置"""
import os
import paramiko
import time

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

    # 1. 查看服务日志
    print("\n" + "="*50)
    print("1. 查看服务错误日志")
    print("="*50)
    out, err = run_command(ssh, "journalctl -u hirandance --no-pager -n 50")
    print(out)
    if err:
        print("错误:", err)

    # 2. 检查服务状态
    print("\n" + "="*50)
    print("2. 检查服务状态")
    print("="*50)
    out, err = run_command(ssh, "systemctl status hirandance --no-pager")
    print(out)

    # 3. 检查数据库文件
    print("\n" + "="*50)
    print("3. 检查数据库文件")
    print("="*50)
    out, err = run_command(ssh, "ls -la /var/www/hirandance/backend/*.db 2>/dev/null || echo '数据库文件不存在'")
    print(out)

    # 4. 检查.env文件
    print("\n" + "="*50)
    print("4. 检查.env配置")
    print("="*50)
    out, err = run_command(ssh, "cat /var/www/hirandance/backend/.env 2>/dev/null || echo '.env文件不存在'")
    print(out)

    # 5. 重启服务并查看启动日志
    print("\n" + "="*50)
    print("5. 重启服务")
    print("="*50)
    out, err = run_command(ssh, "systemctl restart hirandance")
    time.sleep(3)
    out, err = run_command(ssh, "journalctl -u hirandance --no-pager -n 30")
    print(out)

    # 6. 测试API
    print("\n" + "="*50)
    print("6. 测试API端点")
    print("="*50)
    endpoints = ["/health", "/", "/api/v1/courses", "/api/v1/membership/cards"]
    for ep in endpoints:
        out, err = run_command(ssh, f"curl -s http://127.0.0.1:8000{ep}")
        print(f"{ep}: {out[:200]}")

    ssh.close()
    print("\n调试完成!")

if __name__ == "__main__":
    main()

#!/usr/bin/env python3
"""配置微信小程序凭证"""
import os
import paramiko

# 服务器信息
HOST = "43.98.170.184"
USER = "root"
PASSWORD = os.environ.get("SERVER_PASSWORD", "")

# 微信小程序配置
WECHAT_APP_ID = os.environ.get("WECHAT_APP_ID", "")
WECHAT_APP_SECRET = os.environ.get("WECHAT_APP_SECRET", "")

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

    # 更新 .env 文件
    print("\n1. Updating .env file with WeChat credentials...")

    env_content = f'''# Database Config (SQLite)
DATABASE_URL=sqlite:///./hirandance.db

# JWT Secret Key
SECRET_KEY=zH3-ebBmO0U2MW8zYsHRYAqsposJVx1vnFdIKxL8oxU
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=10080

# WeChat Mini Program Config
WECHAT_APP_ID={WECHAT_APP_ID}
WECHAT_APP_SECRET={WECHAT_APP_SECRET}

# Debug Mode
DEBUG=True
'''

    with sftp.open("/var/www/hirandance/backend/.env", "w") as f:
        f.write(env_content)
    print("  .env updated!")

    # 重启服务
    print("\n2. Restarting service...")
    out, err = run_command(ssh, "systemctl restart hirandance")

    import time
    time.sleep(3)

    # 验证服务状态
    print("\n3. Checking service status...")
    out, err = run_command(ssh, "systemctl status hirandance --no-pager | head -10")
    print(out)

    # 测试健康检查
    print("\n4. Testing API...")
    out, err = run_command(ssh, "curl -s http://127.0.0.1:8000/health")
    print(f"  Health: {out}")

    sftp.close()
    ssh.close()
    print("\nWeChat configuration completed!")

if __name__ == "__main__":
    main()

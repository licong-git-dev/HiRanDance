#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Hi~燃舞舞 自动化部署脚本
支持Windows/Mac/Linux环境
"""

import os
import sys
import time
import io

# 设置stdout编码
if sys.platform == 'win32':
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
    sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding='utf-8', errors='replace')

# 尝试导入paramiko
try:
    import paramiko
except ImportError:
    print("安装paramiko...")
    os.system(f"{sys.executable} -m pip install paramiko -q")
    import paramiko

# 服务器配置
SERVER_CONFIG = {
    'host': '43.98.170.184',
    'port': 22,
    'username': 'root',
    'password': os.environ.get('SERVER_PASSWORD', '')
}

# 项目配置
PROJECT_CONFIG = {
    'local_backend': r'D:\app\PythonFiles\HiRanDance\backend',
    'local_deploy': r'D:\app\PythonFiles\HiRanDance\deploy',
    'remote_path': '/var/www/hirandance',
    'domain': 'my-coco-app.com',
    'wechat_app_id': os.environ.get('WECHAT_APP_ID', ''),
    'wechat_app_secret': os.environ.get('WECHAT_APP_SECRET', '')
}


class ServerDeployer:
    def __init__(self):
        self.ssh = None
        self.sftp = None

    def connect(self):
        """连接服务器"""
        print(f"\n[*] 连接服务器 {SERVER_CONFIG['host']}...")
        self.ssh = paramiko.SSHClient()
        self.ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())
        self.ssh.connect(
            hostname=SERVER_CONFIG['host'],
            port=SERVER_CONFIG['port'],
            username=SERVER_CONFIG['username'],
            password=SERVER_CONFIG['password'],
            timeout=30
        )
        self.sftp = self.ssh.open_sftp()
        print("[OK] 连接成功!")

    def run_command(self, cmd, show_output=True):
        """执行远程命令"""
        if show_output:
            print(f"[>] 执行: {cmd[:80]}...")
        stdin, stdout, stderr = self.ssh.exec_command(cmd, get_pty=True)
        output = stdout.read().decode('utf-8', errors='ignore')
        error = stderr.read().decode('utf-8', errors='ignore')
        if show_output and output:
            lines = output.strip().split('\n')
            if len(lines) > 10:
                for line in lines[:5]:
                    print(f"   {line}")
                print(f"   ... ({len(lines)-10} lines omitted)")
                for line in lines[-5:]:
                    print(f"   {line}")
            else:
                for line in lines:
                    print(f"   {line}")
        return output, error

    def upload_directory(self, local_dir, remote_dir):
        """上传目录"""
        print(f"\n[UPLOAD] 上传目录: {local_dir} -> {remote_dir}")

        # 确保远程目录存在
        self.run_command(f"mkdir -p {remote_dir}", show_output=False)

        file_count = 0
        for root, dirs, files in os.walk(local_dir):
            # 跳过虚拟环境和缓存目录
            dirs[:] = [d for d in dirs if d not in ['venv', '__pycache__', '.git', 'node_modules']]

            for file in files:
                if file.endswith('.pyc') or file == '.DS_Store':
                    continue

                local_path = os.path.join(root, file)
                relative_path = os.path.relpath(local_path, local_dir)
                remote_path = f"{remote_dir}/{relative_path}".replace('\\', '/')

                # 确保远程子目录存在
                remote_subdir = os.path.dirname(remote_path)
                self.run_command(f"mkdir -p {remote_subdir}", show_output=False)

                # 上传文件
                try:
                    self.sftp.put(local_path, remote_path)
                    file_count += 1
                    if file_count % 10 == 0:
                        print(f"   已上传 {file_count} 个文件...")
                except Exception as e:
                    print(f"   [WARN] 上传失败: {relative_path} - {e}")

        print(f"[OK] 上传完成! 共 {file_count} 个文件")

    def deploy(self):
        """执行部署"""
        remote_path = PROJECT_CONFIG['remote_path']
        backend_path = f"{remote_path}/backend"

        print("\n" + "="*50)
        print("   Hi~燃舞舞 自动化部署")
        print("="*50)

        # 1. 检查服务器环境
        print("\n[1/8] 检查服务器环境...")
        output, _ = self.run_command("cat /etc/os-release | grep PRETTY_NAME")
        output, _ = self.run_command("python3 --version")

        # 2. 创建项目目录
        print("\n[2/8] 创建项目目录...")
        self.run_command(f"mkdir -p {remote_path}")

        # 3. 上传后端代码
        print("\n[3/8] 上传后端代码...")
        self.upload_directory(PROJECT_CONFIG['local_backend'], backend_path)

        # 4. 安装系统依赖
        print("\n[4/8] 安装系统依赖...")
        self.run_command("dnf install -y python3 python3-pip nginx 2>/dev/null || yum install -y python3 python3-pip nginx 2>/dev/null || apt install -y python3 python3-pip python3-venv nginx")

        # 5. 创建虚拟环境并安装依赖
        print("\n[5/8] 配置Python环境...")
        commands = f"""
cd {backend_path}
python3 -m venv venv 2>/dev/null || python3 -m venv venv
source venv/bin/activate
pip install --upgrade pip -q
pip install -r requirements.txt -q
echo "Python环境配置完成"
"""
        self.run_command(commands)

        # 6. 配置环境变量
        print("\n[6/8] 配置环境变量...")
        env_content = f"""# 数据库配置
DATABASE_URL=sqlite:///./hirandance.db

# JWT 密钥
SECRET_KEY={os.urandom(32).hex()}
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=10080

# 微信小程序配置
WECHAT_APP_ID={PROJECT_CONFIG['wechat_app_id']}
WECHAT_APP_SECRET={PROJECT_CONFIG['wechat_app_secret']}

# 调试模式
DEBUG=True
"""
        env_path = f"{backend_path}/.env"
        self.run_command(f"cat > {env_path} << 'ENVEOF'\n{env_content}\nENVEOF")
        print("[OK] 环境变量配置完成")

        # 7. 配置systemd服务
        print("\n[7/8] 配置系统服务...")
        service_content = f"""[Unit]
Description=Hi~燃舞舞 API Service
After=network.target

[Service]
Type=simple
User=root
WorkingDirectory={backend_path}
Environment="PATH={backend_path}/venv/bin"
ExecStart={backend_path}/venv/bin/uvicorn app.main:app --host 0.0.0.0 --port 8000
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
"""
        self.run_command(f"cat > /etc/systemd/system/hirandance.service << 'SVCEOF'\n{service_content}\nSVCEOF")
        self.run_command("systemctl daemon-reload")
        self.run_command("systemctl enable hirandance")

        # 8. 配置Nginx
        print("\n[8/8] 配置Nginx...")
        nginx_config = """server {
    listen 80;
    server_name my-coco-app.com www.my-coco-app.com 43.98.170.184;

    location /api {
        proxy_pass http://127.0.0.1:8000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 300s;
    }

    location /docs {
        proxy_pass http://127.0.0.1:8000/docs;
        proxy_set_header Host $host;
    }

    location /openapi.json {
        proxy_pass http://127.0.0.1:8000/openapi.json;
    }

    location /health {
        proxy_pass http://127.0.0.1:8000/health;
    }

    location / {
        proxy_pass http://127.0.0.1:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
"""
        self.run_command(f"cat > /etc/nginx/conf.d/hirandance.conf << 'NGXEOF'\n{nginx_config}\nNGXEOF")
        self.run_command("nginx -t && systemctl enable nginx && systemctl reload nginx")

        # 启动服务
        print("\n[*] 启动后端服务...")
        self.run_command("systemctl restart hirandance")
        time.sleep(3)

        # 验证服务
        print("\n[*] 验证部署...")
        output, _ = self.run_command("systemctl is-active hirandance")
        if 'active' in output:
            print("   [OK] 后端服务运行正常")
        else:
            print("   [WARN] 后端服务可能未启动，请检查日志")
            self.run_command("journalctl -u hirandance --no-pager -n 10")

        output, _ = self.run_command("curl -s http://localhost:8000/health")
        if 'healthy' in output:
            print("   [OK] API健康检查通过")
        else:
            print("   [WARN] API可能未就绪")

        output, _ = self.run_command("systemctl is-active nginx")
        if 'active' in output:
            print("   [OK] Nginx运行正常")

        # 完成
        print("\n" + "="*50)
        print("   部署完成!")
        print("="*50)
        print(f"""
访问地址:
   API: http://{SERVER_CONFIG['host']}/api/v1
   文档: http://{SERVER_CONFIG['host']}/docs
   健康检查: http://{SERVER_CONFIG['host']}/health

管理命令:
   查看状态: systemctl status hirandance
   查看日志: journalctl -u hirandance -f
   重启服务: systemctl restart hirandance

下一步 (ICP备案通过后):
   1. 阿里云域名控制台添加A记录: @ -> {SERVER_CONFIG['host']}
   2. 服务器执行SSL配置: bash /var/www/hirandance/setup_ssl.sh
   3. 微信公众平台配置域名: https://{PROJECT_CONFIG['domain']}
   4. 更新小程序baseUrl为: https://{PROJECT_CONFIG['domain']}/api/v1
   5. 提交小程序审核上线
""")

    def close(self):
        """关闭连接"""
        if self.sftp:
            self.sftp.close()
        if self.ssh:
            self.ssh.close()


def main():
    deployer = ServerDeployer()
    try:
        deployer.connect()
        deployer.deploy()
    except Exception as e:
        print(f"\n[ERROR] 部署失败: {e}")
        import traceback
        traceback.print_exc()
    finally:
        deployer.close()


if __name__ == '__main__':
    main()

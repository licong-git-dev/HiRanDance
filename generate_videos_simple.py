"""
Happy燃舞 - 二十四节气视频生成脚本（简化版）
使用火山引擎 Seedance API 生成视频

使用方法：
1. 安装依赖: pip install volcengine-python-sdk[ark] requests
2. 运行脚本: python generate_videos_simple.py
3. 输入您的 API Key
"""

import os
import sys
import time
import re
import requests
from pathlib import Path

# 尝试导入SDK
try:
    from volcenginesdkarkruntime import Ark
except ImportError:
    print("=" * 60)
    print("错误: 未安装火山引擎 SDK")
    print("请运行以下命令安装:")
    print("  pip install 'volcengine-python-sdk[ark]' requests")
    print("=" * 60)
    sys.exit(1)

# 配置
SCRIPTS_DIR = Path(r"D:\app\PythonFiles\HiRanDance\docs\dou_yin\Happy燃舞-抖音-口播稿-60s-md")
OUTPUT_DIR = Path(r"D:\app\PythonFiles\HiRanDance\docs\mv")
BASE_URL = "https://ark.cn-beijing.volces.com/api/v3"

# 视频参数
RESOLUTION = "720p"
DURATION = 10  # 秒

# 节气氛围映射
SOLAR_TERM_STYLE = {
    "立春": "春意盎然，嫩绿色调，万物复苏，生机勃发",
    "雨水": "细雨蒙蒙，清新湿润，春雨如丝，滋润万物",
    "惊蛰": "春雷响动，万物苏醒，绿意盎然，活力四射",
    "春分": "昼夜平分，花开烂漫，粉色花海，温柔浪漫",
    "清明": "清明踏青，绿草如茵，明媚阳光，清新自然",
    "谷雨": "雨生百谷，田园风光，翠绿葱茏，生机盎然",
    "立夏": "夏日开场，阳光灿烂，活力四射，热情洋溢",
    "小满": "麦穗饱满，金黄田野，温暖幸福，知足常乐",
    "芒种": "忙于农耕，热火朝天，勤劳奋进，丰收在望",
    "夏至": "白昼最长，热情似火，能量满满，阳光灿烂",
    "小暑": "暑气渐起，清凉消暑，薄荷绿调，清爽舒适",
    "大暑": "盛夏酷暑，热血沸腾，火红热情，挑战极限",
    "立秋": "秋天来临，金黄落叶，温暖舒适，丰收喜悦",
    "处暑": "暑气渐消，凉爽宜人，舒适惬意，轻松自在",
    "白露": "露珠晶莹，晨光柔和，纯净清新，仙气飘飘",
    "秋分": "昼夜平分，枫叶金红，平衡和谐，成熟稳重",
    "寒露": "深秋寒凉，菊花绽放，暖色浓郁，温暖人心",
    "霜降": "初霜降临，落叶纷飞，浪漫温情，依依不舍",
    "立冬": "冬天开始，天高云淡，清冷有力，坚韧不拔",
    "小雪": "初雪飘落，银装素裹，纯净浪漫，童话世界",
    "大雪": "大雪纷飞，冰雪世界，热血不冷，激情澎湃",
    "冬至": "团圆温馨，红灯笼高挂，温暖喜庆，家的味道",
    "小寒": "严冬寒冷，傲雪凌风，坚韧有力，不畏严寒",
    "大寒": "迎春喜庆，中国红，辞旧迎新，万象更新",
}


def get_api_key():
    """获取API Key"""
    # 先检查环境变量
    api_key = os.environ.get("ARK_API_KEY", "")
    if api_key:
        print(f"已从环境变量读取 API Key")
        return api_key

    # 提示用户输入
    print("\n" + "=" * 60)
    print("请输入您的火山方舟 API Key")
    print("获取方式: https://console.volcengine.com/ark/region:ark+cn-beijing/apiKey")
    print("=" * 60)
    api_key = input("API Key: ").strip()

    if not api_key:
        print("错误: API Key 不能为空")
        sys.exit(1)

    return api_key


def generate_prompt(solar_term: str) -> str:
    """为节气生成视频提示词"""
    style = SOLAR_TERM_STYLE.get(solar_term, "自然清新，阳光明媚")

    prompt = f"""一位25岁左右的年轻中国女性，身材匀称健康，面带自信灿烂的微笑。她穿着时尚的运动服装，在美丽的户外自然环境中跳健身舞蹈。

画面风格：{style}

动作描述：她的舞蹈动作轻盈优美，充满活力。包括：双臂向上伸展、身体左右摆动、轻盈的跳跃、优美的旋转、手臂画圆等健身舞蹈动作。整体动作流畅自然，节奏感强。

镜头：竖屏9:16比例，中景和全景交替，展示舞蹈全貌。

氛围：充满正能量，传递健康快乐的生活态度。这是"Happy燃舞"品牌的{solar_term}节气主题视频。

--resolution {RESOLUTION} --duration {DURATION} --fps 24"""

    return prompt


def create_task(client, prompt: str, model: str):
    """创建视频生成任务"""
    result = client.content_generation.tasks.create(
        model=model,
        content=[{"type": "text", "text": prompt}]
    )
    return result


def wait_for_task(client, task_id: str, timeout: int = 600):
    """等待任务完成"""
    start_time = time.time()
    spinner = ["⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧", "⠇", "⠏"]

    while True:
        elapsed = time.time() - start_time
        if elapsed > timeout:
            return None, "超时"

        result = client.content_generation.tasks.retrieve(task_id=task_id)
        status = result.status

        if status == "succeeded":
            return result, None
        elif status == "failed":
            error = getattr(result, 'error', '未知错误')
            return None, f"失败: {error}"
        else:
            idx = int(elapsed) % len(spinner)
            print(f"\r  {spinner[idx]} 生成中... {elapsed:.0f}秒", end="", flush=True)
            time.sleep(5)


def download_video(url: str, filepath: Path):
    """下载视频"""
    response = requests.get(url, stream=True, timeout=120)
    response.raise_for_status()

    with open(filepath, 'wb') as f:
        for chunk in response.iter_content(chunk_size=8192):
            f.write(chunk)


def find_model(client):
    """查找可用模型"""
    models = [
        "doubao-seedance-1-5-pro-t2v",
        "doubao-seedance-1-0-pro-t2v-250528",
        "doubao-seedance-1-0-lite-t2v-250428",
    ]

    test_prompt = "一位女性在户外跳舞 --resolution 480p --duration 5"

    for model in models:
        print(f"  检测模型: {model}...", end=" ")
        try:
            result = create_task(client, test_prompt, model)
            print("✓ 可用")
            # 取消测试任务
            try:
                client.content_generation.tasks.cancel(task_id=result.id)
            except:
                pass
            return model
        except Exception as e:
            print(f"✗ {str(e)[:50]}")

    return None


def main():
    print("=" * 60)
    print("  Happy燃舞 - 二十四节气视频生成工具")
    print("  使用火山引擎 Seedance 视频生成模型")
    print("=" * 60)

    # 获取API Key
    api_key = get_api_key()

    # 创建客户端
    print("\n正在连接火山方舟...")
    client = Ark(base_url=BASE_URL, api_key=api_key)

    # 检测可用模型
    print("\n检测可用模型...")
    model = find_model(client)
    if not model:
        print("\n错误: 没有找到可用的视频生成模型")
        print("请确保：")
        print("  1. API Key 正确有效")
        print("  2. 已在火山方舟控制台开通 Seedance 视频生成服务")
        print("  3. 账户余额充足")
        print("\n开通链接: https://console.volcengine.com/ark/region:ark+cn-beijing/openManagement")
        sys.exit(1)

    print(f"\n使用模型: {model}")

    # 确保输出目录存在
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    print(f"输出目录: {OUTPUT_DIR}")

    # 获取脚本文件
    script_files = sorted(SCRIPTS_DIR.glob("*.md"))
    print(f"找到 {len(script_files)} 个脚本文件")

    # 提取节气名称
    solar_terms = []
    for f in script_files:
        match = re.search(r'\d+_(.+?)_', f.name)
        if match:
            solar_terms.append((f.stem, match.group(1)))

    # 询问用户
    print("\n" + "-" * 40)
    print("选择要生成的视频：")
    print("  1. 生成全部24个节气视频")
    print("  2. 只生成第一个（测试）")
    print("  3. 选择特定节气")
    print("-" * 40)

    choice = input("请输入选项 (1/2/3): ").strip()

    if choice == "2":
        solar_terms = solar_terms[:1]
    elif choice == "3":
        print("\n可选节气：")
        for i, (_, term) in enumerate(solar_terms, 1):
            print(f"  {i:2}. {term}")
        indices = input("请输入序号（多个用逗号分隔，如 1,5,10）: ")
        try:
            selected = [int(x.strip()) - 1 for x in indices.split(",")]
            solar_terms = [solar_terms[i] for i in selected if 0 <= i < len(solar_terms)]
        except:
            print("输入无效，将生成第一个")
            solar_terms = solar_terms[:1]

    print(f"\n将生成 {len(solar_terms)} 个视频")

    # 开始生成
    success = 0
    failed = 0

    for i, (filename, term) in enumerate(solar_terms, 1):
        print(f"\n{'='*50}")
        print(f"[{i}/{len(solar_terms)}] 节气: {term}")
        print(f"{'='*50}")

        # 生成提示词
        prompt = generate_prompt(term)
        print(f"提示词长度: {len(prompt)} 字符")

        # 创建任务
        print("创建视频生成任务...")
        try:
            task = create_task(client, prompt, model)
            task_id = task.id
            print(f"  任务ID: {task_id}")
        except Exception as e:
            print(f"  ✗ 创建失败: {e}")
            failed += 1
            continue

        # 等待完成
        result, error = wait_for_task(client, task_id)
        print()  # 换行

        if error:
            print(f"  ✗ {error}")
            failed += 1
            continue

        # 下载视频
        try:
            video_url = None
            if hasattr(result, 'content') and result.content:
                for item in result.content:
                    if hasattr(item, 'video_url') and item.video_url:
                        video_url = item.video_url.url
                        break
                    elif hasattr(item, 'url'):
                        video_url = item.url
                        break

            if video_url:
                output_file = OUTPUT_DIR / f"{filename.replace('_口播稿', '')}_video.mp4"
                print(f"  下载视频中...")
                download_video(video_url, output_file)
                print(f"  ✓ 已保存: {output_file.name}")
                success += 1
            else:
                print("  ✗ 未找到视频URL")
                failed += 1
        except Exception as e:
            print(f"  ✗ 下载失败: {e}")
            failed += 1

        # 间隔
        if i < len(solar_terms):
            print("\n等待3秒...")
            time.sleep(3)

    # 总结
    print("\n" + "=" * 60)
    print("生成完成!")
    print(f"  成功: {success}")
    print(f"  失败: {failed}")
    print(f"  保存位置: {OUTPUT_DIR}")
    print("=" * 60)


if __name__ == "__main__":
    main()

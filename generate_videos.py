"""
Happy燃舞 - 二十四节气视频生成脚本
使用火山引擎 Seedance 1.5 Pro API 生成视频

使用前请确保：
1. 安装 SDK: pip install 'volcengine-python-sdk[ark]'
2. 设置环境变量 ARK_API_KEY 为您的火山方舟 API Key
   或者直接在下方 API_KEY 变量中填入

API Key 获取方式：
1. 访问 https://console.volcengine.com/ark/region:ark+cn-beijing/apiKey
2. 创建并复制 API Key
"""

import os
import sys
import time
import json
import re
import requests
from pathlib import Path
from datetime import datetime

# ============== 配置区域 ==============
# 填入您的 API Key（或设置环境变量 ARK_API_KEY）
API_KEY = os.environ.get("ARK_API_KEY", "")

# 模型配置
# Seedance 1.5 Pro 模型ID（如果不可用，会回退到 1.0 Pro）
MODELS = [
    "doubao-seedance-1-5-pro-t2v",           # 1.5 Pro 文生视频
    "doubao-seedance-1-0-pro-t2v-250528",    # 1.0 Pro 文生视频
    "doubao-seedance-1-0-lite-t2v-250428",   # 1.0 Lite 文生视频（备用）
]

# 视频参数
VIDEO_RESOLUTION = "720p"  # 720p, 480p, 1080p
VIDEO_DURATION = 10        # 5 或 10 秒（Pro版本）
VIDEO_FPS = 24             # 帧率

# 文件路径
SCRIPTS_DIR = Path(r"D:\app\PythonFiles\HiRanDance\docs\dou_yin\Happy燃舞-抖音-口播稿-60s-md")
OUTPUT_DIR = Path(r"D:\app\PythonFiles\HiRanDance\docs\mv")

# API 配置
BASE_URL = "https://ark.cn-beijing.volces.com/api/v3"
# =====================================


def check_dependencies():
    """检查依赖是否安装"""
    try:
        from volcenginesdkarkruntime import Ark
        return True
    except ImportError:
        print("错误: 未安装火山引擎 SDK")
        print("请运行: pip install 'volcengine-python-sdk[ark]'")
        return False


def get_ark_client():
    """获取 Ark 客户端"""
    if not API_KEY:
        print("错误: 未设置 API Key")
        print("请设置环境变量 ARK_API_KEY 或在脚本中填入 API_KEY")
        return None

    from volcenginesdkarkruntime import Ark

    client = Ark(
        base_url=BASE_URL,
        api_key=API_KEY,
    )
    return client


def parse_script_file(filepath: Path) -> dict:
    """
    解析口播稿文件，提取关键信息生成视频提示词
    """
    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()

    # 提取节气名称
    solar_term_match = re.search(r'# (.+?) \|', content)
    solar_term = solar_term_match.group(1) if solar_term_match else "节气"

    # 提取主题
    theme_match = re.search(r'\*\*主题\*\*: (.+)', content)
    theme = theme_match.group(1) if theme_match else ""

    # 提取口播内容
    speech_parts = re.findall(r'> "(.+?)"', content)
    speech_text = " ".join(speech_parts[:2]) if speech_parts else ""

    # 提取画面描述
    scene_matches = re.findall(r'\*\*【画面】\*\* (.+)', content)
    scene_desc = " ".join(scene_matches[:2]) if scene_matches else ""

    # 构建视频生成提示词
    prompt = generate_video_prompt(solar_term, theme, speech_text, scene_desc)

    return {
        "solar_term": solar_term,
        "theme": theme,
        "prompt": prompt,
        "filename": filepath.stem
    }


def generate_video_prompt(solar_term: str, theme: str, speech: str, scene: str) -> str:
    """
    根据节气信息生成适合 Seedance 的视频提示词
    """
    # 节气对应的季节和氛围
    season_map = {
        "立春": ("春季", "春意盎然，万物复苏，嫩绿色调"),
        "雨水": ("春季", "细雨蒙蒙，春雨润物，清新湿润"),
        "惊蛰": ("春季", "春雷响动，万物苏醒，生机勃发"),
        "春分": ("春季", "昼夜平分，花开烂漫，粉嫩温柔"),
        "清明": ("春季", "清明踏青，绿草如茵，清新明亮"),
        "谷雨": ("春季", "雨生百谷，田园风光，翠绿葱茏"),
        "立夏": ("夏季", "夏日开场，阳光明媚，活力四射"),
        "小满": ("夏季", "麦穗饱满，金黄田野，温暖知足"),
        "芒种": ("夏季", "忙于农耕，勤劳丰收，热情洋溢"),
        "夏至": ("夏季", "白昼最长，热情似火，能量满满"),
        "小暑": ("夏季", "暑气渐起，清凉消暑，薄荷清新"),
        "大暑": ("夏季", "盛夏酷暑，热血沸腾，红色热情"),
        "立秋": ("秋季", "秋天来临，金黄落叶，温暖舒适"),
        "处暑": ("秋季", "暑气渐消，凉爽宜人，舒适惬意"),
        "白露": ("秋季", "露珠晶莹，晨光柔和，纯净清新"),
        "秋分": ("秋季", "昼夜平分，枫叶金红，平衡和谐"),
        "寒露": ("秋季", "深秋寒凉，菊花绽放，温暖浓郁"),
        "霜降": ("秋季", "初霜降临，落叶纷飞，浪漫温情"),
        "立冬": ("冬季", "冬天开始，天高云淡，清冷有力"),
        "小雪": ("冬季", "初雪飘落，银装素裹，纯净浪漫"),
        "大雪": ("冬季", "大雪纷飞，冰雪世界，热血不冷"),
        "冬至": ("冬季", "团圆温馨，红灯笼高挂，温暖喜庆"),
        "小寒": ("冬季", "严冬寒冷，傲雪凌风，坚韧有力"),
        "大寒": ("冬季", "迎春喜庆，中国红，新年气氛"),
    }

    season, atmosphere = season_map.get(solar_term, ("", "自然清新"))

    # 构建详细的视频提示词
    prompt = f"""
【视频风格】竖屏9:16比例，{VIDEO_DURATION}秒时长，画质清晰，{VIDEO_RESOLUTION}分辨率

【画面内容】一位25岁左右的年轻女性，身材匀称，穿着{season}风格的运动服装，在户外自然环境中跳舞。她面带自信微笑，眼神明亮有神，动作轻盈有活力。她正在跳一套与{solar_term}节气相关的健身舞蹈，动作包括伸展、舞动手臂、轻盈跳跃、优美旋转。

【背景环境】{atmosphere}的自然场景，阳光温暖柔和，色调明亮舒适。

【整体氛围】充满{season}的气息，画面温馨美好，让人感受到{solar_term}节气的独特魅力。传达"Happy燃舞"品牌的活力健康形象。

--resolution {VIDEO_RESOLUTION} --duration {VIDEO_DURATION}
""".strip()

    return prompt


def create_video_task(client, prompt: str, model: str = None):
    """
    创建视频生成任务
    """
    if model is None:
        model = MODELS[0]

    try:
        result = client.content_generation.tasks.create(
            model=model,
            content=[
                {
                    "type": "text",
                    "text": prompt
                }
            ]
        )
        return result
    except Exception as e:
        error_msg = str(e)
        if "model not found" in error_msg.lower() or "invalid model" in error_msg.lower():
            return None
        raise e


def query_video_task(client, task_id: str):
    """
    查询视频生成任务状态
    """
    result = client.content_generation.tasks.retrieve(task_id=task_id)
    return result


def download_video(url: str, output_path: Path):
    """
    下载生成的视频
    """
    response = requests.get(url, stream=True)
    response.raise_for_status()

    with open(output_path, 'wb') as f:
        for chunk in response.iter_content(chunk_size=8192):
            f.write(chunk)

    print(f"  ✓ 视频已保存: {output_path}")


def process_single_script(client, script_info: dict, model: str) -> bool:
    """
    处理单个脚本文件，生成并下载视频
    """
    solar_term = script_info["solar_term"]
    prompt = script_info["prompt"]
    filename = script_info["filename"]

    print(f"\n{'='*50}")
    print(f"处理节气: {solar_term}")
    print(f"文件: {filename}")
    print(f"{'='*50}")

    # 创建视频生成任务
    print("正在创建视频生成任务...")
    try:
        task_result = create_video_task(client, prompt, model)
        if task_result is None:
            print(f"  ✗ 模型 {model} 不可用")
            return False

        task_id = task_result.id
        print(f"  任务ID: {task_id}")
    except Exception as e:
        print(f"  ✗ 创建任务失败: {e}")
        return False

    # 轮询查询任务状态
    print("等待视频生成中...")
    max_wait_time = 600  # 最大等待10分钟
    start_time = time.time()

    while True:
        elapsed = time.time() - start_time
        if elapsed > max_wait_time:
            print(f"  ✗ 超时: 视频生成超过 {max_wait_time} 秒")
            return False

        try:
            status_result = query_video_task(client, task_id)
            status = status_result.status

            if status == "succeeded":
                print(f"  ✓ 视频生成成功! 耗时: {elapsed:.1f}秒")

                # 获取视频URL并下载
                if hasattr(status_result, 'content') and status_result.content:
                    video_url = None
                    for item in status_result.content:
                        if hasattr(item, 'video_url'):
                            video_url = item.video_url.url
                            break
                        elif hasattr(item, 'url'):
                            video_url = item.url
                            break

                    if video_url:
                        output_filename = f"{filename.replace('_口播稿', '')}_video.mp4"
                        output_path = OUTPUT_DIR / output_filename
                        download_video(video_url, output_path)
                        return True
                    else:
                        print("  ✗ 未找到视频URL")
                        return False
                else:
                    print("  ✗ 响应中无视频内容")
                    return False

            elif status == "failed":
                error_msg = getattr(status_result, 'error', {})
                print(f"  ✗ 视频生成失败: {error_msg}")
                return False

            elif status in ["running", "pending", "queued"]:
                # 显示进度
                progress_chars = ["⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧", "⠇", "⠏"]
                idx = int(elapsed) % len(progress_chars)
                print(f"\r  {progress_chars[idx]} 状态: {status}, 已等待: {elapsed:.0f}秒", end="", flush=True)
                time.sleep(5)
            else:
                print(f"  ? 未知状态: {status}")
                time.sleep(5)

        except Exception as e:
            print(f"\n  ✗ 查询状态失败: {e}")
            time.sleep(5)

    return False


def find_available_model(client):
    """
    找到可用的视频生成模型
    """
    print("正在检测可用的视频生成模型...")

    test_prompt = "一位年轻女性在户外跳舞，动作优美轻盈 --resolution 480p --duration 5"

    for model in MODELS:
        print(f"  尝试模型: {model}...")
        try:
            result = create_video_task(client, test_prompt, model)
            if result is not None:
                print(f"  ✓ 找到可用模型: {model}")
                # 取消测试任务
                try:
                    client.content_generation.tasks.cancel(task_id=result.id)
                except:
                    pass
                return model
        except Exception as e:
            print(f"    - 不可用: {e}")

    return None


def main():
    """主函数"""
    print("=" * 60)
    print("Happy燃舞 - 二十四节气视频生成工具")
    print("使用火山引擎 Seedance 视频生成模型")
    print("=" * 60)

    # 检查依赖
    if not check_dependencies():
        return

    # 获取客户端
    client = get_ark_client()
    if client is None:
        return

    # 确保输出目录存在
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

    # 获取所有脚本文件
    script_files = sorted(SCRIPTS_DIR.glob("*.md"))
    if not script_files:
        print(f"错误: 在 {SCRIPTS_DIR} 中未找到脚本文件")
        return

    print(f"\n找到 {len(script_files)} 个脚本文件")

    # 找到可用模型
    available_model = find_available_model(client)
    if available_model is None:
        print("\n错误: 没有找到可用的视频生成模型")
        print("请确保：")
        print("1. 您的 API Key 有效")
        print("2. 已在火山方舟开通视频生成模型服务")
        print("3. 账户余额充足")
        return

    # 解析所有脚本
    print("\n解析脚本文件...")
    scripts_info = []
    for filepath in script_files:
        info = parse_script_file(filepath)
        scripts_info.append(info)
        print(f"  ✓ {info['solar_term']}")

    # 统计
    success_count = 0
    fail_count = 0

    # 逐个生成视频
    print(f"\n开始生成视频，使用模型: {available_model}")
    print(f"输出目录: {OUTPUT_DIR}")

    for i, info in enumerate(scripts_info, 1):
        print(f"\n[{i}/{len(scripts_info)}] ", end="")

        success = process_single_script(client, info, available_model)
        if success:
            success_count += 1
        else:
            fail_count += 1

        # 添加延迟，避免请求过快
        if i < len(scripts_info):
            print("\n等待3秒后继续下一个...")
            time.sleep(3)

    # 打印总结
    print("\n" + "=" * 60)
    print("生成完成！")
    print(f"  成功: {success_count}")
    print(f"  失败: {fail_count}")
    print(f"  输出目录: {OUTPUT_DIR}")
    print("=" * 60)


if __name__ == "__main__":
    main()

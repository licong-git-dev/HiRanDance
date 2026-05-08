# -*- coding: utf-8 -*-
"""
Happy燃舞 - 二十四节气视频生成脚本
使用火山引擎 Seedance 1.0 Pro API 生成视频
"""

import os
import sys
import time
import re
import json
import requests
from pathlib import Path

# 修复Windows控制台编码问题
if sys.platform == 'win32':
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')

# ============== 配置 ==============
API_KEY = "9284300a-f353-4d0c-b406-bb6c1bb6e608"
BASE_URL = "https://ark.cn-beijing.volces.com/api/v3"

# 模型ID（文生视频）
MODEL = "doubao-seedance-1-0-pro-250528"

# 视频参数
VIDEO_RATIO = "9:16"      # 竖屏
VIDEO_RESOLUTION = "720p"  # 分辨率
VIDEO_DURATION = 5         # 时长（秒），Pro版支持5或10秒
VIDEO_FPS = 24             # 帧率

# 路径
SCRIPTS_DIR = Path(r"D:\app\PythonFiles\HiRanDance\docs\dou_yin\Happy燃舞-抖音-口播稿-60s-md")
OUTPUT_DIR = Path(r"D:\app\PythonFiles\HiRanDance\docs\mv")
# ==================================

# 节气风格映射
SOLAR_TERM_STYLE = {
    "立春": ("春季", "春意盎然，嫩绿新芽，万物复苏", "浅绿色春装连衣裙", "春天的花园，粉色樱花树，嫩绿柳枝"),
    "雨水": ("春季", "细雨蒙蒙，清新湿润，春雨如丝", "浅蓝色雨衣风格运动装", "细雨中的花园，雨滴落在花瓣上"),
    "惊蛰": ("春季", "春雷响动，万物苏醒，生机勃发", "明黄色活力运动装", "春雷后的田野，蝴蝶飞舞"),
    "春分": ("春季", "昼夜平分，花开烂漫，温柔浪漫", "粉色花朵图案运动装", "盛开的桃花林，花瓣飘落"),
    "清明": ("春季", "清明踏青，绿草如茵，明媚清新", "清新绿色运动套装", "青草地，柳树成荫，阳光明媚"),
    "谷雨": ("春季", "雨生百谷，翠绿葱茏，生机盎然", "深绿色运动装", "翠绿的茶园，雨后清新"),
    "立夏": ("夏季", "夏日开场，阳光灿烂，活力四射", "白色T恤牛仔短裤", "蓝天白云，绿树成荫"),
    "小满": ("夏季", "麦穗饱满，金黄温暖，知足常乐", "淡黄色连衣裙", "金黄麦田边，微风吹过"),
    "芒种": ("夏季", "忙于农耕，热情洋溢，丰收在望", "绿色运动装", "夏日农田，禾苗茁壮"),
    "夏至": ("夏季", "白昼最长，热情似火，能量满满", "亮橙色运动背心", "夏日黄昏，橙红色夕阳"),
    "小暑": ("夏季", "暑气渐起，清凉消暑，薄荷清新", "薄荷绿运动装", "树荫下，清凉竹林"),
    "大暑": ("夏季", "盛夏酷暑，热血沸腾，挑战极限", "火红色运动背心", "盛夏荷塘，荷花盛开"),
    "立秋": ("秋季", "秋天来临，金黄落叶，温暖舒适", "卡其色运动装", "银杏树下，金黄落叶"),
    "处暑": ("秋季", "暑气渐消，凉爽宜人，舒适惬意", "浅蓝色运动装", "秋日清晨，薄雾缭绕"),
    "白露": ("秋季", "露珠晶莹，晨光柔和，纯净清新", "纯白色运动装", "清晨草地，露珠晶莹"),
    "秋分": ("秋季", "昼夜平分，枫叶金红，平衡和谐", "金橙色运动装", "红枫林，落叶纷飞"),
    "寒露": ("秋季", "深秋寒凉，菊花绽放，温暖浓郁", "酒红色运动卫衣", "菊花盛开，深秋落叶"),
    "霜降": ("秋季", "初霜降临，落叶纷飞，浪漫温情", "焦糖色毛衣外套", "初霜清晨，红叶满地"),
    "立冬": ("冬季", "冬天开始，天高云淡，清冷有力", "深蓝色运动棉服", "初冬户外，枯枝萧瑟"),
    "小雪": ("冬季", "初雪飘落，银装素裹，纯净浪漫", "白色羽绒服红色毛衣", "初雪飘落，银装素裹"),
    "大雪": ("冬季", "大雪纷飞，冰雪世界，热血不冷", "红色羽绒运动装", "大雪纷飞，积雪覆盖"),
    "冬至": ("冬季", "团圆温馨，红灯笼高挂，喜庆温暖", "暖色调毛衣", "温馨室内，红灯笼装饰"),
    "小寒": ("冬季", "严冬寒冷，傲雪凌风，坚韧有力", "深紫色运动棉服", "严冬户外，寒风中"),
    "大寒": ("冬季", "迎春喜庆，中国红，辞旧迎新", "中国红运动装", "新年装饰，红灯笼春联"),
}


def create_video_prompt(solar_term: str) -> str:
    """为节气生成视频提示词"""
    season, atmosphere, clothing, background = SOLAR_TERM_STYLE.get(
        solar_term,
        ("", "自然清新", "运动装", "户外自然环境")
    )

    prompt = f"""一位25岁左右的年轻中国女性，身材匀称，面带自信灿烂的笑容，身穿{clothing}，在{background}中跳健身舞蹈。

她的动作轻盈优美充满活力：双臂向上伸展如{season}般舒展，身体随节奏左右摆动，轻盈跳跃旋转，每个动作都充满活力和美感。

画面风格：{atmosphere}，阳光温暖柔和，色调明亮舒适。

这是Happy燃舞品牌的{solar_term}节气主题短视频，传递健康快乐的生活态度。

--ratio {VIDEO_RATIO} --resolution {VIDEO_RESOLUTION} --duration {VIDEO_DURATION} --fps {VIDEO_FPS} --watermark false"""

    return prompt


def create_task(prompt: str) -> dict:
    """创建视频生成任务"""
    url = f"{BASE_URL}/contents/generations/tasks"
    headers = {
        "Content-Type": "application/json",
        "Authorization": f"Bearer {API_KEY}"
    }
    data = {
        "model": MODEL,
        "content": [
            {
                "type": "text",
                "text": prompt
            }
        ]
    }

    response = requests.post(url, headers=headers, json=data, timeout=30)
    response.raise_for_status()
    return response.json()


def query_task(task_id: str) -> dict:
    """查询任务状态"""
    url = f"{BASE_URL}/contents/generations/tasks/{task_id}"
    headers = {
        "Authorization": f"Bearer {API_KEY}"
    }

    response = requests.get(url, headers=headers, timeout=30)
    response.raise_for_status()
    return response.json()


def download_video(video_url: str, output_path: Path):
    """下载视频"""
    response = requests.get(video_url, stream=True, timeout=300)
    response.raise_for_status()

    with open(output_path, 'wb') as f:
        for chunk in response.iter_content(chunk_size=8192):
            f.write(chunk)


def wait_for_task(task_id: str, timeout: int = 600) -> tuple:
    """等待任务完成"""
    start_time = time.time()

    while True:
        elapsed = time.time() - start_time
        if elapsed > timeout:
            return None, "超时（超过10分钟）"

        try:
            result = query_task(task_id)
            status = result.get("status", "")

            if status == "succeeded":
                video_url = result.get("content", {}).get("video_url", "")
                return video_url, None
            elif status == "failed":
                error = result.get("error", {}).get("message", "未知错误")
                return None, f"生成失败: {error}"
            elif status in ["running", "queued", "pending"]:
                print(f"\r  [*] 状态: {status}, 已等待: {elapsed:.0f}秒", end="", flush=True)
                time.sleep(5)
            else:
                print(f"\r  [?] 状态: {status}, 已等待: {elapsed:.0f}秒", end="", flush=True)
                time.sleep(5)
        except Exception as e:
            print(f"\n  查询出错: {e}")
            time.sleep(5)


def process_solar_term(solar_term: str, filename: str) -> bool:
    """处理单个节气"""
    print(f"\n{'='*50}")
    print(f"节气: {solar_term}")
    print(f"{'='*50}")

    # 生成提示词
    prompt = create_video_prompt(solar_term)
    print(f"提示词长度: {len(prompt)} 字符")

    # 创建任务
    print("创建视频生成任务...")
    try:
        result = create_task(prompt)
        task_id = result.get("id")
        if not task_id:
            print(f"  [X] 创建失败: {result}")
            return False
        print(f"  任务ID: {task_id}")
    except Exception as e:
        print(f"  [X] 创建失败: {e}")
        return False

    # 等待完成
    print("等待视频生成...")
    video_url, error = wait_for_task(task_id)
    print()  # 换行

    if error:
        print(f"  [X] {error}")
        return False

    if not video_url:
        print("  [X] 未获取到视频URL")
        return False

    # 下载视频
    output_file = OUTPUT_DIR / f"{filename}_video.mp4"
    print(f"下载视频中...")
    try:
        download_video(video_url, output_file)
        print(f"  [OK] 已保存: {output_file.name}")
        return True
    except Exception as e:
        print(f"  [X] 下载失败: {e}")
        return False


def main():
    print("=" * 60)
    print("  Happy燃舞 - 二十四节气视频生成工具")
    print("  火山引擎 Seedance 1.0 Pro")
    print("=" * 60)

    # 确保输出目录存在
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    print(f"\n输出目录: {OUTPUT_DIR}")
    print(f"模型: {MODEL}")
    print(f"视频参数: {VIDEO_RATIO}, {VIDEO_RESOLUTION}, {VIDEO_DURATION}秒")

    # 获取脚本文件并提取节气名称
    script_files = sorted(SCRIPTS_DIR.glob("*.md"))
    print(f"\n找到 {len(script_files)} 个脚本文件")

    solar_terms = []
    for f in script_files:
        match = re.search(r'(\d+)_(.+?)_', f.name)
        if match:
            num = match.group(1)
            term = match.group(2)
            solar_terms.append((num, term, f.stem.replace("_口播稿", "")))

    # 显示列表
    print("\n节气列表:")
    for num, term, _ in solar_terms:
        print(f"  {num}. {term}")

    # 检查命令行参数
    if len(sys.argv) > 1:
        arg = sys.argv[1]
        if arg == "all":
            selected = solar_terms
        elif arg == "test":
            selected = solar_terms[:1]
        else:
            # 解析序号
            try:
                if "-" in arg and "," not in arg:
                    start, end = map(int, arg.split("-"))
                    indices = list(range(start, end + 1))
                else:
                    indices = [int(x.strip()) for x in arg.split(",")]
                selected = [solar_terms[i-1] for i in indices if 1 <= i <= len(solar_terms)]
            except:
                selected = solar_terms[:1]
    else:
        # 交互模式
        print("\n" + "-" * 40)
        print("选择要生成的视频：")
        print("  1. 生成全部24个")
        print("  2. 只生成第1个（测试）")
        print("  3. 输入序号（如: 1,5,10 或 1-6）")
        print("-" * 40)

        try:
            choice = input("请选择 (默认2): ").strip() or "2"
        except EOFError:
            choice = "2"

        selected = []
        if choice == "1":
            selected = solar_terms
        elif choice == "2":
            selected = solar_terms[:1]
        else:
            try:
                indices_str = choice if choice != "3" else input("请输入序号: ")
                if "-" in indices_str and "," not in indices_str:
                    start, end = map(int, indices_str.split("-"))
                    indices = list(range(start, end + 1))
                else:
                    indices = [int(x.strip()) for x in indices_str.split(",")]
                selected = [solar_terms[i-1] for i in indices if 1 <= i <= len(solar_terms)]
            except:
                selected = solar_terms[:1]

    print(f"\n将生成 {len(selected)} 个视频")

    # 开始生成
    success = 0
    failed = 0

    for i, (num, term, filename) in enumerate(selected, 1):
        print(f"\n[{i}/{len(selected)}]", end="")

        if process_solar_term(term, filename):
            success += 1
        else:
            failed += 1

        # 间隔
        if i < len(selected):
            print("\n等待3秒后继续...")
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

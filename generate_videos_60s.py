# -*- coding: utf-8 -*-
"""
Happy燃舞 - 二十四节气视频生成脚本（分段版）
将60秒脚本拆分为6个10秒片段，生成后用ffmpeg合成

脚本结构：
- 片段1 (0-10秒): 开场钩子 - 主播出场，提问引入
- 片段2 (10-20秒): 节气故事 - 传统文化/习俗介绍
- 片段3 (20-30秒): 舞蹈教学1 - 展示基础动作
- 片段4 (30-40秒): 舞蹈教学2 - 完整动作串联
- 片段5 (40-50秒): 美食推荐 - 节气美食展示
- 片段6 (50-60秒): 祝福收尾 - 互动引导+品牌
"""

import os
import sys
import time
import re
import json
import subprocess
import requests
from pathlib import Path

# 修复Windows控制台编码问题
if sys.platform == 'win32':
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')

# ============== 配置 ==============
API_KEY = "9284300a-f353-4d0c-b406-bb6c1bb6e608"
BASE_URL = "https://ark.cn-beijing.volces.com/api/v3"

# 模型ID - 使用 Seedance 1.5 Pro (支持口播/音视频同步)
MODEL = "doubao-seedance-1-5-pro-251215"

# 视频参数
VIDEO_RATIO = "9:16"       # 竖屏
VIDEO_RESOLUTION = "720p"  # 分辨率
VIDEO_DURATION = 10        # 每段10秒
VIDEO_FPS = 24             # 帧率

# 路径
SCRIPTS_DIR = Path(r"D:\app\PythonFiles\HiRanDance\docs\dou_yin\Happy燃舞-抖音-口播稿-60s-md")
OUTPUT_DIR = Path(r"D:\app\PythonFiles\HiRanDance\docs\mv")
TEMP_DIR = OUTPUT_DIR / "temp"
# ==================================


# 24节气的6段视频提示词模板
def get_segment_prompts(solar_term: str, script_info: dict) -> list:
    """
    根据节气和脚本信息生成6个片段的提示词
    """
    # 节气基础信息
    term_styles = {
        "立春": {
            "season": "春季", "color": "嫩绿色", "clothing": "浅绿色春装连衣裙",
            "bg1": "春意盎然的花园，粉色樱花盛开", "bg2": "古风庭院，柳枝发芽",
            "bg3": "明亮的舞蹈室，绿植装饰", "food": "春饼和新鲜蔬菜",
            "mood": "生机勃勃，万物复苏"
        },
        "雨水": {
            "season": "春季", "color": "浅蓝色", "clothing": "浅蓝色运动套装",
            "bg1": "细雨中的花园，雨滴落在花瓣上", "bg2": "古风雨巷，青石板路",
            "bg3": "温馨室内，窗外细雨", "food": "春笋和养生汤",
            "mood": "清新润泽，春雨如丝"
        },
        "惊蛰": {
            "season": "春季", "color": "明黄色", "clothing": "明黄色活力运动装",
            "bg1": "春雷后的田野，蝴蝶飞舞", "bg2": "古风农田，农人劳作",
            "bg3": "户外草地，阳光明媚", "food": "梨和蜂蜜水",
            "mood": "万物苏醒，活力四射"
        },
        "春分": {
            "season": "春季", "color": "粉色", "clothing": "粉色花朵图案运动装",
            "bg1": "盛开的桃花林，花瓣飘落", "bg2": "古风花园，昼夜平分",
            "bg3": "花海中跳舞", "food": "春菜和时令野菜",
            "mood": "花开烂漫，温柔浪漫"
        },
        "清明": {
            "season": "春季", "color": "清新绿", "clothing": "清新绿色运动套装",
            "bg1": "青草地，柳树成荫，阳光明媚", "bg2": "古风踏青场景",
            "bg3": "郊外绿地跳舞", "food": "青团和艾草糕",
            "mood": "清新明媚，踏青出游"
        },
        "谷雨": {
            "season": "春季", "color": "翠绿色", "clothing": "深绿色运动装",
            "bg1": "翠绿的茶园，雨后清新", "bg2": "古风茶田，采茶女",
            "bg3": "茶园边跳舞", "food": "新茶和香椿",
            "mood": "雨生百谷，生机盎然"
        },
        "立夏": {
            "season": "夏季", "color": "白色", "clothing": "白色T恤牛仔短裤",
            "bg1": "蓝天白云，绿树成荫", "bg2": "古风庭院，荷叶初展",
            "bg3": "户外阳光下跳舞", "food": "冰镇西瓜和绿豆汤",
            "mood": "夏日开场，活力四射"
        },
        "小满": {
            "season": "夏季", "color": "淡黄色", "clothing": "淡黄色连衣裙",
            "bg1": "金黄麦田边，微风吹过", "bg2": "古风农田，麦穗饱满",
            "bg3": "麦田边跳舞", "food": "苦菜和麦仁粥",
            "mood": "小得盈满，知足常乐"
        },
        "芒种": {
            "season": "夏季", "color": "绿色", "clothing": "绿色运动装",
            "bg1": "夏日农田，禾苗茁壮", "bg2": "古风收割场景",
            "bg3": "田间劳作风格跳舞", "food": "梅子和酸梅汤",
            "mood": "忙于播种，丰收在望"
        },
        "夏至": {
            "season": "夏季", "color": "橙色", "clothing": "亮橙色运动背心",
            "bg1": "夏日黄昏，橙红色夕阳", "bg2": "古风亭台，日影最长",
            "bg3": "夕阳下跳舞", "food": "凉面和时令水果",
            "mood": "白昼最长，热情似火"
        },
        "小暑": {
            "season": "夏季", "color": "薄荷绿", "clothing": "薄荷绿运动装",
            "bg1": "树荫下，清凉竹林", "bg2": "古风竹林，蝉鸣声声",
            "bg3": "竹林中跳舞", "food": "莲子汤和绿豆糕",
            "mood": "暑气渐起，清凉消暑"
        },
        "大暑": {
            "season": "夏季", "color": "火红色", "clothing": "火红色运动背心",
            "bg1": "盛夏荷塘，荷花盛开", "bg2": "古风荷塘，采莲女",
            "bg3": "荷塘边跳舞", "food": "冰镇饮品和仙草",
            "mood": "盛夏酷暑，热血沸腾"
        },
        "立秋": {
            "season": "秋季", "color": "卡其色", "clothing": "卡其色运动装",
            "bg1": "银杏树下，金黄落叶", "bg2": "古风庭院，秋意渐浓",
            "bg3": "落叶中跳舞", "food": "秋梨和莲藕",
            "mood": "秋天来临，温暖舒适"
        },
        "处暑": {
            "season": "秋季", "color": "浅蓝色", "clothing": "浅蓝色运动装",
            "bg1": "秋日清晨，薄雾缭绕", "bg2": "古风田园，暑气渐消",
            "bg3": "清晨户外跳舞", "food": "百合银耳羹",
            "mood": "暑气渐消，凉爽宜人"
        },
        "白露": {
            "season": "秋季", "color": "纯白色", "clothing": "纯白色运动装",
            "bg1": "清晨草地，露珠晶莹", "bg2": "古风仙境，白露为霜",
            "bg3": "晨露中跳舞", "food": "龙眼和米酒",
            "mood": "露珠晶莹，纯净清新"
        },
        "秋分": {
            "season": "秋季", "color": "金橙色", "clothing": "金橙色运动装",
            "bg1": "红枫林，落叶纷飞", "bg2": "古风枫林，昼夜平分",
            "bg3": "枫林中跳舞", "food": "螃蟹和桂花糕",
            "mood": "昼夜平分，平衡和谐"
        },
        "寒露": {
            "season": "秋季", "color": "酒红色", "clothing": "酒红色运动卫衣",
            "bg1": "菊花盛开，深秋落叶", "bg2": "古风菊园，赏菊饮酒",
            "bg3": "菊花园中跳舞", "food": "柿子和菊花茶",
            "mood": "深秋寒凉，温暖浓郁"
        },
        "霜降": {
            "season": "秋季", "color": "焦糖色", "clothing": "焦糖色毛衣外套",
            "bg1": "初霜清晨，红叶满地", "bg2": "古风山林，层林尽染",
            "bg3": "红叶中跳舞", "food": "柿饼和栗子",
            "mood": "初霜降临，浪漫温情"
        },
        "立冬": {
            "season": "冬季", "color": "深蓝色", "clothing": "深蓝色运动棉服",
            "bg1": "初冬户外，枯枝萧瑟", "bg2": "古风庭院，初雪将至",
            "bg3": "冬日户外跳舞", "food": "饺子和羊肉汤",
            "mood": "冬天开始，清冷有力"
        },
        "小雪": {
            "season": "冬季", "color": "白色", "clothing": "白色羽绒服红色毛衣",
            "bg1": "初雪飘落，银装素裹", "bg2": "古风雪景，红梅初放",
            "bg3": "雪中跳舞", "food": "腊肉和糍粑",
            "mood": "初雪飘落，纯净浪漫"
        },
        "大雪": {
            "season": "冬季", "color": "红色", "clothing": "红色羽绒运动装",
            "bg1": "大雪纷飞，积雪覆盖", "bg2": "古风雪原，红衣女子",
            "bg3": "雪地中热情跳舞", "food": "火锅和热红茶",
            "mood": "大雪纷飞，热血不冷"
        },
        "冬至": {
            "season": "冬季", "color": "暖色", "clothing": "暖色调毛衣",
            "bg1": "温馨室内，红灯笼装饰", "bg2": "古风团圆场景",
            "bg3": "温暖室内跳舞", "food": "饺子和汤圆",
            "mood": "团圆温馨，喜庆温暖"
        },
        "小寒": {
            "season": "冬季", "color": "深紫色", "clothing": "深紫色运动棉服",
            "bg1": "严冬户外，寒风中", "bg2": "古风雪景，傲雪凌风",
            "bg3": "寒风中坚持跳舞", "food": "腊八粥和糖蒜",
            "mood": "严冬寒冷，坚韧有力"
        },
        "大寒": {
            "season": "冬季", "color": "中国红", "clothing": "中国红运动装",
            "bg1": "新年装饰，红灯笼春联", "bg2": "古风新年场景",
            "bg3": "喜庆氛围中跳舞", "food": "年糕和八宝饭",
            "mood": "迎春喜庆，辞旧迎新"
        },
    }

    style = term_styles.get(solar_term, term_styles["立春"])

    # 24节气口播内容
    term_scripts = {
        "立春": {
            "hook": "立春到！你知道古人为什么说一年之计在于春吗？因为今天开始，你的身体要苏醒了！",
            "story": "立春是二十四节气的第一个，古时候皇帝要亲自鞭打春牛来迎春。老话说立春一日，百草回芽，万物复苏就从今天开始！",
            "dance1": "立春养生第一件事就是动起来！冬天憋了三个月的身体，需要用舞蹈来唤醒。跟着我来，这套春生舞专门疏通肝气！",
            "dance2": "来，手臂向上伸展，像春芽破土一样。身体左右摆动，感受春天的气息。跳完整个人都轻盈了！",
            "food": "跳完舞记得吃春饼！把新鲜蔬菜卷进薄饼里，叫咬春，寓意把春天的生机吃进肚子里。今天你咬春了吗？",
            "blessing": "立春快乐！愿你新的一年，像春天一样充满希望，像舞蹈一样充满活力！关注我，每个节气陪你跳出好身体！"
        },
        "雨水": {
            "hook": "雨水到！你知道为什么说春雨贵如油吗？因为这场雨，能唤醒沉睡的大地！",
            "story": "雨水是春季第二个节气，天气回暖，冰雪融化。古人说好雨知时节，当春乃发生，万物开始萌动生长！",
            "dance1": "雨水时节最适合柔和的运动！这套雨润舞能帮你调理脾胃，让身体像春雨一样滋润。跟我一起来！",
            "dance2": "双臂如流水般舒展，身体轻柔摆动。感受雨水的滋润，让身心都得到放松！",
            "food": "雨水时节要多喝汤！来一碗养生春笋汤，既能健脾又能祛湿，喝完整个人都暖暖的！",
            "blessing": "雨水快乐！愿你像春雨一样温润，像舞蹈一样灵动！关注我，下个节气见！"
        },
    }

    # 获取口播内容，如果没有特定内容则使用默认
    scripts = term_scripts.get(solar_term, {
        "hook": f"{solar_term}到！跟着Happy燃舞，一起感受节气的美好！",
        "story": f"{solar_term}是中国传统二十四节气之一，蕴含着丰富的文化内涵和养生智慧！",
        "dance1": f"{solar_term}时节，跟着我跳这套节气舞，让身体和自然同频共振！",
        "dance2": "来，跟着节奏动起来！手臂伸展，身体摆动，感受舞蹈带来的活力！",
        "food": f"跳完舞别忘了{solar_term}的应季美食，{style['food']}，好吃又养生！",
        "blessing": f"{solar_term}快乐！愿你健康快乐，充满活力！关注Happy燃舞，每个节气陪你跳！"
    })

    # 6个片段的提示词 (带口播)
    prompts = [
        # 片段1: 开场钩子 (0-10秒) - 带口播
        f"""一位25岁左右的年轻中国女性主播，面带自信微笑，身穿{style['clothing']}，在{style['bg1']}的背景前。

镜头从远处推近，她从画面一侧轻盈跳入，面对镜头热情打招呼，然后做出好奇提问的表情和手势。

她用清脆甜美的声音说："{scripts['hook']}"

她的表情生动活泼，眼神与镜头有互动感，口型与说话内容精准对齐。整体氛围{style['mood']}。

--ratio {VIDEO_RATIO} --resolution {VIDEO_RESOLUTION} --duration {VIDEO_DURATION} --fps {VIDEO_FPS} --watermark false""",

        # 片段2: 节气故事 (10-20秒) - 带口播
        f"""一位25岁左右的年轻中国女性，身穿{style['clothing']}，在{style['bg2']}的古风场景中讲述节气故事。

她娓娓道来，边说边配合手势，讲述{solar_term}的传统习俗。

她温柔地说："{scripts['story']}"

画面穿插古风场景元素，整体氛围庄重而温馨，展现中华传统文化之美。

--ratio {VIDEO_RATIO} --resolution {VIDEO_RESOLUTION} --duration {VIDEO_DURATION} --fps {VIDEO_FPS} --watermark false""",

        # 片段3: 舞蹈教学1 (20-30秒) - 带口播
        f"""一位25岁左右的年轻中国女性，身穿{style['clothing']}，在{style['bg3']}的环境中教授健身舞蹈。

她面带微笑，边说边示范基础舞蹈动作。

她说："{scripts['dance1']}"

她开始示范：双臂缓缓向上伸展，身体轻轻左右摆动。动作节奏舒缓，口型与说话内容同步。

--ratio {VIDEO_RATIO} --resolution {VIDEO_RESOLUTION} --duration {VIDEO_DURATION} --fps {VIDEO_FPS} --watermark false""",

        # 片段4: 舞蹈教学2 (30-40秒) - 带口播
        f"""一位25岁左右的年轻中国女性，身穿{style['clothing']}，在{style['bg3']}的环境中继续教授舞蹈。

她边说边跳，展示完整的舞蹈动作。

她说："{scripts['dance2']}"

她展示流畅的舞蹈：手臂画圆、轻盈跳跃、优美旋转。表情自信愉悦，整体氛围活力四射。

--ratio {VIDEO_RATIO} --resolution {VIDEO_RESOLUTION} --duration {VIDEO_DURATION} --fps {VIDEO_FPS} --watermark false""",

        # 片段5: 美食推荐 (40-50秒) - 带口播
        f"""一位25岁左右的年轻中国女性，身穿{style['clothing']}，展示{solar_term}节气美食。

画面中有精美的{style['food']}，她微笑着向镜头介绍。

她说："{scripts['food']}"

她品尝美食，表情满足幸福。整体色调温暖，让人食欲大增。

--ratio {VIDEO_RATIO} --resolution {VIDEO_RESOLUTION} --duration {VIDEO_DURATION} --fps {VIDEO_FPS} --watermark false""",

        # 片段6: 祝福收尾 (50-60秒) - 带口播
        f"""一位25岁左右的年轻中国女性，身穿{style['clothing']}，在温馨的{style['bg1']}背景前送上祝福。

她面带温暖的微笑，真诚地对镜头说话。

她说："{scripts['blessing']}"

然后双手比心，做出邀请关注的手势。整体氛围温馨感人，充满正能量。

--ratio {VIDEO_RATIO} --resolution {VIDEO_RESOLUTION} --duration {VIDEO_DURATION} --fps {VIDEO_FPS} --watermark false""",
    ]

    return prompts


def create_task(prompt: str) -> dict:
    """创建视频生成任务"""
    url = f"{BASE_URL}/contents/generations/tasks"
    headers = {
        "Content-Type": "application/json",
        "Authorization": f"Bearer {API_KEY}"
    }
    data = {
        "model": MODEL,
        "content": [{"type": "text", "text": prompt}]
    }
    response = requests.post(url, headers=headers, json=data, timeout=30)
    response.raise_for_status()
    return response.json()


def query_task(task_id: str) -> dict:
    """查询任务状态"""
    url = f"{BASE_URL}/contents/generations/tasks/{task_id}"
    headers = {"Authorization": f"Bearer {API_KEY}"}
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
            return None, "超时"
        try:
            result = query_task(task_id)
            status = result.get("status", "")
            if status == "succeeded":
                return result.get("content", {}).get("video_url", ""), None
            elif status == "failed":
                return None, f"失败: {result.get('error', {}).get('message', '未知')}"
            else:
                print(f"\r    [*] {status}, {elapsed:.0f}秒", end="", flush=True)
                time.sleep(5)
        except Exception as e:
            print(f"\n    查询出错: {e}")
            time.sleep(5)


def generate_segment(prompt: str, output_path: Path, segment_name: str) -> bool:
    """生成单个视频片段"""
    print(f"  生成 {segment_name}...")

    try:
        result = create_task(prompt)
        task_id = result.get("id")
        if not task_id:
            print(f"    [X] 创建任务失败")
            return False
        print(f"    任务ID: {task_id}")
    except Exception as e:
        print(f"    [X] 创建失败: {e}")
        return False

    video_url, error = wait_for_task(task_id)
    print()

    if error:
        print(f"    [X] {error}")
        return False

    try:
        download_video(video_url, output_path)
        print(f"    [OK] 已保存: {output_path.name}")
        return True
    except Exception as e:
        print(f"    [X] 下载失败: {e}")
        return False


def merge_videos(segment_paths: list, output_path: Path) -> bool:
    """使用ffmpeg合并视频片段"""
    print(f"\n合并视频片段...")

    # 创建文件列表
    list_file = output_path.parent / "filelist.txt"
    with open(list_file, 'w', encoding='utf-8') as f:
        for path in segment_paths:
            f.write(f"file '{path.name}'\n")

    # 使用ffmpeg合并
    cmd = [
        "ffmpeg", "-y",
        "-f", "concat",
        "-safe", "0",
        "-i", str(list_file),
        "-c", "copy",
        str(output_path)
    ]

    try:
        result = subprocess.run(cmd, capture_output=True, text=True, cwd=output_path.parent)
        if result.returncode == 0:
            print(f"  [OK] 合并成功: {output_path.name}")
            # 清理临时文件
            list_file.unlink()
            return True
        else:
            print(f"  [X] 合并失败: {result.stderr}")
            return False
    except FileNotFoundError:
        print("  [X] 未找到ffmpeg，请安装ffmpeg后重试")
        return False
    except Exception as e:
        print(f"  [X] 合并出错: {e}")
        return False


def process_solar_term(solar_term: str, filename: str) -> bool:
    """处理单个节气，生成6个片段并合成"""
    print(f"\n{'='*60}")
    print(f"节气: {solar_term}")
    print(f"{'='*60}")

    # 创建临时目录
    term_temp_dir = TEMP_DIR / filename
    term_temp_dir.mkdir(parents=True, exist_ok=True)

    # 获取6个片段的提示词
    prompts = get_segment_prompts(solar_term, {})
    segment_names = ["01_开场", "02_故事", "03_舞蹈1", "04_舞蹈2", "05_美食", "06_祝福"]

    # 生成6个片段
    segment_paths = []
    for i, (prompt, name) in enumerate(zip(prompts, segment_names), 1):
        print(f"\n[片段 {i}/6] {name}")
        segment_path = term_temp_dir / f"{name}.mp4"

        if generate_segment(prompt, segment_path, name):
            segment_paths.append(segment_path)
        else:
            print(f"  [X] 片段生成失败，跳过此节气")
            return False

        # 片段间间隔
        if i < 6:
            time.sleep(2)

    # 合并视频
    output_path = OUTPUT_DIR / f"{filename}_60s.mp4"
    if merge_videos(segment_paths, output_path):
        print(f"\n[OK] {solar_term} 60秒视频生成完成!")

        # 清理临时片段文件（可选）
        # for p in segment_paths:
        #     p.unlink()
        return True
    else:
        return False


def main():
    print("=" * 60)
    print("  Happy燃舞 - 二十四节气视频生成工具（分段版）")
    print("  60秒 = 6 x 10秒片段 -> ffmpeg合成")
    print("=" * 60)

    # 确保目录存在
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    TEMP_DIR.mkdir(parents=True, exist_ok=True)

    # 获取节气列表
    script_files = sorted(SCRIPTS_DIR.glob("*.md"))
    solar_terms = []
    for f in script_files:
        match = re.search(r'(\d+)_(.+?)_', f.name)
        if match:
            solar_terms.append((match.group(1), match.group(2), f.stem.replace("_口播稿", "")))

    print(f"\n找到 {len(solar_terms)} 个节气")
    for num, term, _ in solar_terms:
        print(f"  {num}. {term}")

    # 选择
    if len(sys.argv) > 1:
        arg = sys.argv[1]
        if arg == "all":
            selected = solar_terms
        elif arg == "test":
            selected = solar_terms[:1]
        else:
            try:
                if "-" in arg:
                    s, e = map(int, arg.split("-"))
                    indices = list(range(s, e + 1))
                else:
                    indices = [int(x) for x in arg.split(",")]
                selected = [solar_terms[i-1] for i in indices if 1 <= i <= len(solar_terms)]
            except:
                selected = solar_terms[:1]
    else:
        print("\n用法: python generate_videos_60s.py [test|all|1|1-6|1,5,10]")
        selected = solar_terms[:1]
        print(f"默认测试第1个: {selected[0][1]}")

    print(f"\n将生成 {len(selected)} 个60秒视频（每个需要6个10秒片段）")
    print(f"预计每个节气需要 6-10 分钟")

    # 开始生成
    success = 0
    for i, (num, term, filename) in enumerate(selected, 1):
        print(f"\n[{i}/{len(selected)}]", end="")
        if process_solar_term(term, filename):
            success += 1
        if i < len(selected):
            print("\n等待5秒...")
            time.sleep(5)

    print("\n" + "=" * 60)
    print(f"完成! 成功: {success}/{len(selected)}")
    print(f"输出目录: {OUTPUT_DIR}")
    print("=" * 60)


if __name__ == "__main__":
    main()

# -*- coding: utf-8 -*-
"""
Happy燃舞 - 二十四节气视频生成脚本（增强版 v2）
- 使用 Seedance 1.5 Pro 生成带口播的视频
- 增强人物描述确保镜头连贯
- 自动添加字幕
- 自动添加背景音乐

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
BGM_DIR = Path(r"D:\app\PythonFiles\HiRanDance\assets\bgm")
# ==================================


# 统一的主播形象描述（确保镜头连贯）
HOST_DESCRIPTION = """一位25岁左右的年轻中国女性，名叫小燃。她有着一张圆润可爱的脸庞，皮肤白皙，双眼明亮有神，笑起来有两个浅浅的酒窝。她留着齐肩的黑色直发，刘海微微斜分。身材匀称健康，身高165cm左右。"""


def get_segment_prompts_v2(solar_term: str) -> tuple:
    """
    根据节气生成6个片段的提示词（增强版）
    返回: (prompts列表, scripts字幕内容)
    """
    # 节气基础信息
    term_styles = {
        "立春": {
            "season": "春季", "color": "嫩绿色", "clothing": "浅绿色春装运动套装，上衣印有小花图案",
            "bg1": "春意盎然的花园，粉色樱花盛开，阳光温暖",
            "bg2": "古风庭院，柳枝发芽，有传统中式建筑",
            "bg3": "明亮的户外草地，绿植环绕，阳光明媚",
            "food": "春饼和新鲜蔬菜",
            "mood": "生机勃勃，万物复苏"
        },
        "雨水": {
            "season": "春季", "color": "浅蓝色", "clothing": "浅蓝色运动套装，清新简约风格",
            "bg1": "细雨中的花园，雨滴落在花瓣上，空气清新",
            "bg2": "古风雨巷，青石板路，油纸伞",
            "bg3": "温馨室内舞蹈室，窗外细雨绵绵",
            "food": "春笋和养生汤",
            "mood": "清新润泽，春雨如丝"
        },
        "惊蛰": {
            "season": "春季", "color": "嫩黄色", "clothing": "嫩黄色运动套装，活力满满",
            "bg1": "春雷后的花园，桃花初绽，蜜蜂飞舞",
            "bg2": "古风庭院，春雷滚滚，万物苏醒的氛围",
            "bg3": "户外草地，阳光明媚，鸟语花香",
            "food": "梨和蜂蜜水",
            "mood": "万物惊醒，生机勃发"
        },
        "春分": {
            "season": "春季", "color": "粉色", "clothing": "粉色运动套装，温柔甜美",
            "bg1": "百花盛开的花园，蝴蝶飞舞，春光明媚",
            "bg2": "古风庭院，燕子归来，春意正浓",
            "bg3": "户外花海，五彩缤纷，阳光灿烂",
            "food": "春菜和太阳蛋",
            "mood": "昼夜均分，阴阳平衡"
        },
        "清明": {
            "season": "春季", "color": "草绿色", "clothing": "草绿色运动套装，清新自然",
            "bg1": "郊外踏青场景，绿草如茵，春风和煦",
            "bg2": "古风村落，杨柳依依，小桥流水",
            "bg3": "户外草地，放风筝的欢乐场景",
            "food": "青团和艾草糕",
            "mood": "天清地明，春意盎然"
        },
        "谷雨": {
            "season": "春季", "color": "翠绿色", "clothing": "翠绿色运动套装，生机盎然",
            "bg1": "茶园风光，采茶姑娘，雨后清新",
            "bg2": "古风庭院，牡丹盛开，谷雨润泽",
            "bg3": "户外田园，绿意盎然，春雨绵绵",
            "food": "新茶和香椿炒蛋",
            "mood": "雨生百谷，春将尽夏将至"
        },
        "立夏": {
            "season": "夏季", "color": "天蓝色", "clothing": "天蓝色运动套装，清爽透气",
            "bg1": "阳光明媚的夏日花园，绿树成荫",
            "bg2": "古风庭院，荷塘初现，蜻蜓点水",
            "bg3": "户外树荫下，微风习习，鸟鸣蝉唱",
            "food": "乌米饭和樱桃",
            "mood": "夏日初临，万物繁茂"
        },
    }

    # 默认风格
    default_style = {
        "season": "四季", "color": "白色", "clothing": "白色运动套装，简约时尚",
        "bg1": "美丽的户外自然环境，阳光明媚",
        "bg2": "古风庭院，传统中式建筑",
        "bg3": "明亮的舞蹈室，落地窗采光良好",
        "food": "应季美食",
        "mood": "活力四射，健康快乐"
    }

    style = term_styles.get(solar_term, default_style)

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
        "惊蛰": {
            "hook": "惊蛰到！春雷一响，万物苏醒！你的身体也该动起来了！",
            "story": "惊蛰是春季第三个节气，春雷始鸣，蛰虫惊醒。古人说春雷惊百虫，这是大自然最热闹的时节！",
            "dance1": "惊蛰时节阳气上升，最适合舒展筋骨！这套惊蛰舞帮你唤醒沉睡的身体，跟我一起来！",
            "dance2": "双臂向上伸展，像春雷唤醒大地。身体活力跳动，感受春天的能量！",
            "food": "惊蛰要吃梨！润肺止咳，清热降火。来一杯蜂蜜梨水，甜甜润润真舒服！",
            "blessing": "惊蛰快乐！愿你像春雷一样有力量，像舞蹈一样有活力！关注我，下个节气见！"
        },
        "春分": {
            "hook": "春分到！昼夜平分，阴阳平衡！今天是最适合调理身体的日子！",
            "story": "春分是春季第四个节气，太阳直射赤道，昼夜等长。古人说春分者，阴阳相半也，是养生的黄金时节！",
            "dance1": "春分讲究平衡，这套春分舞左右对称，帮你调和阴阳。跟我一起来，动作要均匀哦！",
            "dance2": "左右交替伸展，上下协调摆动。感受身体的平衡，让气血更加通畅！",
            "food": "春分要吃春菜！新鲜的野菜配上太阳蛋，营养均衡又美味，给身体补充能量！",
            "blessing": "春分快乐！愿你生活平衡美好，身心和谐健康！关注我，下个节气见！"
        },
        "清明": {
            "hook": "清明到！天清地明，正是踏青好时节！快跟我一起动起来！",
            "story": "清明是春季第五个节气，天气清爽，万物明净。古人这天要踏青扫墓，放风筝，感受春天的美好！",
            "dance1": "清明时节最适合户外运动！这套踏青舞模仿放风筝的动作，让你的心情也飞起来！",
            "dance2": "手臂上扬，像放飞风筝。身体轻盈跳跃，感受春风的自由！",
            "food": "清明要吃青团！软糯的糯米包着甜甜的豆沙，艾草的清香让人心旷神怡！",
            "blessing": "清明快乐！愿你心清目明，健康快乐！关注我，下个节气见！"
        },
        "谷雨": {
            "hook": "谷雨到！雨生百谷，春天的最后一个节气！抓住春天的尾巴动起来！",
            "story": "谷雨是春季最后一个节气，雨水增多，滋润谷物生长。古人说谷雨前后，种瓜点豆，是播种的好时节！",
            "dance1": "谷雨时节湿气重，这套谷雨舞帮你祛湿排毒，让身体清爽起来！跟我一起来！",
            "dance2": "双臂舒展如雨丝，身体轻柔摆动。排出体内湿气，迎接清爽的夏天！",
            "food": "谷雨要喝新茶！明前茶清香四溢，配上香椿炒蛋，春天的味道太美了！",
            "blessing": "谷雨快乐！愿你像春雨一样滋润，像谷物一样茁壮成长！关注我，下个节气见！"
        },
        "立夏": {
            "hook": "立夏到！夏天来了！你准备好迎接火热的季节了吗？",
            "story": "立夏是夏季第一个节气，告别春天，迎来夏日。古人说立夏尝三鲜，要好好犒劳自己！",
            "dance1": "立夏时节要养心！这套立夏舞动作舒缓，帮你静心安神，轻松度夏！",
            "dance2": "双臂缓缓舒展，呼吸均匀深长。感受夏日的热情，让心灵也跟着放松！",
            "food": "立夏要吃乌米饭！黑紫色的糯米饭香甜软糯，再来几颗红樱桃，夏天的甜蜜开始了！",
            "blessing": "立夏快乐！愿你的夏天清凉舒爽，充满活力！关注我，下个节气见！"
        },
    }

    # 获取口播内容
    scripts = term_scripts.get(solar_term, {
        "hook": f"{solar_term}到！跟着Happy燃舞，一起感受节气的美好！",
        "story": f"{solar_term}是中国传统二十四节气之一，蕴含着丰富的文化内涵和养生智慧！",
        "dance1": f"{solar_term}时节，跟着我跳这套节气舞，让身体和自然同频共振！",
        "dance2": "来，跟着节奏动起来！手臂伸展，身体摆动，感受舞蹈带来的活力！",
        "food": f"跳完舞别忘了{solar_term}的应季美食，{style['food']}，好吃又养生！",
        "blessing": f"{solar_term}快乐！愿你健康快乐，充满活力！关注Happy燃舞，每个节气陪你跳！"
    })

    # 6个片段的提示词 (增强版 - 统一人物描述)
    prompts = [
        # 片段1: 开场钩子 (0-10秒)
        f"""{HOST_DESCRIPTION}

她身穿{style['clothing']}，在{style['bg1']}的背景前。

镜头从远处推近，她从画面一侧轻盈跳入，面对镜头热情打招呼，然后做出好奇提问的表情和手势。

她用清脆甜美的声音说："{scripts['hook']}"

她的表情生动活泼，眼神与镜头有互动感，口型与说话内容精准对齐。整体氛围{style['mood']}。

--ratio {VIDEO_RATIO} --resolution {VIDEO_RESOLUTION} --duration {VIDEO_DURATION} --fps {VIDEO_FPS} --watermark false""",

        # 片段2: 节气故事 (10-20秒)
        f"""{HOST_DESCRIPTION}

她身穿{style['clothing']}，在{style['bg2']}的古风场景中讲述节气故事。

她娓娓道来，边说边配合手势，讲述{solar_term}的传统习俗。

她温柔地说："{scripts['story']}"

画面穿插古风场景元素，整体氛围庄重而温馨。

--ratio {VIDEO_RATIO} --resolution {VIDEO_RESOLUTION} --duration {VIDEO_DURATION} --fps {VIDEO_FPS} --watermark false""",

        # 片段3: 舞蹈教学1 (20-30秒)
        f"""{HOST_DESCRIPTION}

她身穿{style['clothing']}，在{style['bg3']}的环境中教授健身舞蹈。

她面带微笑，边说边示范基础舞蹈动作。

她说："{scripts['dance1']}"

她开始示范：双臂缓缓向上伸展，身体轻轻左右摆动。动作节奏舒缓，口型与说话内容同步。

--ratio {VIDEO_RATIO} --resolution {VIDEO_RESOLUTION} --duration {VIDEO_DURATION} --fps {VIDEO_FPS} --watermark false""",

        # 片段4: 舞蹈教学2 (30-40秒)
        f"""{HOST_DESCRIPTION}

她身穿{style['clothing']}，在{style['bg3']}的环境中继续教授舞蹈。

她边说边跳，展示完整的舞蹈动作。

她说："{scripts['dance2']}"

她展示流畅的舞蹈：手臂画圆、轻盈跳跃、优美旋转。表情自信愉悦，整体氛围活力四射。

--ratio {VIDEO_RATIO} --resolution {VIDEO_RESOLUTION} --duration {VIDEO_DURATION} --fps {VIDEO_FPS} --watermark false""",

        # 片段5: 美食推荐 (40-50秒)
        f"""真人实拍视频，不要动画或卡通风格。

{HOST_DESCRIPTION}

她身穿{style['clothing']}，在温馨的厨房或餐厅环境中展示{solar_term}节气美食。

真实的餐桌上摆放着精美的{style['food']}，她手持食物，面对镜头热情介绍。

她用清脆的声音说："{scripts['food']}"

她品尝美食，表情满足幸福，口型与说话内容同步。整体是真人实拍风格，色调温暖自然。

--ratio {VIDEO_RATIO} --resolution {VIDEO_RESOLUTION} --duration {VIDEO_DURATION} --fps {VIDEO_FPS} --watermark false""",

        # 片段6: 祝福收尾 (50-60秒)
        f"""{HOST_DESCRIPTION}

她身穿{style['clothing']}，在温馨的{style['bg1']}背景前送上祝福。

她面带温暖的微笑，真诚地对镜头说话。

她说："{scripts['blessing']}"

然后双手比心，做出邀请关注的手势。整体氛围温馨感人，充满正能量。

--ratio {VIDEO_RATIO} --resolution {VIDEO_RESOLUTION} --duration {VIDEO_DURATION} --fps {VIDEO_FPS} --watermark false""",
    ]

    return prompts, scripts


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


def create_srt_file(scripts: dict, output_path: Path, solar_term: str):
    """生成SRT字幕文件"""
    srt_content = f"""1
00:00:00,000 --> 00:00:10,000
{scripts['hook']}

2
00:00:10,000 --> 00:00:20,000
{scripts['story']}

3
00:00:20,000 --> 00:00:30,000
{scripts['dance1']}

4
00:00:30,000 --> 00:00:40,000
{scripts['dance2']}

5
00:00:40,000 --> 00:00:50,000
{scripts['food']}

6
00:00:50,000 --> 00:01:00,000
{scripts['blessing']}
"""
    with open(output_path, 'w', encoding='utf-8') as f:
        f.write(srt_content)
    print(f"  [OK] 字幕文件: {output_path.name}")


def merge_videos_with_subtitles_and_bgm(segment_paths: list, srt_path: Path, output_path: Path, bgm_path: Path = None) -> bool:
    """使用ffmpeg合并视频并添加字幕和背景音乐"""
    print(f"\n合并视频...")

    # 创建文件列表
    list_file = segment_paths[0].parent / "filelist.txt"
    with open(list_file, 'w', encoding='utf-8') as f:
        for path in segment_paths:
            f.write(f"file '{path.name}'\n")

    # 步骤1: 合并视频片段
    temp_merged = segment_paths[0].parent / "temp_merged.mp4"
    cmd_merge = [
        "ffmpeg", "-y",
        "-f", "concat",
        "-safe", "0",
        "-i", str(list_file),
        "-c", "copy",
        str(temp_merged)
    ]

    try:
        subprocess.run(cmd_merge, capture_output=True, check=True, cwd=segment_paths[0].parent)
        print(f"  [OK] 视频合并完成")
    except subprocess.CalledProcessError as e:
        print(f"  [X] 合并失败: {e}")
        return False

    # 步骤2: 添加背景音乐（如果提供）
    if bgm_path and bgm_path.exists():
        print(f"  添加背景音乐...")
        temp_with_bgm = segment_paths[0].parent / "temp_with_bgm.mp4"
        # BGM音量降低到0.15，原声保持1.0，混合后输出
        cmd_bgm = [
            "ffmpeg", "-y",
            "-i", str(temp_merged),
            "-i", str(bgm_path),
            "-filter_complex", "[1:a]volume=0.15,aloop=loop=-1:size=2e+09[bgm];[0:a][bgm]amix=inputs=2:duration=first:dropout_transition=2[aout]",
            "-map", "0:v",
            "-map", "[aout]",
            "-c:v", "copy",
            "-c:a", "aac",
            "-b:a", "192k",
            "-shortest",
            str(temp_with_bgm)
        ]
        try:
            result = subprocess.run(cmd_bgm, capture_output=True, text=True, encoding='utf-8', errors='replace')
            if result.returncode == 0:
                print(f"  [OK] 背景音乐添加完成")
                temp_merged.unlink(missing_ok=True)
                temp_merged = temp_with_bgm
            else:
                print(f"  [!] BGM添加失败，继续使用原音频")
        except Exception as e:
            print(f"  [!] BGM处理出错: {e}")

    # 步骤3: 添加字幕
    print(f"  添加字幕...")
    srt_path_unix = str(srt_path).replace('\\', '/').replace(':', r'\:')
    cmd_subtitle = [
        "ffmpeg", "-y",
        "-i", str(temp_merged),
        "-vf", f"subtitles='{srt_path_unix}':force_style='FontSize=18,FontName=Microsoft YaHei,PrimaryColour=&HFFFFFF,OutlineColour=&H000000,Outline=2,MarginV=25'",
        "-c:a", "copy",
        str(output_path)
    ]

    try:
        result = subprocess.run(cmd_subtitle, capture_output=True, text=True, encoding='utf-8', errors='replace')
        if result.returncode == 0:
            print(f"  [OK] 字幕添加完成")
        else:
            # 如果字幕添加失败，直接使用之前的视频
            print(f"  [!] 字幕添加失败，使用无字幕版本")
            import shutil
            shutil.copy(temp_merged, output_path)
    except Exception as e:
        print(f"  [!] 字幕处理出错: {e}，使用无字幕版本")
        import shutil
        shutil.copy(temp_merged, output_path)

    # 清理临时文件
    list_file.unlink(missing_ok=True)
    if temp_merged.exists():
        temp_merged.unlink(missing_ok=True)

    print(f"  [OK] 最终视频: {output_path.name}")
    return True


def process_solar_term_v2(solar_term: str, filename: str) -> bool:
    """处理单个节气（增强版）"""
    print(f"\n{'='*60}")
    print(f"节气: {solar_term} (增强版 v2)")
    print(f"{'='*60}")

    # 创建临时目录
    term_temp_dir = TEMP_DIR / f"{filename}_v2"
    term_temp_dir.mkdir(parents=True, exist_ok=True)

    # 获取提示词和字幕内容
    prompts, scripts = get_segment_prompts_v2(solar_term)
    segment_names = ["01_开场", "02_故事", "03_舞蹈1", "04_舞蹈2", "05_美食", "06_祝福"]

    # 生成字幕文件
    srt_path = term_temp_dir / f"{filename}.srt"
    create_srt_file(scripts, srt_path, solar_term)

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

    # 合并视频并添加字幕和BGM
    output_path = OUTPUT_DIR / f"{filename}_60s_v2.mp4"
    bgm_path = BGM_DIR / "happy_boy.mp3"
    if merge_videos_with_subtitles_and_bgm(segment_paths, srt_path, output_path, bgm_path):
        print(f"\n[OK] {solar_term} 60秒视频（带字幕+BGM）生成完成!")
        return True
    else:
        return False


def main():
    print("=" * 60)
    print("  Happy燃舞 - 二十四节气视频生成工具（增强版 v2）")
    print("  Seedance 1.5 Pro + 字幕 + 背景音乐")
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
        print("\n用法: python generate_videos_60s_v2.py [test|all|1|1-6|1,5,10]")
        selected = solar_terms[:1]
        print(f"默认测试第1个: {selected[0][1]}")

    print(f"\n将生成 {len(selected)} 个60秒视频（带字幕增强版）")
    print(f"预计每个节气需要 8-12 分钟")

    # 开始生成
    success = 0
    for i, (num, term, filename) in enumerate(selected, 1):
        print(f"\n[{i}/{len(selected)}]", end="")
        if process_solar_term_v2(term, filename):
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

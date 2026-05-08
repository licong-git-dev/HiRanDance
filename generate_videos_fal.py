# -*- coding: utf-8 -*-
"""
Happy燃舞 - fal.ai 视频生成脚本
使用 Kling Video 模型生成街舞宣传视频
"""

import os
import sys
import time
import json
from pathlib import Path
from datetime import datetime

# 修复Windows控制台编码
if sys.platform == 'win32':
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')

# API Key
os.environ['FAL_KEY'] = '2a45186e-4c59-4154-95f4-c91e46fd3223:21fff90dfde0004a725272fde40471b2'

import fal_client

# 输出目录
OUTPUT_DIR = Path(r"D:\app\PythonFiles\HiRanDance\docs\mv\generated_videos")
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

# 24个视频的配置
VIDEOS = [
    # ===== 学员蜕变故事类 (1-6) =====
    {
        "id": 1,
        "title": "零基础到舞台C位-开场",
        "prompt": "A confident 8-year-old Chinese girl dancing hip-hop on stage, spotlight illuminating her face, audience silhouettes in background, dramatic stage lighting, slow motion capture of her powerful dance moves, cinematic quality, professional camera work"
    },
    {
        "id": 2,
        "title": "零基础到舞台C位-害羞入门",
        "prompt": "A shy little Chinese girl hiding behind her mother at a dance studio entrance, peeking nervously at other children dancing inside through glass door, soft natural lighting, documentary style, emotional atmosphere, warm colors"
    },
    {
        "id": 3,
        "title": "零基础到舞台C位-练习成长",
        "prompt": "Young Chinese girl practicing hip-hop dance moves in front of mirror wall, making mistakes and trying again with determination, dance teacher gently correcting her posture, warm indoor lighting, time-lapse style showing progress"
    },
    {
        "id": 4,
        "title": "内向男孩的逆袭-Battle",
        "prompt": "A 10-year-old Chinese boy performing confident hip-hop solo in a dance battle circle, other kids cheering around him with excitement, dynamic camera movement, urban street dance atmosphere, energetic colorful lighting"
    },
    {
        "id": 5,
        "title": "内向男孩的逆袭-孤独",
        "prompt": "Lonely Chinese boy sitting alone in school playground corner watching other children play, melancholic but hopeful atmosphere, soft overcast natural lighting, observational documentary style, emotional depth"
    },
    {
        "id": 6,
        "title": "内向男孩的逆袭-蜕变",
        "prompt": "Powerful hip-hop performance by a young Chinese boy on school stage, classmates showing amazed reactions, father in audience clapping with proud tears, dramatic stage lighting, triumphant emotional ending"
    },

    # ===== 教学展示类 (7-12) =====
    {
        "id": 7,
        "title": "Hip-Hop基础教学",
        "prompt": "Professional dance instructor demonstrating hip-hop basic moves in modern dance studio with mirror walls, step by step breakdown, clear educational style, young students following along, bright studio lighting"
    },
    {
        "id": 8,
        "title": "Jazz舞蹈展示",
        "prompt": "Elegant jazz dance performance by young dancers in professional dance studio, graceful movements with attitude, mirror reflections, golden hour lighting through large windows, cinematic slow motion moments"
    },
    {
        "id": 9,
        "title": "Breaking地板动作",
        "prompt": "Young boy practicing breaking moves on dance floor, freeze poses and footwork, other students watching in admiration, urban dance studio setting, dynamic camera angles, energetic atmosphere"
    },
    {
        "id": 10,
        "title": "Popping机械舞",
        "prompt": "Popping dance demonstration showing isolation and wave movements, robot-like precision by young dancer, dramatic lighting highlighting muscle control, slow motion captures of popping technique"
    },
    {
        "id": 11,
        "title": "小班教学温馨场景",
        "prompt": "Small group dance class with children aged 5-8, patient teacher guiding movements, warm encouraging atmosphere, children laughing and learning together, cozy studio with colorful decorations"
    },
    {
        "id": 12,
        "title": "一对一指导特写",
        "prompt": "Close-up of dance teacher hands adjusting young student posture, gentle teaching moment, soft focus on emotional connection, warm lighting, intimate documentary style"
    },

    # ===== 幕后花絮类 (13-18) =====
    {
        "id": 13,
        "title": "课前热身欢乐",
        "prompt": "Children doing fun warm-up exercises in dance studio, stretching and laughing together, energetic music atmosphere, colorful sportswear, joyful group dynamics, natural candid moments"
    },
    {
        "id": 14,
        "title": "演出后台准备",
        "prompt": "Backstage preparation scene before dance performance, children getting costumes ready with parents help, nervous excitement, busy atmosphere, warm backstage lighting, documentary style"
    },
    {
        "id": 15,
        "title": "下课后的欢笑",
        "prompt": "Children leaving dance class happily, high-fiving friends, parents picking up kids, warm sunset lighting outside studio, joyful chatter, slice of life documentary moment"
    },
    {
        "id": 16,
        "title": "团队合影时刻",
        "prompt": "Dance class group photo moment, children and teachers posing together with fun dance poses, celebration atmosphere, studio with Happy燃舞 banner, warm group energy, candid smiles"
    },
    {
        "id": 17,
        "title": "练习中的小失误",
        "prompt": "Cute moment of child making funny mistake during dance practice, everyone laughing warmly including the child, supportive atmosphere, no embarrassment, heartwarming candid moment"
    },
    {
        "id": 18,
        "title": "老师示范慢动作",
        "prompt": "Dance teacher demonstrating complex move in ultra slow motion, students watching with focused attention, beautiful movement flow, artistic lighting, professional quality capture"
    },

    # ===== 情感共鸣类 (19-24) =====
    {
        "id": 19,
        "title": "孩子眼中的舞蹈梦",
        "prompt": "Dreamy sequence of young girl imagining herself as professional dancer, fantasy stage performance, sparkling lights, childhood dreams visualization, magical atmosphere, inspirational"
    },
    {
        "id": 20,
        "title": "家长的骄傲时刻",
        "prompt": "Parents watching child perform on stage, emotional close-up of mother with tears of joy, father recording on phone with proud smile, audience perspective, warm emotional lighting"
    },
    {
        "id": 21,
        "title": "第一次登台的紧张",
        "prompt": "Young dancer waiting backstage before first performance, nervous hands, deep breath, peek at audience through curtain, emotional anticipation, dramatic backstage lighting"
    },
    {
        "id": 22,
        "title": "掌声响起的瞬间",
        "prompt": "Moment of audience applause after child dance performance, stage lights, happy performer bowing, proud moment capture, celebration atmosphere, cinematic slow motion"
    },
    {
        "id": 23,
        "title": "放学后的街舞少年",
        "prompt": "Young boy practicing street dance moves outside school after classes, golden hour sunlight, urban background, freestyle practice session, determination and passion, documentary style"
    },
    {
        "id": 24,
        "title": "舞蹈改变的人生",
        "prompt": "Montage style showing shy child transforming to confident dancer, before and after comparison, emotional journey, inspiring music video style, professional cinematography, uplifting ending"
    }
]

def generate_video(video_config, duration="5"):
    """使用fal.ai Kling模型生成单个视频"""
    print(f"\n{'='*50}")
    print(f"正在生成视频 #{video_config['id']}: {video_config['title']}")
    print(f"{'='*50}")
    print(f"Prompt: {video_config['prompt'][:80]}...")

    start_time = time.time()

    try:
        result = fal_client.subscribe(
            'fal-ai/kling-video/v1/standard/text-to-video',
            arguments={
                'prompt': video_config['prompt'],
                'duration': duration,
                'aspect_ratio': '16:9'
            },
            with_logs=True,
            on_queue_update=lambda update: print(f"  状态: {update.status}") if hasattr(update, 'status') else None
        )

        elapsed = time.time() - start_time
        video_url = result.get('video', {}).get('url', '')

        if video_url:
            print(f"✓ 生成成功! 耗时: {elapsed:.1f}秒")
            print(f"  视频URL: {video_url}")

            # 保存结果
            result_file = OUTPUT_DIR / f"video_{video_config['id']:02d}_{video_config['title']}.json"
            with open(result_file, 'w', encoding='utf-8') as f:
                json.dump({
                    'id': video_config['id'],
                    'title': video_config['title'],
                    'prompt': video_config['prompt'],
                    'video_url': video_url,
                    'duration': duration,
                    'generated_at': datetime.now().isoformat(),
                    'elapsed_seconds': elapsed
                }, f, ensure_ascii=False, indent=2)

            return video_url
        else:
            print(f"✗ 生成失败: 无视频URL")
            return None

    except Exception as e:
        print(f"✗ 错误: {str(e)}")
        return None

def main():
    print("=" * 60)
    print("Happy燃舞 - fal.ai 视频批量生成")
    print(f"共 {len(VIDEOS)} 个视频待生成")
    print(f"输出目录: {OUTPUT_DIR}")
    print("=" * 60)

    # 生成URL汇总文件
    urls_file = OUTPUT_DIR / "video_urls.md"

    results = []

    for i, video in enumerate(VIDEOS, 1):
        print(f"\n[{i}/{len(VIDEOS)}] 处理中...")
        url = generate_video(video)
        results.append({
            'id': video['id'],
            'title': video['title'],
            'url': url or '生成失败'
        })

        # 每生成一个就更新汇总文件
        with open(urls_file, 'w', encoding='utf-8') as f:
            f.write("# Happy燃舞 生成视频汇总\n\n")
            f.write(f"生成时间: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}\n\n")
            f.write("| 序号 | 标题 | 视频链接 |\n")
            f.write("|------|------|----------|\n")
            for r in results:
                status = f"[下载]({r['url']})" if r['url'] != '生成失败' else '❌失败'
                f.write(f"| {r['id']} | {r['title']} | {status} |\n")

        # 短暂延迟避免API限流
        if url:
            time.sleep(2)

    # 统计结果
    success = sum(1 for r in results if r['url'] != '生成失败')
    print(f"\n{'='*60}")
    print(f"生成完成! 成功: {success}/{len(VIDEOS)}")
    print(f"结果保存在: {urls_file}")
    print("=" * 60)

if __name__ == "__main__":
    main()

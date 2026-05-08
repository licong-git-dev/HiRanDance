# -*- coding: utf-8 -*-
"""
Happy燃舞 - LongCat-Video 5分钟视频生成脚本
使用 fal.ai 云API生成长视频

环境准备:
pip install fal-client

使用方法:
1. 设置环境变量: export FAL_KEY="your-api-key"
2. 运行: python generate_longcat_video.py
"""

import os
import sys
import json
import time
from pathlib import Path
from datetime import datetime

# 修复Windows控制台编码
if sys.platform == 'win32':
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')

# ============== 配置 ==============
# fal.ai API配置
FAL_API_KEY = os.environ.get("FAL_KEY", "")  # 需要设置环境变量

# 视频参数
VIDEO_RESOLUTION = "720p"
VIDEO_FPS = 30
FRAMES_PER_SEGMENT = 162  # 约5.4秒/段
INFERENCE_STEPS = 40

# 输出目录
OUTPUT_DIR = Path(r"D:\app\PythonFiles\HiRanDance\docs\mv\longcat_videos")
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

# ==================================

# 24个视频的Prompt配置
VIDEO_PROMPTS = [
    # ===== 第一部分：学员蜕变故事类 (1-6) =====
    {
        "id": 1,
        "title": "零基础到舞台C位",
        "segments": [
            {
                "prompt": "A confident 8-year-old Chinese girl dancing hip-hop on stage, spotlight illuminating her face, audience silhouettes in background, dramatic lighting, slow motion capture of her powerful moves, cinematic quality, 720p",
                "duration": 5
            },
            {
                "prompt": "A shy little Chinese girl hiding behind her mother at a dance studio entrance, peeking nervously at other children dancing inside, soft natural lighting, documentary style, emotional atmosphere, 720p",
                "duration": 10
            },
            {
                "prompt": "Young Chinese girl practicing dance moves in front of mirror, making mistakes and trying again, dance teacher gently correcting her posture, warm indoor lighting, time-lapse style, 720p",
                "duration": 15
            },
            {
                "prompt": "Girl successfully completing a dance routine in class, classmates clapping and cheering, her face lighting up with joy and pride, medium shot, natural classroom lighting, 720p",
                "duration": 10
            },
            {
                "prompt": "Full stage performance of hip-hop dance by young Chinese girl, professional lighting, audience applauding, mother in audience with tears of joy, emotional climax, cinematic slow motion ending, 720p",
                "duration": 10
            }
        ]
    },
    {
        "id": 2,
        "title": "内向男孩的街舞逆袭",
        "segments": [
            {
                "prompt": "A 10-year-old Chinese boy performing confident hip-hop solo in a dance battle circle, other kids cheering around him, dynamic camera movement, urban street dance atmosphere, energetic lighting, 720p",
                "duration": 5
            },
            {
                "prompt": "Lonely Chinese boy sitting alone in school playground corner, other children playing in background, melancholic atmosphere, soft overcast lighting, observational documentary style, 720p",
                "duration": 10
            },
            {
                "prompt": "Chinese boy standing hesitantly at edge of dance class, gradually moving to the beat, other kids dancing energetically, mirror-walled studio, natural progression from stillness to movement, 720p",
                "duration": 15
            },
            {
                "prompt": "Montage of dance practice sessions, Chinese boy making friends with classmates, high-fives with peers, improving dance moves, time-lapse style, warm and encouraging atmosphere, 720p",
                "duration": 15
            },
            {
                "prompt": "Powerful hip-hop performance on school stage by Chinese boy, classmates amazed reactions, father in audience clapping with proud tears, dramatic stage lighting, triumphant ending, 720p",
                "duration": 10
            }
        ]
    },
    {
        "id": 3,
        "title": "双胞胎的默契舞蹈",
        "segments": [
            {
                "prompt": "Twin Chinese girls performing perfectly synchronized hip-hop dance, identical outfits and movements, mirror-like precision, professional dance studio, dynamic camera angles, impressive visual effect, 720p",
                "duration": 10
            },
            {
                "prompt": "Twin Chinese girls practicing dance but out of sync, accidentally stepping on each other feet, laughing together, candid joyful moment, natural lighting, heartwarming atmosphere, 720p",
                "duration": 15
            },
            {
                "prompt": "Older twin Chinese girl patiently teaching dance move to younger twin, younger twin cheering for sister practice, sisterly bond, warm studio lighting, touching sibling moment, 720p",
                "duration": 15
            },
            {
                "prompt": "Twins practicing in front of mirror, movements becoming increasingly synchronized, proud smiles when they nail it together, time-lapse of improvement, satisfying visual progression, 720p",
                "duration": 10
            },
            {
                "prompt": "Twins performing flawless synchronized routine on competition stage, judges showing impressed reactions, audience cheering, dramatic stage lighting, triumphant finish with matching pose, 720p",
                "duration": 10
            }
        ]
    },
    {
        "id": 4,
        "title": "特殊孩子的街舞梦",
        "segments": [
            {
                "prompt": "A Chinese child who overcame physical challenges dancing on stage, emotional and powerful movements, tears of joy, dramatic spotlight, inspirational atmosphere, 720p",
                "duration": 5
            },
            {
                "prompt": "Chinese child in wheelchair watching dance class through window, longing expression, other children dancing happily inside, bittersweet lighting, emotional depth, 720p",
                "duration": 10
            },
            {
                "prompt": "Dance teacher approaching Chinese child in wheelchair with warm smile, inviting gesture, child surprised and hopeful expression, heartwarming moment, soft lighting, 720p",
                "duration": 10
            },
            {
                "prompt": "Adapted dance training focusing on upper body movements, teacher patient guidance, Chinese child determined expression, gradual progress, supportive environment, 720p",
                "duration": 15
            },
            {
                "prompt": "Chinese child performing complete routine on stage, standing ovation from audience, parents crying with joy, triumphant and emotional climax, powerful ending, 720p",
                "duration": 10
            }
        ]
    },
    {
        "id": 5,
        "title": "奶奶陪孙女学街舞",
        "segments": [
            {
                "prompt": "Elderly Chinese grandmother wearing hip-hop cap dancing with young granddaughter, amusing contrast, both having fun, joyful atmosphere, heartwarming and funny, 720p",
                "duration": 10
            },
            {
                "prompt": "Chinese grandmother picking up granddaughter from school, holding hands walking to dance studio, warm afternoon lighting, loving relationship, 720p",
                "duration": 10
            },
            {
                "prompt": "Chinese grandmother secretly mimicking dance moves in waiting area, teacher notices and invites her to join class, surprised and delighted expression, humorous moment, 720p",
                "duration": 10
            },
            {
                "prompt": "Chinese grandmother attempting hip-hop moves with comical results, granddaughter patiently teaching her, both laughing, warm and funny atmosphere, candid moments, 720p",
                "duration": 15
            },
            {
                "prompt": "Chinese grandmother and granddaughter performing together on stage, audience touched, grandmother proudly showing phone to friends after, warm emotional ending, 720p",
                "duration": 10
            }
        ]
    },
    {
        "id": 6,
        "title": "学街舞一年后的变化",
        "segments": [
            {
                "prompt": "Split screen comparison, same Chinese child performing same dance move one year apart, dramatic improvement visible, before and after effect, compelling visual, 720p",
                "duration": 10
            },
            {
                "prompt": "Shy Chinese child with poor posture, avoiding eye contact, sitting alone at home, muted colors representing loneliness, observational documentary style, 720p",
                "duration": 10
            },
            {
                "prompt": "Four seasons montage of dance practice, spring to winter transitions, consistent dedication shown, growth over time, beautiful seasonal lighting changes, 720p",
                "duration": 15
            },
            {
                "prompt": "Chinese child with confident posture, actively greeting neighbors, raising hand enthusiastically in class, vibrant colors representing positive change, 720p",
                "duration": 10
            },
            {
                "prompt": "Chinese child performing confident dance routine, natural smile, warm golden lighting, inspirational ending about dance transforming lives, 720p",
                "duration": 10
            }
        ]
    },

    # ===== 第二部分：教学展示类 (7-12) =====
    {
        "id": 7,
        "title": "街舞入门第一课",
        "segments": [
            {
                "prompt": "Dance teacher demonstrating smooth bounce rhythm, full body movement visible in mirror, professional studio lighting, inspiring opening, 720p",
                "duration": 10
            },
            {
                "prompt": "Close-up of knees demonstrating bounce technique, slow motion breakdown, clear instructional angles, professional teaching style, 720p",
                "duration": 15
            },
            {
                "prompt": "Upper body movement coordination with bounce, arm swing demonstration, multiple angle views, clear educational content, 720p",
                "duration": 15
            },
            {
                "prompt": "Side by side comparison of wrong vs correct bounce technique, clear visual distinction, helpful correction guidance, 720p",
                "duration": 10
            },
            {
                "prompt": "Bounce technique applied in simple dance routine, showing practical application, motivating ending encouraging practice, 720p",
                "duration": 10
            }
        ]
    },
    {
        "id": 8,
        "title": "Hip-Hop律动感培养",
        "segments": [
            {
                "prompt": "Split screen comparison of dancing with and without groove, dramatic difference in feel and style, clear visual demonstration, 720p",
                "duration": 10
            },
            {
                "prompt": "Visual representation of breathing rhythm synced with beat, dancer demonstrating technique, educational graphics overlay, 720p",
                "duration": 15
            },
            {
                "prompt": "Close-up of chest movement demonstrating breathing technique, slow motion for clarity, professional instruction, 720p",
                "duration": 15
            },
            {
                "prompt": "Student demonstration before and after applying breathing technique, visible improvement, encouraging results, 720p",
                "duration": 10
            },
            {
                "prompt": "Full dance routine demonstrating breathing technique integration, smooth and groovy result, inspiring conclusion, 720p",
                "duration": 10
            }
        ]
    },
    {
        "id": 9,
        "title": "Jazz基本功训练",
        "segments": [
            {
                "prompt": "Jazz dance teacher demonstrating fluid body isolation, head shoulders chest hips moving independently, mesmerizing control, professional studio, 720p",
                "duration": 10
            },
            {
                "prompt": "Head isolation exercises, clear demonstration of forward back left right movements, mirror reflection, detailed instruction, 720p",
                "duration": 10
            },
            {
                "prompt": "Shoulder isolation training, individual and combined shoulder movements, precise muscle control demonstration, 720p",
                "duration": 10
            },
            {
                "prompt": "Chest isolation exercises, forward back circular chest movements, elegant jazz technique, clear angles, 720p",
                "duration": 10
            },
            {
                "prompt": "Combined isolation flowing into body wave, seamless connection of all elements, beautiful jazz technique showcase, 720p",
                "duration": 15
            }
        ]
    },
    {
        "id": 10,
        "title": "Breaking安全入门指南",
        "segments": [
            {
                "prompt": "Dangerous breaking move without protection shown in slow motion, warning graphics overlay, safety first message, 720p",
                "duration": 10
            },
            {
                "prompt": "Proper demonstration of wearing knee pads elbow pads wrist guards, clear instructional fitting, safety equipment showcase, 720p",
                "duration": 10
            },
            {
                "prompt": "Complete warm-up routine for breaking, joint rotations stretches, preparing body for floor work, thorough preparation, 720p",
                "duration": 15
            },
            {
                "prompt": "Progressive skill building demonstration, standing moves to floor work to freezes, safe learning progression, 720p",
                "duration": 15
            },
            {
                "prompt": "Safe practice with teacher spotting, beginner-friendly moves with proper support, encouraging safe learning environment, 720p",
                "duration": 10
            }
        ]
    },
    {
        "id": 11,
        "title": "Popping机械舞入门",
        "segments": [
            {
                "prompt": "Teacher demonstrating robotic popping moves, precise muscle contractions, mechanical effect, impressive opening, 720p",
                "duration": 10
            },
            {
                "prompt": "Slow motion close-up of muscle contraction creating pop effect, anatomical visualization, scientific approach to teaching, 720p",
                "duration": 10
            },
            {
                "prompt": "Arm pop technique demonstration, fist to extension explosive movement, clear step by step instruction, 720p",
                "duration": 10
            },
            {
                "prompt": "Chest pop isolation, expansion and contraction practice, muscle control development, detailed guidance, 720p",
                "duration": 10
            },
            {
                "prompt": "Complete robot dance routine using pop technique, entertaining and educational conclusion, inspiring next steps, 720p",
                "duration": 15
            }
        ]
    },
    {
        "id": 12,
        "title": "节拍感训练",
        "segments": [
            {
                "prompt": "Side by side comparison of off-beat vs on-beat dancing, clear demonstration of the problem and solution, 720p",
                "duration": 10
            },
            {
                "prompt": "Hand clapping exercise to beat, visual metronome, simple but effective rhythm training, clear counting, 720p",
                "duration": 10
            },
            {
                "prompt": "Body movement to beat, up and down motion with rhythm, physical connection to music, kinesthetic learning, 720p",
                "duration": 10
            },
            {
                "prompt": "Counting beats 1-8 with movement, numerical overlay on video, systematic approach to rhythm, 720p",
                "duration": 15
            },
            {
                "prompt": "Fun rhythm games demonstration, engaging ways to practice, encouraging continued practice at home, 720p",
                "duration": 10
            }
        ]
    },

    # ===== 第三部分：幕后花絮类 (13-18) =====
    {
        "id": 13,
        "title": "舞蹈老师的一天",
        "segments": [
            {
                "prompt": "Dance teacher morning routine, practicing expressions in bathroom mirror, preparing for the day, vlog style, natural lighting, 720p",
                "duration": 10
            },
            {
                "prompt": "Teacher preparing dance studio, organizing equipment, cleaning mirrors, wiping floor, dedicated preparation, time-lapse, 720p",
                "duration": 10
            },
            {
                "prompt": "Young children beginner class, playful teaching methods, kids laughing and dancing, joyful atmosphere, candid moments, 720p",
                "duration": 15
            },
            {
                "prompt": "Teacher practicing alone during break, self-improvement dedication to craft, peaceful studio atmosphere, 720p",
                "duration": 10
            },
            {
                "prompt": "Teacher ending day tired but fulfilled, watching student progress video on phone, warm smile, heartwarming conclusion, 720p",
                "duration": 10
            }
        ]
    },
    {
        "id": 14,
        "title": "课堂上的搞笑名场面",
        "segments": [
            {
                "prompt": "Child dancing then spontaneously spinning in circles, dizzy and laughing, other kids joining in, hilarious classroom moment, 720p",
                "duration": 15
            },
            {
                "prompt": "Child attempting wave move but doing swimming motion instead, teacher trying not to laugh, adorable mistake, 720p",
                "duration": 10
            },
            {
                "prompt": "Kids making funny faces at mirror instead of practicing moves, caught by teacher, guilty cute expressions, 720p",
                "duration": 10
            },
            {
                "prompt": "Children robot dance turning into ultraman fighting poses, creative interpretation, infectious fun, 720p",
                "duration": 10
            },
            {
                "prompt": "Kids making excuses not to leave after class, bargaining for more dance time, adorable persistence, 720p",
                "duration": 10
            }
        ]
    },
    {
        "id": 15,
        "title": "汇报演出幕后全记录",
        "segments": [
            {
                "prompt": "Final dress rehearsal in practice room, focused concentration, teacher giving last instructions, anticipation building, 720p",
                "duration": 10
            },
            {
                "prompt": "Parents helping children with stage makeup, adjusting costumes, nervous excitement, backstage preparation, 720p",
                "duration": 10
            },
            {
                "prompt": "Backstage nervous waiting, various expressions of anxiety and excitement, peer support moments, 720p",
                "duration": 10
            },
            {
                "prompt": "Stage performance highlight reel, children dancing confidently, audience reactions, magical moments, 720p",
                "duration": 15
            },
            {
                "prompt": "Curtain call applause, receiving flowers, running to hug parents, emotional and celebratory ending, 720p",
                "duration": 10
            }
        ]
    },
    {
        "id": 16,
        "title": "当老师遇到挑战学员",
        "segments": [
            {
                "prompt": "Confident child saying I can do it then performing completely different move, teacher surprised reaction, humorous, 720p",
                "duration": 10
            },
            {
                "prompt": "Curious child constantly asking why about every move, teacher patiently explaining, endless questions, 720p",
                "duration": 10
            },
            {
                "prompt": "Child insisting on adding their own invented moves, creative but off-script, negotiation moment, 720p",
                "duration": 10
            },
            {
                "prompt": "Child repeatedly asking teacher to watch them perform, seeking attention and approval, cute persistence, 720p",
                "duration": 10
            },
            {
                "prompt": "Heartwarming ending showing these same challenging students progress, rewarding teaching moments, 720p",
                "duration": 15
            }
        ]
    },
    {
        "id": 17,
        "title": "家长等候区的众生相",
        "segments": [
            {
                "prompt": "Parent intensely watching child through window, completely focused, not touching phone, dedicated attention, 720p",
                "duration": 10
            },
            {
                "prompt": "Parent recording video from every angle, moving around to get best shot, camera always on, documenting everything, 720p",
                "duration": 10
            },
            {
                "prompt": "Parent secretly mimicking dance moves in waiting area, practicing along with class, amusing self-study, 720p",
                "duration": 10
            },
            {
                "prompt": "Parents chatting enthusiastically with each other, forming friendships, lively social scene in waiting area, 720p",
                "duration": 10
            },
            {
                "prompt": "Parent getting emotional watching child progress, wiping away tears of joy, touching parental moment, 720p",
                "duration": 15
            }
        ]
    },
    {
        "id": 18,
        "title": "雨天只有3个学生的特别课堂",
        "segments": [
            {
                "prompt": "Heavy rain outside dance studio windows, empty parking lot, teacher preparing alone, peaceful rainy atmosphere, 720p",
                "duration": 10
            },
            {
                "prompt": "Three students arriving in rain, wet but excited, teacher surprised and touched reaction, 720p",
                "duration": 10
            },
            {
                "prompt": "Intimate small class feeling, personalized attention, special teaching opportunity, cozy atmosphere, 720p",
                "duration": 10
            },
            {
                "prompt": "Teacher sharing personal signature moves, exclusive teaching, students excited to learn special skills, 720p",
                "duration": 15
            },
            {
                "prompt": "Students promising to come again on rainy days, special bond formed, heartwarming ending, 720p",
                "duration": 10
            }
        ]
    },

    # ===== 第四部分：情感共鸣类 (19-24) =====
    {
        "id": 19,
        "title": "妈妈我想一直跳下去",
        "segments": [
            {
                "prompt": "Young Chinese girl dancing alone in bedroom, voiceover narrative style, intimate and personal, soft evening lighting, 720p",
                "duration": 10
            },
            {
                "prompt": "Chinese child first encounter with street dance video, eyes wide with wonder, inspiration moment, screen glow lighting, 720p",
                "duration": 10
            },
            {
                "prompt": "Chinese child persistently asking mother to let her learn dance, determined expression, loving parent-child interaction, 720p",
                "duration": 10
            },
            {
                "prompt": "Hard practice sessions, sweat and effort, never complaining, dedication shown through various moments, 720p",
                "duration": 15
            },
            {
                "prompt": "After first performance child thanking mother with heartfelt hug, emotional mother-daughter moment, 720p",
                "duration": 10
            }
        ]
    },
    {
        "id": 20,
        "title": "爸爸从反对到骄傲",
        "segments": [
            {
                "prompt": "Chinese father secretly wiping tears at child dance performance, trying to hide emotions, touching moment, 720p",
                "duration": 10
            },
            {
                "prompt": "Chinese father dismissively commenting about dance lessons, skeptical expression, family dinner conversation, 720p",
                "duration": 10
            },
            {
                "prompt": "Chinese father reluctantly attending first recital, gradually becoming engaged, attitude shifting, 720p",
                "duration": 10
            },
            {
                "prompt": "Chinese father volunteering to pick up child, lingering to watch practice through window, growing interest, 720p",
                "duration": 10
            },
            {
                "prompt": "Chinese father proud declaration, emotional embrace with child, complete transformation shown, 720p",
                "duration": 15
            }
        ]
    },
    {
        "id": 21,
        "title": "毕业学员三年后回来了",
        "segments": [
            {
                "prompt": "Grown-up former student opening dance studio door, nostalgic smile, teacher surprised recognition, 720p",
                "duration": 10
            },
            {
                "prompt": "Flashback to three years ago, small Chinese child learning first dance moves, time contrast, nostalgic filter, 720p",
                "duration": 10
            },
            {
                "prompt": "Teacher and student reminiscing about old times, shared laughter, warm reunion atmosphere, 720p",
                "duration": 10
            },
            {
                "prompt": "Former student showing videos of current school dance team performances, teacher proud reaction, 720p",
                "duration": 10
            },
            {
                "prompt": "Student sharing dream of becoming dance teacher, passing on the gift, touching full-circle ending, 720p",
                "duration": 15
            }
        ]
    },
    {
        "id": 22,
        "title": "比赛输了之后",
        "segments": [
            {
                "prompt": "Competition results announcement, Chinese child name not called, disappointed expression, supportive friends, 720p",
                "duration": 10
            },
            {
                "prompt": "Chinese child crying alone in corner after competition, genuine disappointment, teacher noticing from distance, 720p",
                "duration": 10
            },
            {
                "prompt": "Teacher comforting Chinese child with wise words, encouraging conversation, emotional support, 720p",
                "duration": 10
            },
            {
                "prompt": "Chinese child back in practice next day with renewed determination, harder work, bounce-back mentality, 720p",
                "duration": 10
            },
            {
                "prompt": "Confident performance regardless of outcome, genuine smile, learning that journey matters more than result, 720p",
                "duration": 15
            }
        ]
    },
    {
        "id": 23,
        "title": "街舞教会我的人生道理",
        "segments": [
            {
                "prompt": "Montage of practicing same move repeatedly, finally nailing it, perseverance visualized, powerful moment, 720p",
                "duration": 15
            },
            {
                "prompt": "Respectful bow to opponent after dance battle, sportsmanship demonstrated, character building, 720p",
                "duration": 10
            },
            {
                "prompt": "Group dance requiring teamwork, coordination practice, learning to be part of something bigger, 720p",
                "duration": 10
            },
            {
                "prompt": "Emotional expression through dance, feelings conveyed through movement, art as communication, 720p",
                "duration": 10
            },
            {
                "prompt": "Philosophical montage connecting dance lessons to life lessons, inspirational conclusion, meaningful ending, 720p",
                "duration": 10
            }
        ]
    },
    {
        "id": 24,
        "title": "致每一个有舞蹈梦的孩子",
        "segments": [
            {
                "prompt": "Montage of diverse Chinese children dancing, different styles and abilities, inclusive celebration of dance, 720p",
                "duration": 10
            },
            {
                "prompt": "Visualization of doubts and criticisms, children pushing through negativity, overcoming judgment, 720p",
                "duration": 10
            },
            {
                "prompt": "Silhouette of Chinese child practicing alone at night, dedication in solitude, powerful imagery, 720p",
                "duration": 10
            },
            {
                "prompt": "Stage lights illuminating dancer, transformation moment, dream realized, triumphant reveal, 720p",
                "duration": 10
            },
            {
                "prompt": "Inspirational ending with multiple students dancing together, call to action, empowering message, logo reveal, 720p",
                "duration": 15
            }
        ]
    }
]


def check_fal_api():
    """检查fal.ai API是否可用"""
    if not FAL_API_KEY:
        print("❌ 未设置 FAL_KEY 环境变量")
        print("请运行: set FAL_KEY=your-api-key (Windows)")
        print("或: export FAL_KEY=your-api-key (Linux/Mac)")
        print("\n获取API Key: https://fal.ai/dashboard/keys")
        return False
    return True


def generate_video_segment_fal(prompt: str, duration: int = 5) -> dict:
    """
    使用fal.ai生成视频片段

    Args:
        prompt: 视频描述
        duration: 视频时长(秒)

    Returns:
        dict: 包含视频URL的响应
    """
    try:
        import fal_client

        # 计算帧数 (30fps)
        num_frames = duration * VIDEO_FPS

        result = fal_client.subscribe(
            "fal-ai/longcat-video/text-to-video/720p",
            arguments={
                "prompt": prompt,
                "num_frames": min(num_frames, 961),  # 最大961帧
                "num_inference_steps": INFERENCE_STEPS,
                "aspect_ratio": "9:16",  # 竖屏
                "fps": VIDEO_FPS,
            },
        )
        return result
    except ImportError:
        print("❌ 请安装 fal-client: pip install fal-client")
        return None
    except Exception as e:
        print(f"❌ 生成失败: {e}")
        return None


def generate_full_video(video_config: dict, output_path: Path):
    """
    生成完整的5分钟视频

    Args:
        video_config: 视频配置
        output_path: 输出路径
    """
    print(f"\n{'='*50}")
    print(f"开始生成视频 {video_config['id']}: {video_config['title']}")
    print(f"{'='*50}")

    segment_videos = []

    for i, segment in enumerate(video_config['segments']):
        print(f"\n生成片段 {i+1}/{len(video_config['segments'])}...")
        print(f"  Prompt: {segment['prompt'][:80]}...")
        print(f"  时长: {segment['duration']}秒")

        result = generate_video_segment_fal(
            prompt=segment['prompt'],
            duration=segment['duration']
        )

        if result and 'video' in result:
            video_url = result['video']['url']
            segment_path = output_path / f"segment_{i+1}.mp4"

            # 下载视频
            print(f"  下载: {video_url}")
            download_video(video_url, segment_path)
            segment_videos.append(segment_path)
            print(f"  ✅ 片段 {i+1} 完成")
        else:
            print(f"  ❌ 片段 {i+1} 生成失败")

        # 避免API限制
        time.sleep(2)

    # 合并所有片段
    if segment_videos:
        final_path = output_path / f"video_{video_config['id']}_{video_config['title']}.mp4"
        merge_videos(segment_videos, final_path)
        print(f"\n✅ 视频生成完成: {final_path}")

    return segment_videos


def download_video(url: str, path: Path):
    """下载视频文件"""
    import requests

    response = requests.get(url, stream=True)
    with open(path, 'wb') as f:
        for chunk in response.iter_content(chunk_size=8192):
            f.write(chunk)


def merge_videos(video_paths: list, output_path: Path):
    """使用ffmpeg合并视频"""
    import subprocess

    # 创建文件列表
    list_file = output_path.parent / "videos.txt"
    with open(list_file, 'w') as f:
        for path in video_paths:
            f.write(f"file '{path}'\n")

    # 使用ffmpeg合并
    cmd = [
        'ffmpeg', '-y',
        '-f', 'concat',
        '-safe', '0',
        '-i', str(list_file),
        '-c', 'copy',
        str(output_path)
    ]

    subprocess.run(cmd, capture_output=True)
    list_file.unlink()  # 删除临时文件


def estimate_cost(video_configs: list) -> float:
    """估算生成成本"""
    total_seconds = 0
    for config in video_configs:
        for segment in config['segments']:
            total_seconds += segment['duration']

    # fal.ai 价格: $0.04/秒
    cost = total_seconds * 0.04
    return total_seconds, cost


def main():
    print("=" * 60)
    print("Happy燃舞 - LongCat-Video 5分钟视频生成器")
    print("=" * 60)

    # 检查API
    if not check_fal_api():
        print("\n" + "=" * 60)
        print("替代方案:")
        print("1. 使用现有的 Seedance API 生成视频")
        print("   运行: python generate_videos_60s_v2.py")
        print("")
        print("2. 使用 fal.ai 网页界面手动生成")
        print("   访问: https://fal.ai/models/fal-ai/longcat-video")
        print("")
        print("3. 使用 Hugging Face Spaces")
        print("   访问: https://huggingface.co/spaces/multimodalart/LongCat-Video")
        print("=" * 60)
        return

    # 估算成本
    total_seconds, cost = estimate_cost(VIDEO_PROMPTS)
    print(f"\n📊 生成预估:")
    print(f"   总视频数: {len(VIDEO_PROMPTS)} 个")
    print(f"   总时长: {total_seconds} 秒 ({total_seconds/60:.1f} 分钟)")
    print(f"   预估成本: ${cost:.2f}")

    # 确认是否继续
    confirm = input("\n是否继续生成? (y/n): ")
    if confirm.lower() != 'y':
        print("已取消")
        return

    # 开始生成
    for config in VIDEO_PROMPTS:
        video_dir = OUTPUT_DIR / f"video_{config['id']:02d}"
        video_dir.mkdir(exist_ok=True)

        generate_full_video(config, video_dir)

        print(f"\n⏸️  视频 {config['id']} 完成，等待5秒后继续...")
        time.sleep(5)

    print("\n" + "=" * 60)
    print("🎉 所有视频生成完成!")
    print(f"输出目录: {OUTPUT_DIR}")
    print("=" * 60)


if __name__ == "__main__":
    main()

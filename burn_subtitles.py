#!/usr/bin/env python3
"""
使用drawtext过滤器烧录字幕到视频
"""
import subprocess
import re
from pathlib import Path

def parse_srt(srt_path: Path) -> list:
    """解析SRT字幕文件"""
    content = srt_path.read_text(encoding='utf-8')
    pattern = r'(\d+)\n(\d{2}:\d{2}:\d{2},\d{3}) --> (\d{2}:\d{2}:\d{2},\d{3})\n(.+?)(?=\n\n|\Z)'
    matches = re.findall(pattern, content, re.DOTALL)

    subtitles = []
    for idx, start, end, text in matches:
        # 转换时间格式 00:00:00,000 -> 秒数
        def time_to_seconds(t):
            h, m, s = t.replace(',', '.').split(':')
            return int(h) * 3600 + int(m) * 60 + float(s)

        subtitles.append({
            'start': time_to_seconds(start),
            'end': time_to_seconds(end),
            'text': text.strip().replace('\n', ' ')
        })
    return subtitles

def escape_text(text: str) -> str:
    """转义drawtext特殊字符"""
    # drawtext需要转义的字符
    text = text.replace('\\', '\\\\')
    text = text.replace("'", "\\'")
    text = text.replace(":", "\\:")
    text = text.replace("%", "\\%")
    return text

def build_drawtext_filter(subtitles: list) -> str:
    """构建drawtext过滤器链"""
    filters = []
    for sub in subtitles:
        text = escape_text(sub['text'])
        # 分行显示长文本
        if len(sub['text']) > 25:
            words = sub['text'].split('，')
            if len(words) > 1:
                text = escape_text('，'.join(words[:len(words)//2+1]) + '\n' + '，'.join(words[len(words)//2+1:]))

        # drawtext过滤器
        f = (
            f"drawtext=text='{text}':"
            f"fontfile='C\\:/Windows/Fonts/msyh.ttc':"
            f"fontsize=28:"
            f"fontcolor=white:"
            f"borderw=2:"
            f"bordercolor=black:"
            f"x=(w-text_w)/2:"
            f"y=h-100:"
            f"enable='between(t,{sub['start']},{sub['end']})'"
        )
        filters.append(f)

    return ','.join(filters)

def main():
    # 路径
    base_dir = Path("D:/app/PythonFiles/HiRanDance/docs/mv/temp/01_立春")
    input_video = base_dir / "merged_with_bgm.mp4"
    srt_file = base_dir / "subtitle.srt"
    output_video = Path("D:/app/PythonFiles/HiRanDance/docs/mv/01_立春_60s_v2_final.mp4")

    # 解析字幕
    subtitles = parse_srt(srt_file)
    print(f"解析到 {len(subtitles)} 条字幕")

    # 构建过滤器
    filter_complex = build_drawtext_filter(subtitles)
    print(f"过滤器长度: {len(filter_complex)} 字符")

    # 构建ffmpeg命令
    cmd = [
        "ffmpeg", "-y",
        "-i", str(input_video),
        "-vf", filter_complex,
        "-c:v", "libx264",
        "-preset", "medium",
        "-crf", "23",
        "-c:a", "copy",
        str(output_video)
    ]

    print("执行ffmpeg命令...")
    print(f"输出: {output_video}")

    result = subprocess.run(cmd, capture_output=True, text=True, encoding='utf-8', errors='replace')

    if result.returncode == 0:
        print("成功!")
        print(f"输出文件: {output_video}")
    else:
        print(f"失败! 返回码: {result.returncode}")
        print(f"错误: {result.stderr[-2000:] if len(result.stderr) > 2000 else result.stderr}")

if __name__ == "__main__":
    main()

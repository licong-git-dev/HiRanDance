# -*- coding: utf-8 -*-
"""
合并视频片段并添加字幕和BGM的后处理脚本
使用 drawtext 过滤器烧录字幕（兼容更多ffmpeg版本）
"""
import sys
import re
import subprocess
from pathlib import Path

# 配置
OUTPUT_DIR = Path(r"D:\app\PythonFiles\HiRanDance\docs\mv")
TEMP_DIR = OUTPUT_DIR / "temp"
BGM_PATH = Path(r"D:\app\PythonFiles\HiRanDance\assets\bgm\happy_boy.mp3")


def parse_srt(srt_path: Path) -> list:
    """解析SRT字幕文件"""
    content = srt_path.read_text(encoding='utf-8')
    pattern = r'(\d+)\n(\d{2}:\d{2}:\d{2},\d{3}) --> (\d{2}:\d{2}:\d{2},\d{3})\n(.+?)(?=\n\n|\Z)'
    matches = re.findall(pattern, content, re.DOTALL)

    subtitles = []
    for idx, start, end, text in matches:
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
    result = text.replace('\\', '\\\\\\\\')
    result = result.replace("'", "\\'")
    result = result.replace(":", "\\:")
    result = result.replace("%", "\\%")
    return result


def split_text_by_length(text: str, max_chars: int = 18) -> str:
    """将长文本按字符数智能分行，每行最多max_chars个字符"""
    if len(text) <= max_chars:
        return text

    # 优先在标点符号处分行
    punctuations = ['，', '。', '！', '？', '；', '、', '：']
    lines = []
    current_line = ""

    i = 0
    while i < len(text):
        char = text[i]
        current_line += char

        # 如果当前行达到最大长度，或者遇到标点且行长度足够
        if len(current_line) >= max_chars:
            # 在标点处分行
            if char in punctuations:
                lines.append(current_line)
                current_line = ""
            # 或者回溯找最近的标点
            else:
                # 找最近的标点位置
                last_punct = -1
                for j in range(len(current_line) - 1, max(0, len(current_line) - 8), -1):
                    if current_line[j] in punctuations:
                        last_punct = j
                        break

                if last_punct > 0:
                    lines.append(current_line[:last_punct + 1])
                    current_line = current_line[last_punct + 1:]
                elif len(current_line) > max_chars + 5:
                    # 没有合适标点，强制分行
                    lines.append(current_line)
                    current_line = ""

        i += 1

    if current_line:
        lines.append(current_line)

    # 最多显示3行
    if len(lines) > 3:
        lines = lines[:3]
        lines[2] = lines[2][:max_chars-3] + "..."

    return '\n'.join(lines)


def build_drawtext_filter(subtitles: list) -> str:
    """构建drawtext过滤器链"""
    filters = []
    for sub in subtitles:
        # 智能分行处理
        split_text = split_text_by_length(sub['text'], max_chars=18)
        text = escape_text(split_text)

        # 计算行数来调整y位置
        line_count = split_text.count('\n') + 1
        y_offset = 80 + (3 - line_count) * 15  # 根据行数调整位置

        f = (
            f"drawtext=text='{text}':"
            f"fontfile='C\\:/Windows/Fonts/msyh.ttc':"
            f"fontsize=24:"
            f"fontcolor=white:"
            f"borderw=2:"
            f"bordercolor=black:"
            f"x=(w-text_w)/2:"
            f"y=h-{y_offset}:"
            f"line_spacing=8:"
            f"enable='between(t,{sub['start']},{sub['end']})'"
        )
        filters.append(f)

    return ','.join(filters)


def merge_segments(segment_dir: Path, output_name: str) -> bool:
    """合并视频片段并添加字幕和BGM"""
    print(f"\n处理: {segment_dir.name}")

    # 检查文件
    segments = sorted(segment_dir.glob("0*.mp4"))
    if len(segments) != 6:
        print(f"  [!] 需要6个片段，找到 {len(segments)} 个")
        return False

    srt_files = list(segment_dir.glob("*.srt"))
    if not srt_files:
        print(f"  [!] 找不到字幕文件")
        return False
    srt_path = srt_files[0]

    print(f"  找到 {len(segments)} 个视频片段")
    print(f"  字幕文件: {srt_path.name}")

    # Step 1: 合并视频
    print(f"  [1/3] 合并视频片段...")
    list_file = segment_dir / "filelist_merge.txt"
    with open(list_file, 'w', encoding='utf-8') as f:
        for seg in segments:
            f.write(f"file '{seg.name}'\n")

    temp_merged = segment_dir / "temp_merged.mp4"
    cmd1 = ["ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", str(list_file), "-c", "copy", str(temp_merged)]
    result = subprocess.run(cmd1, capture_output=True, cwd=segment_dir)
    if result.returncode != 0:
        print(f"  [X] 合并失败")
        return False
    print(f"  [OK] 合并完成")

    # Step 2: 添加BGM
    print(f"  [2/3] 添加背景音乐...")
    temp_with_bgm = segment_dir / "temp_with_bgm.mp4"
    if BGM_PATH.exists():
        cmd2 = [
            "ffmpeg", "-y",
            "-i", str(temp_merged),
            "-i", str(BGM_PATH),
            "-filter_complex", "[1:a]volume=0.15,aloop=loop=-1:size=2e+09[bgm];[0:a][bgm]amix=inputs=2:duration=first:dropout_transition=2[aout]",
            "-map", "0:v", "-map", "[aout]",
            "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-shortest",
            str(temp_with_bgm)
        ]
        result = subprocess.run(cmd2, capture_output=True)
        if result.returncode == 0:
            print(f"  [OK] BGM添加完成 (音量15%)")
            temp_merged.unlink(missing_ok=True)
            temp_merged = temp_with_bgm
        else:
            print(f"  [!] BGM添加失败，跳过")
    else:
        print(f"  [!] BGM文件不存在，跳过")

    # Step 3: 添加字幕
    print(f"  [3/3] 烧录字幕...")
    output_path = OUTPUT_DIR / f"{output_name}.mp4"

    try:
        subtitles = parse_srt(srt_path)
        drawtext_filter = build_drawtext_filter(subtitles)

        cmd3 = [
            "ffmpeg", "-y",
            "-i", str(temp_merged),
            "-vf", drawtext_filter,
            "-c:v", "libx264", "-preset", "medium", "-crf", "23",
            "-c:a", "copy",
            str(output_path)
        ]

        result = subprocess.run(cmd3, capture_output=True, text=True, encoding='utf-8', errors='replace')
        if result.returncode == 0:
            print(f"  [OK] 字幕烧录完成")
        else:
            print(f"  [!] 字幕烧录失败，使用无字幕版本")
            import shutil
            shutil.copy(temp_merged, output_path)
    except Exception as e:
        print(f"  [!] 字幕处理出错: {e}")
        import shutil
        shutil.copy(temp_merged, output_path)

    # 清理
    list_file.unlink(missing_ok=True)
    temp_merged.unlink(missing_ok=True)
    if temp_with_bgm.exists():
        temp_with_bgm.unlink(missing_ok=True)

    print(f"\n  [完成] 输出: {output_path}")
    return True


def main():
    print("=" * 60)
    print("  视频后处理工具 - 添加字幕 + BGM")
    print("=" * 60)

    # 查找可处理的目录 (支持 v2 版本目录)
    temp_dirs = []
    for pattern in ["*_立春*", "*_雨水*", "*_惊蛰*", "*_春分*", "*_清明*", "*_谷雨*",
                    "*_立夏*", "*_小满*", "*_芒种*", "*_夏至*", "*_小暑*", "*_大暑*",
                    "*_立秋*", "*_处暑*", "*_白露*", "*_秋分*", "*_寒露*", "*_霜降*",
                    "*_立冬*", "*_小雪*", "*_大雪*", "*_冬至*", "*_小寒*", "*_大寒*"]:
        temp_dirs.extend(sorted(TEMP_DIR.glob(pattern)))

    if not temp_dirs:
        print("找不到可处理的目录")
        return

    print(f"\n找到 {len(temp_dirs)} 个目录:")
    for i, d in enumerate(temp_dirs, 1):
        print(f"  {i}. {d.name}")

    # 支持命令行参数指定目录编号
    if len(sys.argv) > 1:
        arg = sys.argv[1]
        if arg == "all":
            for d in temp_dirs:
                output_name = d.name + "_final"
                merge_segments(d, output_name)
        else:
            try:
                idx = int(arg) - 1
                if 0 <= idx < len(temp_dirs):
                    d = temp_dirs[idx]
                    output_name = d.name.replace("_v2", "") + "_final"
                    merge_segments(d, output_name)
                else:
                    print(f"无效的编号: {arg}")
            except ValueError:
                # 尝试直接匹配目录名
                for d in temp_dirs:
                    if arg in d.name:
                        output_name = d.name.replace("_v2", "") + "_final"
                        merge_segments(d, output_name)
                        break
    else:
        print("\n用法: python merge_with_subs_bgm.py [编号|名称|all]")
        print("示例: python merge_with_subs_bgm.py 3  # 处理第3个目录")
        print("示例: python merge_with_subs_bgm.py 雨水  # 处理雨水目录")


if __name__ == "__main__":
    main()

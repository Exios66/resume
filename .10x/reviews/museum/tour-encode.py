#!/usr/bin/env python3
"""Encode a tour recorded by tour.cjs into an H.264 MP4 with chapter titles and sound.

Usage: python3 .10x/reviews/museum/tour-encode.py <outdir> <video.mp4>
Each frame is held for exactly as long as the compositor showed it, then resampled
to a constant 60 fps. The recorded sound is placed at the moment it started.
"""
import json
import pathlib
import subprocess
import sys

out = pathlib.Path(sys.argv[1])
video = pathlib.Path(sys.argv[2])
frames = json.loads((out / "frames.json").read_text())
meta = json.loads((out / "chapters.json").read_text())
start = frames[0]["t"]

with open(out / "frames.txt", "w") as f:
    # A 1 ms input time base keeps frames 16.7 ms apart distinct; at the default 25 fps
    # FFmpeg rounds neighbours to one timestamp and fps=60 drops the earlier image.
    for a, b in zip(frames, frames[1:] + [{"t": meta["end"]}]):
        f.write(f"file '{a['file']}'\noption framerate 1000\nduration {max(.001, b['t'] - a['t']):.6f}\n")
    f.write(f"file '{frames[-1]['file']}'\noption framerate 1000\n")

# Chapter titles are PNGs rendered by tour-labels.cjs (this ffmpeg may lack drawtext).
subprocess.run(["node", str(pathlib.Path(__file__).with_name("tour-labels.cjs")), str(out)], check=True)
cmd = ["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", str(out / "frames.txt")]
graph, last = [], "[0:v]fps=60,format=yuva420p[base0]"
graph.append(last)
for i, chapter in enumerate(meta["chapters"]):
    s = max(0.0, chapter["t"] - start)
    cmd += ["-loop", "1", "-t", f"{s + 4:.3f}", "-i", str(out / f"label-{i}.png")]
    graph.append(f"[{i + 1}:v]format=rgba,fade=in:st={s:.3f}:d=0.35:alpha=1,fade=out:st={s + 3.6:.3f}:d=0.4:alpha=1[l{i}]")
    graph.append(f"[base{i}][l{i}]overlay=x=(W-w)/2:y=100:eof_action=pass:enable='between(t,{s:.3f},{s + 4:.3f})'[base{i + 1}]")
n = len(meta["chapters"])
graph.append(f"[base{n}]format=yuv420p[v]")
audio = out / "audio.webm"
if meta.get("audioStart") and audio.exists():
    delay = int(round((meta["audioStart"] - start) * 1000))
    cmd += ["-i", str(audio)]
    graph.append(f"[{n + 1}:a]adelay={delay}|{delay},apad[a]")
    cmd += ["-filter_complex", ";".join(graph), "-map", "[v]", "-map", "[a]", "-shortest", "-c:a", "aac", "-b:a", "192k"]
else:
    cmd += ["-filter_complex", ";".join(graph), "-map", "[v]"]
cmd += ["-c:v", "libx264", "-preset", "slow", "-crf", "20", "-movflags", "+faststart", str(video)]
subprocess.run(cmd, check=True)
print(video)

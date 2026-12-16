"""Compare two exports of the same recording without modifying either file."""

import argparse
import json
import subprocess
import sys
from pathlib import Path


def inspect(path):
    result = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries",
         "format=duration:stream=codec_type,codec_name,width,height,pix_fmt",
         "-of", "json", str(path.resolve())],
        check=True, stdout=subprocess.PIPE,
    )
    info = json.loads(result.stdout)
    streams = info["streams"]
    video = next(s for s in streams if s["codec_type"] == "video")
    tracks = sorted(s["codec_type"] for s in streams)
    duration = float(info["format"]["duration"])
    size = path.stat().st_size
    dimensions = (video["width"], video["height"])
    print(f"{path.name}: {size} bytes, {duration:.3f}s, {dimensions[0]}x{dimensions[1]}")
    return size, duration, dimensions, tracks, video


def fast_start(path):
    """Read top-level MP4 boxes, skipping payloads that may contain matching text."""
    with path.open("rb") as stream:
        length = path.stat().st_size
        while stream.tell() + 8 <= length:
            start = stream.tell()
            size = int.from_bytes(stream.read(4), "big")
            kind = stream.read(4)
            if size == 1:
                size = int.from_bytes(stream.read(8), "big")
            if size < stream.tell() - start or start + size > length:
                return False
            if kind in (b"mdat", b"moov"):
                return kind == b"moov"
            stream.seek(start + size)
    return False


def compare(source, candidate):
    before, duration, dimensions, tracks, _ = inspect(source)
    after, seconds, shape, outputs, video = inspect(candidate)
    print(f"Size reduction: {(before - after) / before:.2%}")
    checks = {
        "No size reduction": after < before,
        "Duration changed by more than 50 ms": abs(duration - seconds) <= 0.05,
        "Resolution changed": dimensions == shape,
        "Stream types or counts changed": tracks == outputs,
        "Expected H.264 4:2:0": video["codec_name"] == "h264"
        and video["pix_fmt"] in ("yuv420p", "yuvj420p"),
        "Missing MP4 fast start": fast_start(candidate),
    }
    for issue, passed in checks.items():
        if not passed:
            print(issue, file=sys.stderr)
    if not all(checks.values()):
        return 1
    subprocess.run(
        ["ffmpeg", "-nostdin", "-v", "error", "-xerror", "-i",
         str(candidate.resolve()), "-map", "0:v", "-map", "0:a?", "-f", "null", "-"],
        check=True,
    )
    return 0


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("candidate", type=Path)
    args = parser.parse_args()
    try:
        sys.exit(compare(args.source, args.candidate))
    except (OSError, subprocess.CalledProcessError, ValueError, KeyError, StopIteration) as error:
        sys.exit(f"Could not verify recording: {error}")

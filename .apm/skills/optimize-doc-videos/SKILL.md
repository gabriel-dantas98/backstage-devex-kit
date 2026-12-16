---
name: optimize-doc-videos
description: Use when recording, replacing, staging or reviewing a README video, MP4 walkthrough, screencast or documentation demo, especially when the file grows or playback timing changes.
---

# Optimize documentation videos

Preserve every user action and caption while reducing the bytes added to Git. Check staged, unstaged and new video files, including links from Markdown. Leave unrelated media alone.

| Situation                          | Action                                                                                                                                  |
| ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| New recording                      | Keep the capture and encoding trials outside Git. Work from the highest quality source.                                                 |
| Replacement                        | Compare with the matching full export. Report the previous tracked size separately if the content changed. Old blobs remain in history. |
| Only a published copy is available | Inspect it first. Avoid repeated lossy exports for marginal savings.                                                                    |

## Encode and compare

Use FFmpeg, ffprobe and Python 3 from the repository root. This example covers a silent screen recording with captions burned into the image. For narration or separate subtitles, preserve their tracks and check synchronization.

```sh
trial=$(mktemp -d)
ffmpeg -nostdin -i "$source" -map 0:v:0 -c:v libx264 -preset slow -crf 23 \
  -pix_fmt yuv420p -movflags +faststart "$trial/demo.mp4"
python3 .apm/skills/optimize-doc-videos/check_video.py "$source" "$trial/demo.mp4"
```

Set `source` to the original file before running the example. Adjust CRF for readability. For static screens, variable frame timing can save bytes. Keep the last frame and its full pause. If a candidate fails, correct the export or retain the original and explain the tradeoff.

## Before staging or approving

- A smaller file can still cut off the final step. Check the beginning, a transition, small labels, captions, mobile sections and the ending in playback. Check for exposed credentials, personal details and private logs.
- The helper checks technical properties only. If a tool or original is missing, identify the unverified checks. Never infer savings from the candidate alone.
- Stage only the chosen export and intended documentation. Inspect `git diff --cached --stat` and check the links. Report bytes before and after, duration, resolution, playback checks and any limitations.

#!/bin/bash
# Start Codex in tmux to build Video Manager v1 from SPEC.md
tmux kill-session -t video-manager 2>/dev/null
cd ~/video-manager || exit 1
tmux new-session -d -s video-manager -x 200 -y 50 "cd ~/video-manager && codex --approve-for-me 'Read SPEC.md in this directory and build Video Manager v1 exactly as specified. Start by installing ffmpeg, then scaffold the Next.js app, then implement scan, subtitle detection, thumbnails, library UI, player page, flags and API routes, then generate the 4 sample videos and run the acceptance checks, writing results to ACCEPTANCE.md. Work only inside ~/video-manager.'"
sleep 2
tmux ls
tmux capture-pane -t video-manager -p | head -30

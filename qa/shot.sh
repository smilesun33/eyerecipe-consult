#!/bin/sh
# 로컬 dist 를 띄우고 QA 스크립트를 실행합니다. 사용: qa/shot.sh <script.py> [args...]
set -e
cd "$(dirname "$0")/.."
export PATH=/workspace/tools/node/bin:$PATH
export LD_LIBRARY_PATH=/workspace/projects/eyerecipe-consult/.libs/root/usr/lib/x86_64-linux-gnu:$LD_LIBRARY_PATH
rm -rf /workspace/work-eye/serve/eyerecipe-consult
mkdir -p /workspace/work-eye/serve
cp -r dist /workspace/work-eye/serve/eyerecipe-consult
python3 -m http.server 8099 --directory /workspace/work-eye/serve >/tmp/http.log 2>&1 &
SRV=$!
sleep 1.5
python3 "$@" || true
kill $SRV 2>/dev/null || true

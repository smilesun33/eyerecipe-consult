#!/bin/sh
# dist/ 를 gh-pages 브랜치로 배포합니다.
# GitHub Pages 는 index.html 을 최대 10분 캐시하므로, 그 사이에도 예전 화면이 열리도록
# 직전 배포본의 assets/ 파일을 dist 에 함께 넣어 해시가 바뀐 파일을 남겨 둡니다.
set -e
cd "$(dirname "$0")"
export PATH=/workspace/tools/node/bin:$PATH

npm run build

# 이전 배포본의 assets 를 보존 (없으면 건너뜀)
PREV=$(mktemp -d)
if git clone -q --depth 1 --branch gh-pages https://github.com/smilesun33/eyerecipe-consult.git "$PREV" 2>/dev/null; then
  mkdir -p dist/assets
  for f in "$PREV"/assets/*; do
    [ -f "$f" ] || continue
    base=$(basename "$f")
    [ -f "dist/assets/$base" ] || cp "$f" "dist/assets/$base"
  done
fi
rm -rf "$PREV"

STAGE=$(mktemp -d)
cp -a dist/. "$STAGE"/
rm -rf "$STAGE/.git" 2>/dev/null || true
touch "$STAGE/.nojekyll"

cd "$STAGE"
git init -q
git checkout -q -b gh-pages
git add -A
git -c user.email=smilesun33@users.noreply.github.com -c user.name=smilesun33 commit -q -m "deploy $(date '+%Y-%m-%d %H:%M')"
git push -f -q https://github.com/smilesun33/eyerecipe-consult.git gh-pages
cd /
rm -rf "$STAGE"

echo "deployed: https://smilesun33.github.io/eyerecipe-consult/"

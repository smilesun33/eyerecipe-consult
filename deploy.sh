#!/bin/sh
# dist/ 를 gh-pages 브랜치로 배포합니다.
# GitHub Pages 는 index.html 을 최대 10분 캐시하므로, 그 사이에도 예전 화면이 열리도록
# 직전 배포본의 assets/ 파일을 dist 에 함께 넣어 해시가 바뀐 파일을 남겨 둡니다.
set -e
cd "$(dirname "$0")"
export PATH=/workspace/tools/node/bin:$PATH

npm run build

REMOTE=$(git config --get remote.origin.url)
WORK=$(mktemp -d)
# 직전 배포본(gh-pages)을 받아 옵니다.
if git clone -q --depth 1 --branch gh-pages "$REMOTE" "$WORK/gp" 2>/dev/null; then
  mkdir -p dist/assets
  for f in "$WORK/gp"/assets/*; do
    [ -f "$f" ] || continue
    base=$(basename "$f")
    [ -f "dist/assets/$base" ] || cp "$f" "dist/assets/$base"
  done
fi

if [ ! -d "$WORK/gp/.git" ]; then
  echo "gh-pages 브랜치를 받지 못했습니다 (origin 인증 확인 필요)" >&2
  rm -rf "$WORK"
  exit 1
fi

STAGE="$WORK/gp"
rm -rf "$STAGE"/assets "$STAGE"/icons "$STAGE"/images "$STAGE"/replacements
cp -a dist/. "$STAGE"/

cd "$STAGE"
rm -rf .git/index.lock 2>/dev/null || true
touch .nojekyll
git add -A
git -c user.email=smilesun33@users.noreply.github.com -c user.name=smilesun33 commit -q -m "deploy $(date '+%Y-%m-%d %H:%M')" || echo "변경 없음"
git push -f origin gh-pages
cd /
rm -rf "$WORK"

echo "deployed: https://smilesun33.github.io/eyerecipe-consult/"

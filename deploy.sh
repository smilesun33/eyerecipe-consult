#!/bin/sh
# dist/ 를 gh-pages 브랜치로 배포합니다.
# dist/.git 에 남은 잠긴 파일 때문에 예전 방식(rm -rf dist/.git)이 실패할 수 있어,
# 임시 폴더에 복사한 뒤 그곳에서 커밋·푸시합니다.
set -e
cd "$(dirname "$0")"
export PATH=/workspace/tools/node/bin:$PATH

npm run build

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

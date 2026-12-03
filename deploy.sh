#!/bin/sh
set -e
cd "$(dirname "$0")"
export PATH=/workspace/tools/node/bin:$PATH
npm run build
cd dist
rm -rf .git
git init -q
git checkout -q -b gh-pages
git add -A
git -c user.email=smilesun33@users.noreply.github.com -c user.name=smilesun33 commit -q -m "deploy $(date '+%Y-%m-%d %H:%M')"
git push -f -q https://github.com/smilesun33/eyerecipe-consult.git gh-pages
echo "deployed: https://smilesun33.github.io/eyerecipe-consult/"

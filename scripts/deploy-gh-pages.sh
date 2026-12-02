#!/usr/bin/env bash
# Publishes the site to GitHub Pages (branch gh-pages):
#   /        the platform, connected to Firebase (hash URLs, e.g. /medlaw/#/packages)
#   /demo/   the demo version with sample data stored in the visitor's browser
# Usage: npm run deploy:pages        (REPO_NAME defaults to the GitHub repository name)
set -euo pipefail
cd "$(dirname "$0")/.."

REMOTE_URL="$(git remote get-url origin)"
REPO_NAME="${REPO_NAME:-$(basename -s .git "$REMOTE_URL")}"

VITE_ROUTER_MODE=hash BASE_PATH="/${REPO_NAME}/" npm run build
npm run build:preview

OUT="$(mktemp -d)"
cp -r dist/. "$OUT/"
find "$OUT" -name '*.map' -delete            # no source maps on the public site
mkdir -p "$OUT/demo"
cp dist-preview/index.html "$OUT/demo/index.html"
cp "$OUT/index.html" "$OUT/404.html"         # unknown paths open the app instead of GitHub's 404
touch "$OUT/.nojekyll"

git -C "$OUT" init -q -b gh-pages
git -C "$OUT" add -A
git -C "$OUT" -c user.name="$(git config user.name)" -c user.email="$(git config user.email)" \
  commit -q -m "Deploy to GitHub Pages ($(git rev-parse --short HEAD))"
git -C "$OUT" push -q -f "$REMOTE_URL" gh-pages
echo "Published: https://$(basename "$(dirname "$REMOTE_URL")" | tr '[:upper:]' '[:lower:]').github.io/${REPO_NAME}/"

#!/bin/sh
# Builds dist/drawing-shortcuts-<version>.zip with only the files the extension needs.
set -eu
cd "$(dirname "$0")/.."
version=$(node -p "require('./manifest.json').version")
out="dist/drawing-shortcuts-$version.zip"
mkdir -p dist
rm -f "$out"
zip -q -X -r "$out" manifest.json content.js icons -x '*.DS_Store'
unzip -l "$out"

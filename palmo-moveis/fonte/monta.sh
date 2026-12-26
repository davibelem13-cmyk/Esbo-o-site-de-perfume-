#!/bin/sh
# Empacota o site. Antes, nesta pasta: npm i three esbuild
set -e; cd "$(dirname "$0")"; E=${ESBUILD:-./node_modules/.bin/esbuild}
$E app.js --bundle --external:./sala3d.js --format=iife --minify --target=es2021 --outfile=../site/app.js --log-level=warning
$E sala3d.js --bundle --format=esm --minify --target=es2021 --outfile=../site/sala3d.js --log-level=warning
[ "$(wc -c < ../site/app.js)" -lt 60000 ] || { echo 'app.js grande demais: o 3D entrou nele'; exit 1; }

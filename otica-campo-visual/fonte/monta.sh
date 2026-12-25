#!/bin/sh
# Empacota o site. Antes: npm i esbuild (na pasta otica-campo-visual)
set -e; cd "$(dirname "$0")"; E=../node_modules/.bin/esbuild
$E app.js --bundle --minify --target=es2021 --outfile=../site/app.js --log-level=warning

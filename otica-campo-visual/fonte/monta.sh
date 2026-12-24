#!/bin/sh
# Empacota o site. Antes: npm i three polygon-clipping esbuild (na pasta otica-campo-visual)
set -e; cd "$(dirname "$0")"; E=../node_modules/.bin/esbuild
$E app.js --bundle --minify --target=es2021 --outfile=../site/app.js --log-level=warning
$E visor.js --bundle --minify --target=es2021 --global-name=VISOR --outfile=../site/visor.js --log-level=warning

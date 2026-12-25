#!/bin/sh
# Empacota o site. Antes: npm i esbuild (na pasta otica-campo-visual)
set -e; cd "$(dirname "$0")"; E=../node_modules/.bin/esbuild
$E app.js --bundle --minify --target=es2021 --outfile=../site/app.js --log-level=warning
$E visor3d.js --bundle --minify --format=esm --target=es2021 --outfile=../site/visor3d.js --log-level=warning
$E forma.js --bundle --minify --target=es2021 --outfile=../site/forma.js --log-level=warning

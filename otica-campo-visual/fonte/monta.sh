#!/bin/sh
# Empacota o site. Antes: npm i esbuild (na pasta otica-campo-visual)
set -e; cd "$(dirname "$0")"; E=../node_modules/.bin/esbuild
$E app.js --bundle --external:./visor3d.js --minify --target=es2021 --outfile=../site/app.js --log-level=warning
$E visor3d.js --bundle --minify --format=esm --target=es2021 --outfile=../site/visor3d.js --log-level=warning
$E forma.js --bundle --minify --target=es2021 --outfile=../site/forma.js --log-level=warning
# o 3D (three) tem de ficar fora do app.js, senão o começo do site pesa 800 KB
[ "$(wc -c < ../site/app.js)" -lt 150000 ] || { echo 'app.js grande demais: o 3D entrou nele'; exit 1; }

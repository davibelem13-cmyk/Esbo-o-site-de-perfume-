// node fotografa.cjs <foto.js empacotado> <pasta de saída>
const { chromium } = require('playwright'), fs = require('fs'), [, , js, out] = process.argv;
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage();
  p.on('pageerror', (e) => console.log('ERRO', e.message)); await p.setContent('<body>'); await p.addScriptTag({ path: js });
  fs.mkdirSync(out, { recursive: true }); const salva = (n, u) => fs.writeFileSync(n, Buffer.from(u.split(',')[1], 'base64'));
  for (const [m, c] of await p.evaluate(() => LISTA)) salva(`${out}/${m}-${c}.webp`, await p.evaluate(([m, c]) => tira(m, c), [m, c]));
  for (const [m, c, a, s] of [['quadrado', 'tartaruga', -.6, 0], ['aviador', 'dourado', -.6, 1], ['sobrancelha', 'preto', .7, 0], ['gatinho', 'vinho', -.5, 0]]) salva(`/tmp/b/gira-${m}.webp`, await p.evaluate((v) => gira(...v), [m, c, a, s]));
  await b.close();
})();

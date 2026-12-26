// Sala em 3D: o cliente dá as medidas, arrasta os móveis e vê se cabe. Mesmos móveis das fotos, em metros reais.
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { USDZExporter } from 'three/addons/exporters/USDZExporter.js';
const $ = s => document.querySelector(s), carga = new GLTFLoader(), cache = {};
const modelo = (id, cor) => cache[id + cor] || (cache[id + cor] = carga.loadAsync(`assets/3d/${id}-${cor}.glb`).then(g => { g.scene.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; if (o.material.map) o.material.map.anisotropy = 4; o.material.envMapIntensity = .8; } }); return g.scene; }).catch(e => { delete cache[id + cor]; throw e; }));
export async function usdz(id, cor) { const m = (await modelo(id, cor)).clone(); return new Blob([await new USDZExporter().parseAsync(m, { quickLookCompatible: true })], { type: 'model/vnd.usdz+zip' }); }
function motor(tela) {
  const r = new T.WebGLRenderer({ canvas: tela, antialias: true, powerPreference: 'high-performance' }); r.toneMapping = T.NeutralToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap;
  const c = new T.Scene(), p = new T.PMREMGenerator(r); c.environment = p.fromScene(new RoomEnvironment(), .04).texture; c.environmentIntensity = .75; p.dispose(); return [r, c];
}
const tam = (r, tela, cam) => { const w = tela.clientWidth, h = tela.clientHeight; if (!w || !h) return; r.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 800 ? 2 : 1.75)); r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };

// ---------- um móvel só, girando na ficha
export function gira(tela) {
  const [r, c] = motor(tela), cam = new T.PerspectiveCamera(26, 1, .1, 60), g = new T.Group(); c.background = new T.Color('#bccad1'); c.add(g);
  const s = new T.DirectionalLight('#fff3e2', 2.4); s.position.set(-3, 5, 3.5); s.castShadow = true; s.shadow.mapSize.set(1024, 1024); s.shadow.radius = 5; Object.assign(s.shadow.camera, { left: -2, right: 2, top: 2.6, bottom: -2 }); s.shadow.normalBias = .02; c.add(s, new T.HemisphereLight('#eef4f7', '#8c9aa1', .8));
  const ch = new T.Mesh(new T.PlaneGeometry(40, 40), new T.ShadowMaterial({ opacity: .28 })); ch.rotation.x = -Math.PI / 2; ch.receiveShadow = true; c.add(ch);
  let a = -.5, v = 0, vivo = true, px = null, raio = 3, h = .5, parado = 0, vez = 0;
  const ro = new ResizeObserver(() => tam(r, tela, cam)); ro.observe(tela); tam(r, tela, cam);
  const baixa = e => { px = e.clientX; tela.setPointerCapture(e.pointerId); }, move = e => { if (px === null) return; v = (e.clientX - px) * .009; a += v; px = e.clientX; parado = 0; }, sobe = () => { px = null; };
  tela.addEventListener('pointerdown', baixa); tela.addEventListener('pointermove', move); tela.addEventListener('pointerup', sobe); tela.addEventListener('pointercancel', sobe);
  const passo = () => { if (!vivo) return; requestAnimationFrame(passo); if (px === null) { v *= .94; if (++parado > 90) v += (.006 - v) * .03; a += v; } g.rotation.y = a; const d = raio / Math.sin(cam.fov * Math.PI / 360) / Math.min(1, cam.aspect); cam.position.set(0, h + d * .26, d); cam.lookAt(0, h, 0); r.render(c, cam); }; requestAnimationFrame(passo);
  return { async troca(id, cor) { const n = ++vez, m = (await modelo(id, cor)).clone(); if (n !== vez || !vivo) return; g.clear(); g.add(m); const b = new T.Box3().setFromObject(m), t = b.getSize(new T.Vector3()); raio = t.length() / 2 * 1.02; h = t.y / 2; }, fim() { vivo = false; ro.disconnect(); ['pointerdown', 'pointermove', 'pointerup', 'pointercancel'].forEach((n, i) => tela.removeEventListener(n, [baixa, move, sobe, sobe][i])); c.traverse(o => { if (o.isMesh && o === ch) o.geometry.dispose(); }); r.dispose(); } };
}

// ---------- a sala
const PRONTOS = {
  'Sala pequena': [3, 3.6, [['sofa2', 'oliva', 0, 'fundo'], ['centro', 'nogueira', 0, 0], ['rack', 'freijo', 0, 'frente']]],
  'Sala grande': [4.6, 4.4, [['sofa3', 'vinho', .1, 'fundo'], ['centro', 'nogueira', .1, -.38], ['poltrona', 'caramelo', 1.55, .15, -1.9], ['estante', 'nogueira', -1.8, 'fundo'], ['rack', 'nogueira', .1, 'frente']]],
  'Quarto': [3.6, 3.5, [['cama', 'noite', -.15, 'fundo'], ['criado', 'freijo', -1.27, 'fundo'], ['criado', 'freijo', .97, 'fundo']]],
  'Jantar': [3.4, 3.6, [['jantar', 'nogueira', 0, 0], ['cadeira', 'areia', -.42, -.62], ['cadeira', 'areia', .42, -.62], ['cadeira', 'areia', -.42, .62, Math.PI], ['cadeira', 'areia', .42, .62, Math.PI]]]
};
export async function sala({ M, C, por, foto, reais, met, cm, tintas, recado, pede }) {
  const tela = $('#tela'), [r, c] = motor(tela), cam = new T.PerspectiveCamera(34, 1, .05, 80); c.background = new T.Color('#c6d4db');
  let W = 4.6, D = 4.4; const H = 2.6, itens = []; let sel = null, dentro = false, sujo = true, vez = 0;
  const sol = new T.DirectionalLight('#ffeed8', 2.0); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); sol.shadow.radius = 4; sol.shadow.normalBias = .025; sol.shadow.bias = -.0004; c.add(sol, sol.target, new T.HemisphereLight('#f2f6f8', '#c9bcae', .95));
  // chão de tábuas, paredes que somem quando a câmera está atrás delas
  const cv = document.createElement('canvas'); cv.width = cv.height = 1024; { const x = cv.getContext('2d'); let sd = 7; const R = () => (sd = sd * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 8; i++) { let px = -R() * 500; while (px < 1024) { const l = 420 + R() * 380, t = 58 + R() * 8, q = 27 + R() * 5; for (const o of [0, -1024, 1024]) { x.fillStyle = `hsl(${q} 33% ${t - 8}%)`; x.fillRect(px + o, i * 128, l, 128); } x.save(); x.beginPath(); x.rect(px, i * 128, l, 128); x.clip(); for (let k = 0; k < 60; k++) { const y = i * 128 + R() * 128, a = R() * .09; x.strokeStyle = `rgba(70,36,12,${a})`; x.lineWidth = .6 + R() * 1.6; x.beginPath(); x.moveTo(px, y); x.bezierCurveTo(px + l * .3, y + (R() - .5) * 14, px + l * .6, y + (R() - .5) * 14, px + l, y); x.stroke(); } x.restore(); x.fillStyle = 'rgba(50,26,10,.4)'; x.fillRect(px, i * 128, 1.6, 128); px += l; } x.fillStyle = 'rgba(50,26,10,.4)'; x.fillRect(0, i * 128, 1024, 1.6); } }
  const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace; tex.wrapS = tex.wrapT = T.RepeatWrapping; tex.anisotropy = 8;
  const chao = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshStandardMaterial({ map: tex, roughness: .55, envMapIntensity: .5 })); chao.rotation.x = -Math.PI / 2; chao.receiveShadow = true; c.add(chao);
  const mp = new T.MeshStandardMaterial({ color: '#b3c5ce', roughness: .95 }), branco = new T.MeshStandardMaterial({ color: '#f3f5f5', roughness: .6 }), par = [0, 1, 2, 3].map(() => { const g = new T.Group(), p = new T.Mesh(new T.PlaneGeometry(1, 1), mp), f = new T.Mesh(new T.BoxGeometry(1, .1, .014), branco); p.receiveShadow = true; g.add(p, f); g.p = p; g.f = f; c.add(g); return g; });
  // janela na parede da esquerda e porta na da direita
  const jan = new T.Group(); { const v = new T.Mesh(new T.PlaneGeometry(1.4, 1.2), new T.MeshBasicMaterial({ color: '#f4fafd' })); v.position.z = .012; jan.add(v); for (const [w, h, x, y] of [[1.5, .06, 0, .6], [1.5, .06, 0, -.6], [.06, 1.26, -.72, 0], [.06, 1.26, .72, 0], [.045, 1.2, 0, 0], [1.4, .035, 0, .12]]) { const b = new T.Mesh(new T.BoxGeometry(w, h, .05), branco); b.position.set(x, y, .025); jan.add(b); } jan.position.y = 1.5; par[1].add(jan); }
  const por3 = new T.Group(); { const f = new T.Mesh(new T.BoxGeometry(.8, 2.1, .035), new T.MeshStandardMaterial({ color: '#e9edee', roughness: .5 })); f.position.set(0, 1.05, .018); por3.add(f); for (const [w, h, x, y] of [[.07, 2.16, -.435, 1.08], [.07, 2.16, .435, 1.08], [.94, .07, 0, 2.14]]) { const b = new T.Mesh(new T.BoxGeometry(w, h, .05), branco); b.position.set(x, y, .025); por3.add(b); } const m = new T.Mesh(new T.CylinderGeometry(.01, .01, .13, 12), new T.MeshStandardMaterial({ color: '#b48a4a', metalness: 1, roughness: .3 })); m.rotation.z = Math.PI / 2; m.position.set(-.29, 1.02, .07); por3.add(m); par[2].add(por3); }
  const teto = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshStandardMaterial({ color: '#f5f7f7', roughness: 1, emissive: '#fff', emissiveIntensity: .42 })); teto.rotation.x = Math.PI / 2; teto.position.y = H; teto.visible = false; c.add(teto);
  const marca = new T.LineSegments(new T.EdgesGeometry(new T.PlaneGeometry(1, 1)), new T.LineBasicMaterial({ color: '#5a1622' })); marca.rotation.order = 'YXZ'; marca.rotation.x = -Math.PI / 2; marca.position.y = .012; marca.visible = false; c.add(marca);
  const linhas = new T.LineSegments(new T.BufferGeometry(), new T.LineBasicMaterial({ color: '#2b1218', depthTest: false, transparent: true })); linhas.renderOrder = 5; linhas.frustumCulled = false; c.add(linhas); const etq = []; let cotas = [];
  function comodo() {
    chao.scale.set(W, D, 1); const u = chao.geometry.attributes.uv; [[0, D], [W, D], [0, 0], [W, 0]].forEach(([x, y], i) => u.setXY(i, x / 1.15, y / 1.15)); u.needsUpdate = true; teto.scale.set(W, D, 1);
    [[0, -D / 2, 0, W], [-W / 2, 0, Math.PI / 2, D], [W / 2, 0, -Math.PI / 2, D], [0, D / 2, Math.PI, W]].forEach(([x, z, a, l], i) => { const g = par[i]; g.position.set(x, 0, z); g.rotation.y = a; g.p.scale.set(l, H, 1); g.p.position.y = H / 2; g.f.scale.x = l; g.f.position.set(0, .05, .007); });
    jan.position.x = 0; por3.position.x = D / 2 - .75 - 0; por3.position.x = Math.min(D / 2 - .6, 9) * -1; // perto da frente
    const e = Math.max(W, D); sol.position.set(-W / 2 - 3, 5.4, D * .35 + 1.6); sol.target.position.set(0, 0, 0); Object.assign(sol.shadow.camera, { left: -e, right: e, top: e, bottom: -e, near: .5, far: 18 }); sol.shadow.camera.updateProjectionMatrix();
    $('#larg').value = W; $('#comp').value = D; $('#v-larg').textContent = met(W); $('#v-comp').textContent = met(D); itens.forEach(prende); window.salaMedida = [W, D]; muda();
  }
  // ---------- medidas: cada móvel é um retângulo girado
  const cantos = i => { const s = Math.sin(i.a), k = Math.cos(i.a), a = i.m.l / 2, b = i.m.p / 2; return [[-a, -b], [a, -b], [a, b], [-a, b]].map(([x, z]) => [i.x + x * k + z * s, i.z - x * s + z * k]); };
  const meia = i => { const s = Math.abs(Math.sin(i.a)), k = Math.abs(Math.cos(i.a)); return [i.m.l / 2 * k + i.m.p / 2 * s, i.m.l / 2 * s + i.m.p / 2 * k]; };
  function prende(i, ima) { const [a, b] = meia(i), lx = Math.max(0, W / 2 - a), lz = Math.max(0, D / 2 - b); i.x = Math.max(-lx, Math.min(lx, i.x)); i.z = Math.max(-lz, Math.min(lz, i.z)); if (ima) { if (lx - Math.abs(i.x) < .09) i.x = Math.sign(i.x) * lx; if (lz - Math.abs(i.z) < .09) i.z = Math.sign(i.z) * lz; } if (i.g) { i.g.position.set(i.x, 0, i.z); i.g.rotation.y = i.a; } }
  const maior = i => { const [a, b] = meia(i); return a * 2 > W + .005 || b * 2 > D + .005; };
  function bate(p, q) { const A = cantos(p), B = cantos(q); for (const P of [A, B]) for (let k = 0; k < 2; k++) { const dx = P[k + 1][0] - P[k][0], dz = P[k + 1][1] - P[k][1], n = Math.hypot(dx, dz), nx = -dz / n, nz = dx / n, f = V => { const v = V.map(([x, z]) => x * nx + z * nz); return [Math.min(...v), Math.max(...v)]; }, [a0, a1] = f(A), [b0, b1] = f(B); if (a1 - .015 <= b0 || b1 - .015 <= a0) return false; } return true; }
  // distância livre saindo de um lado do móvel (0 frente, 1 direita, 2 costas, 3 esquerda) até o próximo obstáculo
  function livre(i, lado, pula = () => false) {
    const a = i.a + [0, Math.PI / 2, Math.PI, -Math.PI / 2][lado], dx = Math.sin(a), dz = Math.cos(a), sx = dz, sz = -dx, prof = (lado % 2 ? i.m.l : i.m.p) / 2, larg = (lado % 2 ? i.m.p : i.m.l) / 2 - .04; let m = { d: 99 };
    for (let k = 0; k <= 12; k++) { const t = (k / 6 - 1) * larg, ox = i.x + dx * prof + sx * t, oz = i.z + dz * prof + sz * t; let d = Math.min(dx > .001 ? (W / 2 - ox) / dx : dx < -.001 ? (-W / 2 - ox) / dx : 99, dz > .001 ? (D / 2 - oz) / dz : dz < -.001 ? (-D / 2 - oz) / dz : 99), q = null;
      for (const o of itens) if (o !== i && !pula(o)) { const P = cantos(o); for (let e = 0; e < 4; e++) { const [ax, az] = P[e], [bx, bz] = P[(e + 1) % 4], ex = bx - ax, ez = bz - az, det = dx * ez - dz * ex; if (Math.abs(det) < 1e-6) continue; const u = ((ax - ox) * ez - (az - oz) * ex) / det, w = ((ax - ox) * dz - (az - oz) * dx) / det; if (u > -.02 && w >= 0 && w <= 1 && u < d) { d = Math.max(0, u); q = o; } } }
      if (d < m.d - .001) m = { d: Math.max(0, d), q, de: [ox, oz], ate: [ox + dx * d, oz + dz * d] }; } return m;
  }
  const o = m => (/^(Sofá|Rack|Criado|Guarda)/.test(m.nome) ? 'o ' : 'a ') + m.curto.toLowerCase(), doo = m => 'd' + o(m), O = m => { const s = o(m); return s[0].toUpperCase() + s.slice(1); };
  function julga() {
    const R = [];
    for (const i of itens) if (maior(i)) R.push([0, `${O(i.m)} não cabe nesta posição`, 'Gire o móvel ou escolha outro menor.', i]);
    for (let a = 0; a < itens.length; a++) for (let b = a + 1; b < itens.length; b++) { const p = itens[a], q = itens[b], cad = [p, q].find(x => x.m.id === 'cadeira'), mesa = [p, q].find(x => /jantar|escriv/.test(x.m.id)); if (cad && mesa) continue; if (bate(p, q)) R.push([1, `${O(p.m)} está em cima ${doo(q.m)}`, 'Arraste um deles para o lado.', p]); }
    const NEC = { sofa3: [.4, 'para passar as pernas'], sofa2: [.4, 'para passar as pernas'], poltrona: [.4, 'para sentar com folga'], rack: [.6, 'para abrir as portas e passar'], guardaroupa: [.6, 'para abrir as portas'], estante: [.6, 'para chegar perto'], escrivaninha: [.7, 'para a cadeira'], cama: [.6, 'para passar'], criado: [.3, 'para abrir a gaveta'] };
    if (!R.length) for (const i of itens) {
      const n = NEC[i.m.id]; if (n) { const f = livre(i, 0, x => i.m.id === 'escrivaninha' && x.m.id === 'cadeira'); if (f.d < n[0] - .005) R.push([2, `Só ${cm(f.d)} na frente ${doo(i.m)}`, `O ideal é ${cm(n[0])} ou mais ${n[1]}.`, i]); }
      if (i.m.id === 'cama') { const e = Math.max(...[1, 3].map(l => livre(i, l, x => x.m.id === 'criado').d)); if (e < .595) R.push([2, `Só ${cm(e)} do lado da cama`, 'Deixe 60 cm em pelo menos um lado para levantar.', i]); }
      if (i.m.id === 'jantar') { const l = [0, 1, 2, 3].map(k => livre(i, k, x => x.m.id === 'cadeira').d), e = Math.min(...l); if (e < .895) R.push([2, `Só ${cm(e)} em volta da mesa de jantar`, 'O ideal é 90 cm para puxar a cadeira e passar.', i]); }
    }
    R.sort((a, b) => a[0] - b[0]); const v = $('#veredito'); v.classList.toggle('ruim', !!R.length);
    const t = !itens.length ? ['Sala vazia', 'Escolha um móvel para começar.'] : R.length ? [R[0][1], R[0][2] + (R.length > 1 ? ` Há mais ${R.length - 1} ${R.length > 2 ? 'pontos' : 'ponto'} para acertar.` : '')] : ['Cabe tudo, com espaço para passar', `Cômodo de ${met(W)} por ${met(D)}.`]; v.replaceChildren(t[0], Object.assign(document.createElement('small'), { textContent: t[1] }));
    $('#soma').replaceChildren(reais(itens.reduce((s, i) => s + i.m.preco, 0)), Object.assign(document.createElement('small'), { textContent: `${itens.length} ${itens.length === 1 ? 'móvel' : 'móveis'} na sala` })); $('#pede-sala').disabled = !itens.length; return R;
  }
  function mede() { // cotas do móvel escolhido
    cotas = []; if (sel && !dentro) for (let l = 0; l < 4; l++) { const f = livre(sel, l); if (f.d > .02 && f.d < 50) cotas.push(f); }
    const p = []; for (const { de, ate } of cotas) { const dx = ate[0] - de[0], dz = ate[1] - de[1], n = Math.hypot(dx, dz), x = -dz / n * .07, z = dx / n * .07; p.push(de[0], .03, de[1], ate[0], .03, ate[1]); for (const q of [de, ate]) p.push(q[0] - x, .03, q[1] - z, q[0] + x, .03, q[1] + z); }
    linhas.geometry.dispose(); linhas.geometry = new T.BufferGeometry(); linhas.geometry.setAttribute('position', new T.Float32BufferAttribute(p, 3)); linhas.visible = p.length > 0;
    while (etq.length < cotas.length) { const s = document.createElement('span'); $('#cotas').append(s); etq.push(s); } etq.forEach((s, k) => { s.hidden = !cotas[k]; if (cotas[k]) { s.textContent = cm(cotas[k].d); s.classList.toggle('ruim', cotas[k].d < .4 && !(cotas[k].q && /cadeira|jantar|criado|cama/.test(cotas[k].q.m.id)) && cotas[k].q !== null); } });
    marca.visible = !!sel && !dentro; if (sel) { marca.position.x = sel.x; marca.position.z = sel.z; marca.rotation.y = sel.a; marca.scale.set(sel.m.l + .06, sel.m.p + .06, 1); }
  }
  function muda() { julga(); mede(); r.shadowMap.needsUpdate = true; sujo = true; }
  function escolhe(i) { sel = i; const b = $('#peca-sel'); b.hidden = !i || dentro; if (i) { $('#sel-nome').textContent = i.m.curto; tintas($('#sel-cores'), i.m.cores, i.cor, async k => { i.cor = k; const n = i.n = (i.n || 0) + 1, m = (await modelo(i.m.id, k)).clone(); if (i.n !== n) return; i.g.clear(); i.g.add(m); muda(); }); } mede(); sujo = true; }
  async function novo(id, cor, x, z, a = 0) { const m = por(id), i = { m, cor: cor || m.cores[0], x, z, a, g: new T.Group() }; i.g.i = i; const v = (await modelo(id, i.cor)).clone(); i.g.add(v); return i; }
  async function poe(id, cor) {
    if (itens.length >= 24) { recado('A sala está cheia'); return; } if (dentro) entra(false); const i = await novo(id, cor, 0, 0), [a, b] = meia(i); let ok = false; // primeiro lugar livre: paredes, depois o meio
    const cand = []; for (let k = 0; k <= 20; k++) { const f = [0, .5, -.5, .25, -.25, .75, -.75, 1, -1, .12, -.12, .37, -.37, .62, -.62, .87, -.87, .06, -.06, .18, -.18][k]; cand.push([f * (W / 2 - a), -D / 2 + b, 0], [-W / 2 + b, f * (D / 2 - a), Math.PI / 2], [W / 2 - b, f * (D / 2 - a), -Math.PI / 2], [f * (W / 2 - a), D / 2 - b, Math.PI]); } if (/centro|jantar|cadeira|poltrona/.test(id)) for (const z of [0, .3, -.3, .6, -.6, .9, -.9]) for (const x of [0, .5, -.5, 1, -1, 1.5, -1.5]) cand.unshift([x, z, 0]);
    if (/centro|jantar|cadeira|poltrona/.test(id)) { const n = 49; cand.splice(0, n, ...cand.slice(0, n).reverse()); }
    for (const [x, z, g] of cand) { i.x = x; i.z = z; i.a = g; const X = x, Z = z; prende(i); if (Math.abs(X - i.x) + Math.abs(Z - i.z) > .01 || maior(i)) continue; if (!itens.some(o => bate(i, o))) { ok = true; break; } } if (!ok) { i.x = i.z = i.a = 0; prende(i); recado('Não achei lugar livre. Arraste para testar.'); }
    itens.push(i); c.add(i.g); quedas.push([i, performance.now()]); escolhe(i); muda();
  }
  async function pronto(n) { const v = ++vez, [w, d, l] = PRONTOS[n], N = await Promise.all(l.map(([id, k, x, z, a]) => { const p = por(id).p / 2; return novo(id, k, x, z === 'fundo' ? -d / 2 + p : z === 'frente' ? d / 2 - p : z, z === 'frente' ? Math.PI : a || 0); })); if (v !== vez) return; itens.splice(0).forEach(i => c.remove(i.g)); W = w; D = d; const t = performance.now(); N.forEach((i, k) => { itens.push(i); c.add(i.g); quedas.push([i, t + k * 110]); }); if (dentro) entra(false); escolhe(null); comodo(); }
  // ---------- câmera
  const quedas = []; let az = .5, el = .72, zoom = 1, yaw = 0, pit = -.08; const olho = new T.Vector3(), alvo = new T.Vector3(); let vai = null;
  function camera() {
    if (dentro) { cam.fov = cam.aspect < 1 ? 74 : 60; cam.position.copy(olho); cam.lookAt(alvo.set(olho.x - Math.sin(yaw) * Math.cos(pit), olho.y + Math.sin(pit), olho.z - Math.cos(yaw) * Math.cos(pit))); }
    else { cam.fov = 30; const raio = Math.hypot(W, D, 1.6) / 2 * (cam.aspect < 1 ? 1.1 : .98), d = raio / Math.sin(cam.fov * Math.PI / 360) / Math.min(1, cam.aspect * 1.08) / zoom; cam.position.set(Math.sin(az) * Math.cos(el) * d, .35 + Math.sin(el) * d, Math.cos(az) * Math.cos(el) * d); cam.lookAt(0, .55, 0); }
    cam.updateProjectionMatrix(); par.forEach((g, k) => { const n = [[0, 1], [1, 0], [-1, 0], [0, -1]][k]; g.visible = dentro || (cam.position.x - g.position.x) * n[0] + (cam.position.z - g.position.z) * n[1] > 0; }); teto.visible = dentro;
  }
  function entra(s) { dentro = s; $('#entrar').textContent = s ? 'Ver de cima' : 'Entrar na sala'; if (s) { olho.set(W * .3, 1.55, D / 2 - .35); for (const [x, z] of [[.3, .42], [-.3, .42], [0, .42], [.38, .2], [-.38, .2], [.4, 0], [-.4, 0], [0, 0]]) { const p = { x: x * W, z: z * D, a: 0, m: { l: .4, p: .4 } }; if (!itens.some(i => bate(i, p))) { olho.set(p.x, 1.55, p.z); break; } } yaw = Math.atan2(olho.x, olho.z + D * .25); pit = -.16; recado('Arraste para olhar. Toque no chão para andar.'); } $('#peca-sel').hidden = s || !sel; mede(); sujo = true; }
  const V3 = new T.Vector3();
  function quadro(t) {
    requestAnimationFrame(quadro); if (!visivel) return;
    for (let k = quedas.length; k--;) { const [i, t0] = quedas[k], u = (t - t0) / 420; i.g.position.y = u < 0 ? 2.2 : u >= 1 ? 0 : 1.1 * (1 - u) ** 2 * (1 + u); i.g.visible = u >= 0; if (u >= 1) quedas.splice(k, 1); r.shadowMap.needsUpdate = true; sujo = true; }
    if (vai) { const k = Math.min(1, (t - vai.t) / 700), e = k * k * (3 - 2 * k); olho.lerpVectors(vai.de, vai.para, e); if (k >= 1) vai = null; sujo = true; }
    if (sujo) pinta();
  }
  function pinta() {
    sujo = false; camera(); r.render(c, cam); const w = tela.clientWidth, h = tela.clientHeight, post = [];
    cotas.forEach(({ de, ate }, k) => { V3.set((de[0] + ate[0]) / 2, .03, (de[1] + ate[1]) / 2).project(cam); const x = (V3.x + 1) / 2 * w; let y = (1 - V3.y) / 2 * h; for (const p of post) if (Math.abs(p[0] - x) < 58 && Math.abs(p[1] - y) < 25) y = p[1] + 26; post.push([x, y]); etq[k].style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`; });
  }
  let visivel = true; new IntersectionObserver(e => { visivel = e[0].isIntersecting; sujo = true; }).observe(tela);
  r.shadowMap.autoUpdate = false; new ResizeObserver(() => { tam(r, tela, cam); sujo = true; }).observe(tela); tam(r, tela, cam);
  // ---------- mão
  const raio = new T.Raycaster(), P2 = new T.Vector2(), plano = new T.Plane(new T.Vector3(0, 1, 0), 0), mira = (x, y) => { const b = tela.getBoundingClientRect(); P2.set((x - b.left) / b.width * 2 - 1, 1 - (y - b.top) / b.height * 2); raio.setFromCamera(P2, cam); };
  const acha = (x, y) => { mira(x, y); const h = raio.intersectObjects(itens.map(i => i.g), true)[0]; if (!h) return null; let g = h.object; while (!g.i) g = g.parent; return g.i; }, noChao = () => raio.ray.intersectPlane(plano, new T.Vector3());
  const dedos = new Map(); let pega = null, ini = null, pinca = 0;
  tela.addEventListener('touchstart', e => { if (e.touches.length > 1 || dentro || acha(e.touches[0].clientX, e.touches[0].clientY)) e.preventDefault(); }, { passive: false });
  tela.addEventListener('pointerdown', e => { dedos.set(e.pointerId, [e.clientX, e.clientY]); tela.setPointerCapture(e.pointerId); if (dedos.size === 2) { const [a, b] = [...dedos.values()]; pinca = Math.hypot(a[0] - b[0], a[1] - b[1]) / zoom; pega = null; return; } ini = [e.clientX, e.clientY, false]; if (dentro) return; const i = acha(e.clientX, e.clientY); if (i) { const p = noChao(); escolhe(i); pega = p && { i, dx: i.x - p.x, dz: i.z - p.z }; } });
  tela.addEventListener('pointermove', e => { const d = dedos.get(e.pointerId); if (!d || !ini) return; const dx = e.clientX - d[0], dy = e.clientY - d[1]; dedos.set(e.pointerId, [e.clientX, e.clientY]); if (dedos.size === 2) { const [a, b] = [...dedos.values()]; zoom = Math.max(.7, Math.min(2.4, Math.hypot(a[0] - b[0], a[1] - b[1]) / pinca)); sujo = true; return; }
    if (Math.hypot(e.clientX - ini[0], e.clientY - ini[1]) > 6) ini[2] = true; if (!ini[2]) return;
    if (pega) { mira(e.clientX, e.clientY); const p = noChao(); if (p && p.length() < 30) { pega.i.x = p.x + pega.dx; pega.i.z = p.z + pega.dz; prende(pega.i, true); muda(); } } else if (dentro) { yaw += dx * .0045; pit = Math.max(-1.1, Math.min(.7, pit + dy * .0045)); sujo = true; } else { az -= dx * .007; if (e.pointerType === 'mouse') el = Math.max(.25, Math.min(1.45, el + dy * .005)); sujo = true; } });
  const solta = e => { const p = ini; dedos.delete(e.pointerId); if (!dedos.size) { if (e.type === 'pointerup' && p && !p[2]) { if (dentro) { mira(e.clientX, e.clientY); const q = noChao(); if (q && raio.ray.direction.y < 0) vai = { t: performance.now(), de: olho.clone(), para: new T.Vector3(Math.max(-W / 2 + .3, Math.min(W / 2 - .3, q.x)), 1.55, Math.max(-D / 2 + .3, Math.min(D / 2 - .3, q.z))) }; } else if (!pega) escolhe(null); } pega = ini = null; } };
  tela.addEventListener('pointerup', solta); tela.addEventListener('pointercancel', solta);
  tela.addEventListener('wheel', e => { if (!e.ctrlKey) return; e.preventDefault(); zoom = Math.max(.7, Math.min(2.4, zoom * (1 - e.deltaY * .01))); sujo = true; }, { passive: false });
  const rode = () => { if (!sel) return; sel.a = (Math.round(sel.a / (Math.PI / 4)) + 1) * Math.PI / 4 % (Math.PI * 2); prende(sel); muda(); }, tire = () => { if (!sel) return; c.remove(sel.g); itens.splice(itens.indexOf(sel), 1); escolhe(null); muda(); };
  tela.addEventListener('keydown', e => { const p = { ArrowLeft: [-.05, 0], ArrowRight: [.05, 0], ArrowUp: [0, -.05], ArrowDown: [0, .05] }[e.key]; if (p && sel) { e.preventDefault(); sel.x += p[0]; sel.z += p[1]; prende(sel); muda(); } else if (e.key === 'r') rode(); else if (e.key === 'Delete' || e.key === 'Backspace') tire(); });
  $('#gira').onclick = rode; $('#tira').onclick = tire; $('#entrar').onclick = () => entra(!dentro);
  $('#larg').oninput = e => { W = +e.target.value; comodo(); }; $('#comp').oninput = e => { D = +e.target.value; comodo(); };
  $('#prontos').append(...Object.keys(PRONTOS).map(n => Object.assign(document.createElement('button'), { type: 'button', textContent: n, onclick: () => pronto(n) })));
  $('#bandeja').append(...M.map(m => { const b = Object.assign(document.createElement('button'), { type: 'button', onclick: () => poe(m.id).catch(() => recado('Não carregou. Tente de novo.')) }); b.append(Object.assign(new Image(), { src: foto(m.id, m.cores[0], 1), alt: '', width: 160, height: 160 }), m.curto); return b; }));
  $('#pede-sala').onclick = () => itens.length && pede(itens.map(i => ({ id: i.m.id, cor: i.cor })));
  await pronto('Sala grande'); $('#espera').hidden = true; requestAnimationFrame(quadro);
  return window.__sala = { poe, pronto, itens, entra, estado: () => ({ W, D, sel: sel && sel.m.id, n: itens.length }), julga, tela: id => { const i = itens.find(i => i.m.id === id), b = tela.getBoundingClientRect(); V3.set(i.x, i.m.a * .8, i.z).project(cam); return [b.left + (V3.x + 1) / 2 * b.width, b.top + (1 - V3.y) / 2 * b.height]; }, desenha: () => { sujo = true; quedas.splice(0).forEach(q => { q[0].g.position.y = 0; q[0].g.visible = true; }); r.shadowMap.needsUpdate = true; visivel = true; pinta(); } };
}

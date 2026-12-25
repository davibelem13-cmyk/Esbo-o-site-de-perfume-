// Formas das armações, em milímetros. Lente direita de quem olha: x positivo = lado de fora.
const pot = (c, n) => Math.sign(c) * Math.abs(c) ** (2 / n);
function superelipse(a, b, n, mexe) {
  const p = [];
  for (let i = 0; i < 120; i++) {
    const t = (i / 120) * Math.PI * 2, x = a * pot(Math.cos(t), n), y = b * pot(Math.sin(t), n);
    p.push(mexe ? mexe(x, y, a, b) : [x, y]);
  }
  return p;
}
function hexagono(r, esticado) { // topo e base retos, bicos para os lados
  const p = [];
  for (let i = 0; i < 160; i++) {
    const t = (i / 160) * Math.PI * 2, k = (t % (Math.PI / 3)) - Math.PI / 6;
    const h = (r * 0.9) / Math.cos(k), R = 1 / ((1 / h ** 16 + 1 / (r * 0.985) ** 16) ** (1 / 16));
    p.push([Math.cos(t) * R * esticado, Math.sin(t) * R]);
  }
  return p;
}
function solta(pts) { // curva fechada e macia que passa pelos pontos (Catmull-Rom centrípeta)
  const n = pts.length, p = [], por = 14, v = (i) => pts[(i + n) % n], mix = (a, b, ta, tb, t) => [0, 1].map((k) => ((tb - t) * a[k] + (t - ta) * b[k]) / (tb - ta));
  for (let i = 0; i < n; i++) {
    const q = [v(i - 1), v(i), v(i + 1), v(i + 2)], t = [0]; for (let k = 1; k < 4; k++) t[k] = t[k - 1] + Math.hypot(q[k][0] - q[k - 1][0], q[k][1] - q[k - 1][1]) ** .5;
    for (let s = 0; s < por; s++) { const u = t[1] + (t[2] - t[1]) * s / por, A = [0, 1, 2].map((k) => mix(q[k], q[k + 1], t[k], t[k + 1], u)), B = [0, 1].map((k) => mix(A[k], A[k + 1], t[k], t[k + 2], u)); p.push(mix(B[0], B[1], t[1], t[2], u)); }
  }
  for (let k = 0; k < 30; k++) p.forEach((c, i) => { const a = p[(i + p.length - 1) % p.length], b = p[(i + 1) % p.length]; p[i] = [(a[0] + 2 * c[0] + b[0]) / 4, (a[1] + 2 * c[1] + b[1]) / 4]; });
  return p.reverse(); // mesmo sentido das outras formas
}
// esp: largura do aro em cima, embaixo, do lado de fora e junto do nariz. canto: sobra no canto de cima (gatinho). dob: altura da dobradiça abaixo do topo da lente. haste: meia altura da haste na frente. filete: plaquinha de metal na haste em vez de rebites.
export const MODELOS = [
  { id: 'redondo', nome: 'Redondo', tipo: 'acetato', ponte: 21, forma: superelipse(23.5, 22, 2.12, (x, y, a, b) => [x * (1 + .035 * y / b), y]), py: 6, esp: [3.9, 3.1, 3.5, 3.3], dob: 9, haste: 2.9, chave: true },
  { id: 'quadrado', nome: 'Quadrado', tipo: 'acetato', ponte: 18, forma: solta([[25.6, 17.6], [26.8, 6], [25, -8], [20.4, -18.2], [9, -21], [-6, -21], [-17.6, -18.4], [-23, -8], [-25, 6], [-23.8, 17], [-13, 19.4], [12, 19.8]].map(([x, y]) => [x, y * .92])), py: 7, esp: [5.6, 3.7, 4.9, 3.6], dob: 5.5, haste: 4.1 },
  { id: 'gatinho', filete: true, nome: 'Gatinho', tipo: 'acetato', ponte: 18, forma: solta([[27, 16.5], [28.3, 9], [25, -3], [17, -13.5], [4, -18], [-10, -16], [-20, -8], [-23.8, 2.5], [-20, 11], [-7, 14.8], [9, 17.2], [21, 19.3]]), py: 5, esp: [4.7, 3.3, 3.7, 3.4], canto: 4.6, dob: 4, haste: 3.3 },
  { id: 'aviador', nome: 'Aviador', tipo: 'metal', ponte: 14, forma: solta([[27.5, 12], [28.3, 1], [24, -13.5], [11.5, -24.6], [-5, -24.2], [-18.5, -13], [-25.2, 2.5], [-27, 13], [-21, 19.8], [-6, 21.4], [10, 21], [21, 18.8]]), py: 8, dupla: true, dob: 9 },
  { id: 'retangular', nome: 'Retangular', tipo: 'acetato', ponte: 18, forma: superelipse(26.5, 15.8, 4, (x, y, a, b) => [x * (1 + .03 * y / b), y]), py: 4.5, esp: [4.2, 3, 4, 3.2], dob: 5, haste: 3.2 },
  { id: 'hexagonal', nome: 'Hexagonal', tipo: 'metal', ponte: 19, forma: hexagono(26, 1), py: 6, dob: 13 },
  { id: 'sobrancelha', nome: 'Meia armação', tipo: 'misto', ponte: 20, forma: solta([[23.5, 13.5], [25.5, 5], [22, -9.500], [12, -18], [-2, -19.5], [-14, -15.5], [-22, -4.5], [-24, 7.5], [-20, 15], [-6, 17.8], [11, 17.6]]), py: 7, dob: 5, haste: 3.5 },
  { id: 'grande', filete: true, nome: 'Grande', tipo: 'acetato', ponte: 17, forma: solta([[28, 17], [30, 6], [27.5, -9], [18.5, -20.8], [0, -23.6], [-16, -19.8], [-24.5, -7], [-26, 8], [-21.5, 18], [-6, 21.8], [13, 21.4]]), py: 8, esp: [4.7, 3.7, 4.500, 3.5], dob: 7, haste: 3.8 },
];
export const CORES = {
  preto: { nome: 'Preto', hex: '#15181b', palco: '#c9d3e6' },
  petroleo: { nome: 'Azul petróleo', hex: '#0d5266', palco: '#a3d0da' },
  vinho: { nome: 'Vinho', hex: '#7d1c33', palco: '#ecbfc8' },
  cristal: { nome: 'Cristal', hex: '#d9e4e6', palco: '#a8c6f7' },
  dourado: { nome: 'Dourado', hex: '#d9b16a', palco: '#ecdcb6' },
  prata: { nome: 'Prata', hex: '#b9c1c6', palco: '#bccbe4' },
};
export const CORES_DO_TIPO = { acetato: ['preto', 'petroleo', 'vinho', 'cristal'], metal: ['dourado', 'prata', 'preto'], misto: ['preto', 'vinho'] };
export const centro = (m) => Math.max(...m.forma.map((p) => -p[0])) + m.ponte / 2; // do meio do nariz ao centro da lente
export const VISTA = { w: 156, h: 66 }; // mm cobertos por cada foto de frente (assets/armacoes)
export const acha = (id) => MODELOS.find((m) => m.id === id);

// Câmera do 3D. A foto parada usa a mesma conta, então uma vira a outra sem salto.
export function camera(w, h) {
  const t = Math.tan(12 * Math.PI / 180), z = Math.max((w < 600 ? 162 : 182) * h / w, 105) / 2 / t + 40, olho = [0, 16, z], alvo = [0, -7, -30];
  const l = Math.hypot(alvo[1] - olho[1], alvo[2] - olho[2]), fy = (alvo[1] - olho[1]) / l, fz = (alvo[2] - olho[2]) / l, ry = -olho[1], rz = 32 - z, fundo = ry * fy + rz * fz, alto = ry * -fz + rz * fy;
  return { olho, alvo, mm: h / 2 / (fundo * t), y: h / 2 - alto * h / 2 / (fundo * t) }; // mm: quantos pixels tem 1 mm na frente dos óculos; y: altura do centro deles
}

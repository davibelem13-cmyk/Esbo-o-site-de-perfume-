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
function hexagono(r, esticado) {
  const p = [];
  for (let i = 0; i < 120; i++) {
    const t = (i / 120) * Math.PI * 2, k = ((t + Math.PI / 6) % (Math.PI / 3)) - Math.PI / 6;
    const h = (r * 0.9) / Math.cos(k), R = 1 / ((1 / h ** 14 + 1 / (r * 0.985) ** 14) ** (1 / 14));
    p.push([Math.cos(t) * R * esticado, Math.sin(t) * R]);
  }
  return p;
}
export const MODELOS = [
  { id: 'redondo', nome: 'Redondo', tipo: 'acetato', ponte: 20, forma: superelipse(23, 22.5, 2), py: 5 },
  { id: 'quadrado', nome: 'Quadrado', tipo: 'acetato', ponte: 18, forma: superelipse(26, 20.5, 3.6, (x, y, a) => [x - 2 * Math.max(0, -y / 20.5) * (x / a), y]), py: 6 },
  { id: 'gatinho', nome: 'Gatinho', tipo: 'acetato', ponte: 17, forma: superelipse(26.5, 19.5, 2.7, (x, y, a, b) => { const f = Math.max(0, x / a) ** 1.6, s = Math.max(0, y / b); return [x + 3.5 * f * s - 2 * Math.max(0, -y / b) * (x / a), y + 11 * f * s + 3.5 * f * (1 - s)]; }), py: 5 },
  { id: 'aviador', nome: 'Aviador', tipo: 'metal', ponte: 15, forma: superelipse(28, 23.5, 2.5, (x, y, a, b) => { const d = Math.max(0, -y / b); return [x * (1 - 0.13 * d) + 3.4 * d, y - 2.5 * Math.max(0, y / b) + 1.5 * (x / a)]; }), py: 9, dupla: true },
  { id: 'retangular', nome: 'Retangular', tipo: 'acetato', ponte: 18, forma: superelipse(26.5, 15.5, 4), py: 4 },
  { id: 'hexagonal', nome: 'Hexagonal', tipo: 'metal', ponte: 19, forma: hexagono(25, 1.03), py: 6 },
  { id: 'sobrancelha', nome: 'Meia armação', tipo: 'misto', ponte: 19, forma: superelipse(25, 20, 2.8, (x, y, a) => [x - 2.4 * Math.max(0, -y / 20) * (x / a), y]), py: 7 },
  { id: 'grande', nome: 'Grande', tipo: 'acetato', ponte: 17, forma: superelipse(29, 24.5, 2.9), py: 7 },
];
export const CORES = {
  preto: { nome: 'Preto', hex: '#15181b', palco: '#c3cfe6' },
  tartaruga: { nome: 'Tartaruga', hex: '#8a4a1c', palco: '#f2b25c' },
  petroleo: { nome: 'Azul petróleo', hex: '#0d5266', palco: '#86c9da' },
  vinho: { nome: 'Vinho', hex: '#7d1c33', palco: '#eda9b8' },
  cristal: { nome: 'Cristal', hex: '#d9e4e6', palco: '#a8c6f7' },
  dourado: { nome: 'Dourado', hex: '#cfa14e', palco: '#f4d272' },
  prata: { nome: 'Prata', hex: '#b9c1c6', palco: '#bccbe4' },
};
export const CORES_DO_TIPO = { acetato: ['preto', 'tartaruga', 'petroleo', 'vinho', 'cristal'], metal: ['dourado', 'prata', 'preto'], misto: ['preto', 'tartaruga'] };
export const centro = (m) => Math.max(...m.forma.map((p) => -p[0])) + m.ponte / 2; // do meio do nariz ao centro da lente
export const VISTA = { w: 156, h: 66 }; // mm cobertos por cada foto de frente (assets/armacoes)
export const acha = (id) => MODELOS.find((m) => m.id === id);

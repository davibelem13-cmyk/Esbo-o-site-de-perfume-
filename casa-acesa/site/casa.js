// A casa: a foto com tudo aceso, escurecida ponto a ponto pela luz de cada circuito.
// foto x (noite + circuitos ligados) / (noite + todos os circuitos)
// Cada circuito tem um brilho de 0 a 1 que o site controla.
export const CIRCUITOS = ['quarto', 'banheiro', 'sala', 'cozinha', 'laje', 'fachada'];
const VS = 'attribute vec2 p;varying vec2 u;void main(){u=p*vec2(.5,-.5)+.5;gl_Position=vec4(p,0.,1.);}';
const FS = `precision highp float;varying vec2 u;uniform sampler2D f,r,l0,l1,l2,l3,l4,l5,n;uniform float b[6];uniform vec3 z;
vec3 q(sampler2D t,vec2 v){vec3 c=texture2D(t,v).rgb;return pow(c,vec3(2.4))*3.;}
void main(){vec2 v=(u-.5)/z.z+z.xy;float a=texture2D(r,v).r;
vec3 N=q(n,v)*.42+.004,a0=q(l0,v),a1=q(l1,v),a2=q(l2,v),a3=q(l3,v),a4=q(l4,v),a5=q(l5,v);
vec3 k=(N+a0*b[0]+a1*b[1]+a2*b[2]+a3*b[3]+a4*b[4]+a5*b[5])/(N+a0+a1+a2+a3+a4+a5);
vec3 c=-log(1.-min(pow(texture2D(f,v).rgb,vec3(2.2)),vec3(.985)))/1.55*k;
vec2 e=smoothstep(vec2(0.),vec2(.04),u)*smoothstep(vec2(0.),vec2(.04),1.-u);float m=mix(1.,e.x*e.y,clamp((z.z-1.)*3.,0.,1.));
gl_FragColor=vec4(pow(clamp(1.-exp(-c*1.55),0.,1.),vec3(1./2.2)),a)*m;gl_FragColor.rgb=min(gl_FragColor.rgb,vec3(gl_FragColor.a));}`;

const carrega = (src) => new Promise((ok, nao) => { const i = new Image(); i.onload = () => (i.decode ? i.decode().then(() => ok(i), () => ok(i)) : ok(i)); i.onerror = nao; i.src = src; });

export async function criaCasa(tela, areas, suave) {
  const gl = tela.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) return null;
  const imgs = await Promise.all(['casa-foto', 'recorte-foto', ...CIRCUITOS.map((c) => 'luz-' + c), 'luz-noite'].map((n) => carrega(`assets/img/${n}.webp`)));
  let U;
  const monta = () => {
    const pr = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(pr, o); }
    gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
    gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'p');
    gl.vertexAttribPointer(gl.getAttribLocation(pr, 'p'), 2, gl.FLOAT, false, 0, 0);
    ['f', 'r', 'l0', 'l1', 'l2', 'l3', 'l4', 'l5', 'n'].forEach((n, i) => {
      gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, imgs[i]);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      gl.uniform1i(gl.getUniformLocation(pr, n), i);
    });
    U = { b: gl.getUniformLocation(pr, 'b'), z: gl.getUniformLocation(pr, 'z') };
  };
  monta();

  const luz = new Float32Array(6), alvo = new Float32Array(6), cam = [.5, .5, 1], camAlvo = [.5, .5, 1];
  let ritmo = 7; // velocidade da câmera
  const falha = new Float64Array(6); // até quando a luz oscila antes de apagar
  let rodando = false, ultimo = 0;
  const desenha = () => { gl.viewport(0, 0, tela.width, tela.height); gl.uniform1fv(U.b, luz); gl.uniform3fv(U.z, cam); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  const quadro = (t) => {
    const d = Math.min(.05, (t - ultimo) / 1000 || .016); ultimo = t; let mexe = false;
    for (let i = 0; i < 6; i++) {
      let a = alvo[i];
      if (falha[i] > t) { a = .35 + .35 * Math.sin((falha[i] - t) / 70); mexe = true; }
      const k = suave ? 1 : 1 - Math.exp(-d * 11); luz[i] += (a - luz[i]) * k;
      if (Math.abs(a - luz[i]) > .003) mexe = true; else if (falha[i] <= t) luz[i] = a;
    }
    for (let i = 0; i < 3; i++) { cam[i] += (camAlvo[i] - cam[i]) * (suave ? 1 : 1 - Math.exp(-d * ritmo)); if (Math.abs(camAlvo[i] - cam[i]) > .0004) mexe = true; else cam[i] = camAlvo[i]; }
    desenha();
    if (mexe) requestAnimationFrame(quadro); else rodando = false;
  };
  const acorda = () => { if (!rodando) { rodando = true; ultimo = performance.now(); requestAnimationFrame(quadro); } };
  const mede = () => { const l = Math.round(tela.clientWidth * Math.min(2, devicePixelRatio || 1)); if (l && tela.width !== l) { tela.width = tela.height = l; acorda(); } };
  new ResizeObserver(mede).observe(tela); mede();
  tela.addEventListener('webglcontextlost', (e) => e.preventDefault());
  tela.addEventListener('webglcontextrestored', () => { monta(); acorda(); });

  const dentro = (pt, pol) => { let r = false; for (let i = 0, j = pol.length - 1; i < pol.length; j = i++) { const [a, b] = pol[i], [c, d] = pol[j]; if ((b > pt[1]) !== (d > pt[1]) && pt[0] < ((c - a) * (pt[1] - b)) / (d - b) + a) r = !r; } return r; };
  return {
    // coloca a câmera num ponto sem passar pelo caminho
    corta(x, y, z) { cam[0] = camAlvo[0] = x; cam[1] = camAlvo[1] = y; cam[2] = camAlvo[2] = z; acorda(); },
    ritmo(v) { ritmo = v; },
    brilho(c, v) { const i = CIRCUITOS.indexOf(c); alvo[i] = v; falha[i] = 0; acorda(); },
    falha(c, v) { const i = CIRCUITOS.indexOf(c); alvo[i] = v; if (!suave) falha[i] = performance.now() + 900; acorda(); },
    olha(c) {
      if (!c) { camAlvo[0] = camAlvo[1] = .5; camAlvo[2] = 1; } else {
        const p = areas[c], xs = p.map((v) => v[0]), ys = p.map((v) => v[1]), w = Math.max(...xs) - Math.min(...xs), h = Math.max(...ys) - Math.min(...ys);
        const z = Math.max(1.15, Math.min(2.1, .86 / Math.max(w, h))), m = .5 / z;
        camAlvo[2] = z; camAlvo[0] = Math.min(1 - m, Math.max(m, (Math.max(...xs) + Math.min(...xs)) / 2)); camAlvo[1] = Math.min(1 - m, Math.max(m, (Math.max(...ys) + Math.min(...ys)) / 2));
      } acorda();
    },
    qual(x, y) { const p = [(x - .5) / cam[2] + cam[0], (y - .5) / cam[2] + cam[1]]; return CIRCUITOS.find((c) => dentro(p, areas[c])) || null; },
    onde(c) { const p = areas[c], x = p.reduce((s, v) => s + v[0], 0) / 4, y = Math.min(...p.map((v) => v[1])); return [(x - cam[0]) * cam[2] + .5, (y - cam[1]) * cam[2] + .5]; },
  };
}

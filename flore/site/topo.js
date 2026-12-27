// O site abre sempre na abertura. Carrega no <head>, sem defer, para agir antes de o navegador rolar a página.
// 1) Não volta para onde a cliente parou da última vez. 2) Ignora #parte no link de entrada.
// O menu continua levando a cada parte, porque isto só roda quando a página abre.
(() => {
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  if (!location.hash) return;
  history.replaceState(null, '', location.pathname + location.search);
  let mexeu = false;
  for (const e of ['wheel', 'touchstart', 'keydown', 'pointerdown']) addEventListener(e, () => { mexeu = true; }, { once: true, passive: true });
  const sobe = () => { if (!mexeu && !location.hash) scrollTo({ top: 0, behavior: 'instant' }); };
  addEventListener('DOMContentLoaded', sobe); addEventListener('load', sobe);
})();

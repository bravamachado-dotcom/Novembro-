import { UNIDADES, FASE } from '../dados/unidades.js';

// Render oficial da Embraed com as janelas da fase atual marcadas por cima.
// Coordenadas em pixels da imagem (874 × 1839). Vista do mar (leste): à esquerda
// fica o lado sul (final 02) e à direita o lado norte (final 01).
// A faixa Tipo 2 da imagem vai de y = 1338 a y = 1552 e é dividida em 13 andares iguais.
const IMG = { src: 'armani/torre-tipologias.jpg', w: 874, h: 1839 };
const FAIXA = { topo: 1338, base: 1552, esq: 292, dir: 491, meio: 391 };
// Zoom na faixa à venda, ajustado ao formato da tela (deitada ou em pé).
function caixaFase(W, H) {
  const deitada = W > H;
  let w = deitada ? 560 : 380, h = deitada ? 470 : 340;
  const cx = deitada ? 480 : 420, cy = 1445;
  if (W / H > w / h) w = h * W / H; else h = w * H / W;
  return `${cx - w / 2} ${cy - h / 2} ${w} ${h}`;
}

function areaDe(u) {
  const n = FASE.ate - FASE.de + 1;
  const h = (FAIXA.base - FAIXA.topo) / n;
  const y = FAIXA.topo + (FASE.ate - u.andar) * h;
  const x = u.final === 2 ? FAIXA.esq : FAIXA.meio;
  const w = u.final === 2 ? FAIXA.meio - FAIXA.esq : FAIXA.dir - FAIXA.meio;
  return { x: x + 1, y: y + 0.8, w: w - 2, h: h - 1.6 };
}

export function criarFoto({ statusDe, visivel, abrirFicha, selecionada }) {
  const el = document.querySelector('#foto');
  const svg = el.querySelector('svg');
  let vista = 'fase';

  function render() {
    svg.setAttribute('viewBox', vista === 'fase' ? caixaFase(el.clientWidth || 1, el.clientHeight || 1) : `0 0 ${IMG.w} ${IMG.h}`);
    const sel = selecionada();
    const marcas = UNIDADES.map((u) => {
      const a = areaDe(u), st = statusDe(u.id);
      return `<rect class="marca ${st} ${visivel(u) ? '' : 'apagada'} ${sel === u.id ? 'sel' : ''}" data-id="${u.id}" x="${a.x}" y="${a.y}" width="${a.w}" height="${a.h}" rx="1"><title>Unidade ${u.numero} · 317 m²</title></rect>`;
    }).join('');
    const andares = [...new Set(UNIDADES.map((u) => u.andar))].map((n) => {
      const a = areaDe(UNIDADES.find((u) => u.andar === n));
      return `<text class="rot" x="${FAIXA.esq - 6}" y="${a.y + a.h / 2 + 3}" text-anchor="end">${n}º</text>`;
    }).join('');
    svg.innerHTML = `<image href="${import.meta.env.BASE_URL}${IMG.src}" width="${IMG.w}" height="${IMG.h}"/>${marcas}${vista === 'fase' ? andares : ''}`;
    el.querySelectorAll('[data-vista]').forEach((b) => b.classList.toggle('ativo', b.dataset.vista === vista));
  }

  new ResizeObserver(() => { if (!el.hidden) render(); }).observe(el);
  svg.addEventListener('click', (e) => { const r = e.target.closest('.marca'); if (r) abrirFicha(r.dataset.id, false); });
  el.addEventListener('click', (e) => { const b = e.target.closest('[data-vista]'); if (b) { vista = b.dataset.vista; render(); } });

  return {
    render,
    abrir() { el.hidden = false; render(); },
    fechar() { el.hidden = true; },
    aberto: () => !el.hidden,
  };
}

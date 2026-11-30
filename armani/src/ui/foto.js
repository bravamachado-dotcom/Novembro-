import { UNIDADES, FASE } from '../dados/unidades.js';

// Renders oficiais da Embraed com as janelas da fase atual marcadas por cima.
// Coordenadas em pixels de cada imagem. Todas mostram a torre vista do mar (leste):
// à esquerda fica o lado sul (final 02) e à direita o lado norte (final 01).
// "faixa" é o retângulo do Tipo 2 (10º ao 22º) na imagem, dividido em 13 andares iguais:
// topo = laje do 23º (logo abaixo do duplex), base = jardim no topo das Beach Houses.
const FOTOS = [
  { id: 'mar', nome: 'Frente mar', src: 'armani/render-mar.jpg', w: 495, h: 619, faixa: { topo: 427.5, base: 493.5, esq: 214, dir: 280 } },
  { id: 'aereo', nome: 'Aérea', src: 'armani/render-aereo.jpg', w: 335, h: 597, faixa: { topo: 325, base: 374, esq: 161, dir: 219 } },
  { id: 'tipologias', nome: 'Tipologias', src: 'armani/torre-tipologias.jpg', w: 874, h: 1839, faixa: { topo: 1338, base: 1552, esq: 292, dir: 491 } },
];

// Zoom na faixa à venda, ajustado ao formato da tela (deitada ou em pé).
function caixaFase(f, W, H) {
  const { topo, base, esq, dir } = f.faixa, lb = dir - esq, hb = base - topo;
  const deitada = W > H;
  let h = hb * (deitada ? 2.2 : 1.6), w = deitada ? h * 1.2 : lb * 1.9;
  if (W / H > w / h) w = h * W / H; else h = w * H / W;
  const k = Math.max(1, H / h / 3.2); // não amplia a foto mais que 3,2× (fica borrada)
  w *= k; h *= k;
  const cx = (esq + dir) / 2 + (deitada ? lb * 0.45 : lb * 0.15), cy = (topo + base) / 2 - (deitada ? 0 : hb * 0.25);
  return `${cx - w / 2} ${cy - h / 2} ${w} ${h}`;
}

function areaDe(f, u) {
  const { topo, base, esq, dir } = f.faixa, meio = (esq + dir) / 2;
  const h = (base - topo) / (FASE.ate - FASE.de + 1);
  const y = topo + (FASE.ate - u.andar) * h;
  const x = u.final === 2 ? esq : meio, w = (dir - esq) / 2;
  const fol = Math.max(0.3, h * 0.06);
  return { x: x + fol, y: y + fol, w: w - fol * 2, h: h - fol * 2 };
}

export function criarFoto({ statusDe, visivel, abrirFicha, selecionada }) {
  const el = document.querySelector('#foto');
  const svg = el.querySelector('svg');
  let vista = 'fase', foto = FOTOS[0];

  el.querySelector('.fotos').innerHTML = FOTOS.map((f) => `<button data-foto="${f.id}">${f.nome}</button>`).join('');

  function render() {
    svg.setAttribute('viewBox', vista === 'fase' ? caixaFase(foto, el.clientWidth || 1, el.clientHeight || 1) : `0 0 ${foto.w} ${foto.h}`);
    const sel = selecionada();
    const marcas = UNIDADES.map((u) => {
      const a = areaDe(foto, u), st = statusDe(u.id);
      return `<rect class="marca ${st} ${visivel(u) ? '' : 'apagada'} ${sel === u.id ? 'sel' : ''}" data-id="${u.id}" x="${a.x}" y="${a.y}" width="${a.w}" height="${a.h}"><title>Unidade ${u.numero} · 317 m²</title></rect>`;
    }).join('');
    const hAndar = (foto.faixa.base - foto.faixa.topo) / (FASE.ate - FASE.de + 1);
    const andares = [...new Set(UNIDADES.map((u) => u.andar))].map((n) => {
      const a = areaDe(foto, UNIDADES.find((u) => u.andar === n));
      return `<text class="rot" x="${foto.faixa.esq - hAndar * 0.4}" y="${a.y + a.h / 2}" dominant-baseline="central" text-anchor="end" style="font-size:${hAndar * 0.75}px;stroke-width:${hAndar * 0.18}px">${n}º</text>`;
    }).join('');
    svg.innerHTML = `<image href="${import.meta.env.BASE_URL}${foto.src}" width="${foto.w}" height="${foto.h}"/>${marcas}${vista === 'fase' ? andares : ''}`;
    el.querySelectorAll('[data-vista]').forEach((b) => b.classList.toggle('ativo', b.dataset.vista === vista));
    el.querySelectorAll('[data-foto]').forEach((b) => b.classList.toggle('ativo', b.dataset.foto === foto.id));
  }

  new ResizeObserver(() => { if (!el.hidden) render(); }).observe(el);
  svg.addEventListener('click', (e) => { const r = e.target.closest('.marca'); if (r) abrirFicha(r.dataset.id, false); });
  el.addEventListener('click', (e) => {
    const v = e.target.closest('[data-vista]'), f = e.target.closest('[data-foto]');
    if (v) vista = v.dataset.vista;
    if (f) foto = FOTOS.find((x) => x.id === f.dataset.foto);
    if (v || f) render();
  });

  return {
    render,
    abrir() { el.hidden = false; render(); },
    fechar() { el.hidden = true; },
    aberto: () => !el.hidden,
  };
}

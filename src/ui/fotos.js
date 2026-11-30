import { FOTOS, MARCACOES } from '../dados/marcacoes.js';
import { porId, nomeTorre, UNIDADES } from '../dados/unidades.js';

// Modo foto: renderizações oficiais com as unidades clicáveis por cima.
const CHAVE = 'espelho:marcacoes:v1';
const NS = 'http://www.w3.org/2000/svg';
const BASE = import.meta.env.BASE_URL + 'renders/';

function carregarMarcacoes() {
  let extra = {};
  try { extra = JSON.parse(localStorage.getItem(CHAVE) || '{}'); } catch {}
  const m = structuredClone(MARCACOES);
  for (const [foto, us] of Object.entries(extra)) m[foto] = { ...(m[foto] || {}), ...us };
  for (const [foto, us] of Object.entries(m)) for (const [id, p] of Object.entries(us)) if (!p) delete m[foto][id];
  return m;
}

export function criarFotos({ statusDe, visivel, abrirFicha, usuario, selecionada }) {
  const raiz = document.querySelector('#fotos');
  const palco = raiz.querySelector('.f-palco');
  const img = raiz.querySelector('img');
  const svg = raiz.querySelector('svg');
  const abas = raiz.querySelector('.f-abas');
  const legenda = raiz.querySelector('.f-legenda');
  const editor = raiz.querySelector('.f-editor');
  let marcas = carregarMarcacoes();
  let atual = FOTOS[0].id;
  let edicao = null; // { id, pontos: [] }

  abas.innerHTML = FOTOS.map((f) => `<button data-foto="${f.id}"><img src="${BASE}${f.arquivo}" alt="" loading="lazy"><span>${f.titulo}</span></button>`).join('');

  // Mantém a imagem inteira visível e o SVG exatamente por cima dela.
  function encaixar() {
    if (!img.naturalWidth) return;
    const r = palco.getBoundingClientRect();
    const k = Math.min(r.width / img.naturalWidth, r.height / img.naturalHeight);
    const w = img.naturalWidth * k, h = img.naturalHeight * k;
    for (const el of [img, svg]) Object.assign(el.style, { width: w + 'px', height: h + 'px', left: (r.width - w) / 2 + 'px', top: (r.height - h) / 2 + 'px' });
  }
  new ResizeObserver(encaixar).observe(palco);
  img.addEventListener('load', encaixar);

  function mostrar(id) {
    atual = id;
    const f = FOTOS.find((x) => x.id === id);
    img.src = BASE + f.arquivo; img.alt = f.titulo;
    abas.querySelectorAll('button').forEach((b) => b.classList.toggle('ativo', b.dataset.foto === id));
    render();
  }

  function render() {
    const f = FOTOS.find((x) => x.id === atual);
    const us = marcas[atual] || {};
    const n = Object.keys(us).length;
    legenda.textContent = `${f.legenda} ${n ? `${n} ${n === 1 ? 'unidade clicável' : 'unidades clicáveis'} nesta imagem.` : 'Nenhuma unidade marcada nesta imagem.'}`;
    svg.replaceChildren();
    for (const [id, pts] of Object.entries(us)) {
      const u = porId[id]; if (!u) continue;
      const p = document.createElementNS(NS, 'polygon');
      p.setAttribute('points', pts.map(([x, y]) => `${x},${y}`).join(' '));
      p.setAttribute('class', `marca ${statusDe(id)} ${visivel(u) ? '' : 'apagada'} ${selecionada() === id ? 'sel' : ''}`);
      p.dataset.id = id;
      const t = document.createElementNS(NS, 'title');
      t.textContent = `${nomeTorre(u.torre)} · ${u.numero} · ${u.suites} suítes · ${u.areaApto.toLocaleString('pt-BR')} m²`;
      p.append(t); svg.append(p);
    }
    if (edicao?.pontos.length) {
      const l = document.createElementNS(NS, 'polyline');
      l.setAttribute('points', edicao.pontos.map(([x, y]) => `${x},${y}`).join(' '));
      l.setAttribute('class', 'rascunho'); svg.append(l);
    }
    renderEditor();
  }

  function renderEditor() {
    const u = usuario();
    if (!u || u.papel !== 'gerente') { editor.innerHTML = ''; edicao = null; raiz.classList.remove('editando'); return; }
    const us = marcas[atual] || {};
    if (!edicao) {
      editor.innerHTML = `<button data-ed="iniciar">Marcar unidades</button>`;
      raiz.classList.remove('editando'); return;
    }
    raiz.classList.add('editando');
    editor.innerHTML = `
      <select id="ed-un" aria-label="Unidade a marcar">${UNIDADES.map((x) => `<option value="${x.id}" ${x.id === edicao.id ? 'selected' : ''}>${nomeTorre(x.torre)} · ${x.numero}${us[x.id] ? ' ✓' : ''}</option>`).join('')}</select>
      <span>${edicao.pontos.length ? `${edicao.pontos.length} pontos` : 'Clique nos cantos da janela na imagem'}</span>
      <button data-ed="salvar" ${edicao.pontos.length >= 3 ? '' : 'disabled'}>Salvar área</button>
      <button data-ed="desfazer" ${edicao.pontos.length ? '' : 'disabled'}>Desfazer ponto</button>
      <button data-ed="apagar" ${us[edicao.id] ? '' : 'disabled'}>Apagar área</button>
      <button data-ed="exportar">Exportar</button>
      <button data-ed="sair">Concluir</button>`;
  }

  function salvarLocal() {
    try {
      const tudo = JSON.parse(localStorage.getItem(CHAVE) || '{}');
      tudo[atual] = { ...(tudo[atual] || {}), ...{ [edicao.id]: marcas[atual]?.[edicao.id] || null } };
      localStorage.setItem(CHAVE, JSON.stringify(tudo));
    } catch {}
  }

  editor.addEventListener('change', (e) => { if (e.target.id === 'ed-un') { edicao = { id: e.target.value, pontos: [] }; render(); } });
  editor.addEventListener('click', (e) => {
    const a = e.target.closest('[data-ed]')?.dataset.ed; if (!a) return;
    if (a === 'iniciar') edicao = { id: Object.keys(marcas[atual] || {})[0] || UNIDADES[0].id, pontos: [] };
    if (a === 'sair') edicao = null;
    if (a === 'desfazer') edicao.pontos.pop();
    if (a === 'salvar') { (marcas[atual] ||= {})[edicao.id] = edicao.pontos.map(([x, y]) => [+x.toFixed(4), +y.toFixed(4)]); salvarLocal(); edicao.pontos = []; }
    if (a === 'apagar') { delete marcas[atual][edicao.id]; salvarLocal(); }
    if (a === 'exportar') { exportar(); return; }
    render();
  });

  function exportar() {
    const dlg = document.querySelector('#dlg');
    dlg.innerHTML = `<h2>Marcações</h2><form method="dialog"><p class="aviso">Envie este texto para atualizar o arquivo src/dados/marcacoes.js e as áreas ficarem iguais em todos os aparelhos.</p>
      <textarea readonly rows="10" style="width:100%;font:12px monospace">${JSON.stringify(marcas).replace(/</g, '&lt;')}</textarea>
      <div class="lin"><button class="btn prim">Fechar</button></div></form>`;
    dlg.showModal();
    dlg.querySelector('textarea').select();
  }

  svg.addEventListener('click', (e) => {
    if (edicao) {
      const r = svg.getBoundingClientRect();
      edicao.pontos.push([(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]);
      render(); return;
    }
    const id = e.target.closest('polygon')?.dataset.id;
    if (id) abrirFicha(id);
  });
  abas.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) mostrar(b.dataset.foto); });

  // Primeira foto que tem unidades marcadas daquela torre (ou null).
  function fotoDaTorre(t) {
    return FOTOS.find((f) => Object.keys(marcas[f.id] || {}).some((id) => porId[id]?.torre === t))?.id || null;
  }

  return {
    mostrar, fotoDaTorre,
    abrir() { raiz.hidden = false; mostrar(atual); requestAnimationFrame(encaixar); },
    fechar() { raiz.hidden = true; edicao = null; },
    render,
    aberto: () => !raiz.hidden,
  };
}

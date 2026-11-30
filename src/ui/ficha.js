import { PLANOS, ATE_CHAVES, brl, m2, nomeTorre, tipologia, vista } from '../dados/unidades.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const NOME_STATUS = { disponivel: 'Disponível', reservado: 'Reservado', vendido: 'Vendido' };
const cap = (s) => s[0].toUpperCase() + s.slice(1);

// Planta ilustrativa: usada até a planta oficial estar em public/plantas/<torre>-<unidade>.jpg
function plantaSvg(u) {
  const n = u.suites, W = 320, H = 200;
  const salaW = n >= 3 ? 150 : 130;
  const suites = Array.from({ length: n }, (_, i) => {
    const w = (W - salaW - 20) / Math.min(n, 2), h = n > 2 ? (H - 54) / Math.ceil(n / 2) : H - 54;
    const x = salaW + 10 + (i % 2) * w, y = 10 + Math.floor(i / 2) * h;
    return `<rect x="${x}" y="${y}" width="${w - 4}" height="${h - 4}" fill="#fff" stroke="#8a8175"/><text x="${x + 8}" y="${y + 18}" font-size="12" fill="#4a4640">Suíte ${i + 1}</text>`;
  }).join('');
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Planta ilustrativa">
    <rect x="0" y="${H - 40}" width="${W}" height="40" fill="#dfe7d6"/><text x="10" y="${H - 15}" font-size="12" fill="#4a5a3a">Terraço · fachada ${esc(u.fachada.toLowerCase())}</text>
    <rect x="6" y="10" width="${salaW}" height="${H - 54}" fill="#fff" stroke="#8a8175"/>
    <text x="16" y="30" font-size="12" fill="#4a4640">Living e jantar</text>
    <rect x="16" y="${H - 96}" width="${salaW - 20}" height="34" fill="#f1ebe1" stroke="#c9bfae"/><text x="24" y="${H - 74}" font-size="11" fill="#6d6a64">Cozinha integrada</text>
    ${suites}
  </svg>`;
}

export function htmlFicha(u, reg, status, usuario, modoRepo) {
  const p = PLANOS[u.plano];
  const tit = `${nomeTorre(u.torre)} · ${u.numero}`;
  const andarTxt = u.cobertura ? `${u.andar}º · Cobertura` : u.duplex ? `${u.andar}º e mezanino` : `${u.andar}º pavimento`;
  const podeVer = status !== 'vendido' && u.valor;
  const reservaInfo = status === 'reservado' && reg?.corretor_nome
    ? `<p class="aviso">Reservada por <b>${esc(reg.corretor_nome)}</b>${reg.cliente ? ` para ${esc(reg.cliente)}` : ''}${reg.expira_em ? ` até ${new Date(reg.expira_em).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}` : ''}.</p>` : '';

  let acoes = '';
  if (!usuario) acoes = `<button class="btn sec" data-acao="entrar">Entrar como corretor para reservar</button>`;
  else if (status === 'disponivel') acoes = `<button class="btn res" data-acao="reservar">Reservar unidade</button>`;
  else if (status === 'reservado') {
    const dono = usuario.papel === 'gerente' || reg?.corretor_nome === usuario.nome;
    acoes = `<button class="btn ven" data-acao="vender" ${usuario.papel === 'gerente' ? '' : 'disabled title="Só o gerente confirma a venda"'}>Confirmar venda</button>
      <button class="btn sec" data-acao="cancelar" ${dono ? '' : 'disabled'}>Cancelar reserva</button>
      ${usuario.papel !== 'gerente' ? '<p class="aviso">A venda é confirmada pelo gerente.</p>' : ''}`;
  }

  return `
  <div class="f-top"><span class="chip ${status}">${NOME_STATUS[status]}</span><button data-acao="fechar" aria-label="Fechar ficha">Fechar ✕</button></div>
  <h2 class="f-tit">${tit}</h2>
  <p class="f-sub">${esc(tipologia(u))} · ${andarTxt}</p>
  ${podeVer ? `<p class="f-sub" style="margin:0">Valor de tabela</p><p class="valor">${brl(u.valor)}</p>` : status === 'vendido' ? '<p class="aviso">Unidade vendida.</p>' : ''}
  <dl class="dados">
    <div><dt>Torre</dt><dd>${nomeTorre(u.torre)}</dd></div>
    <div><dt>Andar</dt><dd>${andarTxt}</dd></div>
    <div><dt>Área privativa</dt><dd>${m2(u.areaApto)}</dd></div>
    <div><dt>Área total</dt><dd>${m2(u.areaTotal)}</dd></div>
    <div><dt>Quartos</dt><dd>${u.quartos} (todos suítes)</dd></div>
    <div><dt>Suítes</dt><dd>${u.suites}</dd></div>
    <div><dt>Vagas</dt><dd>${u.vagas}</dd></div>
    <div><dt>Fachada</dt><dd>${esc(u.fachada)}</dd></div>
    <div><dt>Hobby box</dt><dd>${u.hobbyBox ? 'Sim' : 'Não'}</dd></div>
    <div><dt>Área total com vagas</dt><dd>${u.areaTotalComVagas ? m2(u.areaTotalComVagas) : '—'}</dd></div>
    <div class="larga"><dt>Vista</dt><dd>${esc(vista(u))}</dd></div>
  </dl>
  ${reservaInfo}
  <div class="acoes">
    <button class="btn prim" data-acao="dentro">Ver o apartamento por dentro</button>
    ${acoes}
  </div>

  <section class="f-sec"><h3>Sol nesta unidade</h3><div id="f-sol"><p>Calculando…</p></div></section>

  <section class="f-sec"><h3>Planta</h3>
    ${[u.planta, u.superior ? u.planta + '-sup' : null].filter(Boolean).map((arq, i) => `
    <a class="planta" href="${import.meta.env.BASE_URL}plantas/${arq}.jpg" target="_blank" rel="noopener" title="Abrir a planta em tamanho grande">
      <img alt="Planta ${u.superior ? (i ? 'do pavimento superior' : 'do pavimento inferior') : ''} da unidade ${esc(tit)}" src="${import.meta.env.BASE_URL}plantas/${arq}.jpg" data-fallback loading="lazy">
    </a>${u.superior ? `<p class="nota">${i ? 'Pavimento superior (mezanino)' : 'Pavimento inferior'}</p>` : ''}`).join('')}
    <p class="nota" id="nota-planta">${u.referencia ? `Esta unidade não tem página própria no caderno de plantas. Mostramos a planta da ${u.planta.replace('-', ' · ').replace(/^1/, 'Torre I').replace(/^2/, 'Torre II')}, da mesma prumada (pode ser espelhada).` : 'Caderno de plantas oficial. Toque para ampliar.'}</p>
  </section>

  ${podeVer ? `<section class="f-sec sim"><h3>Simulador de parcelas</h3>
    <p>Até a entrega das chaves o cliente paga <b>${ATE_CHAVES}% (${brl(u.valor * ATE_CHAVES / 100)})</b>. Distribua esse valor entre entrada, mensais e intermediárias. Os outros ${100 - ATE_CHAVES}% ficam para as chaves ou o financiamento.</p>
    <label>Entrada <output id="o-ent"></output><input id="s-ent" type="range" min="5" max="${ATE_CHAVES}" step="1" value="${p.entrada}"></label>
    <label>Mensais (total) <output id="o-men"></output><input id="s-men" type="range" min="0" max="${ATE_CHAVES - p.entrada}" step="1" value="${p.mensais}"></label>
    <p class="nota" id="o-per"></p>
    <div class="linha2">
      <label>Nº de mensais<input id="n-men" type="number" min="1" max="120" value="${p.nMensais}"></label>
      <label>Intermediárias
        <select id="tipo-per"><option value="semestrais" ${p.periodo === 'semestrais' ? 'selected' : ''}>Semestrais</option><option value="anuais">Anuais</option></select>
      </label>
    </div>
    <label>Nº de intermediárias<input id="n-per" type="number" min="0" max="20" value="${p.nPeriodicas}"></label>
    <table class="parcelas"><tbody id="tab-parc"></tbody></table>
    <p class="nota">Simulação sem correção monetária sobre o valor de tabela. As condições finais são as do contrato.</p>
    <button class="btn sec" data-acao="restaurar" style="width:100%;margin-top:8px">Voltar ao fluxo padrão (15% · 20% · 15% · 50%)</button>
  </section>` : ''}
  `;
}

export function ligarFicha(el, u) {
  const img = el.querySelector('img[data-fallback]');
  img?.addEventListener('error', () => {
    img.parentElement.outerHTML = `<div class="planta">${plantaSvg(u)}</div>`;
    el.querySelector('#nota-planta').textContent = 'Planta ilustrativa com o número de suítes da unidade. Coloque a planta oficial em public/plantas/' + u.id + '.jpg.';
  }, { once: true });

  const s = (id) => el.querySelector('#' + id);
  if (!s('s-ent')) return;
  // A soma até as chaves é fixa (ATE_CHAVES). Ao mudar a entrada, o restante é
  // redistribuído entre mensais e intermediárias mantendo a proporção entre elas.
  let proporcao = PLANOS[u.plano].mensais / (PLANOS[u.plano].mensais + PLANOS[u.plano].periodicas);
  const calc = (origem) => {
    const ent = +s('s-ent').value;
    const resto = ATE_CHAVES - ent;
    const sm = s('s-men');
    sm.max = resto;
    if (origem === 's-ent') sm.value = Math.round(resto * proporcao);
    const men = Math.min(+sm.value, resto);
    if (origem === 's-men' && resto > 0) proporcao = men / resto;
    const per = resto - men;
    const chaves = 100 - ATE_CHAVES;
    const nm = Math.max(1, +s('n-men').value || 1), np = Math.max(1, +s('n-per').value || 1);
    const tipo = s('tipo-per').value;
    const V = u.valor;
    s('o-ent').textContent = `${ent}% · ${brl(V * ent / 100)}`;
    s('o-men').textContent = `${men}% · ${brl(V * men / 100)}`;
    s('o-per').textContent = `Intermediárias: ${per}% (${brl(V * per / 100)}), o que falta para completar ${ATE_CHAVES}% até as chaves.`;
    const linhas = [
      ['Entrada', V * ent / 100],
      men ? [`${nm}× mensais`, V * men / 100 / nm] : null,
      per ? [`${np}× ${tipo}`, V * per / 100 / np] : null,
    ].filter(Boolean);
    s('tab-parc').innerHTML = linhas.map(([a, b]) => `<tr><td>${a}</td><td>${brl(b)}</td></tr>`).join('') +
      `<tr class="total"><td>Até as chaves (${ATE_CHAVES}%)</td><td>${brl(V * ATE_CHAVES / 100)}</td></tr>` +
      `<tr><td>Chaves ou financiamento (${chaves}%)</td><td>${brl(V * chaves / 100)}</td></tr>` +
      `<tr class="total"><td>Total</td><td>${brl(V)}</td></tr>`;
  };
  ['s-ent', 's-men', 'n-men', 'n-per', 'tipo-per'].forEach((id) => s(id).addEventListener('input', () => calc(id)));
  el.querySelector('[data-acao=restaurar]').addEventListener('click', () => {
    const p = PLANOS[u.plano];
    proporcao = p.mensais / (p.mensais + p.periodicas);
    s('s-ent').value = p.entrada; s('s-men').max = ATE_CHAVES - p.entrada; s('s-men').value = p.mensais;
    s('n-men').value = p.nMensais; s('n-per').value = p.nPeriodicas; s('tipo-per').value = p.periodo;
    calc();
  });
  calc();
}

export function htmlSol(r, horas, fachadaSol) {
  return `<p><span class="selo-sol ${r.sol ? '' : 'nao'}">${r.sol ? '☀ Sol agora' : 'Sem sol direto agora'}</span>
    ${r.sol ? ` na fachada ${fachadaSol}` : ''}</p>
    <p>No dia 21 do mês escolhido: <b>${horas.horas.toLocaleString('pt-BR')} h de sol direto</b>${horas.faixas.length ? ` (${horas.faixas.join(', ')})` : ''}.</p>
    <p class="nota">Calculado com a posição real do sol em Santo Antônio de Lisboa e a sombra das duas torres e do morro.</p>`;
}

export { esc, cap };

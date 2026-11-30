import { CONFIG } from '../config.js';
import { brl, mi, m2 } from '../dados/unidades.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const NOME_STATUS = { disponivel: 'Disponível', reservado: 'Reservado', vendido: 'Vendido' };
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const confirmar = (v) => v == null ? '<span class="pend">A confirmar</span>' : v;

// Planta ilustrativa, usada até a planta oficial estar em public/assets/armani/plantas/tipo2-0<final>.jpg
function plantaSvg(u) {
  const W = 320, H = 210, mar = u.final === 1 ? 'Mar · Praia Central' : 'Mar · Barra Sul';
  const quartos = ['Área íntima', 'Área íntima', 'Área íntima', 'Serviço'];
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Planta ilustrativa">
    <rect x="${W - 44}" y="0" width="44" height="${H}" fill="#2a3a4a"/><text x="${W - 22}" y="${H / 2}" font-size="11" fill="#cfe1ea" text-anchor="middle" transform="rotate(90 ${W - 22} ${H / 2})">${mar}</text>
    <rect x="${W - 70}" y="8" width="22" height="${H - 16}" fill="#e6dccb" stroke="#b8955a"/>
    <rect x="150" y="8" width="${W - 224}" height="${H - 16}" fill="#fff" stroke="#8a8175"/><text x="160" y="28" font-size="12" fill="#4a4640">Living e varanda</text>
    ${quartos.map((q, i) => `<rect x="8" y="${8 + i * 49}" width="136" height="45" fill="#fff" stroke="#8a8175"/><text x="16" y="${30 + i * 49}" font-size="11" fill="#4a4640">${q}</text>`).join('')}
  </svg>`;
}

export function htmlFicha(u, reg, status, usuario) {
  const tit = `Unidade ${u.numero}`;
  const ver = status !== 'vendido';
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

  const prox = new Date(); prox.setDate(1); prox.setMonth(prox.getMonth() + 1);
  const mesIni = `${prox.getFullYear()}-${String(prox.getMonth() + 1).padStart(2, '0')}`;

  return `
  <div class="f-top"><span class="chip ${status}">${NOME_STATUS[status]}</span><button data-acao="fechar" aria-label="Fechar ficha">Fechar ✕</button></div>
  <h2 class="f-tit">${tit}</h2>
  <p class="f-sub">${u.tipologia} · ${u.andar}º andar · final 0${u.final}</p>
  ${ver ? `<p class="f-sub" style="margin:0">Valor de tabela · sócio-fundador</p><p class="valor">${brl(u.valor)}</p><p class="f-sub">${brl(CONFIG.precoM2)}/m²</p>` : '<p class="aviso">Unidade vendida.</p>'}
  <dl class="dados">
    <div><dt>Torre</dt><dd>Torre única</dd></div>
    <div><dt>Andar</dt><dd>${u.andar}º pavimento</dd></div>
    <div><dt>Área privativa</dt><dd>${m2(u.area)}</dd></div>
    <div><dt>Quartos</dt><dd>${confirmar(u.quartos)}</dd></div>
    <div><dt>Suítes</dt><dd>${confirmar(u.suites)}</dd></div>
    <div><dt>Vagas</dt><dd>${confirmar(u.vagas)}</dd></div>
    <div><dt>Fachada</dt><dd>${esc(u.fachada)}</dd></div>
    <div><dt>Altura aprox.</dt><dd>${Math.round(u.alturaVista)} m</dd></div>
    <div class="larga"><dt>Vista</dt><dd>${esc(u.vista)}</dd></div>
  </dl>
  ${reservaInfo}
  <div class="acoes">
    <button class="btn prim" data-acao="dentro">Ver o apartamento por dentro</button>
    ${acoes}
  </div>

  ${ver ? `<section class="f-sec sim"><h3>Simulador · 100% em ${CONFIG.parcelas}× direto com a construtora</h3>
    <p>Condição de sócio-fundador: o valor total em ${CONFIG.parcelas} parcelas mensais iguais, sem banco.</p>
    <label>Primeira parcela<input id="s-ini" type="month" value="${mesIni}"></label>
    <table class="parcelas"><tbody id="tab-parc"></tbody></table>
    <div class="proj">
      <p class="f-sub" style="margin:0">Tabela prevista no lançamento (${CONFIG.lancamento})</p>
      <p class="proj-v">${mi(u.area * CONFIG.precoLancamentoM2)} <small>${brl(CONFIG.precoLancamentoM2)}/m²</small></p>
      <p class="ganho">+ ${mi(u.area * (CONFIG.precoLancamentoM2 - CONFIG.precoM2))} · +${Math.round((CONFIG.precoLancamentoM2 / CONFIG.precoM2 - 1) * 100)}% de valorização potencial</p>
      <p id="ate-lanc" class="nota"></p>
    </div>
    <p class="nota">Simulação sem correção monetária. Valores de lançamento são projeção da construtora e podem sofrer alteração; não constituem oferta ou garantia de rentabilidade. As condições finais são as do contrato.</p>
  </section>` : ''}

  <section class="f-sec"><h3>Sol nesta unidade</h3><div id="f-sol"><p>Calculando…</p></div></section>

  <section class="f-sec"><h3>Planta</h3>
    <a class="planta" href="${import.meta.env.BASE_URL}armani/plantas/tipo2-0${u.final}.jpg" target="_blank" rel="noopener">
      <img alt="Planta da unidade ${esc(u.numero)}" src="${import.meta.env.BASE_URL}armani/plantas/tipo2-0${u.final}.jpg" data-fallback loading="lazy">
    </a>
    <p class="nota" id="nota-planta">Planta oficial do caderno. Toque para ampliar.</p>
  </section>`;
}

export function ligarFicha(el, u) {
  const img = el.querySelector('img[data-fallback]');
  img?.addEventListener('error', () => {
    img.parentElement.outerHTML = `<div class="planta">${plantaSvg(u)}</div>`;
    el.querySelector('#nota-planta').textContent = `Planta ilustrativa. Para mostrar a oficial, coloque o arquivo em public/assets/armani/plantas/tipo2-0${u.final}.jpg.`;
  }, { once: true });

  const ini = el.querySelector('#s-ini'); if (!ini) return;
  const calc = () => {
    const [a, m] = (ini.value || '2026-12').split('-').map(Number);
    const n = CONFIG.parcelas, parc = u.valor / n;
    const mesTxt = (k) => { const d = new Date(a, m - 1 + k, 1); return `${MESES[d.getMonth()]}/${d.getFullYear()}`; };
    el.querySelector('#tab-parc').innerHTML =
      `<tr><td>${n}× mensais</td><td>${brl(parc)}</td></tr>` +
      `<tr><td>Primeira e última</td><td>${mesTxt(0)} a ${mesTxt(n - 1)}</td></tr>` +
      `<tr class="total"><td>Total</td><td>${brl(u.valor)}</td></tr>`;
    // Quantas parcelas já estarão pagas no lançamento previsto (dez/2027).
    const pagas = Math.max(0, Math.min(n, (2027 - a) * 12 + (12 - m) + 1));
    el.querySelector('#ate-lanc').textContent = pagas >= n
      ? `Com início em ${mesTxt(0)}, a unidade estará quitada antes do lançamento.`
      : `Com início em ${mesTxt(0)}, no lançamento estarão pagas ${pagas} de ${n} parcelas (${brl(parc * pagas)}).`;
  };
  ini.addEventListener('input', calc);
  calc();
}

export function htmlSol(r, horas, fachadaSol) {
  return `<p><span class="selo-sol ${r.sol ? '' : 'nao'}">${r.sol ? '☀ Sol agora' : 'Sem sol direto agora'}</span>
    ${r.sol ? ` na fachada ${fachadaSol}` : ''}</p>
    <p>No dia 21 do mês escolhido: <b>${horas.horas.toLocaleString('pt-BR')} h de sol direto</b>${horas.faixas.length ? ` (${horas.faixas.join(', ')})` : ''}.</p>
    <p class="nota">Calculado com a posição real do sol na Barra Sul e a sombra da própria torre e dos prédios vizinhos (volumes aproximados).</p>`;
}

export { esc, cap };

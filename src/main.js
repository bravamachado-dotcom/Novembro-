import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { CONFIG } from './config.js';
import { UNIDADES, porId, nomeTorre, COBERTURA } from './dados/unidades.js';
import { criarRepositorio, statusEfetivo } from './dados/repositorio.js';
import { criarMundo } from './cena/mundo.js';
import { construirTorres, TORRES, NORMAIS, fachadaPrincipal, pontoFachada, alturaPiso } from './cena/torres.js';
import { COR_STATUS } from './cena/materiais.js';
import { dataLocal, direcaoSol, horariosSol, solNaUnidade, horasDeSol } from './cena/sol.js';
import { Interiores } from './cena/interiores.js';
import { htmlFicha, ligarFicha, htmlSol, esc, cap } from './ui/ficha.js';
import { criarFotos } from './ui/fotos.js';

const $ = (s) => document.querySelector(s);
const MESES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

/* ---------- Renderizador e cena ---------- */
const canvas = $('#tela');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.9;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const mundo = criarMundo(renderer);
const { unidades: meshes, obstaculos, grupo: predios } = construirTorres(mundo.cena);
obstaculos.push(mundo.terreno);

const camera = new THREE.PerspectiveCamera(42, 1, 0.5, 9000);
const controles = new OrbitControls(camera, canvas);
controles.enableDamping = true;
controles.maxPolarAngle = Math.PI * 0.49;
controles.minDistance = 25; controles.maxDistance = 700;

const interiores = new Interiores(renderer, mundo);

/* ---------- Estado ---------- */
const est = { cores: true, torre: 1, filtro: 'todas', soDisp: false, sel: null, modo: 'externo', hora: 990, mes: 12, tocando: false, cam: 'frente' };
let repo;
const statusDe = (id) => statusEfetivo(repo.dados[id]);

const FILTROS = [
  ['todas', 'Todas', () => true],
  ['1s', '1 suíte', (u) => u.suites === 1 && !u.cobertura],
  ['2s', '2 suítes', (u) => u.suites === 2 && !u.cobertura],
  ['3s', '3 suítes', (u) => u.suites === 3 && !u.cobertura],
  ['4s', '4 suítes', (u) => u.suites === 4 && !u.cobertura],
  ['duplex', 'Duplex', (u) => u.duplex],
  ['cob', 'Coberturas', (u) => u.cobertura],
  ['frontal', 'Vista mar frontal', (u) => u.vistas.includes('Vista Mar Frontal')],
];
const passaFiltro = (u) => FILTROS.find((f) => f[0] === est.filtro)[2](u);
const visivel = (u) => passaFiltro(u) && (!est.soDisp || statusDe(u.id) === 'disponivel');

/* ---------- Cores das janelas ---------- */
const neutro = new THREE.Color(0xdfe6ea), vidroReal = new THREE.Color(0x46545c);
function pintar() {
  for (const u of UNIDADES) {
    const m = meshes[u.id]; if (!m) continue;
    if (!est.cores && est.sel !== u.id) { // vidro como na obra pronta
      m.material.color.copy(vidroReal); m.material.emissive.setRGB(0, 0, 0); m.material.opacity = 0.96; continue;
    }
    const cor = new THREE.Color(COR_STATUS[statusDe(u.id)]).lerp(vidroReal, 0.15);
    const ativo = visivel(u);
    m.material.color.copy(ativo ? cor : neutro);
    m.material.emissive.copy(ativo ? cor : neutro);
    m.material.emissiveIntensity = est.sel === u.id ? 0.9 : ativo ? 0.22 : 0.02;
    m.material.opacity = ativo ? 0.92 : 0.35;
  }
}

/* ---------- Painel ---------- */
$('#nome-emp').textContent = CONFIG.nome;
$('#local-emp').textContent = CONFIG.endereco;

function contar(lista) {
  const c = { disponivel: 0, reservado: 0, vendido: 0 };
  lista.forEach((u) => c[statusDe(u.id)]++);
  return c;
}

function renderResumo() {
  const lista = UNIDADES.filter((u) => u.torre === est.torre);
  const c = contar(lista), tot = lista.length, geral = contar(UNIDADES);
  const pct = (n) => (n / tot) * 100;
  $('#resumo').innerHTML = `
    <div class="num"><strong>${Math.round(pct(c.vendido))}%</strong><span>vendido na ${nomeTorre(est.torre)} · ${Math.round((geral.vendido / UNIDADES.length) * 100)}% no empreendimento</span></div>
    <div class="barra" role="img" aria-label="${c.vendido} vendidas, ${c.reservado} reservadas, ${c.disponivel} disponíveis">
      <i style="width:${pct(c.vendido)}%;background:var(--vendido)"></i><i style="width:${pct(c.reservado)}%;background:var(--reservado)"></i><i style="width:${pct(c.disponivel)}%;background:var(--disponivel)"></i>
    </div>
    <div class="contagem"><span><b>${c.disponivel}</b> disponíveis</span><span><b>${c.reservado}</b> reservadas</span><span><b>${c.vendido}</b> vendidas</span><span>de ${tot}</span></div>`;
  document.querySelectorAll('.abas button').forEach((b) => {
    const t = +b.dataset.torre, l = UNIDADES.filter((u) => u.torre === t);
    b.innerHTML = `${nomeTorre(t)}<small>${l.length} un.</small>`;
    b.classList.toggle('ativo', t === est.torre);
  });
}

function renderFiltros() {
  $('#filtros').innerHTML = FILTROS
    .filter(([k, , f]) => k === 'todas' || UNIDADES.some((u) => u.torre === est.torre && f(u)))
    .map(([k, n]) => `<button data-f="${k}" class="${est.filtro === k ? 'ativo' : ''}">${n}</button>`).join('');
}

function renderGrade() {
  const lista = UNIDADES.filter((u) => u.torre === est.torre);
  const andares = [...new Set(lista.map((u) => u.andar))].sort((a, b) => b - a);
  const maxFinais = Math.max(...andares.map((a) => lista.filter((u) => u.andar === a).length));
  $('#grade').innerHTML = andares.map((a) => {
    const us = lista.filter((u) => u.andar === a).sort((x, y) => x.final - y.final);
    const rot = a === COBERTURA[est.torre] ? 'Cobertura' : us.some((u) => u.duplex) ? 'Duplex' : 'Pavimento';
    return `<div class="andar"><span><b>${a}º</b>${rot}</span>
      <div class="unids" style="grid-template-columns:repeat(${maxFinais},minmax(0,1fr))">
      ${us.map((u) => `<button class="un ${statusDe(u.id)} ${visivel(u) ? '' : 'apagada'} ${est.sel === u.id ? 'sel' : ''}" data-id="${u.id}" title="${nomeTorre(u.torre)} ${u.numero} · ${u.suites} suítes · ${u.areaApto} m²">${u.numero}<small>${Math.round(u.areaApto)} m²</small></button>`).join('')}
      </div></div>`;
  }).join('');
}

function renderUsuario() {
  const u = repo.usuario;
  $('#usuario').innerHTML = u
    ? `<b>${esc(u.nome)}</b>${cap(u.papel)} · <button id="sair">Sair</button>`
    : `<button id="entrar">Entrar</button>`;
}

function renderTudo() { renderResumo(); renderFiltros(); renderGrade(); renderUsuario(); pintar(); fotos?.render(); if (est.sel) abrirFicha(est.sel, false); }
let fotos;

/* ---------- Ficha ---------- */
function abrirFicha(id, focar = true) {
  const u = porId[id]; est.sel = id;
  if (u.torre !== est.torre) { est.torre = u.torre; renderResumo(); renderFiltros(); }
  const el = $('#ficha');
  $('#dica').hidden = true;
  el.innerHTML = htmlFicha(u, repo.dados[id], statusDe(id), repo.usuario, repo.modo);
  el.hidden = false;
  ligarFicha(el, u);
  atualizarSolFicha();
  renderGrade(); pintar(); fotos?.render();
  if (focar && !fotos?.aberto()) focarUnidade(u);
}

function fecharFicha() { est.sel = null; $('#ficha').hidden = true; renderGrade(); pintar(); fotos?.render(); atualizarSolInfo(); }

function atualizarSolFicha() {
  if (!est.sel) return;
  const u = porId[est.sel], m = meshes[u.id];
  const r = solNaUnidade(u, m, dataLocal(est.mes, est.hora), obstaculos);
  const h = horasDeSol(u, m, est.mes, obstaculos);
  const alvo = $('#f-sol');
  if (alvo) alvo.innerHTML = htmlSol(r, h, r.fachadas.join(' e '));
  atualizarSolInfo(r);
}

$('#ficha').addEventListener('click', async (e) => {
  const a = e.target.closest('[data-acao]')?.dataset.acao; if (!a) return;
  const id = est.sel;
  try {
    if (a === 'fechar') fecharFicha();
    if (a === 'entrar') dialogoEntrar();
    if (a === 'dentro') entrarApartamento(porId[id]);
    if (a === 'reservar') dialogoReservar(id);
    if (a === 'vender' && await confirmar(`Confirmar a venda da unidade ${porId[id].numero} da ${nomeTorre(porId[id].torre)}?`)) await repo.confirmarVenda(id);
    if (a === 'cancelar' && await confirmar('Cancelar esta reserva? A unidade volta a ficar disponível.')) await repo.cancelarReserva(id);
  } catch (err) { alerta(err.message); }
});

/* ---------- Diálogos ---------- */
const dlg = $('#dlg');
function abrirDialogo(html, aoEnviar) {
  dlg.innerHTML = html; dlg.showModal();
  const f = dlg.querySelector('form');
  dlg.querySelector('[data-cancelar]')?.addEventListener('click', () => dlg.close());
  f?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const erro = dlg.querySelector('.erro');
    try { await aoEnviar(new FormData(f)); dlg.close(); }
    catch (err) { if (erro) erro.textContent = err.message; }
  });
}
function confirmar(txt) {
  return new Promise((ok) => {
    abrirDialogo(`<h2>Confirmar</h2><form><p>${esc(txt)}</p><div class="lin"><button type="button" class="btn sec" data-cancelar>Voltar</button><button class="btn prim">Confirmar</button></div></form>`, () => ok(true));
    dlg.addEventListener('close', () => ok(false), { once: true });
  });
}
function alerta(txt) { abrirDialogo(`<h2>Atenção</h2><form><p>${esc(txt)}</p><div class="lin"><button class="btn prim">Ok</button></div></form>`, () => {}); }

function dialogoEntrar() {
  const local = repo.modo === 'local';
  abrirDialogo(`<h2>Entrar</h2><form>
    ${local ? `<label>Seu nome<input name="nome" required autocomplete="name"></label>
      <label>Papel<select name="papel"><option value="corretor">Corretor</option><option value="gerente">Gerente de vendas</option></select></label>
      <p class="aviso">Modo demonstração: as reservas ficam salvas só neste navegador. Configure o Supabase para a equipe toda.</p>`
    : `<label>E-mail<input name="email" type="email" required autocomplete="email"></label><label>Senha<input name="senha" type="password" required autocomplete="current-password"></label>`}
    <p class="erro"></p>
    <div class="lin"><button type="button" class="btn sec" data-cancelar>Cancelar</button><button class="btn prim">Entrar</button></div></form>`,
  async (d) => { local ? await repo.entrar(d.get('nome').trim(), d.get('papel')) : await repo.entrar(d.get('email'), d.get('senha')); renderTudo(); });
}

function dialogoReservar(id) {
  const u = porId[id];
  abrirDialogo(`<h2>Reservar ${nomeTorre(u.torre)} · ${u.numero}</h2><form>
    <label>Nome do cliente<input name="cliente" required></label>
    <label>Validade da reserva (dias)<input name="dias" type="number" min="1" max="30" value="${CONFIG.diasReserva}" required></label>
    <p class="erro"></p>
    <div class="lin"><button type="button" class="btn sec" data-cancelar>Cancelar</button><button class="btn res">Reservar</button></div></form>`,
  async (d) => { await repo.reservar(id, d.get('cliente').trim(), +d.get('dias')); });
}

document.addEventListener('click', (e) => {
  if (e.target.id === 'entrar') dialogoEntrar();
  if (e.target.id === 'sair') repo.sair().then(renderTudo);
});

/* ---------- Painel: eventos ---------- */
// Escolher a torre: mostra a foto oficial dela quando existe; se não, a maquete 3D apontada para ela.
function escolherTorre(t) {
  est.torre = t; est.filtro = 'todas';
  renderResumo(); renderFiltros(); renderGrade(); pintar();
  document.querySelectorAll('[data-escolha]').forEach((b) => b.classList.toggle('ativo', +b.dataset.escolha === t));
  if (est.modo !== 'externo') return;
  const foto = fotos?.fotoDaTorre(t);
  if (fotos?.aberto() && foto) { fotos.mostrar(foto); return; }
  fotos?.fechar();
  irCamera(`torre${t}`);
  mostrarDica(t, !foto);
}
function mostrarDica(t, semFoto) {
  $('#dica-txt').innerHTML = `<b>${nomeTorre(t)}:</b> toque numa janela colorida<span class="longo"> para ver a unidade, ou escolha na lista de unidades.${semFoto ? ' Esta torre ainda não tem renderização oficial com as unidades, por isso aparece na maquete 3D.' : ''}</span><span class="curto"> ou veja a lista.</span>`;
  $('#dica').hidden = false;
}
$('#fechar-dica').addEventListener('click', () => { $('#dica').hidden = true; });
$('#ver-lista').addEventListener('click', () => $('#grade').scrollIntoView({ behavior: 'smooth', block: 'start' }));
$('.abas').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  escolherTorre(+b.dataset.torre);
});
document.querySelector('.seg-torre').addEventListener('click', (e) => {
  const b = e.target.closest('[data-escolha]'); if (b) escolherTorre(+b.dataset.escolha);
});
$('#filtros').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  est.filtro = b.dataset.f; renderFiltros(); renderGrade(); pintar(); fotos?.render();
});
$('#so-disp').addEventListener('change', (e) => { est.soDisp = e.target.checked; renderGrade(); pintar(); fotos?.render(); });
$('#grade').addEventListener('click', (e) => { const b = e.target.closest('.un'); if (b) abrirFicha(b.dataset.id); });

/* ---------- Câmeras ---------- */
const CENTRO = new THREE.Vector3(10, 12, 0);
const CAMS = {
  frente: { pos: [-170, 22, 40], alvo: CENTRO },
  lateral: { pos: [5, 26, -165], alvo: CENTRO },
  fundos: { pos: [185, 42, 30], alvo: CENTRO },
  aerea: { pos: [-60, 210, 150], alvo: new THREE.Vector3(10, 0, 0) },
  torre1: { pos: [-100, 26, 72], alvo: new THREE.Vector3(-26, 12, 0) },
  torre2: { pos: [2, 34, 88], alvo: new THREE.Vector3(46, 20, 0) },
};
let voo = null;
function voar(pos, alvo, dur = 1.4) {
  voo = { p0: camera.position.clone(), p1: new THREE.Vector3(...pos), a0: controles.target.clone(), a1: alvo.clone(), t: 0, dur };
}
function irCamera(nome) {
  est.cam = nome; const c = CAMS[nome]; voar(c.pos, c.alvo);
  document.querySelectorAll('#cameras [data-cam]').forEach((b) => b.classList.toggle('ativo', b.dataset.cam === nome));
  return true;
}
function focarUnidade(u) {
  const m = meshes[u.id], f = fachadaPrincipal(u);
  const p = pontoFachada(m, f, 55); p.y += 10;
  voar([p.x, p.y, p.z], m.position);
  document.querySelectorAll('#cameras [data-cam]').forEach((b) => b.classList.remove('ativo'));
}
$('#cameras').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.id === 'cores') { est.cores = !est.cores; b.classList.toggle('ativo', est.cores); b.setAttribute('aria-pressed', est.cores); pintar(); return; }
  if (b.dataset.cam) irCamera(b.dataset.cam);
  if (b.dataset.amb === 'fotos') { $('#dica').hidden = true; fotos.abrir(); }
  if (b.dataset.amb === 'hall') entrarHall();
  if (b.dataset.amb === 'garagem') entrarGaragem();
});

/* ---------- Clique nas janelas ---------- */
const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
let baixo = null;
canvas.addEventListener('pointerdown', (e) => { baixo = { x: e.clientX, y: e.clientY }; });
canvas.addEventListener('pointerup', (e) => {
  if (!baixo || Math.hypot(e.clientX - baixo.x, e.clientY - baixo.y) > 6) return;
  const r = canvas.getBoundingClientRect();
  ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  if (est.modo === 'externo') {
    ray.setFromCamera(ptr, camera);
    const hit = ray.intersectObjects(Object.values(meshes), false)[0];
    if (hit) abrirFicha(hit.object.userData.id);
  } else {
    ray.setFromCamera(ptr, interiores.camera);
    const i = interiores.pontoClicado(ray);
    if (i >= 0) { interiores.irPara(i); marcarPonto(i); }
  }
});
canvas.addEventListener('pointermove', (e) => {
  if (est.modo !== 'externo' || e.buttons) return;
  const r = canvas.getBoundingClientRect();
  ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ptr, camera);
  canvas.style.cursor = ray.intersectObjects(Object.values(meshes), false).length ? 'pointer' : '';
});

/* ---------- Interiores ---------- */
let arrasto = null;
canvas.addEventListener('pointerdown', (e) => { if (est.modo === 'interno') { arrasto = { x: e.clientX, y: e.clientY }; canvas.setPointerCapture(e.pointerId); } });
canvas.addEventListener('pointermove', (e) => {
  if (!arrasto) return;
  interiores.yaw += (e.clientX - arrasto.x) * 0.004;
  interiores.pitch = THREE.MathUtils.clamp(interiores.pitch + (e.clientY - arrasto.y) * 0.003, -0.9, 0.9);
  arrasto = { x: e.clientX, y: e.clientY };
});
addEventListener('pointerup', () => { arrasto = null; });

function mostrarInterior(titulo) {
  $('#dica').hidden = true;
  est.modo = 'interno';
  controles.enabled = false;
  $('#cameras').hidden = true; $('#barra-sol').hidden = true; $('#interior').hidden = false;
  $('#interior-titulo').textContent = titulo;
  $('#pontos').innerHTML = interiores.pontos.map((p, i) => `<button data-p="${i}" class="${i === 0 ? 'ativo' : ''}">${p.userData.nome}</button>`).join('');
  redimensionar();
}
function marcarPonto(i) { document.querySelectorAll('#pontos button').forEach((b) => b.classList.toggle('ativo', +b.dataset.p === i)); }
$('#pontos').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { interiores.irPara(+b.dataset.p); marcarPonto(+b.dataset.p); } });
$('#voltar').addEventListener('click', () => {
  est.modo = 'externo'; controles.enabled = true;
  $('#cameras').hidden = false; $('#barra-sol').hidden = false; $('#interior').hidden = true;
});

// Foto 360 de drone daquele andar, se existir em public/vistas/<torre>-<andar>.jpg
const fotosDrone = {};
function fotoDrone(torre, andar) {
  const chave = `${torre}-${andar}`;
  if (chave in fotosDrone) return Promise.resolve(fotosDrone[chave]);
  return new Promise((ok) => new THREE.TextureLoader().load(`${import.meta.env.BASE_URL}vistas/${chave}.jpg`,
    (t) => { t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace; ok((fotosDrone[chave] = t)); },
    undefined, () => ok((fotosDrone[chave] = null))));
}

async function entrarApartamento(u) {
  const m = meshes[u.id], f = fachadaPrincipal(u), n = NORMAIS[f];
  const ponto = pontoFachada(m, f, 1.4); ponto.y = alturaPiso(m) + 1.6;
  const torre = predios.getObjectByName(`torre-${u.torre}`);
  const foto = await fotoDrone(u.torre, u.andar);
  const fundo = foto || interiores.capturarVista(ponto, [torre]);
  interiores.apartamento(u, fundo, n, direcaoSol(dataLocal(est.mes, est.hora)));
  mostrarInterior(`${nomeTorre(u.torre)} · ${u.numero} · vista ${foto ? 'real (foto de drone)' : 'do ' + u.andar + 'º andar'} para ${f}`);
}
function entrarHall() {
  const t = TORRES[1];
  const ponto = new THREE.Vector3(t.x - 24, t.base + 1.7, 0);
  const torre = predios.getObjectByName('torre-1');
  interiores.hall(interiores.capturarVista(ponto, [torre]), NORMAIS.oeste, direcaoSol(dataLocal(est.mes, est.hora)));
  mostrarInterior('Hall de entrada · Torre I');
}
function entrarGaragem() {
  interiores.garagem();
  mostrarInterior('Garagem · subsolo');
}

/* ---------- Sol ---------- */
function rotHora(min) { return `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`; }
function atualizarSolInfo(r) {
  const h = horariosSol(est.mes);
  const s = direcaoSol(dataLocal(est.mes, est.hora));
  let txt = `<span>Nascer <b>${h.nascer}</b></span><span>Pôr do sol <b>${h.por}</b></span><span>Altura do sol <b>${Math.max(0, Math.round(THREE.MathUtils.radToDeg(s.altitude)))}°</b></span>`;
  if (est.sel) {
    const u = porId[est.sel];
    r ||= solNaUnidade(u, meshes[u.id], dataLocal(est.mes, est.hora), obstaculos);
    txt += `<span class="selo-sol ${r.sol ? '' : 'nao'}">${u.numero}: ${r.sol ? '☀ sol na fachada ' + r.fachadas.join(' e ') : 'sem sol direto'}</span>`;
  } else txt += '<span>Toque numa unidade para ver se o sol bate nela.</span>';
  $('#sol-info').innerHTML = txt;
}
function aplicarHorario(recalcularFicha = true) {
  $('#hora-txt').textContent = rotHora(Math.floor(est.hora));
  $('#mes-txt').textContent = MESES[est.mes - 1];
  mundo.aplicarSol(direcaoSol(dataLocal(est.mes, est.hora)));
  if (recalcularFicha && est.sel) atualizarSolFicha(); else atualizarSolInfo();
}
$('#hora').addEventListener('input', (e) => { est.hora = +e.target.value; aplicarHorario(); });
$('#mes').addEventListener('input', (e) => { est.mes = +e.target.value; aplicarHorario(); });
$('#animar').addEventListener('click', () => { est.tocando = !est.tocando; $('#animar').classList.toggle('tocando', est.tocando); $('#animar').textContent = est.tocando ? '❚❚' : '▶'; });

/* ---------- Laço ---------- */
function redimensionar() {
  const r = canvas.parentElement.getBoundingClientRect();
  renderer.setSize(r.width, r.height, false);
  for (const c of [camera, interiores.camera]) { c.aspect = r.width / r.height; c.updateProjectionMatrix(); }
}
new ResizeObserver(redimensionar).observe(canvas.parentElement);

const relogio = new THREE.Clock();
let acumSol = 0;
renderer.setAnimationLoop(() => {
  const dt = Math.min(relogio.getDelta(), 0.1);
  if (voo) {
    voo.t = Math.min(1, voo.t + dt / voo.dur);
    const k = 1 - Math.pow(1 - voo.t, 3);
    camera.position.lerpVectors(voo.p0, voo.p1, k);
    controles.target.lerpVectors(voo.a0, voo.a1, k);
    if (voo.t >= 1) voo = null;
  }
  if (est.tocando) {
    est.hora += dt * 50; if (est.hora > 1230) est.hora = 300;
    $('#hora').value = est.hora;
    $('#hora-txt').textContent = rotHora(Math.floor(est.hora));
    mundo.aplicarSol(direcaoSol(dataLocal(est.mes, est.hora)));
    acumSol += dt;
    if (acumSol > 0.6) { acumSol = 0; atualizarSolInfo(); }
  }
  if (est.sel && est.modo === 'externo') meshes[est.sel].material.emissiveIntensity = 0.55 + Math.sin(performance.now() / 260) * 0.35;
  if (fotos?.aberto()) return; // com as fotos abertas o 3D fica pausado (economiza bateria)
  if (est.modo === 'externo') { controles.update(); renderer.render(mundo.cena, camera); }
  else { interiores.atualizar(dt); renderer.render(interiores.cena, interiores.camera); }
});

/* ---------- Início ---------- */
(async () => {
  repo = await criarRepositorio();
  fotos = criarFotos({ statusDe, visivel, abrirFicha, usuario: () => repo.usuario, selecionada: () => est.sel });
  $('#fotos-3d').addEventListener('click', () => { fotos.fechar(); mostrarDica(est.torre, false); });
  document.querySelector('[data-escolha="1"]').classList.add('ativo');
  repo.assinar(renderTudo);
  const c = CAMS.frente; camera.position.set(...c.pos); controles.target.copy(c.alvo);
  const agora = new Date();
  est.mes = agora.getMonth() + 1; $('#mes').value = est.mes;
  redimensionar(); renderTudo(); aplicarHorario();
  setTimeout(() => $('#carregando').classList.add('saiu'), 500);
  fotos.abrir(); // abre nas renderizações oficiais
  window.espelho = { est, repo, fotos, meshes, camera, controles, irCamera, abrirFicha, entrarApartamento: (id) => entrarApartamento(porId[id]), entrarHall, entrarGaragem };
})();

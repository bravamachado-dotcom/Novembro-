import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { CONFIG } from './config.js';
import { UNIDADES, porId, FAIXAS, FASE } from './dados/unidades.js';
import { criarRepositorio, statusEfetivo } from './dados/repositorio.js';
import { criarMundo } from './cena/mundo.js';
import { construirTorre, NORMAIS, pontoFachada, alturaPiso, yAndar, LX } from './cena/torre.js';
import { COR_STATUS } from './cena/materiais.js';
import { dataLocal, direcaoSol, horariosSol, solNaUnidade, horasDeSol } from './cena/sol.js';
import { Interiores } from './cena/interiores.js';
import { htmlFicha, ligarFicha, htmlSol, esc, cap } from './ui/ficha.js';
import { criarFoto } from './ui/foto.js';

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
const { unidades: meshes, obstaculos: obsTorre, torre } = construirTorre(mundo.cena);
const obstaculos = [...obsTorre, ...mundo.obstaculos];
UNIDADES.forEach((u) => { u.alturaVista = alturaPiso(meshes[u.id]) + 1.6; });

const camera = new THREE.PerspectiveCamera(40, 1, 0.5, 14000);
const controles = new OrbitControls(camera, canvas);
controles.enableDamping = true;
controles.maxPolarAngle = Math.PI * 0.495;
controles.minDistance = 30; controles.maxDistance = 1600;

const interiores = new Interiores(renderer, mundo);

/* ---------- Estado ---------- */
const est = { cores: true, filtro: 'todas', soDisp: false, sel: null, modo: 'externo', hora: 540, mes: 12, tocando: false };
let repo;
const statusDe = (id) => statusEfetivo(repo.dados[id]);

const FILTROS = [
  ['todas', 'Todas', () => true],
  ['f1', 'Final 01 · Praia Central', (u) => u.final === 1],
  ['f2', 'Final 02 · Barra Sul', (u) => u.final === 2],
  ['baixo', '10º ao 15º', (u) => u.andar <= 15],
  ['alto', '16º ao 22º', (u) => u.andar >= 16],
];
const passaFiltro = (u) => FILTROS.find((f) => f[0] === est.filtro)[2](u);
const visivel = (u) => passaFiltro(u) && (!est.soDisp || statusDe(u.id) === 'disponivel');

/* ---------- Cores das janelas ---------- */
const neutro = new THREE.Color(0x56607a), vidroReal = new THREE.Color(0x3e4a55);
function pintar() {
  for (const u of UNIDADES) {
    const m = meshes[u.id];
    if (!est.cores && est.sel !== u.id) { m.material.color.copy(vidroReal); m.material.emissive.setRGB(0, 0, 0); m.material.opacity = 0.96; continue; }
    const cor = new THREE.Color(COR_STATUS[statusDe(u.id)]).lerp(vidroReal, 0.12);
    const ativo = visivel(u);
    m.material.color.copy(ativo ? cor : neutro);
    m.material.emissive.copy(ativo ? cor : neutro);
    m.material.emissiveIntensity = est.sel === u.id ? 0.9 : ativo ? 0.3 : 0.02;
    m.material.opacity = ativo ? 0.94 : 0.5;
  }
}

/* ---------- Painel ---------- */
$('#nome-emp').innerHTML = `${esc(CONFIG.nome)}<em>${esc(CONFIG.assinatura)}</em>`;
$('#local-emp').textContent = `${CONFIG.local} · fase sócio-fundador`;
$('#faixas').innerHTML = [...FAIXAS].reverse().filter((f) => f.area).map((f) =>
  `<li class="${f.tipo === 'fase' ? 'agora' : ''}"><span>${f.nome}<small>${f.de}º ao ${f.ate}º</small></span><span>${f.area}${f.tipo === 'fase' ? ' · à venda' : ' · em breve'}</span></li>`).join('');

function contar(lista) {
  const c = { disponivel: 0, reservado: 0, vendido: 0 };
  lista.forEach((u) => c[statusDe(u.id)]++);
  return c;
}

function renderResumo() {
  const c = contar(UNIDADES), tot = UNIDADES.length, pct = (n) => (n / tot) * 100;
  const vgv = UNIDADES.filter((u) => statusDe(u.id) === 'vendido').reduce((s, u) => s + u.valor, 0);
  $('#resumo').innerHTML = `
    <div class="num"><strong>${Math.round(pct(c.vendido))}%</strong><span>vendido na fase Tipo 2 · 317 m² · ${FASE.de}º ao ${FASE.ate}º andar</span></div>
    <div class="barra" role="img" aria-label="${c.vendido} vendidas, ${c.reservado} reservadas, ${c.disponivel} disponíveis">
      <i style="width:${pct(c.vendido)}%;background:var(--vendido)"></i><i style="width:${pct(c.reservado)}%;background:var(--reservado)"></i><i style="width:${pct(c.disponivel)}%;background:var(--disponivel)"></i>
    </div>
    <div class="contagem"><span><b>${c.disponivel}</b> disponíveis</span><span><b>${c.reservado}</b> reservadas</span><span><b>${c.vendido}</b> vendidas</span><span>de ${tot}</span></div>
    <div class="vgv"><span>Vendido <b>${(vgv / 1e6).toLocaleString('pt-BR', { maximumFractionDigits: 2 })} mi</b></span><span>Fase <b>${(UNIDADES.reduce((s, u) => s + u.valor, 0) / 1e6).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mi</b></span></div>`;
}

function renderFiltros() {
  $('#filtros').innerHTML = FILTROS.map(([k, n]) => `<button data-f="${k}" class="${est.filtro === k ? 'ativo' : ''}">${n}</button>`).join('');
}

function renderGrade() {
  const andares = [...new Set(UNIDADES.map((u) => u.andar))].sort((a, b) => b - a);
  $('#grade').innerHTML = `<div class="g-cab"><span></span><span>Final 01 · norte</span><span>Final 02 · sul</span></div>` + andares.map((a) => {
    const us = UNIDADES.filter((u) => u.andar === a).sort((x, y) => x.final - y.final);
    return `<div class="andar"><span><b>${a}º</b></span>
      ${us.map((u) => `<button class="un ${statusDe(u.id)} ${visivel(u) ? '' : 'apagada'} ${est.sel === u.id ? 'sel' : ''}" data-id="${u.id}" title="Unidade ${u.numero} · 317 m²">${u.numero}<small>317 m² · ${statusDe(u.id) === 'disponivel' ? 'disponível' : statusDe(u.id)}</small></button>`).join('')}
      </div>`;
  }).join('');
}

function renderUsuario() {
  const u = repo.usuario;
  $('#usuario').innerHTML = u
    ? `<b>${esc(u.nome)}</b>${cap(u.papel)} · <button id="sair">Sair</button>`
    : `<button id="entrar">Entrar</button>`;
}

let foto;
function renderTudo() { renderResumo(); renderFiltros(); renderGrade(); renderUsuario(); pintar(); foto?.render(); if (est.sel) abrirFicha(est.sel, false); }

/* ---------- Ficha ---------- */
function abrirFicha(id, focar = true) {
  const u = porId[id]; est.sel = id;
  const el = $('#ficha');
  el.innerHTML = htmlFicha(u, repo.dados[id], statusDe(id), repo.usuario);
  el.hidden = false;
  ligarFicha(el, u);
  atualizarSolFicha();
  renderGrade(); pintar(); foto?.render();
  if (focar && !foto?.aberto()) focarUnidade(u);
}
function fecharFicha() { est.sel = null; $('#ficha').hidden = true; renderGrade(); pintar(); foto?.render(); atualizarSolInfo(); }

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
    if (a === 'vender' && await confirmar(`Confirmar a venda da unidade ${id}?`)) await repo.confirmarVenda(id);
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
  abrirDialogo(`<h2>Reservar a unidade ${id}</h2><form>
    <label>Nome do cliente (sócio-fundador)<input name="cliente" required></label>
    <label>Validade da reserva (dias)<input name="dias" type="number" min="1" max="30" value="${CONFIG.diasReserva}" required></label>
    <p class="erro"></p>
    <div class="lin"><button type="button" class="btn sec" data-cancelar>Cancelar</button><button class="btn res">Reservar</button></div></form>`,
  async (d) => { await repo.reservar(id, d.get('cliente').trim(), +d.get('dias')); });
}

document.addEventListener('click', (e) => {
  if (e.target.id === 'entrar') dialogoEntrar();
  if (e.target.id === 'sair') repo.sair().then(renderTudo);
});

$('#filtros').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  est.filtro = b.dataset.f; renderFiltros(); renderGrade(); pintar(); foto?.render();
});
$('#so-disp').addEventListener('change', (e) => { est.soDisp = e.target.checked; renderGrade(); pintar(); foto?.render(); });
$('#grade').addEventListener('click', (e) => { const b = e.target.closest('.un'); if (b) abrirFicha(b.dataset.id); });

/* ---------- Câmeras ---------- */
const yFase = (yAndar(FASE.de) + yAndar(FASE.ate + 1)) / 2;
const MEIO = new THREE.Vector3(0, 130, 0);
const CAMS = {
  fase: { pos: [150, yFase + 18, 95], alvo: new THREE.Vector3(0, yFase, 0) },
  frente: { pos: [620, 120, 60], alvo: MEIO },
  lateral: { pos: [40, 110, -560], alvo: MEIO },
  fundos: { pos: [-560, 160, 90], alvo: MEIO },
  aerea: { pos: [420, 620, 380], alvo: new THREE.Vector3(0, 60, 0) },
};
let voo = null;
function voar(pos, alvo, dur = 1.6) {
  voo = { p0: camera.position.clone(), p1: new THREE.Vector3(...pos), a0: controles.target.clone(), a1: alvo.clone(), t: 0, dur };
}
function irCamera(nome) {
  const c = CAMS[nome]; voar(c.pos, c.alvo);
  document.querySelectorAll('#cameras [data-cam]').forEach((b) => b.classList.toggle('ativo', b.dataset.cam === nome));
}
function focarUnidade(u) {
  const m = meshes[u.id];
  const p = pontoFachada(m, 'leste', 70); p.y += 10; p.z += (u.final === 1 ? -1 : 1) * 30;
  voar([p.x, p.y, p.z], m.position);
  document.querySelectorAll('#cameras [data-cam]').forEach((b) => b.classList.remove('ativo'));
}
$('#cameras').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.id === 'cores') { est.cores = !est.cores; b.classList.toggle('ativo', est.cores); b.setAttribute('aria-pressed', est.cores); pintar(); return; }
  if (b.dataset.cam) irCamera(b.dataset.cam);
  if (b.dataset.amb === 'foto') foto.abrir();
  if (b.dataset.amb === 'hall') entrarHall();
  if (b.dataset.amb === 'garagem') entrarGaragem();
});

/* ---------- Clique nas janelas ---------- */
const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
const listaMeshes = Object.values(meshes);
let baixo = null;
const apontar = (e) => { const r = canvas.getBoundingClientRect(); ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); };
canvas.addEventListener('pointerdown', (e) => { baixo = { x: e.clientX, y: e.clientY }; });
canvas.addEventListener('pointerup', (e) => {
  if (!baixo || Math.hypot(e.clientX - baixo.x, e.clientY - baixo.y) > 6) return;
  apontar(e);
  if (est.modo === 'externo') {
    ray.setFromCamera(ptr, camera);
    const hit = ray.intersectObjects([...listaMeshes, ...obsTorre], false)[0];
    if (hit?.object.userData.id) abrirFicha(hit.object.userData.id);
  } else {
    ray.setFromCamera(ptr, interiores.camera);
    const i = interiores.pontoClicado(ray);
    if (i >= 0) { interiores.irPara(i); marcarPonto(i); }
  }
});
canvas.addEventListener('pointermove', (e) => {
  if (est.modo !== 'externo' || e.buttons) return;
  apontar(e); ray.setFromCamera(ptr, camera);
  canvas.style.cursor = ray.intersectObjects(listaMeshes, false).length ? 'pointer' : '';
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
  foto?.fechar();
  est.modo = 'interno'; controles.enabled = false;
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

// Foto 360 de drone daquele andar, se existir em public/assets/armani/vistas/<andar>.jpg
const fotosDrone = {};
function fotoDrone(andar) {
  if (andar in fotosDrone) return Promise.resolve(fotosDrone[andar]);
  return new Promise((ok) => new THREE.TextureLoader().load(`${import.meta.env.BASE_URL}armani/vistas/${andar}.jpg`,
    (t) => { t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace; ok((fotosDrone[andar] = t)); },
    undefined, () => ok((fotosDrone[andar] = null))));
}

async function entrarApartamento(u) {
  const m = meshes[u.id];
  const ponto = pontoFachada(m, 'leste', 1.4); ponto.y = alturaPiso(m) + 1.6;
  const foto = await fotoDrone(u.andar);
  const fundo = foto || interiores.capturarVista(ponto, [torre]);
  interiores.apartamento({ ...u, areaApto: u.area }, fundo, NORMAIS.leste, direcaoSol(dataLocal(est.mes, est.hora)));
  mostrarInterior(`Unidade ${u.numero} · ${u.andar}º andar · vista ${foto ? 'real (foto de drone)' : `calculada a ${Math.round(u.alturaVista)} m`} para o mar`);
}
function entrarHall() {
  const ponto = new THREE.Vector3(LX / 2 + 6, 1.7, 0);
  interiores.hall(interiores.capturarVista(ponto, [torre]), NORMAIS.leste, direcaoSol(dataLocal(est.mes, est.hora)));
  mostrarInterior('Hall principal · porte-cochère');
}
function entrarGaragem() { interiores.garagem(); mostrarInterior('Garagem · subsolo'); }

/* ---------- Sol ---------- */
const rotHora = (min) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;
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
function aplicarHorario() {
  $('#hora-txt').textContent = rotHora(Math.floor(est.hora));
  $('#mes-txt').textContent = MESES[est.mes - 1];
  mundo.aplicarSol(direcaoSol(dataLocal(est.mes, est.hora)));
  if (est.sel) atualizarSolFicha(); else atualizarSolInfo();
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
    $('#hora').value = est.hora; $('#hora-txt').textContent = rotHora(Math.floor(est.hora));
    mundo.aplicarSol(direcaoSol(dataLocal(est.mes, est.hora)));
    acumSol += dt; if (acumSol > 0.6) { acumSol = 0; atualizarSolInfo(); }
  }
  if (est.sel && est.modo === 'externo') meshes[est.sel].material.emissiveIntensity = 0.55 + Math.sin(performance.now() / 260) * 0.35;
  if (foto?.aberto()) return; // com a foto aberta o 3D fica pausado (economiza bateria)
  if (est.modo === 'externo') { controles.update(); renderer.render(mundo.cena, camera); }
  else { interiores.atualizar(dt); renderer.render(interiores.cena, interiores.camera); }
});

/* ---------- Início ---------- */
(async () => {
  repo = await criarRepositorio();
  repo.assinar(renderTudo);
  foto = criarFoto({ statusDe, visivel, abrirFicha, selecionada: () => est.sel });
  $('#foto-3d').addEventListener('click', () => { foto.fechar(); irCamera('fase'); });
  // Abre na torre inteira e aproxima até a faixa à venda.
  camera.position.set(700, 200, 260); controles.target.copy(MEIO);
  est.mes = new Date().getMonth() + 1; $('#mes').value = est.mes;
  redimensionar(); renderTudo(); aplicarHorario();
  setTimeout(() => { $('#carregando').classList.add('saiu'); camera.position.set(...CAMS.fase.pos); controles.target.copy(CAMS.fase.alvo); }, 900);
  foto.abrir(); // abre no render oficial
  window.espelho = { est, repo, foto, meshes, camera, controles, irCamera, abrirFicha, entrarApartamento: (id) => entrarApartamento(porId[id]), entrarHall, entrarGaragem };
})();

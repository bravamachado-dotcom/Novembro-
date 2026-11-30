// Guarda o status das unidades. Com as chaves do Supabase no .env, todos os
// corretores compartilham os dados em tempo real; sem elas, fica no navegador.
import { CONFIG } from '../config.js';
import { UNIDADES } from './unidades.js';

const CHAVE = 'espelho:status:v1';
const CHAVE_USUARIO = 'espelho:usuario:v1';
const agora = () => new Date();

function inicial() {
  return Object.fromEntries(UNIDADES.map((u) => [u.id, { status: u.statusInicial }]));
}

// Reserva vencida volta a ficar disponível.
export function statusEfetivo(reg) {
  if (reg?.status === 'reservado' && reg.expira_em && new Date(reg.expira_em) < agora()) return 'disponivel';
  return reg?.status || 'disponivel';
}

class RepoLocal {
  modo = 'local';
  ouvintes = new Set();
  constructor() {
    try { this.dados = { ...inicial(), ...JSON.parse(localStorage.getItem(CHAVE) || '{}') }; }
    catch { this.dados = inicial(); }
    try { this.usuario = JSON.parse(localStorage.getItem(CHAVE_USUARIO) || 'null'); } catch { this.usuario = null; }
    addEventListener('storage', (e) => { if (e.key === CHAVE) { this.dados = { ...inicial(), ...JSON.parse(e.newValue || '{}') }; this.avisar(); } });
  }
  async carregar() { return this.dados; }
  salvar() { try { localStorage.setItem(CHAVE, JSON.stringify(this.dados)); } catch {} this.avisar(); }
  avisar() { this.ouvintes.forEach((f) => f(this.dados)); }
  assinar(f) { this.ouvintes.add(f); }
  async entrar(nome, papel) {
    this.usuario = { nome, papel };
    try { localStorage.setItem(CHAVE_USUARIO, JSON.stringify(this.usuario)); } catch {}
    return this.usuario;
  }
  async sair() { this.usuario = null; try { localStorage.removeItem(CHAVE_USUARIO); } catch {} }
  async reservar(id, cliente, dias) {
    if (statusEfetivo(this.dados[id]) !== 'disponivel') throw new Error('Esta unidade não está mais disponível.');
    const expira = new Date(Date.now() + dias * 864e5).toISOString();
    this.dados[id] = { status: 'reservado', cliente, corretor_nome: this.usuario.nome, reservado_em: agora().toISOString(), expira_em: expira };
    this.salvar();
  }
  async confirmarVenda(id) {
    if (this.usuario?.papel !== 'gerente') throw new Error('Só o gerente confirma a venda.');
    const r = this.dados[id];
    if (statusEfetivo(r) !== 'reservado') throw new Error('Reserve a unidade antes de confirmar a venda.');
    this.dados[id] = { ...r, status: 'vendido', vendido_em: agora().toISOString(), confirmado_por: this.usuario.nome };
    this.salvar();
  }
  async cancelarReserva(id) {
    const r = this.dados[id];
    if (this.usuario?.papel !== 'gerente' && r?.corretor_nome !== this.usuario?.nome) throw new Error('Só quem reservou ou o gerente pode cancelar.');
    this.dados[id] = { status: 'disponivel' };
    this.salvar();
  }
}

class RepoSupabase {
  modo = 'supabase';
  ouvintes = new Set();
  dados = inicial();
  usuario = null;
  async iniciar() {
    const { createClient } = await import('@supabase/supabase-js');
    this.sb = createClient(CONFIG.supabaseUrl, CONFIG.supabaseKey);
    const { data } = await this.sb.auth.getSession();
    if (data.session) await this.carregarPerfil(data.session.user);
    this.sb.channel('status').on('postgres_changes', { event: '*', schema: 'public', table: 'unidades_status' }, (p) => {
      if (p.new?.id) { this.dados[p.new.id] = p.new; this.avisar(); }
    }).subscribe();
  }
  async carregarPerfil(user) {
    const { data } = await this.sb.from('perfis').select('nome,papel').eq('id', user.id).single();
    this.usuario = { nome: data?.nome || user.email, papel: data?.papel || 'corretor' };
  }
  async carregar() {
    const tabela = this.usuario ? 'unidades_status' : 'status_publico';
    const { data, error } = await this.sb.from(tabela).select('*');
    if (error) throw error;
    data.forEach((r) => { this.dados[r.id] = r; });
    return this.dados;
  }
  avisar() { this.ouvintes.forEach((f) => f(this.dados)); }
  assinar(f) { this.ouvintes.add(f); }
  async entrar(email, senha) {
    const { data, error } = await this.sb.auth.signInWithPassword({ email, password: senha });
    if (error) throw new Error('E-mail ou senha incorretos.');
    await this.carregarPerfil(data.user);
    await this.carregar(); this.avisar();
    return this.usuario;
  }
  async sair() { await this.sb.auth.signOut(); this.usuario = null; await this.carregar(); this.avisar(); }
  async rpc(nome, args) {
    const { error } = await this.sb.rpc(nome, args);
    if (error) throw new Error(error.message);
    await this.carregar(); this.avisar();
  }
  reservar(id, cliente, dias) { return this.rpc('reservar_unidade', { p_id: id, p_cliente: cliente, p_dias: dias }); }
  confirmarVenda(id) { return this.rpc('confirmar_venda', { p_id: id }); }
  cancelarReserva(id) { return this.rpc('cancelar_reserva', { p_id: id }); }
}

export async function criarRepositorio() {
  if (CONFIG.supabaseUrl && CONFIG.supabaseKey) {
    try { const r = new RepoSupabase(); await r.iniciar(); await r.carregar(); return r; }
    catch (e) { console.warn('Supabase indisponível, usando o navegador.', e); }
  }
  const r = new RepoLocal(); await r.carregar(); return r;
}

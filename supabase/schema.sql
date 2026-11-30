-- Espelho de vendas: rode este arquivo no SQL Editor do Supabase (plano gratuito),
-- depois rode seed_status.sql. Crie os usuários em Authentication > Users e
-- cadastre cada um em public.perfis com papel 'corretor' ou 'gerente'.

create table if not exists public.perfis (
  id uuid primary key references auth.users on delete cascade,
  nome text not null,
  papel text not null default 'corretor' check (papel in ('corretor', 'gerente'))
);

create table if not exists public.unidades_status (
  id text primary key,                 -- '1-101' = Torre I, unidade 101
  status text not null default 'disponivel' check (status in ('disponivel', 'reservado', 'vendido')),
  cliente text,
  corretor_id uuid references auth.users,
  corretor_nome text,
  reservado_em timestamptz,
  expira_em timestamptz,
  vendido_em timestamptz,
  confirmado_por text,
  atualizado_em timestamptz default now()
);

create table if not exists public.historico (
  id bigserial primary key,
  unidade text not null,
  acao text not null,
  usuario uuid references auth.users,
  usuario_nome text,
  detalhe text,
  em timestamptz default now()
);

alter table public.perfis enable row level security;
alter table public.unidades_status enable row level security;
alter table public.historico enable row level security;

-- Qualquer pessoa logada lê; escrita só pelas funções abaixo.
drop policy if exists "ler perfis" on public.perfis;
create policy "ler perfis" on public.perfis for select to authenticated using (true);
drop policy if exists "ler status" on public.unidades_status;
create policy "ler status" on public.unidades_status for select to authenticated using (true);
drop policy if exists "ler historico" on public.historico;
create policy "ler historico" on public.historico for select to authenticated using (true);

create or replace function public.meu_perfil() returns public.perfis
language sql security definer set search_path = public stable as $$
  select * from perfis where id = auth.uid()
$$;

create or replace function public.reservar_unidade(p_id text, p_cliente text, p_dias int)
returns void language plpgsql security definer set search_path = public as $$
declare eu perfis := meu_perfil(); atual unidades_status;
begin
  if eu.id is null then raise exception 'Usuário sem perfil cadastrado.'; end if;
  select * into atual from unidades_status where id = p_id for update;
  if atual.status = 'vendido' or (atual.status = 'reservado' and atual.expira_em > now()) then
    raise exception 'Esta unidade não está mais disponível.';
  end if;
  update unidades_status set status = 'reservado', cliente = p_cliente, corretor_id = eu.id,
    corretor_nome = eu.nome, reservado_em = now(),
    expira_em = now() + make_interval(days => greatest(1, least(p_dias, 30))),
    vendido_em = null, confirmado_por = null, atualizado_em = now()
  where id = p_id;
  insert into historico (unidade, acao, usuario, usuario_nome, detalhe) values (p_id, 'reserva', eu.id, eu.nome, p_cliente);
end $$;

create or replace function public.confirmar_venda(p_id text)
returns void language plpgsql security definer set search_path = public as $$
declare eu perfis := meu_perfil(); atual unidades_status;
begin
  if eu.papel is distinct from 'gerente' then raise exception 'Só o gerente confirma a venda.'; end if;
  select * into atual from unidades_status where id = p_id for update;
  if atual.status <> 'reservado' or atual.expira_em < now() then
    raise exception 'Reserve a unidade antes de confirmar a venda.';
  end if;
  update unidades_status set status = 'vendido', vendido_em = now(), confirmado_por = eu.nome, atualizado_em = now() where id = p_id;
  insert into historico (unidade, acao, usuario, usuario_nome, detalhe) values (p_id, 'venda', eu.id, eu.nome, atual.cliente);
end $$;

create or replace function public.cancelar_reserva(p_id text)
returns void language plpgsql security definer set search_path = public as $$
declare eu perfis := meu_perfil(); atual unidades_status;
begin
  select * into atual from unidades_status where id = p_id for update;
  if atual.status <> 'reservado' then raise exception 'Esta unidade não está reservada.'; end if;
  if eu.papel is distinct from 'gerente' and atual.corretor_id is distinct from eu.id then
    raise exception 'Só quem reservou ou o gerente pode cancelar.';
  end if;
  update unidades_status set status = 'disponivel', cliente = null, corretor_id = null, corretor_nome = null,
    reservado_em = null, expira_em = null, atualizado_em = now() where id = p_id;
  insert into historico (unidade, acao, usuario, usuario_nome) values (p_id, 'cancelamento', eu.id, eu.nome);
end $$;

grant execute on function public.reservar_unidade, public.confirmar_venda, public.cancelar_reserva to authenticated;

-- Tempo real para todos os corretores verem as mudanças na hora.
do $$ begin
  alter publication supabase_realtime add table public.unidades_status;
exception when duplicate_object then null; end $$;

-- Visitantes sem login (cliente no stand) veem só a cor de cada unidade, sem nome de cliente.
create or replace view public.status_publico with (security_invoker = false) as
  select id, case when status = 'reservado' and expira_em < now() then 'disponivel' else status end as status, expira_em
  from public.unidades_status;
grant select on public.status_publico to anon, authenticated;

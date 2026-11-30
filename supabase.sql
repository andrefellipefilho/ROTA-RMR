-- Rode no Supabase: SQL Editor > New query. Se a tabela e as políticas já existem, não precisa rodar de novo.
create table if not exists public.viagens (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  perfil     text,
  saida      text,
  chuva      boolean default false,
  tempo_min  numeric,
  custo_rs   numeric,
  co2_kg     numeric,
  modais     text[],
  criado_em  timestamptz not null default now()
);

alter table public.viagens enable row level security;

drop policy if exists "ler proprias viagens"    on public.viagens;
drop policy if exists "inserir proprias viagens" on public.viagens;
drop policy if exists "excluir proprias viagens" on public.viagens;

create policy "ler proprias viagens"     on public.viagens for select using (auth.uid() = user_id);
create policy "inserir proprias viagens" on public.viagens for insert with check (auth.uid() = user_id);
create policy "excluir proprias viagens" on public.viagens for delete using (auth.uid() = user_id);

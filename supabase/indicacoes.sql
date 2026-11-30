-- Rutte — indicações ("convide um amigo e os dois ganham 1 mês de Pro").
-- Rode uma vez no Supabase: SQL Editor → New query → cole tudo → Run. Pode rodar de novo sem problema.
-- Precisa do admin.sql já aplicado (tabela public.profiles).
--
-- Como funciona: o link de convite leva o código da pessoa (8 primeiros caracteres do id, sem hífens).
-- Quem cria a conta com esse link fica com `referred_by` = quem convidou (só uma vez e só em contas novas).
-- O "mês de Pro" é um crédito para quando os planos pagos começarem: conta quem entrou e foi aprovado.

-- 1) Quem indicou cada conta -----------------------------------------------------------------------------------
alter table public.profiles add column if not exists referred_by uuid references public.profiles (id) on delete set null;
create index if not exists profiles_referred_by_idx on public.profiles (referred_by);

-- 2) Registrar o convite (chamado pelo app logo depois do cadastro) ------------------------------------------
create or replace function public.rutte_register_referral(p_code text) returns boolean
language plpgsql security definer set search_path = public as $$
declare
  v_code text := lower(regexp_replace(coalesce(p_code, ''), '[^a-zA-Z0-9]', '', 'g'));
  v_ref uuid;
begin
  if auth.uid() is null or length(v_code) < 8 then return false; end if;
  select id into v_ref
    from public.profiles
   where replace(id::text, '-', '') like v_code || '%'
     and id <> auth.uid()
   limit 1;
  if v_ref is null then return false; end if;
  -- só contas novas (até 7 dias) e só uma vez: não dá para trocar quem indicou depois
  update public.profiles
     set referred_by = v_ref
   where id = auth.uid()
     and referred_by is null
     and created_at > now() - interval '7 days';
  return found;
end $$;

-- 3) Quantos amigos a pessoa trouxe ---------------------------------------------------------------------------
create or replace function public.rutte_my_referrals() returns table (total int, aprovados int)
language sql stable security definer set search_path = public as $$
  select count(*)::int,
         count(*) filter (where approved and not blocked)::int
    from public.profiles
   where referred_by = auth.uid();
$$;

revoke all on function public.rutte_register_referral(text) from public, anon;
revoke all on function public.rutte_my_referrals() from public, anon;
grant execute on function public.rutte_register_referral(text) to authenticated;
grant execute on function public.rutte_my_referrals() to authenticated;

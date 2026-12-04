create extension if not exists pgcrypto;

create table if not exists public.families (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 120),
  invite_code text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  family_id uuid not null references public.families(id) on delete restrict,
  full_name text not null,
  email text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete restrict,
  type text not null check (type in ('income', 'expense')),
  amount numeric(12, 2) not null check (amount > 0),
  description text not null check (length(trim(description)) between 1 and 120),
  category text not null check (category in ('Alimentação', 'Moradia', 'Transporte', 'Contas Fixas', 'Lazer', 'Saúde', 'Salário', 'Outros')),
  payment_method text not null check (payment_method in ('PIX', 'Cartão de Crédito', 'Cartão de Débito', 'Dinheiro')),
  date date not null,
  created_at timestamptz not null default now()
);

create index if not exists profiles_family_id_idx on public.profiles(family_id);
create index if not exists transactions_family_date_idx on public.transactions(family_id, date desc, created_at desc);
create index if not exists transactions_user_id_idx on public.transactions(user_id);

create or replace function public.current_user_family_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select p.family_id
  from public.profiles as p
  where p.id = (select auth.uid())
  limit 1
$$;

revoke all on function public.current_user_family_id() from public;
grant execute on function public.current_user_family_id() to authenticated;

create or replace function public.create_profile_and_family()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  requested_invite text;
  requested_family text;
  new_family_id uuid;
  new_invite_code text;
  full_name_value text;
begin
  full_name_value := nullif(trim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), '');
  if full_name_value is null then
    raise exception 'Informe seu nome completo para criar sua conta.';
  end if;

  requested_invite := upper(trim(coalesce(new.raw_user_meta_data ->> 'invite_code', '')));
  if requested_invite <> '' then
    select f.id into new_family_id
    from public.families as f
    where upper(f.invite_code) = requested_invite;

    if new_family_id is null then
      raise exception 'Código de convite inválido.';
    end if;
  else
    requested_family := nullif(trim(coalesce(new.raw_user_meta_data ->> 'family_name', '')), '');
    if requested_family is null then
      raise exception 'Informe o nome da família ou um código de convite.';
    end if;

    loop
      new_invite_code := upper(encode(extensions.gen_random_bytes(3), 'hex'));
      exit when not exists (select 1 from public.families where invite_code = new_invite_code);
    end loop;

    insert into public.families (name, invite_code)
    values (requested_family, new_invite_code)
    returning id into new_family_id;
  end if;

  insert into public.profiles (id, family_id, full_name, email)
  values (new.id, new_family_id, full_name_value, coalesce(new.email, ''));

  return new;
end;
$$;

drop trigger if exists on_auth_user_created_olikasa on auth.users;
create trigger on_auth_user_created_olikasa
  after insert on auth.users
  for each row execute function public.create_profile_and_family();

alter table public.families enable row level security;
alter table public.profiles enable row level security;
alter table public.transactions enable row level security;

drop policy if exists "Family members can view their family" on public.families;
create policy "Family members can view their family"
  on public.families for select to authenticated
  using (id = (select public.current_user_family_id()));

drop policy if exists "Family members can view family profiles" on public.profiles;
create policy "Family members can view family profiles"
  on public.profiles for select to authenticated
  using (family_id = (select public.current_user_family_id()));

drop policy if exists "Users can update their own profile" on public.profiles;
create policy "Users can update their own profile"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()) and family_id = (select public.current_user_family_id()))
  with check (id = (select auth.uid()) and family_id = (select public.current_user_family_id()));

drop policy if exists "Family members can view transactions" on public.transactions;
create policy "Family members can view transactions"
  on public.transactions for select to authenticated
  using (family_id = (select public.current_user_family_id()));

drop policy if exists "Family members can create transactions" on public.transactions;
create policy "Family members can create transactions"
  on public.transactions for insert to authenticated
  with check (
    family_id = (select public.current_user_family_id())
    and user_id = (select auth.uid())
  );

drop policy if exists "Family members can update transactions" on public.transactions;
create policy "Family members can update transactions"
  on public.transactions for update to authenticated
  using (family_id = (select public.current_user_family_id()))
  with check (family_id = (select public.current_user_family_id()));

drop policy if exists "Family members can delete transactions" on public.transactions;
create policy "Family members can delete transactions"
  on public.transactions for delete to authenticated
  using (family_id = (select public.current_user_family_id()));

grant select on public.families, public.profiles, public.transactions to authenticated;
grant update (full_name, email) on public.profiles to authenticated;
grant insert, update, delete on public.transactions to authenticated;

-- Fase 4: mensalidades e pagamentos

do $$ begin
  create type public.fee_ledger_kind as enum ('payment', 'waiver', 'refund', 'adjustment_credit', 'adjustment_debit');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.payment_method as enum ('pix', 'cash', 'transfer', 'card', 'other');
exception when duplicate_object then null;
end $$;

create table if not exists public.app_settings (
  id integer primary key default 1,
  default_monthly_fee numeric(12,2) not null default 0,
  updated_at timestamptz not null default now(),
  constraint app_settings_singleton check (id = 1),
  constraint app_settings_default_fee_nonneg check (default_monthly_fee >= 0)
);

insert into public.app_settings (id, default_monthly_fee)
values (1, 0)
on conflict (id) do nothing;

create trigger app_settings_set_updated_at
before update on public.app_settings
for each row execute function public.set_updated_at();

create table if not exists public.monthly_fees (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.players(id) on delete restrict,
  competence char(7) not null, -- YYYY-MM
  amount numeric(12,2) not null,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint monthly_fees_player_competence_unique unique (player_id, competence),
  constraint monthly_fees_amount_nonneg check (amount >= 0),
  constraint monthly_fees_competence_format check (competence ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  constraint monthly_fees_notes_length check (notes is null or char_length(notes) <= 500)
);

create index if not exists monthly_fees_player_id_idx on public.monthly_fees (player_id);
create index if not exists monthly_fees_competence_idx on public.monthly_fees (competence);

create trigger monthly_fees_set_updated_at
before update on public.monthly_fees
for each row execute function public.set_updated_at();

create table if not exists public.fee_ledger_entries (
  id uuid primary key default gen_random_uuid(),
  monthly_fee_id uuid not null references public.monthly_fees(id) on delete restrict,
  player_id uuid not null references public.players(id) on delete restrict,
  kind public.fee_ledger_kind not null,
  amount numeric(12,2) not null,
  paid_at date,
  method public.payment_method,
  notes text,
  created_at timestamptz not null default now(),
  constraint fee_ledger_entries_amount_positive check (amount > 0),
  constraint fee_ledger_entries_notes_length check (notes is null or char_length(notes) <= 500),
  constraint fee_ledger_entries_payment_has_date check (kind <> 'payment' or paid_at is not null),
  constraint fee_ledger_entries_payment_has_method check (kind <> 'payment' or method is not null)
);

create index if not exists fee_ledger_entries_fee_id_idx on public.fee_ledger_entries (monthly_fee_id);
create index if not exists fee_ledger_entries_player_id_idx on public.fee_ledger_entries (player_id);
create index if not exists fee_ledger_entries_kind_idx on public.fee_ledger_entries (kind);
create index if not exists fee_ledger_entries_paid_at_idx on public.fee_ledger_entries (paid_at);

-- RLS
alter table public.app_settings enable row level security;
alter table public.monthly_fees enable row level security;
alter table public.fee_ledger_entries enable row level security;

create policy "app_settings_select_admin" on public.app_settings for select to authenticated using (public.is_admin());
create policy "app_settings_insert_admin" on public.app_settings for insert to authenticated with check (public.is_admin());
create policy "app_settings_update_admin" on public.app_settings for update to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "monthly_fees_select_admin" on public.monthly_fees for select to authenticated using (public.is_admin());
create policy "monthly_fees_insert_admin" on public.monthly_fees for insert to authenticated with check (public.is_admin());
create policy "monthly_fees_update_admin" on public.monthly_fees for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "monthly_fees_delete_admin" on public.monthly_fees for delete to authenticated using (public.is_admin());

create policy "fee_ledger_entries_select_admin" on public.fee_ledger_entries for select to authenticated using (public.is_admin());
create policy "fee_ledger_entries_insert_admin" on public.fee_ledger_entries for insert to authenticated with check (public.is_admin());
create policy "fee_ledger_entries_update_admin" on public.fee_ledger_entries for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "fee_ledger_entries_delete_admin" on public.fee_ledger_entries for delete to authenticated using (public.is_admin());

grant select, insert, update on public.app_settings to authenticated;
grant select, insert, update, delete on public.monthly_fees to authenticated;
grant select, insert, update, delete on public.fee_ledger_entries to authenticated;

-- Balance guard: prevent entries that would make fee balance negative
create or replace function public.validate_fee_ledger_balance()
returns trigger
language plpgsql
as $$
declare
  fee_amount numeric(12,2);
  current_balance numeric(12,2);
  delta numeric(12,2);
  next_balance numeric(12,2);
begin
  select mf.amount into fee_amount
  from public.monthly_fees mf
  where mf.id = new.monthly_fee_id
  for update;

  if fee_amount is null then
    raise exception 'Cobrança não encontrada';
  end if;

  select
    fee_amount
    + coalesce(sum(case when e.kind in ('refund','adjustment_debit') then e.amount else 0 end), 0)
    - coalesce(sum(case when e.kind in ('payment','waiver','adjustment_credit') then e.amount else 0 end), 0)
  into current_balance
  from public.fee_ledger_entries e
  where e.monthly_fee_id = new.monthly_fee_id
    and e.id <> coalesce(new.id, '00000000-0000-0000-0000-000000000000'::uuid);

  if new.kind in ('refund','adjustment_debit') then
    delta := new.amount;
  else
    delta := -new.amount;
  end if;

  next_balance := current_balance + delta;
  if next_balance < 0 then
    raise exception 'Lançamento deixaria saldo negativo (saldo atual: %, tentativa: %)', current_balance, next_balance;
  end if;

  return new;
end;
$$;

create trigger fee_ledger_entries_validate_balance
before insert or update on public.fee_ledger_entries
for each row execute function public.validate_fee_ledger_balance();

create or replace function public.validate_monthly_fee_amount_change()
returns trigger
language plpgsql
as $$
declare
  current_balance numeric(12,2);
  next_balance numeric(12,2);
begin
  if new.amount = old.amount then
    return new;
  end if;

  select
    old.amount
    + coalesce(sum(case when e.kind in ('refund','adjustment_debit') then e.amount else 0 end), 0)
    - coalesce(sum(case when e.kind in ('payment','waiver','adjustment_credit') then e.amount else 0 end), 0)
  into current_balance
  from public.fee_ledger_entries e
  where e.monthly_fee_id = old.id;

  next_balance := current_balance - old.amount + new.amount;
  if next_balance < 0 then
    raise exception 'Alteração de valor deixaria saldo negativo (%)', next_balance;
  end if;

  return new;
end;
$$;

create trigger monthly_fees_validate_amount_change
before update on public.monthly_fees
for each row execute function public.validate_monthly_fee_amount_change();

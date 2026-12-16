-- Appli CV Cyber : comptes, abonnements, quota IA journalier par cyber.

create table public.cybers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  owner_user_id uuid not null,
  daily_ai_limit int not null default 30 check (daily_ai_limit >= 0),
  plan text not null default 'standard'
);
create index cybers_owner_idx on public.cybers(owner_user_id);

create table public.subscriptions (
  cyber_id uuid primary key references public.cybers(id) on delete cascade,
  paid_until date not null
);

create table public.ai_usage (
  cyber_id uuid not null references public.cybers(id) on delete cascade,
  day date not null,
  count int not null default 0 check (count >= 0),
  primary key (cyber_id, day)
);

create table public.admins (
  user_id uuid primary key
);

-- Rôle admin, lu sans passer par la RLS de admins.
create function public.is_admin() returns boolean
language sql stable security definer set search_path = public as
$$ select exists(select 1 from public.admins where user_id = auth.uid()) $$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

alter table public.cybers enable row level security;
alter table public.subscriptions enable row level security;
alter table public.ai_usage enable row level security;
alter table public.admins enable row level security;

-- Droits : lecture pour les connectés ; écriture limitée aux admins (cybers, subscriptions).
-- ai_usage n'est jamais écrit par un client : seul consume_ai (service role) l'écrit.
revoke all on public.cybers, public.subscriptions, public.ai_usage, public.admins from anon, authenticated;
grant select on public.cybers, public.subscriptions, public.ai_usage to authenticated;
grant insert, update on public.cybers, public.subscriptions to authenticated;
grant all on public.cybers, public.subscriptions, public.ai_usage, public.admins to service_role;

create policy cybers_read on public.cybers for select to authenticated
  using (owner_user_id = auth.uid() or public.is_admin());
create policy cybers_admin_write on public.cybers for insert to authenticated
  with check (public.is_admin());
create policy cybers_admin_update on public.cybers for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy subscriptions_read on public.subscriptions for select to authenticated
  using (public.is_admin() or exists (select 1 from public.cybers c where c.id = cyber_id and c.owner_user_id = auth.uid()));
create policy subscriptions_admin_write on public.subscriptions for insert to authenticated
  with check (public.is_admin());
create policy subscriptions_admin_update on public.subscriptions for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy ai_usage_read on public.ai_usage for select to authenticated
  using (public.is_admin() or exists (select 1 from public.cybers c where c.id = cyber_id and c.owner_user_id = auth.uid()));

-- Décompte atomique : un seul UPDATE conditionnel. Deux postes concurrents sur la
-- dernière unité : le second attend le verrou de ligne, revoit count = limit, n'écrit rien.
create function public.consume_ai(p_cyber uuid)
returns table(ok boolean, used int, "limit" int)
language plpgsql security definer set search_path = public as $$
#variable_conflict use_column
declare
  v_day date := (now() at time zone 'utc')::date;  -- minuit Abidjan = minuit UTC
  v_limit int;
  v_used int;
begin
  select c.daily_ai_limit into v_limit from public.cybers c where c.id = p_cyber;
  if v_limit is null then
    raise exception 'cyber inconnu: %', p_cyber;
  end if;

  insert into public.ai_usage(cyber_id, day, count) values (p_cyber, v_day, 0)
    on conflict (cyber_id, day) do nothing;

  update public.ai_usage u set count = u.count + 1
    where u.cyber_id = p_cyber and u.day = v_day and u.count < v_limit
    returning u.count into v_used;

  if v_used is not null then
    return query select true, v_used, v_limit;
  else
    select u.count into v_used from public.ai_usage u where u.cyber_id = p_cyber and u.day = v_day;
    return query select false, v_used, v_limit;
  end if;
end $$;
revoke all on function public.consume_ai(uuid) from public, anon, authenticated;
grant execute on function public.consume_ai(uuid) to service_role;

-- Rend l'unité consommée quand l'appel IA échoue. Jamais sous 0.
create function public.refund_ai(p_cyber uuid)
returns table(used int, "limit" int)
language plpgsql security definer set search_path = public as $$
#variable_conflict use_column
declare v_day date := (now() at time zone 'utc')::date;
begin
  update public.ai_usage u set count = greatest(u.count - 1, 0)
    where u.cyber_id = p_cyber and u.day = v_day;
  return query select coalesce((select u.count from public.ai_usage u where u.cyber_id = p_cyber and u.day = v_day), 0),
                      (select c.daily_ai_limit from public.cybers c where c.id = p_cyber);
end $$;
revoke all on function public.refund_ai(uuid) from public, anon, authenticated;
grant execute on function public.refund_ai(uuid) to service_role;

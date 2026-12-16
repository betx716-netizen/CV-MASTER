-- Espace admin : création de cyber, prolongation d'abonnement, limite IA, liste.
-- Tout est réservé aux admins (table admins) ; le reste des utilisateurs reçoit 42501.
-- is_admin() existe déjà (0001_init.sql).

create function public.admin_assert() returns void
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then
    raise exception 'Accès réservé aux administrateurs' using errcode = 'insufficient_privilege';
  end if;
end $$;
revoke all on function public.admin_assert() from public, anon, authenticated;

-- Le compte de connexion (auth.users) doit exister : Guy le crée d'abord dans le tableau de bord Supabase.
create function public.admin_create_cyber(p_name text, p_email text) returns uuid
language plpgsql security definer set search_path = public, auth as $$
declare
  v_user uuid;
  v_id uuid;
begin
  perform public.admin_assert();
  if coalesce(btrim(p_name), '') = '' then
    raise exception 'Le nom du cyber est obligatoire';
  end if;
  select u.id into v_user from auth.users u where lower(u.email) = lower(btrim(p_email)) limit 1;
  if v_user is null then
    raise exception 'Compte introuvable : créez d''abord l''utilisateur dans Supabase';
  end if;
  if exists (select 1 from public.cybers c where c.owner_user_id = v_user) then
    raise exception 'Ce compte a déjà un cyber';
  end if;
  insert into public.cybers(name, owner_user_id) values (btrim(p_name), v_user) returning id into v_id;
  return v_id;
end $$;

-- Prolonge de p_months : part d'aujourd'hui si expiré ou absent, de paid_until si encore actif. Un seul UPSERT atomique.
create function public.admin_extend(p_cyber uuid, p_months int) returns date
language plpgsql security definer set search_path = public as $$
declare
  v_today date := (now() at time zone 'utc')::date;
  v_until date;
begin
  perform public.admin_assert();
  if p_months is null or p_months < 1 or p_months > 36 then
    raise exception 'Durée invalide (1 à 36 mois)';
  end if;
  if not exists (select 1 from public.cybers c where c.id = p_cyber) then
    raise exception 'Cyber inconnu';
  end if;
  insert into public.subscriptions as s(cyber_id, paid_until)
    values (p_cyber, (v_today + make_interval(months => p_months))::date)
  on conflict (cyber_id) do update
    set paid_until = (greatest(s.paid_until, v_today) + make_interval(months => p_months))::date
  returning s.paid_until into v_until;
  return v_until;
end $$;

create function public.admin_set_limit(p_cyber uuid, p_limit int) returns int
language plpgsql security definer set search_path = public as $$
begin
  perform public.admin_assert();
  if p_limit is null or p_limit < 0 or p_limit > 1000 then
    raise exception 'Limite invalide (0 à 1000)';
  end if;
  update public.cybers set daily_ai_limit = p_limit where id = p_cyber;
  if not found then
    raise exception 'Cyber inconnu';
  end if;
  return p_limit;
end $$;

create function public.admin_list_cybers()
returns table(id uuid, name text, owner_email text, paid_until date, daily_ai_limit int, used_today int)
language plpgsql stable security definer set search_path = public, auth as $$
#variable_conflict use_column
begin
  perform public.admin_assert();
  return query
    select c.id, c.name, u.email::text, s.paid_until, c.daily_ai_limit,
           coalesce(a.count, 0)
      from public.cybers c
      left join auth.users u on u.id = c.owner_user_id
      left join public.subscriptions s on s.cyber_id = c.id
      left join public.ai_usage a on a.cyber_id = c.id and a.day = (now() at time zone 'utc')::date
     order by c.name;
end $$;

revoke all on function public.admin_create_cyber(text, text), public.admin_extend(uuid, int),
  public.admin_set_limit(uuid, int), public.admin_list_cybers() from public, anon;
grant execute on function public.admin_create_cyber(text, text), public.admin_extend(uuid, int),
  public.admin_set_limit(uuid, int), public.admin_list_cybers() to authenticated;

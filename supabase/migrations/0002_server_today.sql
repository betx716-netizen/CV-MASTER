-- Date serveur (UTC = minuit Abidjan) pour l'abonnement hors ligne : l'appli n'a pas à se fier à l'horloge du PC.
create function public.server_today() returns date
language sql stable as
$$ select (now() at time zone 'utc')::date $$;
revoke all on function public.server_today() from public, anon;
grant execute on function public.server_today() to authenticated;

-- Run after 010_pitch.sql, once the new pages are published.
--
-- A host page or slide deck left open from the earlier door game still calls sim_team_host. It must not be
-- able to start a game that today's phones cannot read, so Start and "open a round" are refused with a
-- readable reason. Every other action (Reset above all, and the table set-up) is passed on to the new game.
create or replace function public.sim_team_host(p_code text, p_pin text, p_action text, p_arg jsonb default '{}'::jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if p_action in ('start', 'open') then
    raise exception 'this page is out of date: reload it, then press Reset game';
  end if;
  return public.sim_pitch_host(p_code, p_pin, p_action, p_arg);
end $$;

revoke all on function public.sim_team_host(text, text, text, jsonb) from public;
grant execute on function public.sim_team_host(text, text, text, jsonb) to anon, authenticated;

notify pgrst, 'reload schema';

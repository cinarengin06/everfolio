-- Public presentations can play built-in tracks only. No device song identifiers.
alter table public.published_portfolios
  drop constraint if exists published_portfolios_theme_check,
  add constraint published_portfolios_theme_check check (theme between 0 and 10),
  add column if not exists theme_music boolean not null default false;
grant insert(theme_music), update(theme_music) on public.published_portfolios to authenticated;

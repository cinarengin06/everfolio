begin;
-- Public JPEG copies only. Ownership and deletion follow the publication row.
alter table public.published_portfolios
  add column if not exists gallery text[] not null default '{}' check (
    cardinality(gallery)<=24 and octet_length(array_to_string(gallery,''))<=12000000
  ),
  add column if not exists thumbnail text check (octet_length(thumbnail)<=200000),
  add column if not exists theme smallint not null default 0 check (theme between 0 and 2);
grant insert(gallery,thumbnail,theme), update(gallery,thumbnail,theme)
  on public.published_portfolios to authenticated;
commit;

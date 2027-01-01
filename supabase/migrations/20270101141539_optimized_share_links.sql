begin;

alter table public.portfolio_links
  add column if not exists content_fingerprint text,
  add column if not exists format_version smallint
    not null default 1,
  add column if not exists created_at timestamptz;

alter table public.portfolio_links
  alter column created_at set default now(),
  alter column expires_at
    set default (now() + interval '30 days');

create index if not exists portfolio_links_reuse_idx
  on public.portfolio_links
  (portfolio_id, content_fingerprint, expires_at desc)
  where format_version = 2;

create index if not exists portfolio_links_expiry_idx
  on public.portfolio_links (expires_at);





create or replace function private.enforce_share_expiry()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.created_at := now();
  new.expires_at := least(
    coalesce(new.expires_at, now() + interval '30 days'),
    now() + interval '30 days'
  );
  return new;
end;
$$;

revoke all on function private.enforce_share_expiry()
  from public, anon, authenticated;

drop trigger if exists enforce_share_expiry
  on public.portfolio_links;

create trigger enforce_share_expiry
before insert on public.portfolio_links
for each row
execute function private.enforce_share_expiry();


create or replace function public.create_share_link(target uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  book public.portfolios%rowtype;
  manifest jsonb;
  existing_id uuid;
  fingerprint text;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  select p.* into book
  from public.portfolios p
  join public.students s on s.id = p.student_id
  join public.family_members fm on fm.family_id = s.family_id
  where p.id = target
    and s.archived_at is null
    and fm.user_id = auth.uid()
    and fm.status = 'active'
    and fm.role in ('owner', 'editor')
    and (
      not (p.settings ? 'memoryShare')
      or p.owner_id = auth.uid()
    );

  if not found then
    raise exception 'Access denied';
  end if;

  perform pg_advisory_xact_lock(
    hashtextextended(target::text, 0)
  );

  select jsonb_build_object(
    'version', 2,
    'title', book.title,
    'theme', coalesce(book.settings->'theme', '0'::jsonb),
    'theme_music', coalesce(book.settings->>'music' = 'theme', false),
    'sections', coalesce(jsonb_agg(
      jsonb_build_object(
        'moment_id', m.id,
        'title', case
          when book.settings ? 'memoryShare' then ''
          else coalesce(book.settings->'edits'->(m.id::text)->>'title', m.title)
        end,
        'date', m.event_date,
        'text', concat_ws(E'\\n',
          coalesce(book.settings->'edits'->(m.id::text)->>'description', m.description),
          (select string_agg('#' || tag, ' ') from unnest(m.tags) tag)
        ),
        'assets', (
          select coalesce(jsonb_agg(
            jsonb_build_object(
              'id', a.id,
              'type', a.mime,
              'revision', encode(sha256(convert_to(a.storage_key, 'UTF8')), 'hex')
            ) order by a.storage_key
          ), '[]'::jsonb)
          from public.assets a
          where a.moment_id = m.id
            and a.status = 'ready'
        )
      ) order by entry.position
    ), '[]'::jsonb)
  ) into manifest
  from jsonb_array_elements_text(book.settings->'ids')
    with ordinality as entry(id, position)
  join public.moments m on m.id::text = entry.id
  where m.student_id = book.student_id
    and m.status = 'published';

  if jsonb_array_length(manifest->'sections') = 0 then
    raise exception 'No shareable entries';
  end if;

  fingerprint := encode(
    sha256(convert_to(manifest::text, 'UTF8')),
    'hex'
  );

  select l.id into existing_id
  from public.portfolio_links l
  where l.portfolio_id = target
    and l.format_version = 2
    and l.content_fingerprint = fingerprint
    and l.expires_at > now()
  order by l.expires_at desc
  limit 1;

  if existing_id is not null then
    return existing_id;
  end if;

  insert into public.portfolio_links (
    portfolio_id, expires_at, snapshot,
    content_fingerprint, format_version
  ) values (
    target, now() + interval '30 days',
    manifest, fingerprint, 2
  )
  returning id into existing_id;

  return existing_id;
end;
$$;

revoke all on function public.create_share_link(uuid)
  from public, anon, authenticated;

grant execute on function public.create_share_link(uuid)
  to authenticated;


create or replace function public.resolve_share_media(token uuid)
returns table (
  asset_id uuid,
  storage_key text,
  mime text,
  ttl integer
)
language sql
stable
security definer
set search_path = ''
as $$
  select distinct
    a.id,
    a.storage_key,
    a.mime,
    least(3600, greatest(0,
      floor(extract(epoch from (l.expires_at - now())))
    ))::integer
  from public.portfolio_links l
  join public.portfolios p on p.id = l.portfolio_id
  join public.students s on s.id = p.student_id
  join public.family_members fm
    on fm.family_id = s.family_id
    and fm.user_id = p.owner_id
  cross join lateral
    jsonb_array_elements(l.snapshot->'sections') section
  cross join lateral
    jsonb_array_elements(section->'assets') asset
  join public.moments m
    on m.id::text = section->>'moment_id'
    and m.student_id = p.student_id
  join public.assets a
    on a.id::text = asset->>'id'
    and a.moment_id = m.id
  where l.id = token
    and l.format_version = 2
    and l.expires_at > now() + interval '1 second'
    and s.archived_at is null
    and fm.status = 'active'
    and m.status = 'published'
    and a.status = 'ready'
    and a.mime = asset->>'type'
    and encode(
      sha256(convert_to(a.storage_key, 'UTF8')),
      'hex'
    ) = asset->>'revision';
$$;

revoke all on function public.resolve_share_media(uuid)
  from public, anon, authenticated;

grant execute on function public.resolve_share_media(uuid)
  to service_role;




-- Legacy clients can only insert legacy snapshot fields.
revoke insert, update on public.portfolio_links
  from public, anon, authenticated;

revoke insert (
  id, portfolio_id, expires_at, snapshot,
  content_fingerprint, format_version, created_at
) on public.portfolio_links
  from public, anon, authenticated;

grant insert (portfolio_id, expires_at, snapshot)
  on public.portfolio_links to authenticated;


grant execute on function public.read_presentation(uuid)
  to service_role;

commit;

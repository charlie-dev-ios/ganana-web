-- 記録項目（trackers / tracker_fields）と記録（entries / entry_values）
-- 設計: docs/data-model.md, docs/adr/0004-record-data-model.md

-- ============================================================
-- 型
-- ============================================================

-- 記録を期待する頻度。欠けの判定に使う
create type public.tracker_cadence as enum ('daily', 'weekly', 'monthly', 'irregular');

-- フィールドの型。まずは数値のみ
create type public.field_type as enum ('number');

-- ============================================================
-- 記録項目
-- ============================================================

create table public.trackers (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name        text not null check (char_length(name) between 1 and 100),
  cadence     public.tracker_cadence not null,
  created_at  timestamptz not null default now(),
  -- アーカイブした日時。記録を残したまま一覧から外す
  archived_at timestamptz,
  -- 子テーブルから (id, user_id) で参照し、持ち主の一致を制約で保証する
  unique (id, user_id)
);

comment on table public.trackers is '記録項目。1 つ以上のフィールドを持つ。削除するとフィールドと記録（履歴を含む）も消える';

create table public.tracker_fields (
  id          uuid primary key default gen_random_uuid(),
  tracker_id  uuid not null,
  user_id     uuid not null default auth.uid(),
  name        text not null check (char_length(name) between 1 and 100),
  type        public.field_type not null,
  -- 既定の単位。記録時の単位は entry_values.unit に残す
  unit        text check (char_length(unit) between 1 and 20),
  position    integer not null default 0,
  created_at  timestamptz not null default now(),
  archived_at timestamptz,
  foreign key (tracker_id, user_id) references public.trackers (id, user_id) on delete cascade,
  unique (id, tracker_id)
);

comment on table public.tracker_fields is '記録項目のフィールド（体重、回数など）。削除は delete_field を通す';

create index tracker_fields_tracker_id_idx on public.tracker_fields (tracker_id, position);

-- ============================================================
-- 記録（追記のみ）
-- ============================================================

-- 1 行が記録の 1 バージョン。編集・削除は新しいバージョンの追記で表す
-- 行が消えるのは、記録項目・フィールド・ユーザーを削除したときだけ
create table public.entries (
  id          uuid primary key default gen_random_uuid(),
  -- 論理的な記録の ID。バージョン間で共通
  entry_id    uuid not null default gen_random_uuid(),
  version     integer not null check (version >= 1),
  tracker_id  uuid not null,
  user_id     uuid not null default auth.uid(),
  occurred_at timestamptz not null,
  -- 入力時の IANA タイムゾーン
  timezone    text not null,
  -- timezone での occurred_at の日付。欠けの判定に使う
  local_date  date not null,
  -- 記録元。連携を追加するまでは manual のみ
  source      text not null default 'manual' check (source = 'manual'),
  -- 削除済みを表すバージョン（値を持たない）
  deleted     boolean not null default false,
  created_at  timestamptz not null default now(),
  unique (entry_id, version),
  unique (id, tracker_id),
  check (not (deleted and version = 1)),
  foreign key (tracker_id, user_id) references public.trackers (id, user_id) on delete cascade
);

comment on table public.entries is '記録のバージョン。追記のみで、更新・削除しない';

create index entries_tracker_local_date_idx on public.entries (tracker_id, local_date);

-- 1 バージョンが持つ値。各バージョンは値の全体を持つ（差分ではない）
create table public.entry_values (
  entry_version_id uuid not null,
  field_id         uuid not null,
  tracker_id       uuid not null,
  user_id          uuid not null default auth.uid(),
  -- numeric は入力の桁（70.50 の末尾の 0 など）を保つ
  value            numeric not null check (value not in ('NaN', 'Infinity', '-Infinity')),
  -- 入力時の単位。変換しない
  unit             text check (char_length(unit) between 1 and 20),
  primary key (entry_version_id, field_id),
  foreign key (entry_version_id, tracker_id) references public.entries (id, tracker_id) on delete cascade,
  foreign key (field_id, tracker_id) references public.tracker_fields (id, tracker_id),
  foreign key (tracker_id, user_id) references public.trackers (id, user_id) on delete cascade
);

comment on table public.entry_values is '記録のバージョンが持つフィールドの値。追記のみ';

-- 現在の記録（各記録の最新バージョンのうち、削除済みでないもの）
create view public.current_entries with (security_invoker = true) as
select *
from (
  select distinct on (entry_id) *
  from public.entries
  order by entry_id, version desc
) latest
where not deleted;

comment on view public.current_entries is '各記録の最新バージョン（削除済みを除く）';

-- ============================================================
-- 権限と RLS
-- ============================================================

alter table public.trackers enable row level security;
alter table public.tracker_fields enable row level security;
alter table public.entries enable row level security;
alter table public.entry_values enable row level security;

-- Supabase の既定の権限を取り消し、必要なものだけを付与する
revoke all on public.trackers, public.tracker_fields, public.entries, public.entry_values, public.current_entries
  from anon, authenticated;

-- 記録項目: 読み取り・作成・一部の列の更新・削除
-- 削除はフィールドと記録（履歴を含む）を道連れにする。残したい場合はアーカイブする
grant select, insert, delete on public.trackers to authenticated;
grant update (name, cadence, archived_at) on public.trackers to authenticated;
grant select, insert on public.tracker_fields to authenticated;
grant update (name, unit, position, archived_at) on public.tracker_fields to authenticated;

-- 記録: 読み取りのみ。書き込みは下の関数を通す
grant select on public.entries, public.entry_values, public.current_entries to authenticated;

create policy "自分の記録項目を読める" on public.trackers
  for select to authenticated using (user_id = (select auth.uid()));
create policy "自分の記録項目を作れる" on public.trackers
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "自分の記録項目を更新できる" on public.trackers
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy "自分の記録項目を削除できる" on public.trackers
  for delete to authenticated using (user_id = (select auth.uid()));

create policy "自分のフィールドを読める" on public.tracker_fields
  for select to authenticated using (user_id = (select auth.uid()));
create policy "自分のフィールドを作れる" on public.tracker_fields
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "自分のフィールドを更新できる" on public.tracker_fields
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy "自分の記録を読める" on public.entries
  for select to authenticated using (user_id = (select auth.uid()));
create policy "自分の記録の値を読める" on public.entry_values
  for select to authenticated using (user_id = (select auth.uid()));

-- ============================================================
-- 記録の書き込み
-- ============================================================
-- バージョンと値を 1 トランザクションで追記するため、関数を通して書き込む。
-- security definer で RLS を越えるため、持ち主の確認をこの中で行う。
-- エラーコード PTxxx は PostgREST が HTTP ステータス xxx として返す。

-- 内部用の関数を置くスキーマ。API（PostgREST）には公開しない
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- バージョンを 1 つ追記する（内部用）
create function private.append_entry_version(
  p_entry_id    uuid,
  p_version     integer,
  p_tracker_id  uuid,
  p_occurred_at timestamptz,
  p_timezone    text,
  p_values      jsonb,
  p_deleted     boolean
) returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id    uuid := auth.uid();
  v_version_id uuid;
begin
  if v_user_id is null then
    raise exception 'ログインが必要です' using errcode = '42501';
  end if;

  if not exists (
    select 1 from public.trackers where id = p_tracker_id and user_id = v_user_id
  ) then
    raise exception '記録項目が見つかりません' using errcode = 'PT404';
  end if;

  if not exists (select 1 from pg_catalog.pg_timezone_names where name = p_timezone) then
    raise exception 'タイムゾーンが不正です: %', p_timezone using errcode = 'PT422';
  end if;

  if not p_deleted and (jsonb_typeof(p_values) is distinct from 'array' or jsonb_array_length(p_values) = 0) then
    raise exception '値を 1 つ以上指定してください' using errcode = 'PT422';
  end if;

  insert into public.entries (entry_id, version, tracker_id, user_id, occurred_at, timezone, local_date, deleted)
  values (
    p_entry_id, p_version, p_tracker_id, v_user_id, p_occurred_at, p_timezone,
    (p_occurred_at at time zone p_timezone)::date, p_deleted
  )
  returning id into v_version_id;

  if not p_deleted then
    insert into public.entry_values (entry_version_id, field_id, tracker_id, user_id, value, unit)
    select v_version_id, (item ->> 'field_id')::uuid, p_tracker_id, v_user_id,
           (item ->> 'value')::numeric, item ->> 'unit'
    from jsonb_array_elements(p_values) as item;
  end if;
end;
$$;

-- 記録の最新バージョンを返す。編集のもとにしたバージョンが最新でなければ衝突とする
create function private.latest_entry_version(p_entry_id uuid, p_base_version integer)
returns public.entries
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_latest public.entries;
begin
  select * into v_latest
  from public.entries
  where entry_id = p_entry_id and user_id = auth.uid()
  order by version desc
  limit 1;

  if v_latest.id is null then
    raise exception '記録が見つかりません' using errcode = 'PT404';
  end if;

  if v_latest.version <> p_base_version then
    raise exception '記録は他の操作で更新されています（最新: %）', v_latest.version using errcode = 'PT409';
  end if;

  return v_latest;
end;
$$;

-- 記録する。記録の ID を返す
-- p_values: [{"field_id": uuid, "value": 数値または数値の文字列, "unit": 文字列（任意）}]
create function public.record_entry(
  p_tracker_id  uuid,
  p_occurred_at timestamptz,
  p_timezone    text,
  p_values      jsonb
) returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_entry_id uuid := gen_random_uuid();
begin
  perform private.append_entry_version(v_entry_id, 1, p_tracker_id, p_occurred_at, p_timezone, p_values, false);
  return v_entry_id;
end;
$$;

-- 記録を編集する（値の全体を指定する）。新しいバージョン番号を返す
create function public.revise_entry(
  p_entry_id     uuid,
  p_base_version integer,
  p_occurred_at  timestamptz,
  p_timezone     text,
  p_values       jsonb
) returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_latest public.entries := private.latest_entry_version(p_entry_id, p_base_version);
begin
  perform private.append_entry_version(
    p_entry_id, v_latest.version + 1, v_latest.tracker_id, p_occurred_at, p_timezone, p_values, false
  );
  return v_latest.version + 1;
end;
$$;

-- 記録を削除する（削除済みのバージョンを追記する）。新しいバージョン番号を返す
create function public.delete_entry(p_entry_id uuid, p_base_version integer)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_latest public.entries := private.latest_entry_version(p_entry_id, p_base_version);
begin
  perform private.append_entry_version(
    p_entry_id, v_latest.version + 1, v_latest.tracker_id, v_latest.occurred_at, v_latest.timezone, null, true
  );
  return v_latest.version + 1;
end;
$$;

-- フィールドを削除する。そのフィールドの値は履歴を含めて消える。
-- 値が空になる記録（空の記録は「未記録」と区別がつかない）は、記録ごと履歴を含めて消す:
--   - 削除済みでない記録で、最新バージョンの値が空になるもの
--   - 削除済みの記録で、どのバージョンにも値が残らないもの
create function public.delete_field(p_field_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id    uuid := auth.uid();
  v_tracker_id uuid;
begin
  if v_user_id is null then
    raise exception 'ログインが必要です' using errcode = '42501';
  end if;

  select tracker_id into v_tracker_id
  from public.tracker_fields
  where id = p_field_id and user_id = v_user_id;

  if v_tracker_id is null then
    raise exception 'フィールドが見つかりません' using errcode = 'PT404';
  end if;

  delete from public.entry_values where field_id = p_field_id;
  delete from public.tracker_fields where id = p_field_id;

  delete from public.entries
  where entry_id in (
    select latest.entry_id
    from (
      select distinct on (entry_id) id, entry_id, deleted
      from public.entries
      where tracker_id = v_tracker_id
      order by entry_id, version desc
    ) latest
    where (
      not latest.deleted
      and not exists (select 1 from public.entry_values v where v.entry_version_id = latest.id)
    ) or (
      latest.deleted
      and not exists (
        select 1
        from public.entries past
        join public.entry_values v on v.entry_version_id = past.id
        where past.entry_id = latest.entry_id
      )
    )
  );
end;
$$;

-- 内部用の関数は直接呼べないようにする（スキーマの権限に加えて念のため）
revoke all on function private.append_entry_version(uuid, integer, uuid, timestamptz, text, jsonb, boolean)
  from public, anon, authenticated;
revoke all on function private.latest_entry_version(uuid, integer) from public, anon, authenticated;

revoke all on function public.record_entry(uuid, timestamptz, text, jsonb) from public, anon;
revoke all on function public.revise_entry(uuid, integer, timestamptz, text, jsonb) from public, anon;
revoke all on function public.delete_entry(uuid, integer) from public, anon;
revoke all on function public.delete_field(uuid) from public, anon;
grant execute on function public.record_entry(uuid, timestamptz, text, jsonb) to authenticated;
grant execute on function public.revise_entry(uuid, integer, timestamptz, text, jsonb) to authenticated;
grant execute on function public.delete_entry(uuid, integer) to authenticated;
grant execute on function public.delete_field(uuid) to authenticated;

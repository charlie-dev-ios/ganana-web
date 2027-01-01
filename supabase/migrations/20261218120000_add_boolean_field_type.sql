-- フィールドの型に「はい・いいえ」（boolean）を追加する
-- 設計: docs/data-model.md, docs/adr/0005-boolean-field-type.md

-- 追加した値は、このトランザクションの中では定数として使えない。
-- そのため下の制約は 'number' との比較で書き、'boolean' は関数の中（実行時）でだけ使う
alter type public.field_type add value 'boolean';

-- はい・いいえのフィールドは単位を持たない
alter table public.tracker_fields
  add constraint tracker_fields_unit_only_for_number check (type = 'number' or unit is null);

-- はい・いいえの値は、数値の列とは別の列に真偽値で残す（1 / 0 に置き換えない）
alter table public.entry_values
  add column boolean_value boolean,
  alter column value drop not null,
  add constraint entry_values_one_value check (num_nonnulls(value, boolean_value) = 1),
  add constraint entry_values_unit_only_for_number check (boolean_value is null or unit is null);

comment on column public.entry_values.value is '数値のフィールドの値。はい・いいえのフィールドでは空';
comment on column public.entry_values.boolean_value is 'はい・いいえのフィールドの値。数値のフィールドでは空';

-- バージョンを 1 つ追記する（内部用）
-- 値の型をフィールドの型と照らし合わせる: 数値のフィールドには数値（または数値の文字列）、
-- はい・いいえのフィールドには JSON の true / false だけを受け付ける
create or replace function private.append_entry_version(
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

  if not p_deleted and exists (
    select 1
    from jsonb_array_elements(p_values) as item
    join public.tracker_fields f
      on f.id = (item ->> 'field_id')::uuid and f.tracker_id = p_tracker_id
    where (f.type = 'boolean') is distinct from (jsonb_typeof(item -> 'value') = 'boolean')
  ) then
    raise exception '値の型がフィールドの型と合いません' using errcode = 'PT422';
  end if;

  insert into public.entries (entry_id, version, tracker_id, user_id, occurred_at, timezone, local_date, deleted)
  values (
    p_entry_id, p_version, p_tracker_id, v_user_id, p_occurred_at, p_timezone,
    (p_occurred_at at time zone p_timezone)::date, p_deleted
  )
  returning id into v_version_id;

  if not p_deleted then
    insert into public.entry_values (entry_version_id, field_id, tracker_id, user_id, value, boolean_value, unit)
    select v_version_id, (item ->> 'field_id')::uuid, p_tracker_id, v_user_id,
           case when jsonb_typeof(item -> 'value') <> 'boolean' then (item ->> 'value')::numeric end,
           case when jsonb_typeof(item -> 'value') = 'boolean' then (item -> 'value')::boolean end,
           item ->> 'unit'
    from jsonb_array_elements(p_values) as item;
  end if;
end;
$$;

revoke all on function private.append_entry_version(uuid, integer, uuid, timestamptz, text, jsonb, boolean)
  from public, anon, authenticated;

-- はい・いいえ（boolean）のフィールドのテスト
-- 実行: supabase test db
begin;

select plan(15);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'a@example.com');

create function pg_temp.login_as(uid uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  set local role authenticated;
$$;

select pg_temp.login_as('00000000-0000-0000-0000-00000000000a');

-- 筋トレ: 数値のフィールドとはい・いいえのフィールドを持つ
insert into public.trackers (id, name, cadence)
  values ('10000000-0000-0000-0000-000000000001', 'ストレッチ', 'daily');

select lives_ok(
  $$ insert into public.tracker_fields (id, tracker_id, name, type)
     values ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'やった', 'boolean') $$,
  'はい・いいえのフィールドを作れる'
);

insert into public.tracker_fields (id, tracker_id, name, type, unit)
  values ('20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000001', '時間', 'number', '分');

select throws_ok(
  $$ insert into public.tracker_fields (tracker_id, name, type, unit)
     values ('10000000-0000-0000-0000-000000000001', '単位つき', 'boolean', '回') $$,
  '23514', null,
  'はい・いいえのフィールドは単位を持てない'
);

select throws_ok(
  $$ update public.tracker_fields set unit = '回' where id = '20000000-0000-0000-0000-000000000001' $$,
  '23514', null,
  'はい・いいえのフィールドに後から単位を付けられない'
);

-- ============================================================
-- 記録する
-- ============================================================
create temp table t (name text, entry_id uuid) on commit drop;
grant all on t to authenticated;

select lives_ok(
  $$ insert into t select 'done', public.record_entry(
       '10000000-0000-0000-0000-000000000001', '2026-12-17T21:00:00Z', 'Asia/Tokyo',
       '[{"field_id": "20000000-0000-0000-0000-000000000001", "value": true},
         {"field_id": "20000000-0000-0000-0000-000000000002", "value": "15", "unit": "分"}]'
     ) $$,
  'はいを記録できる（数値のフィールドと一緒に）'
);

select lives_ok(
  $$ insert into t select 'not_done', public.record_entry(
       '10000000-0000-0000-0000-000000000001', '2026-12-18T21:00:00Z', 'Asia/Tokyo',
       '[{"field_id": "20000000-0000-0000-0000-000000000001", "value": false}]'
     ) $$,
  'いいえを記録できる'
);

select results_eq(
  $$ select t.name, v.boolean_value, v.value, v.unit from t
       join public.entries e on e.entry_id = t.entry_id
       join public.entry_values v on v.entry_version_id = e.id
      where v.field_id = '20000000-0000-0000-0000-000000000001'
      order by t.name $$,
  $$ values ('done', true, null::numeric, null::text), ('not_done', false, null, null) $$,
  'はい・いいえは真偽値として残る（数値の列は空）'
);

select is(
  (select count(*)::int from public.current_entries
    where tracker_id = '10000000-0000-0000-0000-000000000001'),
  2,
  'いいえも記録として数える（未記録とは区別される）'
);

select is(
  (select v.value::text from t
     join public.entries e on e.entry_id = t.entry_id
     join public.entry_values v on v.entry_version_id = e.id
    where t.name = 'done' and v.field_id = '20000000-0000-0000-0000-000000000002'),
  '15',
  '数値のフィールドは今までどおり数値で残る'
);

select throws_ok(
  $$ select public.record_entry('10000000-0000-0000-0000-000000000001', now(), 'Asia/Tokyo',
       '[{"field_id": "20000000-0000-0000-0000-000000000001", "value": 1}]') $$,
  'PT422', null,
  'はい・いいえのフィールドに数値は記録できない'
);

select throws_ok(
  $$ select public.record_entry('10000000-0000-0000-0000-000000000001', now(), 'Asia/Tokyo',
       '[{"field_id": "20000000-0000-0000-0000-000000000001", "value": "true"}]') $$,
  'PT422', null,
  'はい・いいえのフィールドに文字列は記録できない'
);

select throws_ok(
  $$ select public.record_entry('10000000-0000-0000-0000-000000000001', now(), 'Asia/Tokyo',
       '[{"field_id": "20000000-0000-0000-0000-000000000002", "value": true}]') $$,
  'PT422', null,
  '数値のフィールドに真偽値は記録できない'
);

select throws_ok(
  $$ select public.record_entry('10000000-0000-0000-0000-000000000001', now(), 'Asia/Tokyo',
       '[{"field_id": "20000000-0000-0000-0000-000000000001", "value": true, "unit": "回"}]') $$,
  '23514', null,
  'はい・いいえの値は単位を持てない'
);

-- ============================================================
-- 編集・削除
-- ============================================================
select is(
  public.revise_entry(
    (select entry_id from t where name = 'not_done'), 1, '2026-12-18T21:00:00Z', 'Asia/Tokyo',
    '[{"field_id": "20000000-0000-0000-0000-000000000001", "value": true}]'
  ),
  2,
  'いいえをはいに編集できる'
);

select results_eq(
  $$ select e.version, v.boolean_value from t
       join public.entries e on e.entry_id = t.entry_id
       join public.entry_values v on v.entry_version_id = e.id
      where t.name = 'not_done'
      order by e.version $$,
  $$ values (1, false), (2, true) $$,
  '編集前の値は履歴として残る'
);

select lives_ok(
  $$ select public.delete_field('20000000-0000-0000-0000-000000000002') $$,
  '数値のフィールドを消しても、はい・いいえの値がある記録は残る'
);

select * from finish();
rollback;

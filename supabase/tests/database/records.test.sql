-- 記録項目（trackers / tracker_fields）と記録（entries / entry_values）のテスト
-- 実行: supabase test db
begin;

select plan(57);

-- テスト用のユーザー
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'a@example.com'),
  ('00000000-0000-0000-0000-00000000000b', 'b@example.com');

create function pg_temp.login_as(uid uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  set local role authenticated;
$$;

-- ============================================================
-- 記録項目
-- ============================================================
select pg_temp.login_as('00000000-0000-0000-0000-00000000000a');

select lives_ok(
  $$ insert into public.trackers (id, name, cadence)
     values ('10000000-0000-0000-0000-000000000001', '体重', 'daily') $$,
  '自分の記録項目を作れる'
);

select is(
  (select user_id from public.trackers where id = '10000000-0000-0000-0000-000000000001'),
  '00000000-0000-0000-0000-00000000000a'::uuid,
  'user_id は省略するとログイン中のユーザーになる'
);

select lives_ok(
  $$ insert into public.trackers (name, cadence) values ('家賃', 'monthly') $$,
  'cadence に monthly を使える'
);

select throws_ok(
  $$ insert into public.trackers (name, cadence) values ('x', 'yearly') $$,
  '22P02', null,
  'cadence は daily / weekly / monthly / irregular のみ'
);

select lives_ok(
  $$ insert into public.tracker_fields (id, tracker_id, name, type, unit)
     values ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', '体重', 'number', 'kg'),
            ('20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000001', '体脂肪率', 'number', '%') $$,
  '自分の記録項目にフィールドを追加できる'
);

select throws_ok(
  $$ update public.tracker_fields set type = 'number' where id = '20000000-0000-0000-0000-000000000001' $$,
  '42501', null,
  'フィールドの型は後から変えられない'
);

select lives_ok(
  $$ update public.tracker_fields set name = '朝の体重', unit = 'lb' where id = '20000000-0000-0000-0000-000000000001' $$,
  'フィールドの名前と既定の単位は変えられる'
);
update public.tracker_fields set name = '体重', unit = 'kg' where id = '20000000-0000-0000-0000-000000000001';

select throws_ok(
  $$ delete from public.tracker_fields where id = '20000000-0000-0000-0000-000000000002' $$,
  '42501', null,
  'フィールドはテーブルから直接削除できない（delete_field を通す）'
);

-- 別の記録項目（他の記録項目のフィールドを使えないことの確認用）
insert into public.trackers (id, name, cadence)
  values ('10000000-0000-0000-0000-000000000002', '睡眠', 'daily');
insert into public.tracker_fields (id, tracker_id, name, type, unit)
  values ('20000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000002', '睡眠時間', 'number', 'h');

-- ============================================================
-- 他のユーザーからの分離
-- ============================================================
select pg_temp.login_as('00000000-0000-0000-0000-00000000000b');

select is_empty(
  $$ select 1 from public.trackers $$,
  '他人の記録項目は見えない'
);

select is_empty(
  $$ select 1 from public.tracker_fields $$,
  '他人のフィールドは見えない'
);

select throws_ok(
  $$ insert into public.trackers (name, cadence, user_id)
     values ('なりすまし', 'daily', '00000000-0000-0000-0000-00000000000a') $$,
  '42501', null,
  '他人の記録項目は作れない'
);

select throws_ok(
  $$ insert into public.tracker_fields (tracker_id, name, type)
     values ('10000000-0000-0000-0000-000000000001', '侵入', 'number') $$,
  '23503', null,
  '他人の記録項目にフィールドを追加できない'
);

-- ============================================================
-- 記録する
-- ============================================================
select pg_temp.login_as('00000000-0000-0000-0000-00000000000a');

create temp table t (entry_id uuid) on commit drop;
grant all on t to authenticated;

select lives_ok(
  $$ insert into t select public.record_entry(
       '10000000-0000-0000-0000-000000000001',
       '2026-12-03T23:30:00Z',
       'Asia/Tokyo',
       '[{"field_id": "20000000-0000-0000-0000-000000000001", "value": "70.50", "unit": "kg"},
         {"field_id": "20000000-0000-0000-0000-000000000002", "value": 0, "unit": "%"}]'
     ) $$,
  '記録を作れる'
);

select is(
  (select version from public.entries where entry_id = (select entry_id from t)),
  1,
  '最初の記録はバージョン 1'
);

select is(
  (select value::text from public.entry_values v
     join public.entries e on e.id = v.entry_version_id
    where e.entry_id = (select entry_id from t) and v.field_id = '20000000-0000-0000-0000-000000000001'),
  '70.50',
  '値は入力されたとおり（桁を含めて）残る'
);

select is(
  (select value::text from public.entry_values v
     join public.entries e on e.id = v.entry_version_id
    where e.entry_id = (select entry_id from t) and v.field_id = '20000000-0000-0000-0000-000000000002'),
  '0',
  '0 は 0 として記録される（未記録とは区別される）'
);

select is(
  (select local_date from public.entries where entry_id = (select entry_id from t)),
  '2026-12-04'::date,
  '日付は入力時のタイムゾーンで決まる'
);

select is(
  (select timezone from public.entries where entry_id = (select entry_id from t)),
  'Asia/Tokyo',
  'タイムゾーンが残る'
);

select is(
  (select source from public.entries where entry_id = (select entry_id from t)),
  'manual',
  '記録元は manual'
);

select throws_ok(
  $$ select public.record_entry('10000000-0000-0000-0000-000000000001', now(), 'Mars/Olympus',
       '[{"field_id": "20000000-0000-0000-0000-000000000001", "value": 70}]') $$,
  'PT422', null,
  '存在しないタイムゾーンは拒否する'
);

select throws_ok(
  $$ select public.record_entry('10000000-0000-0000-0000-000000000001', now(), 'Asia/Tokyo', '[]') $$,
  'PT422', null,
  '値が 1 つもない記録は拒否する（未記録は記録しないことで表す）'
);

select throws_ok(
  $$ select public.record_entry('10000000-0000-0000-0000-000000000001', now(), 'Asia/Tokyo',
       '[{"field_id": "20000000-0000-0000-0000-000000000001", "value": "NaN"}]') $$,
  '23514', null,
  'NaN は記録できない'
);

select throws_ok(
  $$ select public.record_entry('10000000-0000-0000-0000-000000000001', now(), 'Asia/Tokyo',
       '[{"field_id": "20000000-0000-0000-0000-000000000003", "value": 7}]') $$,
  '23503', null,
  '別の記録項目のフィールドには記録できない'
);

-- ============================================================
-- 記録は追記のみ
-- ============================================================
select throws_ok(
  $$ insert into public.entries (tracker_id, occurred_at, timezone, local_date)
     values ('10000000-0000-0000-0000-000000000001', now(), 'UTC', current_date) $$,
  '42501', null,
  '記録はテーブルに直接追加できない（関数を通す）'
);

select throws_ok(
  $$ update public.entry_values set value = 71 $$,
  '42501', null,
  '記録した値は書き換えられない'
);

select throws_ok(
  $$ delete from public.entries $$,
  '42501', null,
  '記録は物理削除できない'
);

-- ============================================================
-- 編集（新しいバージョンを追記する）
-- ============================================================
select is(
  public.revise_entry(
    (select entry_id from t), 1, '2026-12-03T23:30:00Z', 'Asia/Tokyo',
    '[{"field_id": "20000000-0000-0000-0000-000000000001", "value": "70.4", "unit": "kg"}]'
  ),
  2,
  '編集するとバージョン 2 が追記される'
);

select results_eq(
  $$ select e.version, v.value::text from public.entries e
       join public.entry_values v on v.entry_version_id = e.id
      where e.entry_id = (select entry_id from t)
        and v.field_id = '20000000-0000-0000-0000-000000000001'
      order by e.version $$,
  $$ values (1, '70.50'), (2, '70.4') $$,
  '編集前の値は履歴として残る'
);

select results_eq(
  $$ select version, (select count(*)::int from public.entry_values where entry_version_id = c.id)
       from public.current_entries c where entry_id = (select entry_id from t) $$,
  $$ values (2, 1) $$,
  '現在の記録は最新バージョン（各バージョンは値の全体を持つ）'
);

select throws_ok(
  format(
    $$ select public.revise_entry(%L, 1, now(), 'Asia/Tokyo',
         '[{"field_id": "20000000-0000-0000-0000-000000000001", "value": 69}]') $$,
    (select entry_id from t)
  ),
  'PT409', null,
  '古いバージョンをもとにした編集は衝突として拒否する'
);

select throws_ok(
  $$ select public.revise_entry('99999999-0000-0000-0000-000000000000', 1, now(), 'Asia/Tokyo',
       '[{"field_id": "20000000-0000-0000-0000-000000000001", "value": 69}]') $$,
  'PT404', null,
  '存在しない記録は編集できない'
);

-- ============================================================
-- 削除（削除済みのバージョンを追記する）
-- ============================================================
select is(
  public.delete_entry((select entry_id from t), 2),
  3,
  '削除すると削除済みのバージョンが追記される'
);

select is_empty(
  format($$ select 1 from public.current_entries where entry_id = %L $$, (select entry_id from t)),
  '削除した記録は現在の記録に含まれない'
);

select is(
  (select count(*)::int from public.entries where entry_id = (select entry_id from t)),
  3,
  '削除しても履歴は残る'
);

-- ============================================================
-- 他のユーザーの記録
-- ============================================================
select pg_temp.login_as('00000000-0000-0000-0000-00000000000b');

select is_empty(
  $$ select 1 from public.entries union all select 1 from public.entry_values $$,
  '他人の記録は見えない'
);

select throws_ok(
  $$ select public.record_entry('10000000-0000-0000-0000-000000000001', now(), 'Asia/Tokyo',
       '[{"field_id": "20000000-0000-0000-0000-000000000001", "value": 1}]') $$,
  'PT404', null,
  '他人の記録項目には記録できない'
);

select throws_ok(
  format(
    $$ select public.revise_entry(%L, 3, now(), 'Asia/Tokyo',
         '[{"field_id": "20000000-0000-0000-0000-000000000001", "value": 1}]') $$,
    (select entry_id from t)
  ),
  'PT404', null,
  '他人の記録は編集できない'
);

select lives_ok(
  $$ delete from public.trackers where id = '10000000-0000-0000-0000-000000000001' $$,
  '他人の記録項目の削除はエラーにならないが、何も消えない'
);

select throws_ok(
  $$ select public.delete_field('20000000-0000-0000-0000-000000000003') $$,
  'PT404', null,
  '他人のフィールドは削除できない'
);

-- ============================================================
-- フィールドの削除
-- ============================================================
select pg_temp.login_as('00000000-0000-0000-0000-00000000000a');

-- 睡眠（記録項目 2）に「寝つき」フィールドを足し、削除する前の記録を作る
insert into public.tracker_fields (id, tracker_id, name, type, unit)
  values ('20000000-0000-0000-0000-000000000004', '10000000-0000-0000-0000-000000000002', '寝つき', 'number', 'min');

create temp table e (label text primary key, entry_id uuid) on commit drop;
grant all on e to authenticated;

-- 両方のフィールドに値がある記録
insert into e select 'both', public.record_entry('10000000-0000-0000-0000-000000000002', now(), 'Asia/Tokyo',
  '[{"field_id": "20000000-0000-0000-0000-000000000003", "value": 7},
    {"field_id": "20000000-0000-0000-0000-000000000004", "value": 15}]');
-- 削除するフィールドだけに値がある記録
insert into e select 'only', public.record_entry('10000000-0000-0000-0000-000000000002', now(), 'Asia/Tokyo',
  '[{"field_id": "20000000-0000-0000-0000-000000000004", "value": 20}]');
-- 編集で、削除するフィールドだけが残った記録（現在の値が空になる）
insert into e select 'latest_only', public.record_entry('10000000-0000-0000-0000-000000000002', now(), 'Asia/Tokyo',
  '[{"field_id": "20000000-0000-0000-0000-000000000003", "value": 6},
    {"field_id": "20000000-0000-0000-0000-000000000004", "value": 10}]');
select public.revise_entry((select entry_id from e where label = 'latest_only'), 1, now(), 'Asia/Tokyo',
  '[{"field_id": "20000000-0000-0000-0000-000000000004", "value": 12}]');
-- 過去のバージョンだけが削除するフィールドのみだった記録（現在の値は残る）
insert into e select 'history_only', public.record_entry('10000000-0000-0000-0000-000000000002', now(), 'Asia/Tokyo',
  '[{"field_id": "20000000-0000-0000-0000-000000000004", "value": 5}]');
select public.revise_entry((select entry_id from e where label = 'history_only'), 1, now(), 'Asia/Tokyo',
  '[{"field_id": "20000000-0000-0000-0000-000000000003", "value": 8},
    {"field_id": "20000000-0000-0000-0000-000000000004", "value": 5}]');

-- 削除済みで、削除するフィールドの値しか履歴に無い記録
insert into e select 'deleted_only', public.record_entry('10000000-0000-0000-0000-000000000002', now(), 'Asia/Tokyo',
  '[{"field_id": "20000000-0000-0000-0000-000000000004", "value": 3}]');
select public.delete_entry((select entry_id from e where label = 'deleted_only'), 1);

select lives_ok(
  $$ select public.delete_field('20000000-0000-0000-0000-000000000004') $$,
  '自分のフィールドを削除できる'
);

select is_empty(
  $$ select 1 from public.tracker_fields where id = '20000000-0000-0000-0000-000000000004' $$,
  'フィールドが消える'
);

select is_empty(
  $$ select 1 from public.entry_values where field_id = '20000000-0000-0000-0000-000000000004' $$,
  'そのフィールドの値は履歴を含めて消える'
);

select results_eq(
  $$ select v.value::text from public.current_entries c
       join public.entry_values v on v.entry_version_id = c.id
      where c.entry_id = (select entry_id from e where label = 'both') $$,
  $$ values ('7') $$,
  '他のフィールドの値は残る'
);

select is_empty(
  $$ select 1 from public.entries where entry_id = (select entry_id from e where label = 'only') $$,
  '値がそのフィールドだけだった記録は、記録ごと消える（空の記録を残さない）'
);

select is_empty(
  $$ select 1 from public.entries where entry_id = (select entry_id from e where label = 'latest_only') $$,
  '現在の値が空になる記録は、履歴を含めて記録ごと消える'
);

select results_eq(
  $$ select version, (select count(*)::int from public.entry_values where entry_version_id = c.id)
       from public.current_entries c where entry_id = (select entry_id from e where label = 'history_only') $$,
  $$ values (2, 1) $$,
  '現在の値が残る記録は残る'
);

select is(
  (select count(*)::int from public.entries where entry_id = (select entry_id from e where label = 'history_only')),
  2,
  '現在の値が残る記録は、過去のバージョンも残る'
);

select is_empty(
  $$ select 1 from public.entries where entry_id = (select entry_id from e where label = 'deleted_only') $$,
  '削除済みで、履歴に値が残らない記録も消える'
);

select throws_ok(
  $$ select public.delete_field('20000000-0000-0000-0000-000000000004') $$,
  'PT404', null,
  '存在しないフィールドは削除できない'
);

-- ============================================================
-- 記録項目の削除
-- ============================================================

select isnt_empty(
  $$ select 1 from public.trackers where id = '10000000-0000-0000-0000-000000000001' $$,
  '他人からは削除されていない'
);

select lives_ok(
  $$ delete from public.trackers where id = '10000000-0000-0000-0000-000000000001' $$,
  '自分の記録項目を削除できる'
);

select is_empty(
  $$ select 1 from public.tracker_fields where tracker_id = '10000000-0000-0000-0000-000000000001' $$,
  '記録項目を削除するとフィールドも消える'
);

select is_empty(
  $$ select 1 from public.entries where tracker_id = '10000000-0000-0000-0000-000000000001'
     union all
     select 1 from public.entry_values where tracker_id = '10000000-0000-0000-0000-000000000001' $$,
  '記録項目を削除すると記録も履歴ごと消える'
);

select isnt_empty(
  $$ select 1 from public.trackers where id = '10000000-0000-0000-0000-000000000002' $$,
  '他の記録項目は残る'
);

-- ============================================================
-- 未ログイン
-- ============================================================
reset role;
select set_config('request.jwt.claims', '', true);
set local role anon;

select throws_ok(
  $$ select public.record_entry('10000000-0000-0000-0000-000000000001', now(), 'Asia/Tokyo',
       '[{"field_id": "20000000-0000-0000-0000-000000000001", "value": 1}]') $$,
  '42501', null,
  '未ログインでは記録できない'
);

select throws_ok(
  $$ select public.delete_field('20000000-0000-0000-0000-000000000003') $$,
  '42501', null,
  '未ログインではフィールドを削除できない'
);

select throws_ok(
  $$ select 1 from public.trackers $$,
  '42501', null,
  '未ログインでは記録項目を読めない'
);

select * from finish();
rollback;

-- Quán ăn: tài khoản, hồ sơ công khai và quyền của chủ theo id danh sách. Hợp đồng:
-- docs/contracts/places-api.md.
--
-- Quyền của một lần gọi đến từ đúng một trong hai: token (như cũ), hoặc id danh sách KÈM đăng nhập đúng
-- owner_id. Id không bí mật, một mình nó không cho gì cả. Token 24 ký tự và uuid 36 ký tự không thể nhầm
-- nhau.

-- ===========================================================================
-- Bảng
-- ===========================================================================
create table places.profiles (
  user_id     uuid        primary key references auth.users (id) on delete cascade,
  name        text        not null,
  avatar_url  text,
  visibility  text        not null default 'public',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint profiles_name_length check (char_length(name) between 1 and 80),
  constraint profiles_avatar_https check (char_length(avatar_url) <= 500 and starts_with(avatar_url, 'https://')),
  constraint profiles_visibility_known check (visibility in ('public', 'private'))
);

alter table places.profiles enable row level security;

-- Xóa tài khoản thì danh sách ở lại, thành không chủ: người giữ link vẫn dùng được.
alter table places.lists add column owner_id uuid references auth.users (id) on delete set null;
create index lists_owner_id_idx on places.lists (owner_id);

-- ===========================================================================
-- Quyền theo id
-- ===========================================================================

-- Chuỗi có dạng uuid thì trả uuid, không thì null (ép kiểu chuỗi lạ sẽ lỗi thô).
create function places.ref_id(p_ref text)
returns uuid
language sql
immutable
security definer
set search_path = ''
as $$
  select case
    when p_ref ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
      then p_ref::uuid
  end;
$$;

-- Khóa danh sách để ghi: token sửa, hoặc id của danh sách mà người gọi là chủ. Chưa đăng nhập thì
-- auth.uid() null, không khớp chủ nào. try_lock_list giữ nguyên (chỉ token), cho những hàm không nhận id.
create or replace function places.lock_list(p_token text)
returns uuid
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_list_id uuid := places.try_lock_list(p_token);
begin
  if v_list_id is null then
    select l.id
      into v_list_id
      from places.lists l
     where l.id = places.ref_id(p_token)
       and l.owner_id = auth.uid()
       and l.deleted_at is null
       for update;
  end if;
  if v_list_id is null then
    perform places.fail(404, 'PL_LIST_NOT_FOUND');
  end if;
  return v_list_id;
end;
$$;

-- ===========================================================================
-- Snapshot
-- ===========================================================================

-- Quán dạng người xem, dùng chung cho link xem và hồ sơ công khai. Liệt kê từng khóa để cột thêm sau này
-- không tự lọt ra ngoài.
create function places.viewer_place(p places.places)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'id', p.id,
    'name', p.name,
    'city', p.city,
    'rating', p.rating,
    'dish', p.dish,
    'price_band', p.price_band,
    'meal_times', p.meal_times,
    'tags', p.tags,
    'address', p.address,
    'maps_url', p.maps_url,
    'lat', p.lat,
    'lng', p.lng,
    'visited_month', p.visited_month,
    'note', p.note,
    'map_card_ok', p.map_card_ok
  );
$$;

-- Khác bản trước hai chỗ: người gọi bằng id (p_token không phải token) nhận view_token null vì database
-- không có token gốc để tính, và phần quán của người xem đi qua viewer_place.
create or replace function places.build_snapshot(p_list_id uuid, p_token text, p_role text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'v', 1,
    'role', p_role,
    'list', (
      select case when p_role = 'edit' then
               jsonb_build_object(
                 'id', l.id,
                 'title', l.title,
                 'view_token', case when p_token ~ '^[A-Za-z0-9_-]{24}$'
                                 then places.view_token(p_token, l.view_version)
                               end,
                 'view_version', l.view_version,
                 'updated_at', l.updated_at
               )
             else
               jsonb_build_object('id', l.id, 'title', l.title)
             end
        from places.lists l
       where l.id = p_list_id
    ),
    'places', (
      select coalesce(
               jsonb_agg(
                 case when p_role = 'edit' then
                   jsonb_build_object(
                     'id', p.id,
                     'version', p.version,
                     'name', p.name,
                     'city', p.city,
                     'status', p.status,
                     'rating', p.rating,
                     'dish', p.dish,
                     'price_band', p.price_band,
                     'meal_times', p.meal_times,
                     'tags', p.tags,
                     'address', p.address,
                     'maps_url', p.maps_url,
                     'lat', p.lat,
                     'lng', p.lng,
                     'visited_month', p.visited_month,
                     'note', p.note,
                     'hidden', p.hidden,
                     'map_card_ok', p.map_card_ok,
                     'created_at', p.created_at,
                     'updated_at', p.updated_at
                   )
                 else
                   places.viewer_place(p)
                 end
                 -- Người sửa: mới đụng tới nằm trên. Người xem: theo id, để thứ tự không lộ lúc sửa.
                 order by case when p_role = 'edit' then p.updated_at end desc, p.id
               ),
               '[]'::jsonb
             )
        from places.places p
       where p.list_id = p_list_id
         and (p_role = 'edit' or places.is_public(p.status, p.hidden))
    )
  );
$$;

-- ===========================================================================
-- Hồ sơ
-- ===========================================================================

-- Tạo hoặc cập nhật hồ sơ của người đang đăng nhập từ JWT. Không đụng visibility. user_metadata do người
-- dùng tự sửa được nên vẫn kiểm như dữ liệu gửi lên. Không bao giờ lấy email làm tên.
create function places.sync_profile()
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_meta   jsonb := auth.jwt() -> 'user_metadata';
  v_name   text;
  v_avatar text;
begin
  -- left(1000) trước clean: chặn chuỗi dấu tổ hợp dài làm normalize chạy lâu. clean lần hai bỏ khoảng
  -- trắng có thể lộ ra ở đuôi sau khi cắt còn 80.
  v_name := coalesce(
    places.clean(left(places.clean(left(v_meta ->> 'full_name', 1000)), 80)),
    places.clean(left(places.clean(left(v_meta ->> 'name', 1000)), 80)),
    'Người dùng'
  );
  v_avatar := coalesce(nullif(v_meta ->> 'avatar_url', ''), v_meta ->> 'picture');
  if v_avatar is null or char_length(v_avatar) > 500 or not starts_with(v_avatar, 'https://') then
    v_avatar := null;
  end if;

  insert into places.profiles as f (user_id, name, avatar_url)
  values (auth.uid(), v_name, v_avatar)
  on conflict (user_id) do update
     set name = excluded.name,
         avatar_url = excluded.avatar_url,
         updated_at = now()
   where (f.name, f.avatar_url) is distinct from (excluded.name, excluded.avatar_url);
end;
$$;

create function places.own_profile()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'v', 1,
    'user_id', f.user_id,
    'name', f.name,
    'avatar_url', f.avatar_url,
    'visibility', f.visibility
  )
    from places.profiles f
   where f.user_id = auth.uid();
$$;

create function public.pl_upsert_profile()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform places.sync_profile();
  return places.own_profile();
end;
$$;

comment on function public.pl_upsert_profile() is
  'Quán ăn: tạo hoặc cập nhật tên, ảnh hồ sơ của người đang đăng nhập. Không đổi visibility.';

revoke all on function public.pl_upsert_profile() from public, anon, authenticated;
grant execute on function public.pl_upsert_profile() to authenticated;

create function public.pl_set_visibility(p_visibility text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_visibility is null then
    perform places.invalid('visibility', 'required');
  end if;
  if p_visibility not in ('public', 'private') then
    perform places.invalid('visibility', 'format');
  end if;

  -- Chọn riêng tư trước khi có hồ sơ vẫn phải được ghi lại.
  if not exists (select 1 from places.profiles f where f.user_id = auth.uid()) then
    perform places.sync_profile();
  end if;
  update places.profiles
     set visibility = p_visibility, updated_at = now()
   where user_id = auth.uid() and visibility <> p_visibility;

  return places.own_profile();
end;
$$;

comment on function public.pl_set_visibility(text) is 'Quán ăn: bật tắt hồ sơ công khai của người đang đăng nhập.';

revoke all on function public.pl_set_visibility(text) from public, anon, authenticated;
grant execute on function public.pl_set_visibility(text) to authenticated;

-- ---------------------------------------------------------------------------
-- Hồ sơ công khai: chỉ hồ sơ 'public', chỉ quán đã ăn và không ẩn của danh sách chưa xóa. Không trả id
-- danh sách, email hay thời điểm.
-- ---------------------------------------------------------------------------
create function public.pl_public_profiles()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'v', 1,
    'profiles', coalesce(
      jsonb_agg(
        jsonb_build_object(
          'user_id', x.user_id,
          'name', x.name,
          'avatar_url', x.avatar_url,
          'place_count', x.place_count,
          'cities', x.cities
        )
        order by x.changed_at desc, x.user_id
      ),
      '[]'::jsonb
    )
  )
    from (
      select f.user_id,
             f.name,
             f.avatar_url,
             count(*) as place_count,
             array_agg(distinct p.city order by p.city) as cities,
             -- Chỉ tính quán công khai, để sửa quán ẩn không đẩy hồ sơ lên đầu.
             greatest(f.updated_at, max(p.updated_at)) as changed_at
        from places.profiles f
        join places.lists l on l.owner_id = f.user_id and l.deleted_at is null
        join places.places p on p.list_id = l.id and places.is_public(p.status, p.hidden)
       where f.visibility = 'public'
       group by f.user_id
       order by changed_at desc, f.user_id
       limit 200
    ) x;
$$;

comment on function public.pl_public_profiles() is
  'Quán ăn: tối đa 200 hồ sơ công khai có quán công khai, mới cập nhật trước.';

revoke all on function public.pl_public_profiles() from public, anon, authenticated;
grant execute on function public.pl_public_profiles() to anon, authenticated;

create function public.pl_public_profile(p_user_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_profile jsonb;
begin
  select jsonb_build_object('user_id', f.user_id, 'name', f.name, 'avatar_url', f.avatar_url)
    into v_profile
    from places.profiles f
   where f.user_id = p_user_id
     and f.visibility = 'public';
  -- Không có và riêng tư trả cùng một lỗi, để không dò được ai có tài khoản.
  if v_profile is null then
    perform places.fail(404, 'PL_LIST_NOT_FOUND');
  end if;

  return jsonb_build_object(
    'v', 1,
    'profile', v_profile,
    'places', (
      select coalesce(jsonb_agg(places.viewer_place(p) order by p.id, p.list_id), '[]'::jsonb)
        from places.lists l
        join places.places p on p.list_id = l.id
       where l.owner_id = p_user_id
         and l.deleted_at is null
         and places.is_public(p.status, p.hidden)
    )
  );
end;
$$;

comment on function public.pl_public_profile(uuid) is
  'Quán ăn: một hồ sơ công khai và các quán đã ăn, không ẩn của người đó.';

revoke all on function public.pl_public_profile(uuid) from public, anon, authenticated;
grant execute on function public.pl_public_profile(uuid) to anon, authenticated;

-- ===========================================================================
-- Danh sách của tài khoản
-- ===========================================================================

-- Nhận một danh sách cũ. Cần token sửa, id không đủ.
create function public.pl_claim_list(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_list_id uuid := places.try_lock_list(p_token);
  v_owner   uuid;
begin
  if v_list_id is null then
    perform places.fail(404, 'PL_LIST_NOT_FOUND');
  end if;

  -- Đã khóa dòng nên hai người nhận cùng lúc chạy lần lượt: người sau thấy chủ vừa ghi.
  select l.owner_id into v_owner from places.lists l where l.id = v_list_id;
  if v_owner is not null and v_owner is distinct from auth.uid() then
    perform places.fail(409, 'PL_CONFLICT', jsonb_build_object('entity', 'list'));
  end if;
  update places.lists set owner_id = auth.uid() where id = v_list_id;

  return places.build_snapshot(v_list_id, p_token, 'edit');
end;
$$;

comment on function public.pl_claim_list(text) is
  'Quán ăn: gắn danh sách vào tài khoản đang đăng nhập bằng token sửa. Gửi lại an toàn.';

revoke all on function public.pl_claim_list(text) from public, anon, authenticated;
grant execute on function public.pl_claim_list(text) to authenticated;

create function public.pl_my_lists()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'v', 1,
    'lists', coalesce(
      jsonb_agg(
        jsonb_build_object(
          'id', l.id,
          'title', l.title,
          'place_count', (select count(*) from places.places p where p.list_id = l.id)
        )
        order by l.updated_at desc, l.id
      ),
      '[]'::jsonb
    )
  )
    from places.lists l
   where l.owner_id = auth.uid()
     and l.deleted_at is null;
$$;

comment on function public.pl_my_lists() is 'Quán ăn: các danh sách của tài khoản đang đăng nhập.';

revoke all on function public.pl_my_lists() from public, anon, authenticated;
grant execute on function public.pl_my_lists() to authenticated;

-- ===========================================================================
-- Hàm cũ đổi theo
-- ===========================================================================

-- Khác bản trước: gán owner_id, và chỉ authenticated được gọi (grant bên dưới).
create or replace function public.pl_create_list(p_title text, p_token text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_replay  jsonb;
  v_title   text;
  v_list_id uuid;
begin
  -- Token sửa do client sinh và bắt buộc: server không tự sinh.
  if p_token is null or p_token !~ '^[A-Za-z0-9_-]{24}$' then
    perform places.invalid('token', 'format');
  end if;

  v_replay := places.replay_create(p_token);
  if v_replay is not null then
    return v_replay;
  end if;

  -- Phần tốn CPU, làm khi chưa giữ khóa. Chưa báo lỗi ở đây.
  v_title := places.clean(p_title);

  -- Mọi lần tạo chạy lần lượt để đếm giới hạn rồi ghi không bị chen. Phải dò gửi lại lần nữa sau khi có
  -- khóa: lần gửi lại chạy song song với lần đầu sẽ thấy danh sách lần đầu vừa commit.
  perform pg_advisory_xact_lock(hashtextextended('callone.places.create_list', 0));
  v_replay := places.replay_create(p_token);
  if v_replay is not null then
    return v_replay;
  end if;

  perform places.take_create_slot();
  -- req_text gọi clean lần nữa: trên chuỗi đã chuẩn hóa thì chỉ còn một lượt tuyến tính, kết quả không đổi.
  v_title := places.req_text(v_title, 'title', 80);

  insert into places.lists (title, owner_id) values (v_title, auth.uid()) returning id into v_list_id;

  -- Một trong hai hash đã có trong sổ (token xem tính ra đã bị chiếm, hoặc một lần đổi link song song
  -- vừa lấy mất token này) thì báo id_taken thay vì để lỗi 23505 thô lọt ra. Cả transaction rollback.
  begin
    insert into places.tokens (hash, list_id, kind)
    values (places.hash_token(p_token), v_list_id, 'edit'),
           (places.hash_token(places.view_token(p_token, 1)), v_list_id, 'view');
  exception when unique_violation then
    perform places.invalid('token', 'id_taken');
  end;

  return places.build_snapshot(v_list_id, p_token, 'edit');
end;
$$;

revoke all on function public.pl_create_list(text, text) from public, anon, authenticated;
grant execute on function public.pl_create_list(text, text) to authenticated;

-- Khác bản trước: nhận thêm id danh sách của chủ.
create or replace function public.pl_get_list(p_token text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_list_id uuid;
  v_role    text;
begin
  if p_token is not null and p_token ~ '^[A-Za-z0-9_-]{24}$' then
    select t.list_id, t.kind
      into v_list_id, v_role
      from places.tokens t
      join places.lists l on l.id = t.list_id and l.deleted_at is null
     where t.hash = places.hash_token(p_token)
       and t.retired_at is null;
  else
    select l.id, 'edit'
      into v_list_id, v_role
      from places.lists l
     where l.id = places.ref_id(p_token)
       and l.owner_id = auth.uid()
       and l.deleted_at is null;
  end if;

  if v_list_id is null then
    perform places.fail(404, 'PL_LIST_NOT_FOUND');
  end if;
  return places.build_snapshot(v_list_id, p_token, v_role);
end;
$$;

-- Khác bản trước: phần tử là id danh sách của chủ cũng được tính.
create or replace function public.pl_get_lists(p_tokens text[])
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if cardinality(p_tokens) > 50 then
    perform places.invalid('tokens', 'too_many');
  end if;

  -- Bỏ qua token không dùng được, token trùng chỉ tính lần đầu, giữ thứ tự đầu vào.
  return (
    select coalesce(
             jsonb_agg(
               jsonb_build_object(
                 'token', u.token,
                 'id', l.id,
                 'role', a.kind,
                 'title', l.title,
                 -- Đếm đúng tập quán mà quyền này thấy, không thì người xem biết có bao nhiêu quán bị giấu.
                 'place_count', (
                   select count(*)
                     from places.places p
                    where p.list_id = l.id
                      and (a.kind = 'edit' or places.is_public(p.status, p.hidden))
                 )
               )
               order by u.ord
             ),
             '[]'::jsonb
           )
      from (
        select x.token, min(x.ord) as ord
          from unnest(p_tokens) with ordinality as x(token, ord)
         group by x.token
      ) u
     cross join lateral (
        select t.list_id, t.kind
          from places.tokens t
         where u.token ~ '^[A-Za-z0-9_-]{24}$'
           and t.hash = places.hash_token(u.token)
           and t.retired_at is null
        union all
        select o.id, 'edit'
          from places.lists o
         where o.id = places.ref_id(u.token)
           and o.owner_id = auth.uid()
      ) a
      join places.lists l on l.id = a.list_id and l.deleted_at is null
  );
end;
$$;

-- Khác bản trước đúng một chỗ: chỉ nhận token (try_lock_list), không nhận id. Không có token gốc thì không
-- tính được link xem mới.
create or replace function public.pl_rotate_view(p_token text, p_expected_version integer, p_op_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_list_id uuid;
  v_version integer;
  v_last_op uuid;
begin
  v_list_id := places.try_lock_list(p_token);
  if v_list_id is null then
    perform places.fail(404, 'PL_LIST_NOT_FOUND');
  end if;
  if p_op_id is null then
    perform places.invalid('op_id', 'required');
  end if;

  select l.view_version, l.last_rotate_op into v_version, v_last_op from places.lists l where l.id = v_list_id;

  if v_version is distinct from p_expected_version then
    -- Gửi lại: chính thao tác này đã đổi xong, không đổi thêm lần nữa. Máy khác giữ version cũ thì conflict.
    if v_last_op = p_op_id then
      return places.build_snapshot(v_list_id, p_token, 'edit');
    end if;
    perform places.version_conflict('list', v_version);
  end if;

  update places.tokens set retired_at = now() where list_id = v_list_id and kind = 'view' and retired_at is null;

  begin
    insert into places.tokens (hash, list_id, kind)
    values (places.hash_token(places.view_token(p_token, v_version + 1)), v_list_id, 'view');
  exception when unique_violation then
    perform places.invalid('token', 'id_taken');
  end;

  update places.lists
     set view_version = v_version + 1,
         last_rotate_op = p_op_id,
         updated_at = now()
   where id = v_list_id;

  return places.build_snapshot(v_list_id, p_token, 'edit');
end;
$$;

-- Khối phân quyền: migration đụng tới schema places thì lặp lại.
revoke all on all tables    in schema places from public, anon, authenticated;
revoke all on all sequences in schema places from public, anon, authenticated;
revoke all on all functions in schema places from public, anon, authenticated;

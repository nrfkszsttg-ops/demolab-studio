begin;
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
create table public.studio_entitlements (
 user_id uuid primary key references auth.users(id) on delete cascade,
 plan text not null default 'free' check(plan in ('free','pro')),
 credits_remaining integer not null default 10 check(credits_remaining >= 0),
 created_at timestamptz not null default now()
);
create table public.studio_projects (
 user_id uuid not null references auth.users(id) on delete cascade,
 project_key text not null check(length(project_key) between 1 and 120),
 data jsonb not null check(jsonb_typeof(data)='object' and octet_length(data::text) <= 524288),
 updated_at timestamptz not null default now(),
 primary key(user_id, project_key)
);
create table public.studio_assets (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 object_path text not null unique,
 original_name text not null check(length(original_name) between 1 and 180),
 mime_type text not null check(mime_type in ('image/jpeg','image/png','image/webp','image/gif','video/mp4','video/webm','video/quicktime')),
 bytes_declared integer not null check(bytes_declared between 1 and 26214400),
 created_at timestamptz default now() not null
);
create index studio_assets_owner on public.studio_assets(user_id);
create table public.studio_ai_requests (
 user_id uuid not null references auth.users(id) on delete cascade,
 request_id uuid not null,
 status text not null check(status in ('reserved','completed','failed')),
 result jsonb,
 created_at timestamptz not null default now(),
 primary key(user_id,request_id)
);
alter table public.studio_entitlements enable row level security;
alter table public.studio_projects enable row level security;
alter table public.studio_assets enable row level security;
alter table public.studio_ai_requests enable row level security;
revoke all on public.studio_entitlements,public.studio_projects,public.studio_assets,public.studio_ai_requests from anon,authenticated,public;
grant select on public.studio_entitlements,public.studio_assets,public.studio_ai_requests to authenticated;
grant select,insert,update,delete on public.studio_projects to authenticated;
grant select,insert,update,delete on public.studio_entitlements,public.studio_assets,public.studio_ai_requests,public.studio_projects to service_role;
create policy entitlement_own on public.studio_entitlements for select to authenticated using ((select auth.uid())=user_id);
create policy project_read on public.studio_projects for select to authenticated using ((select auth.uid())=user_id);
create policy project_insert on public.studio_projects for insert to authenticated with check ((select auth.uid())=user_id);
create policy project_update on public.studio_projects for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create policy project_delete on public.studio_projects for delete to authenticated using ((select auth.uid())=user_id);
create policy asset_read on public.studio_assets for select to authenticated using ((select auth.uid())=user_id);
create policy ai_own on public.studio_ai_requests for select to authenticated using ((select auth.uid())=user_id);
create or replace function private.studio_new_user() returns trigger language plpgsql security definer set search_path='' as $$
begin insert into public.studio_entitlements(user_id) values(new.id) on conflict do nothing; return new; end $$;
revoke all on function private.studio_new_user() from public,anon,authenticated;
create trigger studio_new_user after insert on auth.users for each row execute function private.studio_new_user();
insert into public.studio_entitlements(user_id) select id from auth.users on conflict do nothing;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values ('demolab-media','demolab-media',false,26214400,array['image/jpeg','image/png','image/webp','image/gif','video/mp4','video/webm','video/quicktime']);
create policy studio_storage_read on storage.objects for select to authenticated using (bucket_id='demolab-media' and (storage.foldername(name))[1]=(select auth.uid()::text));
create policy studio_storage_insert on storage.objects for insert to authenticated with check (bucket_id='demolab-media' and (storage.foldername(name))[1]=(select auth.uid()::text) and exists(select 1 from public.studio_assets a where a.user_id=(select auth.uid()) and a.object_path=name));
create policy studio_storage_delete on storage.objects for delete to authenticated using (bucket_id='demolab-media' and (storage.foldername(name))[1]=(select auth.uid()::text));
create or replace function public.studio_reserve_asset(p_user uuid,p_name text,p_mime text,p_size integer) returns public.studio_assets language plpgsql security invoker set search_path='' as $$
declare a public.studio_assets; aid uuid:=gen_random_uuid(); begin
 perform 1 from public.studio_entitlements where user_id=p_user for update;
 if not found then raise exception 'account unavailable'; end if;
 if (select count(*) from public.studio_assets where user_id=p_user)>=4 then raise exception 'quota_4_assets'; end if;
 insert into public.studio_assets(id,user_id,object_path,original_name,mime_type,bytes_declared) values(aid,p_user,p_user::text||'/'||aid::text,left(p_name,180),p_mime,p_size) returning * into a; return a;
end $$;
revoke all on function public.studio_reserve_asset(uuid,text,text,integer) from public,anon,authenticated;
grant execute on function public.studio_reserve_asset(uuid,text,text,integer) to service_role;
create or replace function public.studio_reserve_credit(p_user uuid,p_request uuid) returns text language plpgsql security invoker set search_path='' as $$
declare existing text; begin
 perform 1 from public.studio_entitlements where user_id=p_user for update;
 if not found then return 'unavailable'; end if;
 select status into existing from public.studio_ai_requests where user_id=p_user and request_id=p_request;
 if found then return existing; end if;
 if exists(select 1 from public.studio_ai_requests where user_id=p_user and status='reserved' and created_at > now()-interval '2 minutes') then return 'busy'; end if;
 update public.studio_entitlements set credits_remaining=credits_remaining-1 where user_id=p_user and credits_remaining>0;
 if not found then return 'insufficient'; end if;
 insert into public.studio_ai_requests(user_id,request_id,status) values(p_user,p_request,'reserved');
 return 'new';
end $$;
revoke all on function public.studio_reserve_credit(uuid,uuid) from public,anon,authenticated;
grant execute on function public.studio_reserve_credit(uuid,uuid) to service_role;
create or replace function public.studio_finish_credit(p_user uuid,p_request uuid,p_result jsonb,p_success boolean) returns boolean language plpgsql security invoker set search_path='' as $$
begin
 perform 1 from public.studio_entitlements where user_id=p_user for update;
 update public.studio_ai_requests set status=case when p_success then 'completed' else 'failed' end,result=case when p_success then p_result else null end where user_id=p_user and request_id=p_request and status='reserved';
 if not found then return false; end if;
 if not p_success then update public.studio_entitlements set credits_remaining=credits_remaining+1 where user_id=p_user; end if; return true;
end $$;
revoke all on function public.studio_finish_credit(uuid,uuid,jsonb,boolean) from public,anon,authenticated;
grant execute on function public.studio_finish_credit(uuid,uuid,jsonb,boolean) to service_role;
commit;

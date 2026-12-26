-- Right to erasure: kumeel_delete_my_account removes every trace of the caller and nothing else.
begin;
select set_config('kumeel.test_owner', gen_random_uuid()::text, true);
select set_config('kumeel.test_a', gen_random_uuid()::text, true);
select set_config('kumeel.test_b', gen_random_uuid()::text, true);
insert into auth.users(id, email_confirmed_at) values
 (current_setting('kumeel.test_owner')::uuid, now()),
 (current_setting('kumeel.test_a')::uuid, now()),
 (current_setting('kumeel.test_b')::uuid, now());
insert into public.kumeel_editors(user_id) values (current_setting('kumeel.test_owner')::uuid);
-- Active sessions for the owner and member A; member B's token points at a revoked session.
insert into auth.sessions(id,user_id) values
 ('00000000-0000-0000-0000-00000000000a', current_setting('kumeel.test_owner')::uuid),
 ('00000000-0000-0000-0000-00000000000b', current_setting('kumeel.test_a')::uuid);

-- Member A: a published post with a public copy, member B's published comment on it, a teacher page.
do $$ declare a uuid:=current_setting('kumeel.test_a')::uuid; b uuid:=current_setting('kumeel.test_b')::uuid; post uuid; c uuid; begin
 insert into public.kumeel_submissions(author_id,author_name,title,body,category,status,rights_confirmed)
  values (a,'عضو أ','عنوان تجريبي','نص','فلسفة','published',true) returning id into post;
 insert into public.kumeel_community_posts(id,author_name,title,body,category,sources,assisted) values (post,'عضو أ','عنوان تجريبي','نص','فلسفة','',false);
 insert into public.kumeel_community_comments(post_id,author_id,author_name,body,status) values (post,b,'عضو ب','تعليق طويل بما يكفي','published') returning id into c;
 insert into public.kumeel_public_comments(id,post_id,author_name,body) values (c,post,'عضو ب','تعليق طويل بما يكفي');
 insert into public.kumeel_review_log(item_id,item_kind,reviewer_id,decision,note,revision) values (post,'submission',current_setting('kumeel.test_owner')::uuid,'published','',1);
 insert into public.kumeel_teacher_applications(user_id,name,specialty,bio,approach,audience,languages,status)
  values (a,'عضو أ','الفلسفة',repeat('سيرة ',20),repeat('منهج ',8),'الجميع','العربية','published');
 insert into public.kumeel_review_log(item_id,item_kind,reviewer_id,decision,note,revision) values (a,'teacher',current_setting('kumeel.test_owner')::uuid,'published','ملاحظة عن المتقدم',1);
 insert into public.kumeel_teacher_profiles(application_id,name,specialty,bio,approach,audience,languages)
  values (a,'عضو أ','الفلسفة',repeat('سيرة ',20),repeat('منهج ',8),'الجميع','العربية');
end $$;

set local role authenticated;

-- A leaked token whose session was revoked cannot erase the account.
select set_config('request.jwt.claim.sub', current_setting('kumeel.test_b'), true);
select set_config('request.jwt.claims', '{"session_id":"00000000-0000-0000-0000-0000000000ff"}', true);
do $$ begin
 begin perform public.kumeel_delete_my_account('احذف حسابي'); raise exception 'Revoked session deleted the account';
 exception when insufficient_privilege then null; end;
end $$;

-- A wrong confirmation phrase deletes nothing.
select set_config('request.jwt.claim.sub', current_setting('kumeel.test_a'), true);
select set_config('request.jwt.claims', '{"session_id":"00000000-0000-0000-0000-00000000000b"}', true);
do $$ begin
 begin perform public.kumeel_delete_my_account('خطأ'); raise exception 'Wrong phrase accepted';
 exception when invalid_parameter_value then null; end;
end $$;

-- A dry run checks everything and deletes nothing, so the client can verify before erasing chat history.
select public.kumeel_delete_my_account('احذف حسابي', true);
do $$ begin
 if not exists(select 1 from public.kumeel_submissions where author_id=current_setting('kumeel.test_a')::uuid) then raise exception 'Dry run deleted data'; end if;
end $$;

-- The owner cannot self-delete, and the dry run says so before anything is touched.
select set_config('request.jwt.claim.sub', current_setting('kumeel.test_owner'), true);
select set_config('request.jwt.claims', '{"session_id":"00000000-0000-0000-0000-00000000000a"}', true);
do $$ begin
 begin perform public.kumeel_delete_my_account('احذف حسابي', true); raise exception 'Owner passed the dry run';
 exception when insufficient_privilege then null; end;
 begin perform public.kumeel_delete_my_account('احذف حسابي'); raise exception 'Owner deleted';
 exception when insufficient_privilege then null; end;
end $$;

-- Member A deletes their account.
select set_config('request.jwt.claim.sub', current_setting('kumeel.test_a'), true);
select set_config('request.jwt.claims', '{"session_id":"00000000-0000-0000-0000-00000000000b"}', true);
select public.kumeel_delete_my_account('احذف حسابي');
reset role;

do $$ declare a uuid:=current_setting('kumeel.test_a')::uuid; b uuid:=current_setting('kumeel.test_b')::uuid; owner uuid:=current_setting('kumeel.test_owner')::uuid; begin
 if exists(select 1 from auth.users where id=a) then raise exception 'Account remains'; end if;
 if exists(select 1 from public.kumeel_submissions where author_id=a) then raise exception 'Submissions remain'; end if;
 if exists(select 1 from public.kumeel_community_posts) then raise exception 'Public post remains'; end if;
 if exists(select 1 from public.kumeel_community_comments) then raise exception 'Comments on the deleted post remain'; end if;
 if exists(select 1 from public.kumeel_public_comments) then raise exception 'Public comments remain'; end if;
 if exists(select 1 from public.kumeel_review_log) then raise exception 'Review log remains, including teacher notes'; end if;
 if exists(select 1 from public.kumeel_teacher_applications where user_id=a) then raise exception 'Teacher application remains'; end if;
 if exists(select 1 from public.kumeel_teacher_profiles) then raise exception 'Teacher profile remains'; end if;
 if not exists(select 1 from auth.users where id=b) then raise exception 'Other member was deleted'; end if;
 if not exists(select 1 from auth.users where id=owner) then raise exception 'Owner was deleted'; end if;
end $$;
rollback;

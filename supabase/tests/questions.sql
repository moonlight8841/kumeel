-- Public questions and answers: members ask, only the owner answers, only answers are public,
-- names appear only by choice, and account deletion removes every question.
begin;
-- The owner: reuse the hosted one if it exists, otherwise create it (local test database).
do $$ declare owner uuid; begin
 select e.user_id into owner from public.kumeel_editors e join auth.users u on u.id=e.user_id where lower(u.email)='komeil9060@gmail.com' limit 1;
 if owner is null then
  owner:=gen_random_uuid();
  insert into auth.users(id,email,email_confirmed_at) values (owner,'komeil9060@gmail.com',now());
  insert into public.kumeel_editors(user_id) values (owner);
 end if;
 perform set_config('kumeel.test_owner',owner::text,true);
end $$;
select set_config('kumeel.test_a', gen_random_uuid()::text, true);
select set_config('kumeel.test_b', gen_random_uuid()::text, true);
insert into auth.users(id,email,email_confirmed_at,raw_user_meta_data) values
 (current_setting('kumeel.test_a')::uuid,'qa-member-a@example.invalid',now(),'{"privacy_consent_at":"2026-12-27T00:00:00Z"}'),
 (current_setting('kumeel.test_b')::uuid,'qa-member-b@example.invalid',now(),'{}');
insert into auth.sessions(id,user_id) values
 ('00000000-0000-0000-0000-0000000000a1', current_setting('kumeel.test_owner')::uuid),
 ('00000000-0000-0000-0000-0000000000a2', current_setting('kumeel.test_a')::uuid),
 ('00000000-0000-0000-0000-0000000000a3', current_setting('kumeel.test_b')::uuid);

set local role authenticated;

-- Member A asks two questions: one anonymous about an idea, one general with a chosen name.
select set_config('request.jwt.claim.sub', current_setting('kumeel.test_a'), true);
select set_config('request.jwt.claims', '{"session_id":"00000000-0000-0000-0000-0000000000a2","aal":"aal1"}', true);
select set_config('kumeel.q1', public.kumeel_ask_question('certainty', 'لماذا نفترض أن اليقين نهاية البحث؟', false, 'سارة')::text, true);
select set_config('kumeel.q2', public.kumeel_ask_question(null, 'كيف أبدأ قراءة الفلسفة من غير معلّم؟', true, 'سارة')::text, true);
do $$ begin
 if (select count(*) from public.kumeel_questions)<>2 then raise exception 'Member cannot see own questions'; end if;
 if (select count(*) from public.kumeel_public_questions where id in (current_setting('kumeel.q1')::uuid,current_setting('kumeel.q2')::uuid))<>0 then raise exception 'Unanswered question is public'; end if;
 begin perform public.kumeel_ask_question(null, 'قصير', false, null); raise exception 'Too-short question accepted';
 exception when check_violation or raise_exception then null; end;
 begin perform public.kumeel_ask_question(null, 'سؤال باسم ظاهر لكنه بلا اسم', true, ''); raise exception 'Named question without a name accepted';
 exception when check_violation or raise_exception then null; end;
 -- The owner's rejection note is never readable by the questioner.
 begin perform review_note from public.kumeel_questions; raise exception 'Member reads the private note';
 exception when insufficient_privilege then null; end;
 -- A member cannot answer.
 begin perform public.kumeel_answer_question(current_setting('kumeel.q1')::uuid, 1, 'answered', 'جواب من غير المالك'); raise exception 'Member answered';
 exception when insufficient_privilege then null; end;
end $$;

-- Member B has not given privacy consent: the server refuses, whatever the interface does.
select set_config('request.jwt.claim.sub', current_setting('kumeel.test_b'), true);
select set_config('request.jwt.claims', '{"session_id":"00000000-0000-0000-0000-0000000000a3","aal":"aal1"}', true);
do $$ begin
 begin perform public.kumeel_ask_question(null, 'سؤال من غير موافقة على الخصوصية', false, null); raise exception 'Asked without consent';
 exception when insufficient_privilege then null; end;
 if exists(select 1 from public.kumeel_questions) then raise exception 'Member B can read others'' questions'; end if;
end $$;

-- The owner answers one and rejects nothing; the answer becomes public, anonymous as asked.
select set_config('request.jwt.claim.sub', current_setting('kumeel.test_owner'), true);
select set_config('request.jwt.claims', '{"session_id":"00000000-0000-0000-0000-0000000000a1","aal":"aal2"}', true);
select public.kumeel_answer_question(current_setting('kumeel.q1')::uuid, 1, 'answered', 'لأن اليقين يريح، والراحة تُغري بالتوقف. لكنه محطة لا نهاية.');
select public.kumeel_answer_question(current_setting('kumeel.q2')::uuid, 1, 'answered', 'ابدأ بسؤال يشغلك، ثم اقرأ من أجاب عنه قبلك.');
do $$ begin
 if (select display_name from public.kumeel_public_questions where id=current_setting('kumeel.q1')::uuid) is not null then raise exception 'Anonymous question shows a name'; end if;
 if (select display_name from public.kumeel_public_questions where id=current_setting('kumeel.q2')::uuid) is distinct from 'سارة' then raise exception 'Chosen name missing'; end if;
 if (select idea_id from public.kumeel_public_questions where id=current_setting('kumeel.q1')::uuid) is distinct from 'certainty' then raise exception 'Idea link lost'; end if;
 begin perform public.kumeel_answer_question(current_setting('kumeel.q1')::uuid, 1, 'answered', 'نسخة قديمة'); raise exception 'Stale revision accepted';
 exception when raise_exception then null; end;
end $$;
reset role;

-- Visitors read answers only, never the private table or who asked.
set local role anon;
do $$ begin
 if (select count(*) from public.kumeel_public_questions where id in (current_setting('kumeel.q1')::uuid,current_setting('kumeel.q2')::uuid))<>2 then raise exception 'Visitors cannot read answers'; end if;
 begin perform * from public.kumeel_questions; raise exception 'Visitors read private questions';
 exception when insufficient_privilege then null; end;
 begin perform public.kumeel_ask_question(null, 'سؤال من زائر مجهول', false, null); raise exception 'Anonymous visitor asked';
 exception when insufficient_privilege then null; end;
end $$;
reset role;

-- Member A deletes the account: questions, public answers and review rows go with it.
set local role authenticated;
select set_config('request.jwt.claim.sub', current_setting('kumeel.test_a'), true);
select set_config('request.jwt.claims', '{"session_id":"00000000-0000-0000-0000-0000000000a2","aal":"aal1"}', true);
select public.kumeel_delete_my_account('احذف حسابي');
reset role;
do $$ begin
 if exists(select 1 from public.kumeel_questions where id in (current_setting('kumeel.q1')::uuid,current_setting('kumeel.q2')::uuid)) then raise exception 'Questions survive deletion'; end if;
 if exists(select 1 from public.kumeel_public_questions where id in (current_setting('kumeel.q1')::uuid,current_setting('kumeel.q2')::uuid)) then raise exception 'Public answers survive deletion'; end if;
 if exists(select 1 from public.kumeel_review_log where item_id in (current_setting('kumeel.q1')::uuid,current_setting('kumeel.q2')::uuid)) then raise exception 'Review rows survive deletion'; end if;
end $$;
rollback;

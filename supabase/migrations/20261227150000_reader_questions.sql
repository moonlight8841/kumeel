-- Ideas Observatory, stage 1: readers ask, the owner answers in public.
-- Private table: only the author and the owner read it. Public table: answered questions only,
-- with a name only when the reader chose to show it. Writes go through security definer functions.
create table if not exists public.kumeel_questions (
 id uuid primary key default gen_random_uuid(),
 author_id uuid not null references auth.users(id),
 idea_id text check(idea_id is null or char_length(idea_id) between 1 and 150),
 body text not null check(char_length(btrim(body)) between 10 and 1000),
 show_name boolean not null default false,
 display_name text check(display_name is null or char_length(btrim(display_name)) between 2 and 60),
 status text not null default 'pending' check(status in ('pending','answered','rejected')),
 answer text not null default '' check(char_length(answer)<=4000),
 review_note text not null default '' check(char_length(review_note)<=1000),
 revision integer not null default 1,
 created_at timestamptz not null default now(),
 answered_at timestamptz,
 check(show_name = (display_name is not null))
);
create table if not exists public.kumeel_public_questions (
 id uuid primary key references public.kumeel_questions(id) on delete cascade,
 idea_id text, display_name text, body text not null, answer text not null,
 answered_at timestamptz not null default now()
);
create index if not exists kumeel_questions_author on public.kumeel_questions(author_id,created_at desc);
create index if not exists kumeel_questions_queue on public.kumeel_questions(status,created_at);
create index if not exists kumeel_public_questions_idea on public.kumeel_public_questions(idea_id,answered_at desc);

alter table public.kumeel_questions enable row level security;
alter table public.kumeel_public_questions enable row level security;
revoke all on public.kumeel_questions,public.kumeel_public_questions from public,anon,authenticated;
-- review_note is the owner's private note: written through kumeel_answer_question, readable by no client.
grant select(id,author_id,idea_id,body,show_name,display_name,status,answer,revision,created_at,answered_at) on public.kumeel_questions to authenticated;
grant select on public.kumeel_public_questions to anon,authenticated;
drop policy if exists question_private on public.kumeel_questions;
create policy question_private on public.kumeel_questions for select to authenticated using(author_id=(select auth.uid()) or (select public.kumeel_is_secure_editor()));
drop policy if exists question_public on public.kumeel_public_questions;
create policy question_public on public.kumeel_public_questions for select to anon,authenticated using(true);

create or replace function public.kumeel_ask_question(p_idea text,p_body text,p_show_name boolean,p_name text)
returns uuid language plpgsql security definer set search_path='' as $$
declare actor uuid:=kumeel_private.community_actor(); result uuid;
begin
 -- Consent is enforced here, not only in the interface.
 if not exists(select 1 from auth.users where id=actor and raw_user_meta_data ? 'privacy_consent_at') then
  raise exception 'PRIVACY_CONSENT' using errcode='42501';
 end if;
 if char_length(btrim(coalesce(p_body,''))) not between 10 and 1000 then raise exception 'QUESTION_CONTENT'; end if;
 if coalesce(p_show_name,false) and char_length(btrim(coalesce(p_name,''))) not between 2 and 60 then raise exception 'QUESTION_NAME'; end if;
 perform kumeel_private.community_limit(actor,'comment');
 insert into public.kumeel_questions(author_id,idea_id,body,show_name,display_name)
 values(actor,nullif(btrim(coalesce(p_idea,'')),''),btrim(p_body),coalesce(p_show_name,false),case when coalesce(p_show_name,false) then btrim(p_name) end)
 returning id into result;
 return result;
end; $$;

create or replace function public.kumeel_answer_question(p_id uuid,p_revision integer,p_decision text,p_text text)
returns void language plpgsql security definer set search_path='' as $$
declare actor uuid:=kumeel_private.community_actor(); item public.kumeel_questions;
begin
 if not public.kumeel_is_secure_editor() then raise exception 'COMMUNITY_FORBIDDEN' using errcode='42501'; end if;
 if p_decision is null or p_decision not in ('answered','rejected') then raise exception 'QUESTION_DECISION'; end if;
 if p_decision='answered' and char_length(btrim(coalesce(p_text,''))) not between 10 and 4000 then raise exception 'QUESTION_ANSWER'; end if;
 if p_decision='rejected' and char_length(coalesce(p_text,''))>1000 then raise exception 'QUESTION_NOTE'; end if;
 select * into item from public.kumeel_questions where id=p_id for update;
 if not found then raise exception 'COMMUNITY_NOT_FOUND'; end if;
 if item.revision is distinct from p_revision then raise exception 'COMMUNITY_CONFLICT'; end if;
 if p_decision='answered' then
  update public.kumeel_questions set status='answered',answer=btrim(p_text),review_note='',answered_at=now(),revision=revision+1 where id=p_id;
  insert into public.kumeel_public_questions(id,idea_id,display_name,body,answer,answered_at)
  values(item.id,item.idea_id,item.display_name,item.body,btrim(p_text),now())
  on conflict(id) do update set answer=excluded.answer,answered_at=excluded.answered_at;
 else
  update public.kumeel_questions set status='rejected',review_note=coalesce(p_text,''),revision=revision+1 where id=p_id;
  delete from public.kumeel_public_questions where id=p_id;
 end if;
 insert into public.kumeel_review_log(item_id,item_kind,reviewer_id,decision,note,revision)
 values(p_id,'question',actor,p_decision,left(coalesce(p_text,''),1000),item.revision);
end; $$;

revoke all on function public.kumeel_ask_question(text,text,boolean,text),public.kumeel_answer_question(uuid,integer,text,text) from public,anon;
grant execute on function public.kumeel_ask_question(text,text,boolean,text),public.kumeel_answer_question(uuid,integer,text,text) to authenticated;

-- Account deletion now also removes the member's questions (redefines 20261227120000).
create or replace function public.kumeel_delete_my_account(p_confirm text, p_dry_run boolean default false) returns void
language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); subs uuid[]; comments uuid[];
begin
 -- Like every member write, a revoked session cannot act even while its JWT is unexpired.
 if actor is null or not public.kumeel_has_active_session() then raise exception 'PRIVACY_AUTH' using errcode='42501'; end if;
 if p_confirm is distinct from 'احذف حسابي' then raise exception 'PRIVACY_CONFIRM' using errcode='22023'; end if;
 if exists(select 1 from public.kumeel_editors where user_id=actor) then raise exception 'PRIVACY_OWNER' using errcode='42501'; end if;
 if p_dry_run then return; end if;

 select coalesce(array_agg(id),'{}') into subs from public.kumeel_submissions where author_id=actor;
 -- Comments by anyone on the member's posts disappear with the posts they answer.
 select coalesce(array_agg(id),'{}') into comments from public.kumeel_community_comments where author_id=actor or post_id=any(subs);

 delete from public.kumeel_review_log where item_id=any(subs||comments) or (item_kind='teacher' and item_id=actor);
 delete from public.kumeel_public_comments where id=any(comments) or post_id=any(subs);
 delete from public.kumeel_community_comments where id=any(comments);
 delete from public.kumeel_community_posts where id=any(subs);
 delete from public.kumeel_submissions where id=any(subs);
 delete from public.kumeel_teacher_profiles where application_id=actor;
 delete from public.kumeel_teacher_applications where user_id=actor;
 -- Reader questions (20261227150000): private rows, their public answers and review rows.
 delete from public.kumeel_review_log where item_kind='question' and item_id in (select id from public.kumeel_questions where author_id=actor);
 delete from public.kumeel_public_questions where id in (select id from public.kumeel_questions where author_id=actor);
 delete from public.kumeel_questions where author_id=actor;
 delete from kumeel_private.community_quota where user_id=actor;
 -- Writing responses exist only in the hosted database (no repo DDL); skip where absent.
 if to_regclass('public.kumeel_writing_responses') is not null then
  execute 'delete from public.kumeel_review_log where item_id in (select id from public.kumeel_writing_responses where author_id=$1)' using actor;
  execute 'delete from public.kumeel_public_writing_responses where id in (select id from public.kumeel_writing_responses where author_id=$1)' using actor;
  execute 'delete from public.kumeel_writing_responses where author_id=$1' using actor;
 end if;
 -- kumeel_drafts and kumeel_editors cascade; auth identities and sessions are removed by Supabase.
 delete from auth.users where id=actor;
end; $$;

revoke all on function public.kumeel_delete_my_account(text, boolean) from public, anon;
grant execute on function public.kumeel_delete_my_account(text, boolean) to authenticated;

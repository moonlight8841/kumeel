-- PDPL right to erasure: a member deletes their own account and everything they wrote.
-- Published contributions and the public teacher profile go too; the confirmation UI says so.
-- The owner (any kumeel_editors row) cannot self-delete, so the site is never left without an admin.
-- p_dry_run runs every check and deletes nothing: the client calls it before erasing Stream chat history.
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

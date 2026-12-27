# Ideas Observatory, stage 1: public questions and answers (design)

Date: 2026-12-27 · Status: awaiting owner approval.

## Intent

The owner wants the Observatory to become a place that "يتخذه العلماء والفلاسفة والكتّاب والمفكرون" (scientists, philosophers, writers and thinkers adopt). He wants "صوتي مسموع وصوته مسموع" (my voice heard and his voice heard), and "سؤال تجيب عنه أمام الجميع" (a question you answer in front of everyone). The approved recommendation was B, in two stages.

- **Stage 1 (this one):** a reader asks a question, either about a particular idea or a general one. The owner answers it publicly, and each idea page becomes a full dialogue.
- **Stage 2 (later):** contributions from thinkers, and thinking tools.

## Goals

1. **Asking:** a signed-in member who has given privacy consent and confirmed their email asks a question of 10–1000 characters.
   - The question can be about one idea (`idea_id`) or general.
   - It's anonymous by default. An unticked "أظهر اسمي" (Show my name) checkbox shows the name the member enters.
   - It's subject to the same daily limits as comments.
2. **Review and answer:** the owner, in a new admin tab "أسئلة القرّاء" (Readers' questions), sees pending questions. He either answers (with text, 10–4000 characters) or rejects with a private note. Only answered questions are published.
3. **Display:**
   - On an idea page (`/ideas/:id`), a "الحوار" (The dialogue) section after the question and the objection. It shows the answered questions with "جواب كميل" (Kumeel's answer) under each, plus the asking form.
   - On the Observatory page, a section with the latest answered questions.
4. **The member's rights:**
   - Their questions and their status appear in the member space.
   - They're included in "نزّل بياناتي" (Download my data).
   - They're deleted with "احذف حسابي" (Delete my account), including the published ones.
5. **Privacy:** the policy names the new data and states that published questions appear without a name unless the member chooses otherwise. The server checks consent (`raw_user_meta_data ? 'privacy_consent_at'`), not just the interface.

## Out of scope

- Thinkers' contributions, the argument builder, "steelman", and the thinking notebook (stage 2).
- ~~Converting the existing "سؤال القارئ" (Reader's question) box.~~ **Brought into scope by the owner during building** ("لماذا لا يكون داخل الموقع؟ ويحتفظ العضو بالخيار إذا أراد القدوم إلى الواتس آب", i.e. "why not inside the site, with the member keeping the option of WhatsApp?"): the box sends the question inside the site as a general question (`idea_id` null), with WhatsApp kept as an option. On idea pages it is hidden, so the dialogue form is the only one.
- Replies to answers, votes or threads, which belong to approach C and were rejected.

## Anti-goals

- Publishing anything without the owner's review.
- Showing the questioner's name without explicit opt-in.
- Leaving a trace of the question after the account is deleted.

## Approaches (stage 1 storage)

- **A) Private and public tables, the same pattern as community comments (chosen).** `kumeel_questions` is private: only its author and the owner can read it. `kumeel_public_questions` holds only what's published, read-only for everyone. Writes go through `security definer` functions. This matches what the site already uses and the existing tests.
- **B) One table with RLS by status.** Simpler, but it risks exposing private fields (the review note, `author_id`) through any `select` mistake.
- **C) Storing answers in `content.ideas` (the published content).** It would need republishing for every answer, and it mixes visitors' data with the owner's content.

## Decisions

- New migration: `supabase/migrations/20261227150000_reader_questions.sql`.
- Tables:
  - `public.kumeel_questions(id uuid, author_id uuid → auth.users, idea_id text null, body text, show_name boolean, display_name text, status 'pending'|'answered'|'rejected', answer text, review_note text, revision int, created_at, answered_at)`
  - `public.kumeel_public_questions(id → kumeel_questions, idea_id, display_name null, body, answer, answered_at)`
- Functions:
  - `kumeel_ask_question(p_idea text, p_body text, p_show_name boolean, p_name text) → uuid`: uses `community_actor()`, `community_limit(...,'comment')` and the consent check.
  - `kumeel_answer_question(p_id uuid, p_revision int, p_decision text, p_text text)`: `kumeel_is_secure_editor()` only. An answer copies into the public table and writes a row to `kumeel_review_log` (item_kind 'question').
- `kumeel_delete_my_account` is updated in the same migration to delete the actor's questions and their public copies before `auth.users`.
- The interface reads published questions from Supabase in the browser, the same way community comments are read. The server render doesn't change.
- Tests:
  - SQL in `supabase/tests/questions.sql`, run on PGlite, then on the hosted database inside a rolled-back transaction before applying.
  - Node tests in `scripts/test-questions.mjs`.

## Left to the builder

- The exact wording of the interface, with the owner able to edit it later.
- The layout of the admin tab, following the style of "مراجعة المجتمع" (Community review).

# PDPL Compliance Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Bring the site in line with Saudi PDPL basics: a public privacy policy, explicit consent, member data export and self-service account deletion, and internal processing and breach records.

**Architecture:** The policy is a new page kind `privacy`, rendered by `PublicationPage` from data in `src/lib/privacy.ts`. That file is the single source of truth for the processors list, the policy version and the contact address. Consent is recorded once per account in Supabase `user_metadata` (`privacy_consent_at`, `privacy_version`). A gate in `MemberSpace` catches Google and older accounts that have no consent recorded, and `api/stream-chat.mjs` enforces consent on the server. Account deletion is a `security definer` SQL function the member calls through RPC, preceded by a best-effort Stream user hard-delete.

**Tech Stack:** React 18 + Vite SSR/prerender, Supabase (Postgres + Auth), Stream Chat REST, `node:test` scripts run through `vite.ssrLoadModule`.

**Spec:** `docs/superpowers/specs/2026-12-27-pdpl-compliance-design.md`

## Global Constraints

- Policy routes: `/privacy` and `/en/privacy`, linked from `SiteFooter` and beside every form that collects data.
- Controller: كميل ال نهاب. Privacy contact: `kumeelalnahab@gmail.com`. Response window: 30 days.
- `POLICY_VERSION = '2026-12-27'`. It is shown as "آخر تحديث" at the top of the policy.
- No checkbox is ever pre-checked. Withdrawing consent must be as easy as giving it; deleting the account is the withdrawal path.
- Account deletion removes everything, published contributions and the public teacher profile included. The confirmation copy says so.
- The confirmation phrase typed by the member is exactly `احذف حسابي`.
- The owner account (any row in `public.kumeel_editors`) cannot self-delete.
- If the Stream deletion fails, account deletion still proceeds, and the failure is logged server-side.
- Every new Arabic UI string gets an English entry in `src/lib/english-catalogue.json`, written by hand rather than by `prepare-english.mjs`.
- `npm run verify` must stay green. Do not stage the user's pre-existing edits to `index.html` and `src/lib/pages.ts`. Stage only hunks you wrote (`git add -p`).
- Spec amendment (implementer's call, approved scope): consent is stored per account in `user_metadata`, not as `consent_at` columns per table. Record this in the spec's القرارات section in Task 4.

## Review Focus

1. A Google OAuth sign-up never sees the sign-up checkbox, so `MemberSpace` must show the consent gate. Tested in Task 2.
2. A member's post may carry other members' comments, and its deletion must not fail on `kumeel_community_comments.post_id`. Tested in Task 3's SQL test.
3. The owner calling `kumeel_delete_my_account` must be refused, with nothing deleted. Tested in Task 3's SQL test.
4. If the Stream API is down during deletion, the account is still deleted and the member sees a success message. Tested in Task 3's `test-stream-chat` case.
5. `/en/privacy` must render English throughout, with no Arabic letters in the policy body. Tested in Task 1.

---

### Task 1: Privacy policy page

**Files:**
- Create: `src/lib/privacy.ts`, `src/components/PrivacyPolicy.tsx`, `scripts/test-privacy.mjs`
- Modify: `src/lib/pages.ts` (add the `'privacy'` kind to `PageInfo['kind']`, a branch in `arabicPageInfo`, an entry in `publicPaths`), `src/lib/i18n.ts:3` (add `'/privacy'` to `englishPath`), `src/components/PublicationPage.tsx` (render `<PrivacyPolicy/>` for `info.kind==='privacy'`), `src/components/SiteFooter.tsx` (link "الخصوصية" to `/privacy`), `src/lib/english-catalogue.json`, `package.json` (append `&& node scripts/test-privacy.mjs` to `test`)

**Interfaces:**
- Produces, in `src/lib/privacy.ts`:
  - `export const POLICY_VERSION='2026-12-27'`
  - `export const PRIVACY_EMAIL='kumeelalnahab@gmail.com'`
  - `export type Processor={name:string;purpose:string;data:string;location:string}`
  - `export const processors:Processor[]`, with one entry each, in this order, for: Supabase (accounts and content), Stream (majlis chat), Google Gemini (reader chat text), Cloudflare (hosting and Turnstile), Vercel (hosting), hCaptcha (verification).
  - `export const dataCollected:{what:string;why:string;where:string;kept:string}[]`, mirroring the spec's data table.
  - `export const CONSENT_LABEL='قرأت سياسة الخصوصية وأوافق على معالجة بياناتي كما وردت فيها.'`
- Page metadata: title `سياسة الخصوصية`, description `كيف تجمع منصة كميل بياناتك الشخصية وتستخدمها وتحميها، وحقوقك وفق نظام حماية البيانات الشخصية.`

- [ ] **Step 1: Write the failing test** `scripts/test-privacy.mjs`. Use the same `createServer`/`ssrLoadModule` harness as `scripts/test-teachers.mjs`. Cases:
  - `Privacy: page renders with version, contact and every processor`: `render(initialContent,'/privacy')` includes `سياسة الخصوصية`, `2026-12-27`, `kumeelalnahab@gmail.com`, and every `processors[i].name`.
  - `Privacy: listed publicly and linked from the footer`: `publicPaths(initialContent)` includes `/privacy` and `/en/privacy`, and `render(initialContent,'/')` includes `href="/privacy"`.
  - `Privacy: English edition has no Arabic in the policy`: take the `<main>` section of `render(initialContent,'/en/privacy')`, which must not match `/[ء-ي]/`, and must include `Privacy Policy`.
  - `Privacy: rights and breach duty are stated`: the Arabic render includes `30 يومًا`, `احذف حسابي` and `72 ساعة`.
- [ ] **Step 2: Run** `npm run build && node scripts/test-privacy.mjs`. Expected: FAIL on the missing `/privacy` content.
- [ ] **Step 3: Implement** `PrivacyPolicy()`. Sections, in order:
  1. من نحن (the controller and contact)
  2. ما نجمعه ولماذا (a table built from `dataCollected`)
  3. الخدمات الخارجية والنقل خارج المملكة (from `processors`)
  4. ملفات تعريف الارتباط (session storage only, no tracking or ads)
  5. حقوقك (know, access, correct, delete, withdraw; reply within 30 يومًا; the in-site export and delete buttons in مساحة العضو)
  6. النشر العام (published contributions show the chosen name)
  7. حماية البيانات والتسرّب (notify SDAIA within 72 ساعة)
  8. التحديثات

  Use `L.*` elements and the `about-page wrap section` classes. Add every string's English to the catalogue.
- [ ] **Step 4: Run** `npm run build && node scripts/test-privacy.mjs && node scripts/test-i18n.mjs`. Expected: all pass.
- [ ] **Step 5: Commit** `feat(privacy): public privacy policy page`.

### Task 2: Explicit consent

**Files:**
- Create: `src/components/ConsentGate.tsx`
- Modify: `src/lib/privacy.ts`, `src/components/LoginForm.tsx:45` (signup), `src/components/MemberSpace.tsx` (gate before the member area), `api/stream-chat.mjs` (`verifyMember` result check), `src/components/ReaderChat.tsx` (notice), `src/components/CommunityPage.tsx` (notice under the comment form), `src/lib/english-catalogue.json`, `scripts/test-privacy.mjs`, `scripts/test-stream-chat.mjs`

**Interfaces:**
- Consumes: `POLICY_VERSION` and `CONSENT_LABEL` from Task 1.
- Produces, in `src/lib/privacy.ts`:
  - `export function hasConsent(user:{user_metadata?:Record<string,unknown>}|null):boolean`, true when `user_metadata.privacy_consent_at` is a string.
  - `export function consentMetadata(now:Date):{privacy_consent_at:string;privacy_version:string}`
- `ConsentGate({onAccepted}:{onAccepted:()=>void})`: an unchecked checkbox with `CONSENT_LABEL` and a link to `/privacy`. Its button is disabled until the box is checked. It calls `supabase.auth.updateUser({data:consentMetadata(new Date())})`, then `onAccepted()`. A secondary link "لا أوافق — احذف حسابي" opens the delete flow from Task 3, or signs out if Task 3 has not landed yet.

- [ ] **Step 1: Write the failing tests.**
  - In `test-privacy.mjs`:
    - `Privacy: consent helpers`: `hasConsent(null)===false`, `hasConsent({user_metadata:{}})===false`, `hasConsent({user_metadata:{privacy_consent_at:'2026-12-27T00:00:00.000Z'}})===true`, and `consentMetadata(new Date('2026-12-27T00:00:00Z'))` deep-equals `{privacy_consent_at:'2026-12-27T00:00:00.000Z',privacy_version:'2026-12-27'}`.
    - `Privacy: signup asks for unchecked consent`: the source of `LoginForm.tsx` contains `CONSENT_LABEL` usage and `required`, and no `defaultChecked`.
  - In `test-stream-chat.mjs`:
    - `Stream chat: refuses members without privacy consent`: a mocked `/auth/v1/user` returns a confirmed user with no `privacy_consent_at`. Expect status 403 and an error that includes `سياسة الخصوصية`.
- [ ] **Step 2: Run** `node scripts/test-privacy.mjs; node scripts/test-stream-chat.mjs`. Expected: the new cases FAIL.
- [ ] **Step 3: Implement.**
  - Signup: the form gets a required, unchecked checkbox, and `signUp` options gain `data:consentMetadata(new Date())`.
  - `MemberSpace`: render `<ConsentGate>` when `user && !hasConsent(user)`. This covers Google and older accounts.
  - `stream-chat`: return 403 `وافق على سياسة الخصوصية من مساحة العضو أولًا.` when `!hasConsent(user)`. Import the helper logic into the `.mjs` by duplicating the one-line check, since the API cannot import TS.
  - `ReaderChat` notice: `تُرسل رسائلك إلى خدمة Google Gemini لتوليد الرد، ولا نحفظ نصها.` followed by a `/privacy` link.
  - `CommunityPage` comment notice: `يظهر اسمك ونص تعليقك علنًا بعد المراجعة.` followed by a `/privacy` link.
  - Add the catalogue entries.
- [ ] **Step 4: Run** `npm run build && node scripts/test-privacy.mjs && node scripts/test-stream-chat.mjs && node scripts/test-chat.mjs`. Expected: all pass.
- [ ] **Step 5: Commit** `feat(privacy): explicit consent at signup, member gate and server check`.

### Task 3: Export my data and delete my account

**Files:**
- Create: `supabase/migrations/20261227120000_privacy_rights.sql`, `supabase/tests/privacy.sql`, `src/components/PrivacyRights.tsx`
- Modify: `src/lib/privacy.ts`, `src/components/MemberSpace.tsx`, `api/stream-chat.mjs`, `scripts/test-privacy.mjs`, `scripts/test-stream-chat.mjs`, `src/lib/english-catalogue.json`

**Interfaces:**
- SQL: `public.kumeel_delete_my_account(p_confirm text) returns void`, `security definer`, `set search_path=''`, `grant execute ... to authenticated`, revoked from `public` and `anon`.
  - Raises when `auth.uid()` is null, when `p_confirm <> 'احذف حسابي'`, or when the caller is in `kumeel_editors`.
  - Otherwise it deletes in this order, where *own subs* means `kumeel_submissions where author_id=actor`:
    1. `kumeel_review_log` rows whose `item_id` is in own subs or own comments
    2. `kumeel_public_comments` rows whose `id` is in the actor's comments or whose `post_id` is in own subs
    3. `kumeel_community_comments` rows where `author_id=actor` or `post_id` is in own subs
    4. `kumeel_community_posts` rows whose `id` is in own subs
    5. own subs
    6. `kumeel_teacher_profiles` where `application_id=actor`
    7. `kumeel_teacher_applications` where `user_id=actor`
    8. `kumeel_private.community_quota` where `user_id=actor`
    9. `auth.users` where `id=actor`; `kumeel_drafts` and `kumeel_editors` cascade
- `src/lib/privacy.ts`:
  - `export const DELETE_PHRASE='احذف حسابي'`
  - `export function buildExport(user:{id:string;email?:string;created_at?:string;user_metadata?:Record<string,unknown>},rows:{submissions:unknown[];comments:unknown[];teacherApplication:unknown|null},now:Date):{exported_at:string;policy_version:string;account:{id:string;email:string|null;created_at:string|null;consent:unknown};submissions:unknown[];comments:unknown[];teacher_application:unknown|null}`
- `api/stream-chat.mjs`: a POST body of `{action:'delete'}` from a signed-in member (email confirmation not required) calls Stream `POST /users/delete` with `{user_ids:[user.id],user:'hard',messages:'hard'}` and returns `{deleted:true}`. On Stream failure it logs `console.error('stream user delete failed',user.id)` and returns `{deleted:false}` with status 200.
- `PrivacyRights()` in `MemberSpace`, titled "بياناتك وحقوقك":
  - "نزّل بياناتي" downloads `kumeel-my-data.json` via `Blob` from `buildExport`.
  - "احذف حسابي" opens a confirmation explaining that everything, published contributions included, is removed for good. The confirm button stays disabled until the input equals `DELETE_PHRASE`. On confirm it calls `/api/stream-chat` `{action:'delete'}` with the session token, ignoring failure, then `supabase.rpc('kumeel_delete_my_account',{p_confirm:DELETE_PHRASE})`, then `supabase.auth.signOut()`, and shows `حُذف حسابك وكل بياناتك.`

- [ ] **Step 1: Write the failing SQL test** `supabase/tests/privacy.sql`, in the style of `supabase/tests/access.sql` (begin/rollback, `set local role authenticated`, `request.jwt.claim.sub`). Seed member A with a published submission, a public post, a published comment by member B on A's post, and a teacher application and profile. Then assert:
  - A calling with `'خطأ'` raises.
  - The owner calling with `'احذف حسابي'` raises, and the owner's `auth.users` row still exists.
  - A calling with `'احذف حسابي'` succeeds, and afterwards there are 0 rows for A in every table listed above. B's comment on A's post is also gone, while B's `auth.users` row remains.
- [ ] **Step 2: Write the failing Node tests.**
  - `test-privacy.mjs`:
    - `Privacy: export bundles account and rows`: `buildExport({id:'u1',email:'a@b.c',created_at:'x',user_metadata:{privacy_consent_at:'t'}},{submissions:[1],comments:[2],teacherApplication:null},new Date('2026-12-27T00:00:00Z'))` deep-equals the expected object, with `account.consent` set to `'t'`.
    - `Privacy: migration grants delete only to authenticated`: the migration text matches `security definer`, `grant execute on function public.kumeel_delete_my_account(text) to authenticated`, and `revoke all on function public.kumeel_delete_my_account(text) from public, anon`.
  - `test-stream-chat.mjs`:
    - `Stream chat: delete action hard-deletes the member and survives Stream failure`: first a mock Stream returning 201, expecting a body with `user_ids:[id]`, `user:'hard'` and the response `{deleted:true}`. Then a mock returning 500, expecting status 200 and `{deleted:false}`.
- [ ] **Step 3: Run** `node scripts/test-privacy.mjs; node scripts/test-stream-chat.mjs`. Expected: the new cases FAIL. Run the SQL test against a local or branch database if one is available. Otherwise state that it was not run.
- [ ] **Step 4: Implement** the migration, the API action, the helpers and `PrivacyRights`, plus the catalogue entries.
- [ ] **Step 5: Run** `npm run lint && npm test`. Expected: all pass.
- [ ] **Step 6: Commit** `feat(privacy): member data export and self-service account deletion`.

### Task 4: Processing records, breach plan and data minimisation check

**Files:**
- Create: `docs/privacy/processing-records.md`, `docs/privacy/breach-response.md`
- Modify: `scripts/test-chat.mjs` (one case), `docs/superpowers/specs/2026-12-27-pdpl-compliance-design.md` (consent storage amendment), `README.md` (one link to `docs/privacy/`)

- [ ] **Step 1: Write the failing test** `Chat: Gemini receives only message text`. Capture the argument to the mocked `generateContent`. Its `JSON.stringify` must not contain the request's IP header value, `@`, or the HMAC visitor key.
- [ ] **Step 2: Run** `node scripts/test-chat.mjs`. Expected: the case passes if the code is already minimal; otherwise it fails. If it passes on the first run, keep it as a regression guard and note this in the commit.
- [ ] **Step 3: Write the docs.**
  - `processing-records.md`: one row per entry in `dataCollected` and `processors` (purpose, legal basis, location, retention, who has access), plus open items: confirming the Supabase region, SDAIA registration, legal review.
  - `breach-response.md`: the 72-hour timeline (contain, assess harm, notify SDAIA via dgp.sdaia.gov.sa, notify affected users without undue delay, record), contacts, and where the Supabase, Stream and Cloudflare logs live.
  - Amend the spec's consent decision.
- [ ] **Step 4: Run** `npm run verify`. Expected: all pass.
- [ ] **Step 5: Commit** `docs(privacy): processing records and breach response plan`.

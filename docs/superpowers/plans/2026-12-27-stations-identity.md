# Three Stations and Identity: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans. Steps use `- [ ]`.

**Goal:** Replace the 9-door header with three stations (Read / Think / Talk). Each station gets its own page, and every page shows a journey breadcrumb and a next-station link. The home page gains a "choose your journey" section.

**Architecture:** A single `stations` data structure in `src/lib/navigation.ts` drives the header, footer, breadcrumb, next-station link and station pages. Station pages are new `PageInfo` kinds rendered by `PublicationPage`, through a new `StationPage` component. The home section `stations` is a later-added `SectionKey` (via `laterSections`), so stored owner settings stay valid.

**Tech:** React 18 SSR/prerender, `L.*` localisation with `english-catalogue.json`, and `node:test` through `vite.ssrLoadModule`.

**Spec:** `docs/superpowers/specs/2026-12-27-stations-identity-design.md`

## Global Constraints

- Station routes are `/read`, `/think` and `/talk`, plus `/en/read`, `/en/think` and `/en/talk`. Every existing URL keeps working.
- Each station has a sign: Read is dawn `✧`, Think is noon `✦`, Talk is night `★`. The next-station order is read → think → talk → read.
- `/teachers` appears only when `TEACHERS_PUBLIC` is set (existing rule). The test in `test-teachers.mjs` keeps its meaning.
- The owner's stored `site.sections` must stay valid. `stations` is inserted after `hero` on read.
- New Arabic strings get hand-written English in the catalogue, and `/en/*` station pages contain no Arabic in `<main>`.
- `npm run verify` stays green.

## Review Focus

1. **A mobile visitor:** the menu must list each station with its sections, with no hover-only interaction.
2. **A sub-page outside every station** (`/privacy`, `/member`, a missing page): it gets no breadcrumb and no crash.
3. **Writing, idea and book detail pages** (`/writings/x`, `/ideas/x`, `/library/x`) resolve to their station for the breadcrumb.
4. **A home page saved with an older section list:** it still validates and shows `stations` right after `hero`.
5. **A station with an empty featured item** (no writings, or no upcoming session): no placeholder text pretends there is content.

---

### Task 1: Station data, header, footer, breadcrumb and next station

**Files:** `src/lib/navigation.ts`, `src/components/SiteHeader.tsx`, `src/components/SiteFooter.tsx`, `src/components/JourneyNav.tsx` (new), `src/components/PublicationPage.tsx`, `scripts/test-stations.mjs` (new), `scripts/test-teachers.mjs` (keep its assertions working), and `package.json` (append the test).

**Interfaces** (in `navigation.ts`):
- `type StationKey='read'|'think'|'talk'`
- `stations:{key:StationKey;href:string;label:string;title:string;sign:string;sections:readonly (readonly [string,string])[]}[]`
- `stationFor(path:string):StationKey|null`
- `nextStation(key:StationKey):StationKey`
- `siteNav` and `fullSiteNav` stay exported (derived), for the tests that use them.
- `JourneyCrumb({path})` renders "station ✦ section" or nothing. `NextStation({path})` renders a card linking to the next station, or nothing.

- [ ] Write the failing tests:
  - station membership and `stationFor` for `/writings/x`, `/ideas/x`, `/library/x`, `/privacy` (null) and `/` (null);
  - `nextStation` cycles;
  - the header renders exactly 3 station links (`/read`, `/think`, `/talk`) and the footer lists every section link;
  - `/writings` renders a crumb containing `اقرأ`, and `/privacy` renders no crumb;
  - `/writings` renders a next-station link to `/think`.
- [ ] Run them and see them fail. Implement. Run `node scripts/test-stations.mjs && node scripts/test-teachers.mjs && node scripts/test-design.mjs` and see them pass. Commit.

### Task 2: Station pages

**Files:** `src/components/StationPage.tsx` (new), `src/lib/pages.ts` (kinds `station`, branches, `publicPaths`), `src/lib/i18n.ts` (`englishPath`), `PublicationPage.tsx`, the catalogue, and the tests.

- Each page shows: the sign, the title, an intro line, a section card for each section (label plus a one-line description), a "ابدأ من هنا" (Start here) link to the first section, and one live featured item. Read features the latest writing, Think features the first non-sample idea, and Talk features the next or live session from `salonSchedule`. Featured items are skipped when there is no data.
- [ ] Write the failing tests:
  - all three Arabic and English paths are in `publicPaths`;
  - `/think` lists `/observatory` and `/explore`;
  - `/talk` with no sessions renders no session card;
  - `/en/read` has no Arabic in `<main>`.
- [ ] Implement, run `node scripts/test-stations.mjs && node scripts/test-i18n.mjs`, and commit.

### Task 3: Home "choose your journey" and identity styling

**Files:** `src/site.ts` (`SectionKey` gains `stations`; `defaultSite.sections` places it after hero; `laterSections` gains `stations`), `src/components/HomeShowcase.tsx` (a `stations` block), `src/styles/stations.css` (new; header with three doors, station cards with dawn/noon/night tints, crumb, next-station card, the star mark in both themes), `src/App.tsx` (import), the catalogue, and the tests.

- [ ] Write the failing tests:
  - `withLibrary` on the live 8-section list inserts `stations` at index 1;
  - `validSite` accepts both the old and the new lists;
  - the home render contains the three station cards.
- [ ] Implement, run `npm run verify`, and commit.

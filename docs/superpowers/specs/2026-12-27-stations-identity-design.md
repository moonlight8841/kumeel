# Three stations and identity: design

Date: 2026-12-27 · Status: awaiting owner approval.

## Intent

The owner said: "لكي لا يضيع أي زائر في الموقع" (so no visitor gets lost on the site). The site is a two-way intellectual journey. The visitor reads and enjoys, thinks and understands, then talks and is heard. Away from gossip and convention. Today the header has 9 equal doors and the home page has a long stack of sections, so the visitor doesn't know where to start. The identity belongs to Kumeel Al Nahab alone: a seeker of knowledge who goes beyond limits, a traveller who enjoyed the journey, and a balance between opposites (he cares and doesn't care, feels and doesn't feel). "تمتع العين قبل العقل" (it pleases the eye before the mind).

## Goals

1. **The header has three doors:** اقرأ (Read), فكّر (Think) and حاور (Talk). The wordmark leads home and the language switch stays. On mobile, the menu shows the three stations with their sections underneath.
2. **Three station pages:** `/read`, `/think` and `/talk`, plus their `/en/` versions. Each one has:
   - an introduction line in the owner's voice;
   - a card for each section it contains;
   - a "ابدأ من هنا" (Start here) suggestion;
   - one featured live item (the latest writing, or the idea of the day, or the next majlis).
3. **Every station page ends with "محطتك التالية" (your next station),** in the order Read → Think → Talk → back to Read.
4. **The home page becomes a launch board.** After the hero comes a new section, «اختر رحلتك» (choose your journey), with the three stations. The owner's other sections stay as they are, ordered and hidden from the admin panel.
5. **A unified identity:**
   - The wordmark "كميل" plus a ✦ star, the traveller's guiding star. The star appears in the header, the station cards and the journey breadcrumb.
   - Each station has a phase of the star or sky as its sign: dawn for Read, noon for Think, night for Talk.
   - More generous whitespace with deeper ink; light and dark modes are "the day face" and "the night face".
6. **A journey breadcrumb** at the top of every internal page, for example "اقرأ ✦ الكتابات" (Read ✦ Writings).

## Mapping sections to stations

| Station | Sections |
|---|---|
| اقرأ واستمتع (Read and enjoy) | Writings `/writings`, Library `/library`, Music and video `/music`, About Kumeel `/about` |
| فكّر وافهم (Think and understand) | Ideas Observatory `/observatory` (with the assumption lab inside it), Explore `/explore`, and the thinking tools coming later |
| حاور وشارك (Talk and take part) | Dialogue majlis `/salon`, Community `/community`, Learning council `/teachers` (when it is published), Reader's question |

## Out of scope

- Any change to the content of the sections themselves, or to their internal URLs.
- The thinking and writing tools; they are the next project and will live in the Think station.
- Expanding the Ideas Observatory; that comes after this.
- A new colour palette. The existing palette (ivory, olive, copper) stays and is strengthened, not replaced.

## Anti-goals

- Breaking any existing link, or anything indexed by search engines.
- Changing the home-page arrangement the owner saved in the database.
- Making the header heavier on mobile.

## Approaches

- **A) Three doors with drop-down menus:** fastest, but drop-down menus are weak on mobile, and the visitor still meets nine choices.
- **B) Three station pages, each a gateway to its own world (chosen):** truly solves getting lost and gives the identity room to show.
- **C) An added "start here" path:** treats the symptom; the nine doors stay.

The owner delegated the choice: "اختر ما تريد" (choose what you want).

## Decisions

- The navigation becomes a data structure in `src/lib/navigation.ts`: `stations=[{key,href,label,sections:[[href,label]...]}]`. The header, the footer, the station pages and the breadcrumb all read from it.
- A new section `stations` is inserted after `hero` through the existing "sections added after launch" mechanism in `src/site.ts`, so the owner's saved settings are not changed.
- A section's station is derived from its path through `stationFor(path)`, which the breadcrumb and the next-station link use.
- The station pages are new page kinds in `pages.ts` and are prerendered, added to `publicPaths` and to `englishPath`.
- The full footer keeps every link, grouped under the three stations.

## Left to the builder

- The exact wording of the introductions, with the owner able to edit it later.
- The star and sky drawing: inline SVG that works in both modes.

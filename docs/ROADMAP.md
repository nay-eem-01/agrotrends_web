# AgroTrends web — Roadmap

The frontend's plan and progress. The API it talks to is the backend repo (`../AgroTrends- Backend`,
`docs/ROADMAP.md` there). Design decisions live in `docs/DESIGN.md`; the running log is `docs/DEV_LOG.md`.
Update this file in the same PR that finishes a step.

Each step is **one small PR** (at most 20 files; generated shadcn components are listed but not counted). Steps of a phase are stacked: each step branch is taken from the
previous one and PRs into the phase's base branch (see `.claude/skills/git-workflow`).

**Legend:** ✅ done · 🔄 in progress · ⬜ not started · ⏸ waiting on the backend · ➡ moved to a later step

**Progress:** 140 of 143 steps done

---

## Test maintenance

- [x] Keep screen tests for October 2026 dates stable across calendar years.

## Identity

| Ticket | Status |
|---|---|
| U1-01 registration and e-mail verification | Merged to development |
| U2-01 sign-in and browser sessions | Ready for review |

---

## Grow Guides

- [x] Send the editor’s draft version when saving to protect simultaneous edits.

| Step | Status |
|---|---|
| Open the regular question form from a guide step and preserve the draft and published source | ✅ |
| Add illustrations for 100 additional Bangla guides | Illustrated drafts ready for review |
| Review the Bangla winter container tomato pilot in the staff editor | Reviewed · publication pending |
| Extend the catalog, guest checklists and staff publishing for Phase 1 | Implemented on the feature branch |
| Add the guide directory and reusable slug-based detail | Implemented |
| Add My Plans and individual checklists | Implemented |
| Delete guides from the staff dashboard | Implemented |
| Match catalog filters to the shared app selects and move Clear search into the field | Implemented |

---

## Live application follow-up (2026-11-18)

| Step | Status |
|---|---|
| Responsive topic filters and panels, category follows, avatars, AI Markdown, image compression and profile-only reputation | Implemented on the feature step |
| Drag and drop on story, profile, question and expert application image uploads | Implemented |
| Layout-matched skeletons for route and page loading | Implemented |
| Move theme to the header and member language to the account menu | Implemented |
| In-page previews for question and expert proof photos | Implemented |
| Aligned story title and cover with sticky section navigation | Implemented |
| Explore Topics directory and personalized people to follow | Implemented |
| Keep publish actions and formatting controls spaced while scrolling | Implemented |
| Action-specific submission feedback and measurable image upload progress | Implemented |
| Mobile account bottom sheet and simpler profile sharing and reputation | Implemented |
| Automatic pagination on both Discover feeds | Implemented |
| Use the More actions menu on draft and published rows in Your stories | Implemented |
| Audit the main journeys across screen sizes and fix navigation, search recovery, guide filters, and mobile layout shift | Implemented |
| Load protected dashboard data after staff sign-in | Implemented |
| Verify authenticated flows and image caching after both repos are promoted to staging | Pending live acceptance |

---

## Staging hosting automation (2026-11-17)

Deployment operations are tracked separately from feature counts.

| Step | Status |
|---|---|
| Scripts, staging Actions workflows, rollback checks and Nginx/Vite documentation | ✅ prepared locally |
| Configure dedicated SSH key, GitHub staging Environments and VM prerequisites | ⬜ |
| Promote via development → staging and verify the first automated releases | ⬜ |
| Resolve real backup/upload/isolated restore, monitor uptime/credits/disk | ⬜ |


## Phase F0 — Foundation (`feat/foundation-base`)

| # | Step | Status |
|---|---|---|
| F0.1 | Scaffold: Vite + React 19 + TypeScript + Tailwind 4, router, TanStack Query, Vitest, oxlint, dev proxy, OpenAPI types; docs | ✅ |
| F0.2 | Design tokens (colour, type, spacing), fonts (Literata, Hind Siliguri, Noto Serif Bengali), app shell (top bar, footer), UI primitives | ✅ |
| F0.3 | API client: envelope, `ApiError`, access token in memory, refresh-token rotation with a single in-flight refresh, sign-out | ✅ |

## Phase F1 — Accounts (`feat/accounts-base`)

| # | Step | Status |
|---|---|---|
| F1.1 | Sign in and sign up (reader or author with professional info); session restore on reload; protected routes | ✅ |
| F1.2 | Forgot / reset password (link from e-mail: `/reset-password?token=`) | ✅ |
| F1.3 | Settings: edit my account (name, e-mail, mobile), change password | ✅ |
| F1.4 | Settings: my author profile (designation, specialities, bio, photo via `POST /api/images`) | ✅ |

## Phase F2 — Reading (`feat/reading-base`)

| # | Step | Status |
|---|---|---|
| F2.0 | **Backend:** public read access — anonymous GET on published blogs, slug, search, feeds latest/trending, tags, categories, authors, comments, questions, answers (backend 2.13, `feat/public-reads`). Related posts, the following feed, claps, bookmarks and AI stay signed-in | ✅ |
| F2.1 | Home: feed tabs (For you = following, Latest, Trending), story card, infinite scroll | ✅ |
| F2.2 | The crop-season strip: current season marked, filters the feed by season; crop / region / soil filters | ✅ |
| F2.3 | Story page by slug: sanitised HTML, reading time, author block, agri chips, tags | ✅ |
| F2.4 | Claps (press-and-hold, up to 50) and bookmarks on the story page and cards | ✅ |
| F2.5 | Comments and replies (owner edit / delete) | ✅ |
| F2.6 | Tag page with follow; topic list | ✅ |
| F2.7 | Author page (profile, posts, follow) | ✅ |
| F2.8 | Search page | ✅ |
| F2.9 | Library: reading list (bookmarks), following (authors, tags) | ✅ |

## Phase F3 — Writing (`feat/writing-base`)

| # | Step | Status |
|---|---|---|
| F3.1 | Editor (Tiptap): title, body, autosaved draft | ✅ |
| F3.2 | Images: cover and inline, via `POST /api/images` | ✅ |
| F3.3 | Publish sheet: category, tags (max 5, suggestions), agri metadata; publish / unpublish | ✅ |
| F3.4 | AI help in the editor: summary and suggested tags (`POST /api/ai/blog-assist`) | ✅ |
| F3.5 | My stories: drafts and published, edit, delete | ✅ |

## Phase F4 — Questions and answers (`feat/qa-base`)

| # | Step | Status |
|---|---|---|
| F4.1 | Questions list with crop / season / region / soil filters | ✅ |
| F4.2 | Question page: answers and replies; answer, edit, delete own | ✅ |
| F4.3 | Ask a question (with agri metadata) | ✅ |
| F4.4 | AI draft answer for unanswered questions, clearly labelled | ✅ |

## Phase F5 — AI advisor (`feat/ai-base`)

| # | Step | Status |
|---|---|---|
| F5.1 | Ask the advisor: answer with cited stories as links, daily quota shown, 503 handled | ✅ |
| F5.2 | My AI history | ✅ |
| F5.3 | Related stories at the end of a story page | ✅ |

## Phase F6 — Polish (`feat/polish-base`)

| # | Step | Status |
|---|---|---|
| F6.1 | Bengali interface (`lang=bn` passed to the API, UI strings translated) | ✅ |
| F6.2 | Dark theme | ✅ |
| F6.3 | Accessibility pass (keyboard, focus, contrast, screen-reader labels) | ✅ |
| F6.4 | Playwright smoke tests against a running backend | ✅ |
| F6.5 | Performance: route-level code splitting, image sizes, Lighthouse budget | ✅ |
| F6.6 | Admin: categories (create / edit / delete) | ✅ |
| F6.7 | Notifications bell — replaced by F12 | ➡ |

## Catching up with the backend (F7–F14)

On 2026-10-14 the backend became a Q&A-first community: one account type, e-mail confirmation, votes and reputation,
verified experts who review AI answers, notifications and moderation. `docs/BACKEND_CATCHUP_PLAN.md` is the full plan
(endpoints, shapes, error handling); OpenAPI wins where they differ. Decisions (2026-10-15): home lands on questions,
the season strip goes, shadcn/ui replaces the hand-made primitives, staff see the admin pages and the backend decides.

## Phase F7 — Catch up with the backend (`feat/backend-catchup-base`)

| # | Step | Status |
|---|---|---|
| F7.0 | Design system: shadcn/ui (`base-maia` on Base UI), AgroTrends tokens in light and dark, Emil's motion rules; app primitives rebuilt on it | ✅ |
| F7.0b | The season strip goes: season becomes a filter and a select in the publish and ask forms | ✅ |
| F7.1a | Regenerate OpenAPI types and fix what they break: sign-up without reader/author or professional info; a required topic on the ask form; the removed AI-draft endpoint's button | ✅ |
| F7.1b | One account type: "Write" and My stories for every signed-in user; profile details as an optional step after sign-up; Google sign-in | ✅ |
| F7.2 | E-mail confirmation: `/verify-email?token=` page, resend, unconfirmed banner, a dialog on write attempts. A 403 from refresh ends the session with its message; no refresh loop | ✅ |
| F7.3 | Story cards read `excerpt`; the editor always loads by id; staff no longer expect others' drafts | ✅ |

## Phase F8 — Questions first (`feat/questions-first-base`)

| # | Step | Status |
|---|---|---|
| F8.1 | Ask form: topic (required), up to 5 tags, up to 4 photos, agri details; edit keeps tags and photos when untouched | ✅ |
| F8.2 | Questions list: topic and tag filters, Unanswered tab, `answerCount` and `score` on cards; question search; home lands on questions, stories second | ✅ |
| F8.3 | Question page: direct answers in backend order, replies loaded per answer, reply form; the client-side reply filter removed | ✅ |

## Phase F9 — Votes and reputation (`feat/reputation-base`)

| # | Step | Status |
|---|---|---|
| F9.1 | Vote arrows on questions and answers with `my-votes`; optimistic with rollback; none on your own posts; the 50-point downvote message | ✅ |
| F9.2 | Accept and un-accept (asker only), accepted mark and position | ✅ |
| F9.3 | Author line: reputation and `authorBadges`; profile page: reputation by topic, badges, expert field, the user's questions | ✅ |

## Phase F10 — AI answers (`feat/ai-answers-base`)

| # | Step | Status |
|---|---|---|
| F10.1 | Remove the F4.4 AI-draft button; AI answer card on the question page: polling after asking, disclaimer, status labels, "Corrected by" link | ✅ |
| F10.2 | One `Sources` component for both source types (story, community answer), used by the AI card, advisor and history | ✅ |
| F10.3 | Advisor history: "Ask the experts" (topic, optional title), then a link to the new question; 409 handled | ✅ |

## Phase F11 — Verified experts (`feat/experts-base`)

| # | Step | Status |
|---|---|---|
| F11.1 | Apply page and status card: topics, field, credential type, institution, proof uploads and links; pending / approved / rejected with the note; no reviewer name | ✅ |
| F11.2 | Review queue page; confirm / correct / flag on the question page for badge holders; 409 refetches | ✅ |
| F11.3 | Admin: applications list, approve all or some topics, reject with a note, revoke a badge | ✅ |

## Phase F12 — Notifications (`feat/notifications-base`, replaces F6.7)

| # | Step | Status |
|---|---|---|
| F12.1 | Bell with the unread count (60 s poll while visible, and on focus), dropdown of the latest 10, mark read on open, mark all read | ✅ |
| F12.2 | Notifications page with an unread filter and paging; text and links for all 9 types; no actor for moderation and decisions | ✅ |

## Phase F13 — Reports and moderation (`feat/moderation-base`)

| # | Step | Status |
|---|---|---|
| F13.1 | Report dialog on stories, questions, answers, comments, the AI answer and profiles; 409 shows "Reported" | ✅ |
| F13.2 | Admin reports page: status tabs, open reports grouped by post, snapshot for hidden posts, remove and dismiss with confirm dialogs, 409 refetch | ✅ |
| F13.3 | Ban and unban (staff); hidden and removed states: an editor that gets 409, a thread that turns 404 | ✅ |

## Phase F14 — Launch polish (`feat/launch-polish-base`)

| # | Step | Status |
|---|---|---|
| F14.1 | Bengali strings for every new screen; keyboard and screen-reader pass on them | ✅ |
| F14.2 | Playwright smoke: sign up, confirm, ask, answer, vote, accept, three reports hide, admin dismisses, notifications arrive | ✅ |

## Phase F15 — Redesign: "The Living Field" (`feat/redesign-base`)

| # | Step | Status |
|---|---|---|
| F15.1 | Foundation (`feat/redesign-foundation`): white canvas, exact palette (light and dark), Newsreader + Inter with Bengali fallbacks, 8px corners, green focus outline; shadcn Combobox, Sheet; `SearchSelect`; drawn Botanical art | ✅ |
| F15.2 | Shell (`feat/redesign-shell`): Discover / Questions / Stories / AI advisor / Write, phone tab bar and menu sheet, account DropdownMenu, auth brand panel | ✅ |
| F15.3 | Advisor (`feat/redesign-advisor`): workspace with history rail, suggestion cards, composer with near-limit counter and Ctrl+Enter, AI-labelled turns with sources apart | ✅ |
| F15.4 | Stories (`feat/redesign-stories`): featured story + grid with drawn covers, story page wide cover and contents list, editor styling | ✅ |
| F15.5 | Questions, Discover and forms (`feat/redesign-discover`): Discover home, question rows with photos and topic chips, question page vote bar, ask form two columns, shadcn Select everywhere, publish Dialog | ✅ |
## Phase F15 — Admin dashboard (`feat/admin-dashboard-base`)

Backend Phase 9 (`feat/admin-dashboard-base` on the backend) adds users with ban state, overview counts and admin roles.
Endpoints and rules: `docs/BACKEND_CATCHUP_PLAN.md` § Admin dashboard.

| # | Step | Status |
|---|---|---|
| F15.1 | Admin home: overview cards from `/api/admin/stats` linking to their pages; nav gains Overview, Users, Roles | ⬜ |
| F15.2 | Users page: search, All / Banned / Active tabs, table, paging | ⬜ |
| F15.3 | User page: counts, expert topics with revoke, Ban or Unban from the known state, grant and remove admin roles | ⬜ |
| F15.4 | Roles page: create, edit and delete admin roles with privilege checkboxes; Bengali strings; smoke grants a moderator | ⬜ |

## Phase F16 — Refinement: less clutter, better inputs (`feat/refine-base`)

| # | Step | Status |
|---|---|---|
| F16.1 | One search (top-bar dialog, Ctrl/⌘+K; page and hero search fields removed), one topic area (Discover's topic cards replaced by "Help a farmer today" and a filter row); softer radius scale and field borders; More menu for post actions; caret vote control; +N tag overflow; photo tile grid; Enter/Shift+Enter in the advisor with an IME guard (`feat/refine-ui`) | ✅ |

## Phase F17 — Admin dashboard (`feat/admin-dashboard-base`, backend Phase 9)

| # | Step | Status |
|---|---|---|
| F17.0 | Regenerate API types for backend Phases 9 and 10; sign-in sends `identifier` (`feat/api-types-p10`) | ✅ |
| F17.1 | Overview: waiting work (open reports, expert applications, unchecked AI answers) linking to queues, community counts; admin rail gains Overview, Users, Roles (`feat/admin-overview`) | ✅ |
| F17.2 | Users: search name or e-mail, All / Active / Banned, rows with contact, roles and ban badge, paging (`feat/admin-users`) | ✅ |
| F17.3 | Member page: contact and confirmation, ban state and reason, counts, expert topics with Revoke, give and remove admin roles (`feat/admin-user`) | ✅ |
| F17.4 | Roles: create, edit (privilege checkboxes) and delete admin roles; member and super-admin roles fixed (`feat/admin-roles`) | ✅ |

## Phase F18 — Phone sign-up (`feat/phone-auth-base`, backend Phase 10)

| # | Step | Status |
|---|---|---|
| F18.1 | Sign in (and admin sign-in) with an e-mail or a phone number; phone helpers (`feat/phone-sign-in`) | ✅ |
| F18.2 | Sign up with an e-mail, a phone or both; `/verify-phone` with the 6-digit code and a timed resend; banner and dialog follow the account's contacts (`feat/phone-sign-up`) | ✅ |
| F18.3 | Forgot password: E-mail or Phone; by phone, a code then the code and a new password (`feat/phone-reset`) | ✅ |
| F18.4 | Settings: e-mail and phone optional while one remains, confirmation state for each, no sign-out on an e-mail change (`feat/phone-settings`) | ✅ |

## Phase F19 — Simpler asking (`feat/simple-ask-base`)

| # | Step | Status |
|---|---|---|
| F19.1 | Question page: the question's own vote moves beside the author line as "Useful question?", apart from the answers' votes; vote arrows get a hover title (`feat/question-vote-label`) | ✅ |
| F19.2 | Ask form in one place: title, rich-text details (bold, italic, lists, quote, link) with a photo button, topic and tags in one composer; no crop-specific farming fields (`feat/ask-editor`) | ✅ |
| F19.3 | Ask form restyled: no boxed border, soft sticky toolbar, topic and tags typed in one row, Cancel and Post in a sticky bar above the phone's bottom navigation (`feat/ask-composer`) | ✅ |

## Phase F20 — Harvest look (`feat/harvest-base`, stacked on F19)

| # | Step | Status |
|---|---|---|
| F20.1 | Harvest tokens from the ui-ux-pro-max agriculture profile: pale field-green page, white cards, earth green `#15803D`, harvest gold `#A16207`, Lora for editorial type, 16px radius; field borders to 3:1 (`feat/harvest-tokens`) | ✅ |
| F20.2 | Question page on Harvest: the question as a white card with a Lora title, a side panel (Useful question? vote, answer count, asked date, Answer) sticky from 1024px and a row under the question below it, answers as cards with a gold edge on the accepted one, list formatting in answers (`feat/harvest-question`) | ✅ |
| F20.3 | The page stays white: the pale-green page background is dropped, the rest of Harvest stays (`fix/harvest-white-page`) | ✅ |
| F20.4 | Ask form redesign: topics as one-tap chips (radios), tags with popular one-tap suggestions, a post bar that says what is still needed, Ctrl/⌘+Enter to post (`feat/ask-redesign`) | ✅ |

## Phase F21 — Paddy Field look (`feat/paddy-base`, stacked on F20)

Nayeem chose direction A's colours and type with D's shapes from five whole-app directions (2026-10-31). One screen
per step, each checked in light, dark and at 390px.

| # | Step | Status |
|---|---|---|
| F21.1 | Paddy Field tokens: paddy green `#245C3A`, mustard `#D9A441` with `mustard-ink` `#8A5F0C` for text, ink `#1C2B21`, leaf wash `#F3F7F2`; pill buttons, 18px cards, 12px fields; no shadows on cards; the direction written into DESIGN.md (`feat/paddy-tokens`) | ✅ |
| F21.2 | Shell: pill search on the leaf wash, pill Write and Ask, avatar; bottom tab bar on phones (`feat/paddy-shell`) | ✅ |
| F21.3 | Sign in and sign up: a leaf-wash side panel (headline, a member quote, what you get), Google first, one field for e-mail or phone, the language switch on the form (`feat/paddy-auth`) | ✅ |
| F21.4 | Become a verified expert: why it's worth it and the three steps beside the form; topics and proof type as one-tap choices (`feat/paddy-expert-apply`) | ✅ |
| F21.5 | Profile: cover wash, Lora name, headline, stats row, tabs; your own profile shows Edit profile (`feat/paddy-profile`) | ✅ |
| F21.6 | Story editor: a quiet page (cover, Lora title and subtitle) with a publish panel beside it (`feat/paddy-editor`) | ✅ |
| F21.7 | Question page: Lora title, tags under it, round votes beside the post, the accepted answer in a mustard card (`feat/paddy-question`) | ✅ |
| F21.8 | AI advisor: sources as numbered cards above the answer, follow-up questions as rows, a pill ask bar (`feat/paddy-advisor`) | ✅ |
| F21.9 | Questions and stories feeds: topic chips, rows with a thumbnail, stats line with the accepted mark (`feat/paddy-feeds`) | ✅ |
| F21.10 | Story page: Medium-like reading column, byline with Follow, quiet save bar (`feat/paddy-story`) | ✅ |

## Phase F22 — Match the mock-ups (`feat/mock-base`, stacked on F21)

Nayeem asked for the screens exactly as in the direction mock-ups (A's colours, D's shapes, fields included). Parts
that need new endpoints are built and stay hidden until the backend answers; the contracts are in
`docs/BACKEND_REQUESTS.md`.

| # | Step | Status |
|---|---|---|
| F22.1 | D's fields: single-line fields, selects and tag boxes as pills, text areas 18px; backend requests written (`feat/mock-fields`) | ✅ |
| F22.2 | Home feed in three columns: navigation and your topics on the left, chips, a composer and a mixed feed in the middle, trending and experts to follow on the right; the phone home with quick actions and this week's tasks (`feat/mock-home`) | ✅ |
| F22.3 | Question page: votes in a column beside the question and each answer, a side panel with answers, views, asked, the AI answer and Write an answer (`feat/mock-question`) | ✅ |
| F22.4 | Profile after LinkedIn: Follow, location and followers, credentials, "answers questions on", recent contributions; your own profile with the completion nudge and Overview, Stories, Questions, Answers, Drafts, Saved tabs (`feat/mock-profile`) | ✅ |
| F22.5 | AI advisor: follow-up questions as rows and a pill ask bar (`feat/mock-advisor`) | ✅ |
| F22.6 | Ask a question: "Already answered, might help" while typing the title (`feat/mock-ask`) | ✅ |
| F22.7 | Story editor: draft status bar with Preview, topic and tags in the side panel beside the checklist (`feat/mock-editor`) | ✅ |
| F22.8 | Sign in and sign up: Google first, Forgot beside the password label, Show password, a Mobile / E-mail switch and a strength bar on sign-up (`feat/mock-auth`) | ✅ |
| F22.9 | Story page: Follow in the byline and Save in the top bar (`feat/mock-story`) | ✅ |
| F22.10 | Navigation in one place: the sidebar on every page from 1024px, hidden to icons or open from the top bar's menu button; no section tabs in the top bar; the home feed drops its own sidebar (`feat/mock-sidebar`) | ✅ |
| F22.11 | Search as a field in the top bar (no pop-up from 1024px; Ctrl/⌘+K focuses it); Your profile in the sidebar and the account menu (`feat/mock-topbar`) | ✅ |
| F22.12 | Quieter frame: the footer drops its rule beside the sidebar; sign in, sign up and the password and e-mail steps are focused pages with only the logo and a way back (`feat/mock-chrome`) | ✅ |

## Phase F23 — The backend's second batch (`feat/api2-base`, stacked on F22)

The backend built most of `docs/BACKEND_REQUESTS.md` (status table there). The web switches to the generated types
and shows what the new endpoints allow.

| # | Step | Status |
|---|---|---|
| F23.1 | Regenerated API types; profile, answers, experts and public numbers use them; this week's tasks removed (not wanted) (`feat/api2-types`) | ✅ |
| F23.2 | Home rail: trending questions beside trending stories; Follow on experts to follow (`feat/api2-home`) | ✅ |
| F23.3 | Story subtitle and "Let the AI advisor cite this story" in the editor; the subtitle on the story page and in lists (`feat/api2-stories`) | ✅ |
| F23.4 | Location and cover photo on your profile; the "new question in your topic" notification (`feat/api2-profile`) | ✅ |
| F23.5 | Home as two tabs, Questions / Stories, over the topic chips (option A of four on the design canvas); one kind at a time, never mixed (`feat/home-tabs`) | ✅ |
| F23.6 | Admin and review screens in the current design: the admin sections join the app sidebar (one rail; tabs on phones), Lora titles, no mustard on the overview, a pill search, the back link above a member's name, red Delete; the review queue in the sidebar for Verified Experts (`feat/admin-design`) | ✅ |
| F23.7 | About us, Privacy policy and Terms of use pages; a full footer (brand line, Explore / AgroTrends / Legal, contact e-mail, social links once their URLs are set); "you agree to the terms" on sign-up (`feat/site-pages`) | ✅ |
| F23.8 | Faster pages: the question page loads its answers, AI answer and votes beside the question; hovering, pressing or focusing a question or story link starts its page; lazy images in stories; My stories skips a profile read (`perf/faster-pages`) | ✅ |
| F23.9 | Profile photo and cover open full size (an image viewer); your photo on the account menu in the top bar (`fix/profile-images`) | ✅ |
| F23.10 | Footer full width under the page and the sidebar on a tinted band, link groups together on the right; the signed-in home feed widened to 84rem with a wider rail (`fix/footer-home-width`) | ✅ |
| F23.11 | Reply to a reply, two levels deep like Facebook: Reply on replies to answers and to story responses, the box starts with `@name`, sent with that reply's id (backend 4.26) (`feat/reply-to-reply`) | ✅ |
| F23.12 | The "replied to your answer" notification (`ANSWER_REPLY`, backend 4.27), opening the question (`feat/answer-reply-notification`) | ✅ |

## Phase F24 — Audit fixes (`feat/audit-base`, from `development`)

The product and UX audit of 2026-11-03 (https://claude.ai/artifact/MPuLZ9XMhPQop8JEqwzCQz), smallest first. What the
web can't do alone is in `docs/BACKEND_REQUESTS_AUDIT.md` (B1–B12); those steps wait for their item.

| # | Step | Status |
|---|---|---|
| F24.1 | Ask and Write on phones: no tab bar on composing pages (the Post bar takes the bottom edge), no footer under Ask, Write or the advisor, photos as a labelled field under the details, the story toolbar in one scrolling row (`feat/phone-tasks`) | ✅ |
| F24.2 | Share on questions and stories to every social (the phone's share sheet, Facebook, WhatsApp, Messenger, X, LinkedIn, Telegram, copy link); the Facebook and Instagram pages in the footer (`feat/share`) | ✅ |
| F24.3 | Discover for visitors (Hallmark pass): one Ask, claims only what's live, one advisor promo, an honest day-one state (`feat/discover-hallmark`) | ✅ |
| F24.4 | About page (Hallmark pass): who runs it and how an answer gets checked (`feat/about-hallmark`) | ✅ |
| F24.5 | Small honest fixes: Ask instead of Write for visitors, empty lists with their action, Google's button in the page's language, topic chips in one row, "All" until "For you" is real (`fix/audit-small`) | ✅ |
| F24.6 | Where you are on Ask: an optional place, prefilled from your profile (`feat/ask-place`) | ✅ |
| F24.7 | One Ask: post publicly (AI now, experts check) or ask privately (AI only, not checked); the advisor says its answers aren't checked (`feat/one-ask`) | ✅ |
| F24.8 | Link-preview card: the default `og:image` and the `/share` links (B7) (`feat/share-card`) | ✅ |
| F24.9 | Reply counts: "3 replies", nothing at 0; story responses read replies only where there are some; the regenerated API types (B1) (`feat/api3-types`) | ✅ |
| F24.10 | "7 of 10 left today" in the advisor (B2) (`feat/ai-allowance`) | ✅ |
| F24.11 | The relaxed password rule (B3) (`feat/password-rule`) | ⏸ |
| F24.12 | "For you" from the topics you follow (B4) (`feat/for-you`) | ✅ |
| F24.13 | E-mail settings, your language and the unsubscribe page; "we'll e-mail you" after asking (B5, B8) (`feat/email-settings`) | ✅ |
| F24.14 | Launch-test panel in admin (B6) (`feat/launch-metrics`) | ✅ |
| F24.15 | "Cited in N AI answers" and an impact line on profiles (B9) (`feat/impact`) | ✅ |
| F24.16 | Digest preview for admins (B10) (`feat/digest-preview`) | ✅ |
| F24.17 | Notify me on a question (B11) (`feat/follow-question`) | ⏸ |
| F24.18 | Refresh token from the HttpOnly cookie (B12) (`feat/refresh-cookie`) | ✅ |

## Phase F25 — Deployment feedback (`feat/deployment-fixes-base`)

| # | Step | Status |
|---|---|---|
| F25.1 | Show/Hide on e-mail/SMS reset and settings password fields, reusing `PasswordField` | ✅ |
| F25.2 | Clear stale field errors on edit in account, sign-up and author profile forms; revalidate reset errors while typing | ✅ |
| F25.3 | Send an explicit empty profile-image URL when removing a photo, so the backend can clean it up after saving | ✅ |

Deployment checkpoint (2026-11-16): frontend login against Docker confirmed. Docker R2/Brevo checks, WSL backup
authentication, Azure VM, DNS/HTTPS and monitoring remain pending; backend `docs/DEPLOY.md` is the runbook.

## Needs from the backend

| Item | Needed for | Status |
|---|---|---|
| "Followed by me" per tag (or a larger followed-tags read) | exact Follow state past the 100 most recent follows (F2.6) | ⏸ |
| "Saved by me" per story (`bookmarkedByMe` on `BlogResponse`, or `GET /api/blogs/id/{id}/bookmark`) | exact saved state past the 100 most recent saves (F2.4) | ⏸ |
| Category rename to take JSON (`PUT /api/categories/update/categoryId/{id}` reads a raw text body; create takes a query parameter) | consistent requests (F6.6) | ⏸ |
| The advisor's remaining daily questions (e.g. on `AiAnswerResponse` or `GET /api/ai/quota`) | showing the quota before it runs out (F5.1) | ✅ `GET /api/ai/allowance` (backend 4.29, F24.10) |
| Answers: `/api/answers/question/{id}` also returns replies | the client filters replies out of the answer list (F4.2) | ✅ backend Phase 6 (direct answers only; F8.3 drops the filter) |
| Comments: `CommentResponse` in the OpenAPI document and a reply count per comment (or replies nested) | typed comments without a hand-written type; one request per story instead of one per thread (F2.5) | ✅ reply counts (backend 4.28, F24.9) |
| `GET /api/authors/me` and `authorId` on `UserResponse` | F1.4 | ✅ (backend `feat/author-me`) |
| Public GET access to published content | anonymous reading (F2) | ✅ backend 2.13 |
| Refresh token as an `HttpOnly` cookie instead of in the JSON body | keeping the refresh token out of script reach | ✅ backend 4.37 (F24.18) |
| CORS origins from a property (backend 4.1) | a deployed split origin | ⏸ |
| Notifications API | F12 | ✅ backend Phase 8 (`feat/notifications-moderation-base`, not merged yet) |
| Machine-readable error codes in the error envelope | branching without matching message text (F7.2, F9.1) | ⏸ |
| "Am I an expert in this topic" without reading the full reputation | showing review buttons (F11.2) | ⏸ |
| A public user summary (name, and author photo if any) by user id | profile pages opened directly show "Member" when the user has asked nothing (F9.3) | ⏸ |
| A way for an author to see their own hidden post | the author can't read what was reported (F13.3) | ⏸ |
| A working Gemini key | live checks of F3.4, F5, F10 | ⏸ |

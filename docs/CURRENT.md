# Current project state

Updated: 2026-12-26 (Asia/Singapore)

## New addresses keep dots, hyphens and underscores — 2026-12-26

- `newAddress` silently removed everything but a-z and 0-9, so
  `gmail-junyu.chatgpt@…` became `gmailjunyuchatgpt@…` and the real address
  could not be owned or shared. The default rule in `worker/src/common.ts` now
  keeps `.`, `_` and `-`, except dots at either end or in a row (878382a,
  `__tests__/address_name.test.ts`). `ADDRESS_REGEX` still overrides it.
  Capital letters are still removed.

Worker deployed from this machine: version
`9d2913d4-0bac-405d-9ff2-2f685da860be`. CI run
51965832221 passed and Deploy run 51966018071 deployed Pages (Worker skipped in
Actions as before).
Not checked: creating and sharing such an address in signed-in production.

## One inbox, plain white, neutral wording — 2026-12-26

- One inbox (0c5aba8, baa2b6d; sketch approved by the owner): `/` opens on
  "All mail" for an account and on the one address for people who signed in with
  its credential. `utils/mailbox.js` decides which address is open and whether
  mail is read through the account. "All mail" and sent mail are limited to the
  account's addresses by the Worker (`user_api/user_mail_api.ts`,
  `__tests__/user_inbox.test.ts`). `/user` leads to `/login`; with `?jwt=` it
  leads to `/`. The old user center is deleted.
- Read state (owner's decision): an account counts only its own reads. Reads made
  on the home page under an address credential before `ONE_INBOX_SINCE`
  (2026-12-25 19:00 UTC, `mail_read_state.ts`) still count. No D1 migration.
- Plain white (baa2b6d): `#fff` and `#000` pages with flat lists, neutral greys;
  grouped settings keep `#f2f2f7` with white cards, `#1c1c1c` in the dark.
- iOS (baa2b6d): `styles/phone.css` and `utils/keyboard.js` handle the clock strip,
  the keyboard, overscroll, taps on empty spots and long presses;
  `viewport-fit=cover` makes the safe areas real. Replacing these with Pebble's
  own files is a later step.
- Wording (1ea9238, baa2b6d): neutral system wording ("无法登录",
  "邮箱或密码错误"), interface and Worker, Chinese and English.

Worker deployed from this machine before the push: version
`f73995c0-417c-4bbf-950e-afe3c902f2ed`, 100% of traffic. CI run
51824708154 passed and Deploy run 51824937842 deployed Pages (Worker skipped in
Actions as before). E2E, started by hand: 101 passed; the one failure was a console
spec still waiting for the old delete dialog, now updated.
Not checked: a real iPhone, signed-in production, Telegram, S3 files, third-party
sign-in, Turnstile.

## Mail that got lost, sign-out that leaked — 2026-12-25 (afternoon)

- Sign-out (cdf1470): every sign-out and account deletion goes through
  `utils/sign-out.js`, which forgets the user session and the address mailbox
  together. Account settings used to clear only the user session.
- Transfer (2f1c9af, owner's decision): `transferAddress` changes the owner in
  `users_address` and keeps received and sent mail. It bumps
  `credential_version`, clears the address password, and deletes the share
  links, the auto-reply, and the Telegram and webhook bindings, so the old owner
  cannot open the mailbox. Send balance, labels and the admin note stay. Not
  retroactive: mail deleted by earlier transfers is gone. No D1 migration.
- Lists (8ea73e9): back on a phone returns to the list in `/user` and `/i/…`;
  the console reads every address and user (100 at a time), searches user names
  and emails, and drops search and filters when the page changes.
- Notices (74b261e): a new share link says the old one stops working; reply and
  forward ask before replacing a draft; `/a/…` shows a skeleton first and a
  retry on network errors; `apple-mobile-web-app-status-bar-style` is
  `default` (an installed icon must be removed and added again to pick it up).
- Console (6e3d8a0, owner's decision): no overview page; the inbox is the
  default and old `?view=overview` links land there.

Worker deployed from this machine before the frontend push: version
`c72d6045-9c3f-40ab-b32b-030ffa28b151`, 100% of traffic. Actions still skips
that step. The transfer was tried only on a local Worker: 8 messages moved, the
old credential and share link answered 401. Not checked: signed-in production,
real devices, E2E (pull-request only).

## Wording, layout and cleanup pass — 2026-12-25

- Wording (ce2f916): interface and Worker messages rewritten in Chinese and
  English, one name per thing. The admin console lost panels that repeated each
  other or showed invented states; the address list shows the account an
  address is bound to (a read-only `user_email` in `address_api.ts`).
- Layout (3a693e8): page name in the top bar at 900px and below, area links and
  sign-out in the drawer; the collapsed desktop sidebar floats out on hover or
  keyboard focus; glass on touch only (`styles/glass.css`); visible dark fields.
- Cleanup (c0891d5, 1eb8bdf): about 300 lines of unused CSS, toasts that
  repeated what the page shows, a second "more details" in the admin reader.
  Adding a domain no longer reports Cloudflare as set up when the owner keeps
  the existing catch-all rule.

Deploys: Pages runs 51651545183, 51652653563, 51653429059 and 51653885507 (last,
1eb8bdf), all successful; the live stylesheet contains the new glass rules.
Actions skipped the Worker each time (no `WORKER_WRANGLER_TOML` secret), so it
was deployed from this machine: version `95899081-020f-42a2-b75b-2429e35b581a`,
100% of traffic, `worker/` unchanged since. Live checks: `/health_check` 200;
`/api/settings`, `/user_api/bind_address` and `/api/admin/domains` answer 401
with the new messages. No D1 migration.

Checked against a local Worker at 390, 820 and 1360 px; not every page was seen
in every width and theme. Not checked: the signed-in production console, E2E
(pull-request only), Telegram pages, real devices. Once, locally,
`/api/admin/domains` and `/api/admin/db_version` took 30 s together and the
inbox stayed on "Loading"; it did not recur and the cause is unknown.

## Owner decisions on the 12-15 audit — 2026-12-16

The owner chose the proposed option for D1–D10 and P1 ("都按倾向做"):

- One confirmation dialog for the whole product (ff18d92): `confirmAction` in
  `utils/confirm-dialog.js` with tone `danger` (red, focus on Cancel) or
  `normal` (blue, focus on the action); the admin console's own dialog and its
  five duplicate tests are gone.
- One mail is deleted with two presses in place (5a31330): inbox rows and
  readers in both inboxes, the sent box and the admin console. Batch delete and
  clearing an inbox still use the dialog.
- Simple mode (bda5b85), the AdSense slots (79d7073), the always-matching
  "saved" and never-matching "unknown" admin status filters (88d61bd) and the
  archived passkey sign-in with both `@simplewebauthn` packages (427c3d3) are
  removed. The `user_passkeys` table stays; deleting a user still clears it.
- Appearance is 跟随系统 / 浅色 / 深色 in the gear menu (ffec4e7, da62cfb).
- Users can delete their own account (96742f8, `POST /user_api/delete_account`);
  their bound addresses are unbound, not deleted. The only admin cannot.
- Both inboxes share `MailPager.vue` and `MailRowActions.vue` (7cb6f7a). The
  row markup and the toolbar are still separate: the two inboxes use different
  CSS systems and the admin row's checkbox behaves differently.
- Missing-column fallbacks in the Worker carry a `ponytail:` line saying when
  they can go (85e0c0f); they stay until production is confirmed migrated.
- Smaller items: avatar initials on `--ets-fill` (cc12c5e), dead styles and 17
  unused strings removed (ccd4cb3), `docs/UI_SPECIFICATION.md` updated (01ef9a6).
- The browser fingerprint is kept: the Worker's fingerprint blacklist
  (`ip_blacklist.ts`) uses it, though only the raw settings API can set it.
- Branches `backup/ui-fixes-pre-rebase` (local) and
  `claude/keen-einstein-52j2v6` (remote) were deleted with the owner's approval;
  their fixes were already on main.

Deploys: run 49613918333 (through da62cfb) and run 49615574699 (427c3d3), Pages
only; GitHub Actions still skips the Worker (no `WORKER_WRANGLER_TOML` secret).
The Worker at 427c3d3 was deployed from this machine as before (`corepack pnpm
run deploy` in `worker/` with the local, git-ignored `wrangler.toml`): version
`bf70c7c7-22b6-48fb-9606-3d2164555316` on `mail-api.20030405.xyz`, replacing
`91407b2b…` of 2026-10-29. No D1 migration was needed: `db/` is unchanged since
then and the new SQL is the admin user deletion moved as is. Live checks:
`/health_check` 200/`OK`; a failed sign-in answers 400 「邮箱或密码不对」;
`/user_api/passkey/authenticate_request` now answers 401 (it was exempt from
user auth before). Every `/user_api/*` path checks the user token before
routing, so without a signed-in user the passkey 404 and the existence of
`/user_api/delete_account` could not be told apart on production (both 401);
the local Worker served account deletion (200). Checked in the browser against a local Worker at 375 and
1280 px, light and dark. Not checked: E2E (pull-request only), Telegram pages,
real devices.

## Code-hygiene and ui-defaults audit fixes — 2026-12-15

The 29 direct-fix items of the 12-15 audit (`quality-keeper/reports/2026-12-15-ets.md`,
part 1) are done in four batches on main:

- Merged duplicates (b3ae895..a08a138): one sign-in form stylesheet, one row
  "more" menu, one toast (`utils/toast.js`, admin toasts were hidden before),
  one copy helper, one error-text helper, one zip export, one reader with an
  in-place full screen, one product-surface link set.
- Deletions (21d0041..8824446): unreferenced modules, the overview status
  column and duplicate button, the hidden inbox facets column and toolbar;
  every admin write goes through `runProductionAction`.
- UI details (6835df0..ad96aca): `--ets-fill` under white text (4.7:1), admin
  sign-out asks twice, no top-bar Sync, sign-in errors in the form, icon-only
  common actions, the segmented control in the new-domain window, a row-per-value
  credential window, no success toasts for expected outcomes, grey "New …" rows
  (the user center's Bind page became a sheet), one word for new, touch hit
  areas from `::after` in `tokens.css`, cap-height labels, middle-ellipsis
  addresses. `docs/UI_SPECIFICATION.md` records these rules.
- Wrap-up (c9e53a0..66a34a2): a `common` i18n scope for Delete/Refresh/Cancel/
  Close/Save/Copy, two implementation-detail tests dropped, the admin delete
  confirmation's raw-key scope fixed.

Deploys: batch 1 run 49407996018, batch 2 run 49409826149, batch 3 run
49518276452, batch 4 run 49519409450, all Pages only. The Worker step is skipped
(no `WORKER_WRANGLER_TOML` secret), so the Worker text change in 0e2bd48
("邮箱或密码不对") is on main but not live. E2E was not run (pull-request only);
`e2e/tests/browser/admin-console.spec.ts` was updated for the credential rows.
Not checked: Telegram pages, the send-mail page, real devices. Decisions left
to the owner (D1–D10 and the status filters now reachable only by URL) are in
the audit session.

## Gear-menu mail options and phone admin overlays — 2026-12-01

The Appearance page is gone: "show mail as plain text" and the auto refresh
interval live in the settings (gear) menu of the inbox entries; the iframe
mode, UTC time, side margin and split size options were removed with their
stored state. On phones (<=760px) the admin details open as a full page with
a back button, and form modals rise as bottom sheets that can be dragged down
to close. Commit 8d5ffcb on main. CI run 46476408595 passed; Deploy run
46476794707 deployed Pages (Worker skipped: no `WORKER_WRANGLER_TOML`
secret, no Worker change). E2E passed in the dispatched CI run 46476956883.

## UI review fixes on the shared shell — 2026-11-30

The UI review fixes (plain-language errors, one dismiss rule for menus, one
confirmation system, local admin times, 16px touch fields, mouse-only hover,
one password field, copy cleanup) were rebased onto the HIG redesign and
re-applied to the shared inbox: in-app delete dialog, direct bulk download,
in-place delete progress, a phone reader that is a history entry
(`?mail_id=`), in-place sign-out confirmation in the user workspace, and one
empty state on "my addresses". Commits 7ee98dc..8b09611 on main. CI run
46319385029 passed; Deploy run 46319538764 deployed Pages (Worker skipped: no
`WORKER_WRANGLER_TOML` secret, no Worker change). E2E passed in the
dispatched CI run 46319647763.

## Apple HIG UI unification — 2026-11-08

All signed-in surfaces now share one design: the admin console, the user
workspace, the home-page address mailbox (after credential login) and the
shared-inbox link use one AppShell (top bar, two-level sidebar that becomes a
drawer on phones, workspace card) and one inbox pattern (one toolbar,
list-first, split reader, Apple Mail unread rows). Tokens follow Apple HIG
(systemBlue, system grays, system font, macOS/iOS text-style ramp, 28/32/44px
controls); mail bodies sit on a softened light paper in dark mode.
`docs/UI_SPECIFICATION.md` was rewritten to match. Removed: AccessShell,
MailBox, the unreferenced UserMailBox and the tab-placement preference.
Fixed on the way: the address filter placeholder, glued previews, the admin
overview's "0 addresses", the split-view list overflow, and the duplicate
"create or bind" tab in the user workspace. Shipped in five main pushes, each
deployed by the Deploy workflow; frontend lint/typecheck/tests/build pass and
the inbox, html-boundaries, admin-console and reply browser specs pass locally
against a local Worker.

## GitHub Actions production deploy — 2026-11-08

CI had failed on every push since the pnpm 11 move: pnpm 11 rejects installs
whose dependency build scripts are not explicitly approved
(`ERR_PNPM_IGNORED_BUILDS`). `allowBuilds` now lists them in the Worker,
frontend and Pages `pnpm-workspace.yaml` files (esbuild and workerd allowed;
sharp, core-js-pure and es5-ext declined). Every CI step passed locally with
Corepack pnpm 11.24.0.

Production deploys now run from `.github/workflows/deploy.yml`, following the
WANdrop model: after CI passes on a push to `main`, it deploys the Worker and
then Pages using the repository secrets `CLOUDFLARE_API_TOKEN`,
`CLOUDFLARE_ACCOUNT_ID` and `WORKER_WRANGLER_TOML`. The first two are set;
`WORKER_WRANGLER_TOML` is still pending, so the Worker step is skipped with a
warning until it is added. The Default cloud environment also holds the
Cloudflare token as a network secret for `api.cloudflare.com`; it is verified
for API reads, but cannot run `wrangler pages deploy` because the proxy
overwrites the Pages upload JWT.

## Corepack / pnpm tooling alignment — 2026-10-29

The repository now consistently targets pnpm 11.24.0, matching the Corepack
runtime used by the checked-in workspaces and E2E Dockerfiles. Worker patch
configuration moved from the ignored `package.json.pnpm` field to
`worker/pnpm-workspace.yaml`. Frozen-lockfile installs for frontend, Worker and
Pages, the Pages build, Worker typecheck and Pages checks all pass through
Corepack pnpm 11.24.0.

## Persistent credential policy correction — 2026-10-29

The sharing flow is being corrected to use persistent address and authenticator
credentials. No one-time display, automatic expiry, or automatic invalidation is
allowed in this repository; refresh and revoke remain explicit administrator
actions. Address creation again returns the durable address credential, and
share creation forces a null expiry. This correction is validated locally and
released in Pages source `4df8506` at
`https://54f34822.email-transfer-station.pages.dev`; Worker version
`52c803b5-6a8c-4f81-88d7-528f6dd848f7` is deployed to
`mail-api.20030405.xyz`. The direct Worker health check returned 200/`OK`.

## Issue backlog — 2026-10-28

Created [`ISSUES_TO_RESOLVE.md`](ISSUES_TO_RESOLVE.md). ISSUE-001 records the
analysis of the admin console sidebar showing “服务未知 / 版本未知”: the
labels are frontend fallbacks for missing or unread worker/database data, and
the green dot is currently fixed CSS rather than a live health result. ISSUE-002
through ISSUE-004 record the split authenticator/address distribution models,
the duplicate credential/share choices, and the address copy-button placement;
the current implementation now addresses those four items. ISSUE-005 and
ISSUE-006 record remaining user-center credential paths and legacy
direct-authority APIs that were reviewed but intentionally left for a separate
migration decision. ISSUE-007 is superseded by ISSUE-009: its historical
database rows remain, while the online access-package list and API were removed.
ISSUE-008 records the resource-table
selection highlight that remains after a detail drawer closes; the inbox case
is intentionally distinguished because its open reader needs a current-mail
indicator. ISSUE-009 records the unclear role of the access-package page and
its placeholder-only copy action; the current correction removes the online
access-package page and its management API instead of keeping an archive view
online. Commits `7a1d4c1` and `dd9051f` are deployed to Pages at
`https://49f4c177.email-transfer-station.pages.dev`; Worker version
`91407b2b-9b80-4be0-b87a-80f1ee70be92` is deployed to
`mail-api.20030405.xyz`. The live admin URL with `?view=access` now resolves to
the 总览 page and the sidebar no longer contains 访问包.

## Admin sidebar collapse stability — 2026-11-08

Collapsing the admin sidebar again leaves the top bar and rail icons in place,
as in Gmail: the top bar keeps the expanded brand column, so the menu button,
logo and search box do not move, and the collapsed rail only hides text, so
every nav icon keeps its x/y position. Only the workspace card widens. Commit
`1267ffe` is deployed to Pages at
`https://6628deaa.email-transfer-station.pages.dev`.

## Public mailbox interaction cleanup — 2026-10-28

The public mailbox now has quiet automatic refresh in simple mode: background
refreshes do not emit success toasts, manual refreshes show a loading state, and
failed refreshes no longer report success. Empty mailbox responses also reset the
message count correctly. Login's default callback props no longer produce Vue
missing-prop warnings, and localized routes use explicit records so the router
starts without alias-parameter warnings.

Validation: focused `Login.test.js` (6 tests), frontend lint for the three
changed sources, `git diff --check`, a production frontend build, and a local
desktop/mobile browser smoke check with zero console warnings.

## Maintainability refactor — WP1–WP7 complete

Decision: `REFACTOR_COMPLETE`. WP1, WP2, WP2S, WP3, WP4, WP5, WP6, and WP7
are complete. The refactor milestones were validated and committed locally;
the separately authorized GitHub synchronization is recorded below.

WP1 established real SQLite relationship tests and request-count baselines.
WP2 moved SQL definitions and retryable upgrade execution into `db/` and
`worker/src/database.ts`; the Worker migration tests passed and product commit
`971ec08` is an ancestor of the current root history.

WP2S promoted the product checkout to this repository root while preserving the
product Git history and the product remote:

- root Git: `D:/Develop/Email-Transfer-Station`
- root `main`: WP2S milestone commit `196cc18` (with WP1 `b5a3597` and WP2 `971ec08` as ancestors)
- `origin`: `https://github.com/ColinKiiim/email-transfer-station`
- private recovery archive: `D:/Develop/Email-Transfer-Station-archives/20261005-WP2S`

The archive contains verified governance and product bundles plus the previous
worktree registration record. It is recovery material only. It is outside the
product repository and is not a second development route.

The active tree now has one Git boundary. Product packages remain at the same
relative paths. `docs/CURRENT.md`, `docs/INDEX.md`, and the active plan are the
current maintenance records. `skills/` is the tracked source for reusable
maintenance Skills; the local `.agents/skills` link points to it when available.
QA is under `scripts/qa/`, and release readiness/receipts belong under ignored
`output/release/`.

WP2S validation completed:

- product history contains WP1 `b5a3597` and WP2 `971ec08`;
- both Git bundles were created and verified before the cutover;
- stale missing-path product worktree registrations were pruned;
- old nested-path references in active tools and active documents are absent;
- Worker lint, typecheck, 25 test files (100 passed, 2 WP3 todo), and dry-run
  build passed;
- frontend lint, typecheck, 33 test files (233 passed), production build, and
  Pages build passed;
- Pages check and middleware syntax check passed;
- mailbox Skill validation, its five contract tests, QA help, QA inventory, and
  root `git diff --check` passed;
- local milestone commit: `196cc18` (`refactor(repo): promote product to single
  root repository`);
- Worker/frontend/package behavior remains the WP2 implementation; no business
  or schema behavior was changed by the repository cutover.

WP4 is complete in local commit `4d24737`. Admin reads now follow the active
feature boundary: the authenticator view makes no snapshot reads, identity loads
only its domains, addresses, and users, and the remaining views request only
their required data. View changes refresh the selected feature without restoring
the full 20-read snapshot. Existing admin routes, dispatch, confirmation flows,
and component contracts remain intact. The two WP1 relationship todo tests
remain intentionally open and are not passing behavior claims.

WP5–WP7 are complete in the current local milestone. Mail parsing now belongs to
the email module, shared request loading is tracked by a small request-state
helper, and the admin mail workbench fetches later pages on demand through the
existing server `limit/offset` contract. The old 500-row preload helper and its
dead constant were removed after the runtime callers were migrated.

WP3 is complete in local commit `b295fa1`. Authenticator resources no longer use
`user_id=0`; `user_authenticator_access` keeps `direct_assigned` and nullable
`share_id` separately. The v0.0.18 migration converts legacy `assignment:` rows,
preserves real links and encrypted secrets, and the admin/user/open routes retain
their existing authorization boundaries. The former two WP3 todo cases are now
executable SQLite regressions; the remaining WP1 todo cases are unrelated.

## Product boundaries

Admin-managed authenticators remain administrator-created resources. Admins can
assign them directly to users or issue expiring/revocable share links. Users can
use assigned or saved entries and remove their own access; they cannot create
resources or issue links.

No production resource, remote database, DNS record, deployment, or secret was
changed by this local refactor.

## GitHub synchronization — 2026-10-05

The user authorized deleting the obsolete governance repository and synchronizing
the product remote. `ColinKiiim/email-transfer-station-workspace` was inspected
and deleted: it contained old governance/reference records, with no product
packages, issues, pull requests, releases, or workflows. The private recovery
archive outside this repository remains available.

The canonical product repository is `ColinKiiim/email-transfer-station`.
[PR #5](https://github.com/ColinKiiim/email-transfer-station/pull/5) is the
integration record for `origin/main`, retaining the local milestone history and
the existing required `validate` check. The user subsequently authorized removing
the local `upstream` remote; only the product `origin` remains configured.

CI follow-up commits are `c87b7d9` (EOF whitespace), `15d15d9` (canonical SQL
included in the E2E Worker image), and `10d96f6` (cross-container proxy bindings
and E2E contracts aligned with the current UI/API). (Passkey was removed on
2026-12-16.)
Admin selection, confirmation, locale switching, and HTML sanitization checks
remain meaningful; no test was skipped to obtain a passing run.

Validation at code commit `10d96f6`:

- local frontend: 34 files / 235 tests passed;
- local E2E discovery: 129 tests in 31 files; Docker is unavailable on this host;
- [GitHub Actions run 37265210587](https://github.com/ColinKiiim/email-transfer-station/actions/runs/37265210587):
  `validate` and Docker E2E passed, with all 129 E2E tests executed;
- repository whitespace checks passed.

GitHub synchronization does not perform a deployment or remote D1 migration.
The v0.0.18 production migration remains separately authorized work with the
backup and compatibility requirements documented in `db/README.md`.

## AgyCLI operation guide — 2026-10-05

Added `docs/agy-cli-operation-guide.md` from the current WANdrop guide, linked
from `AGENTS.md` and `docs/INDEX.md`. Only repository paths, product references,
package validation commands, and the local QA URL were adapted. Plans use
`docs/plans/`; browser evidence uses ignored `output/ui-audits/`; product UI
decisions use `docs/UI_SPECIFICATION.md`. The delegation, permission, quota
recovery, staged execution, and browser acceptance flow is preserved.

Validation: reviewed the adaptation diff and document references;
`git diff --check` passed. This task only adds documentation; no AgyCLI session,
browser run, push, deployment, or remote D1 migration was performed.

## Administrator login persistence — 2026-10-05

Fixed the one-hour administrator login interruption locally. Password login now
creates an HttpOnly browser cookie backed by a revocable D1 session. The existing
one-hour `x-admin-auth` token renews automatically; reopening the same browser
restores it. Continued use rolls the browser session forward by 90 days, with
no deadline from the original login. Logout and administrator configuration
changes invalidate session-backed API tokens immediately. All sign-out surfaces
revoke the browser session before clearing local credentials. Network/server
failures and private-site password challenges do not clear administrator login.

The canonical schema now includes `admin_browser_sessions`; the current database
version is `v0.0.19`. From v0.0.18 the upgrade is additive and retryable. Earlier
authenticator migration compatibility requirements still apply. Details and
official Google/Microsoft references are in [`admin-sessions.md`](admin-sessions.md).

Validation:

- Worker suite: 26 files / 107 tests passed; the final session/migration subset
  passed 14 tests after the credential-invalidation checks were tightened;
- frontend session/API/admin integration: 4 files / 37 tests passed, including
  renewal concurrency, request-ID preservation, logout races, and loading states;
- Worker/frontend lint and typecheck, Worker dry-run build, frontend production
  and Pages builds, Pages middleware syntax, and `git diff --check` passed;
- no browser acceptance run, commit, push, deployment, or production D1 write
  was performed. One fresh password login after rollout establishes persistence
  for users of the former one-hour-only login.

## Ponytail validation and release policy — 2026-10-05

The repository workflow now uses the smallest necessary diff and the smallest
relevant check. Full-suite, repeated, unrelated, browser, E2E, and security
checks are not default work; they require an affected boundary or an explicit
request. The normal product path is one focused check, commit, push, and the
single Pages Immediate release command. That command retains live preflight,
one upload, and bounded acceptance. Prepare/Verify/Deferred is reserved for a
cross-task handoff. Every ordinary commit follows the default push and
production release path. Protected writes such as D1, DNS, credentials, deletion,
rollback, force-push, and non-production changes still require explicit
authorization.

The release audit found no need to remove the existing safety checks or replace
the release script. The avoidable cost was treating the full CI menu and the
Deferred path as every-release steps. WANdrop's push-triggered deployment and
bounded live check informed this shorter default without copying its workflow.

## Test surface reduction — 2026-10-06

Removed 22 redundant tests without archiving them: 14 frontend suites that
duplicated AdminNext/admin-flow/session or browser coverage, 2 Worker suites
duplicated by canonical admin route and session regressions, and 6 E2E suites
duplicated by Worker/API or browser smoke coverage. The tracked frontend test
surface is now 18 test files (from 34), Worker 24 (from 26), and E2E 25 (from
31). Security, authentication, migration, quota, mail-ingress, protocol, and
core mailbox smoke coverage remains. The standalone request-state test was
removed because `frontend/src/api/__tests__/settings.test.js` already exercises
the same concurrent loading contract.

The AgyCLI guide and UI checklist now require one smallest relevant check and
explicitly skip full-suite/repeated checks for styling, documentation, and other
low-risk changes. Existing user dirty work was not staged or modified. A final
small reduction also removed the admin view-model and ordinary mail-detail UI
tests because their behavior is exercised by the retained admin flow and
browser smoke coverage. This cleanup itself was validated with static reference
review and `git diff --check`; no full suite was run. Per the user's current
instruction, the follow-up remains local-only and is not pushed or deployed.

## Test surface reduction follow-up — 2026-10-06

A second local-only pass removed four E2E files whose checks were already owned by
Docker healthchecks or the trigger/admin browser flows. It also collapsed repeated
frontend assertions in the session, admin flow, mailbox workbench, and parser
checks; the retained tests now target credential teardown, security-sensitive
mail rendering, core admin actions, pagination, and accessibility. No push,
deployment, remote D1 migration, or full suite run was performed.

The remaining 18 frontend, 24 Worker, and 21 E2E test files are intentionally
layered by boundary. This follows mature repository practice: focused unit/API
projects are run independently, while browser and protocol checks remain separate
smoke layers. File count alone is not the optimization target.

## Admin Console UI modernization & Apple HIG split view — 2026-10-07

Eliminated the artificial 24px void gap between the sidebar and the main workspace
across all 9 admin views (`flow`, `addresses`, `domains`, `channels`, `users`,
`shares`, `authenticators`, `ops`, and `overview`). Replaced floating isolated card
panels with a seamless, edge-to-edge Apple HIG split-view architecture:
- Workspace surface seamlessly attaches to the sidebar's hairline divider (`1px solid var(--border)`).
- Topbar searchbox upgraded to a centered 44px pill (border-radius: 9999px) with
  Apple HIG focus ring, responsive width up to 660px, luminous focus-within elevation,
  and mono `⌘K` / `Ctrl+K` keycap badge.
- Standardized workspace toolbar across views to 48px height with flush bottom border,
  matching the mail flow header and aligning first/last table cells to the same 18px grid.
- Maintained local-only discipline: verified with frontend unit tests and production build;
  no push or deploy was executed.

## Shared admin toolbar controls — 2026-10-12

Extracted `AdminRefreshButton.vue` for the mail, resource, and authenticator
workspaces and `AdminDomainDropdown.vue` for the mail and address domain filters.
Refresh controls share the mail toolbar's transparent 28px Ghost style; the
duplicate refresh markup and CSS selectors are removed. Parents retain their
existing translations, count formatting, refresh handlers, and domain actions.
The dropdown owns its open state, outside-click/Escape handling, and listener
cleanup. No new dependency, API, credential, or database change is involved.

Validation: the focused toolbar component test file passed all 3 tests; all five
component sources in the commit passed Vue script/template compilation, and
repository whitespace checks passed. Delivery is a local commit only, as
explicitly requested; no push, release, deployment, or browser acceptance run.
Unrelated inherited changes remain in the working tree. Scope and exclusions
are recorded in [`plans/PLAN_2026-10-12_admin-toolbar-controls.md`](plans/PLAN_2026-10-12_admin-toolbar-controls.md).

## Inherited frontend polish review — 2026-10-13

The user authorized reviewing and committing all remaining appropriate local
changes after the shared toolbar refactor. Accepted changes finish expiry-based
admin code refresh with backoff and request coalescing, share-page visibility
and lifecycle handling, mailbox keyboard access, native selection state, mail
preview fallbacks, and the pending toolbar/table styling. Existing translations,
range semantics, unread filtering, and authored mail HTML rendering are retained.
Redundant health caching/reads and unsafe dark mail backgrounds were withdrawn.

Validation: all 8 focused pending-frontend regression tests passed, the production
frontend build succeeded, and Git whitespace checks passed. No full suite or
browser acceptance was run. The final local commit records these changes and
their regression tests.
The old draft and critique reports remain in ignored local UI-audit output,
while the reviewed scope is tracked in
[`plans/PLAN_2026-10-09_impeccable-frontend-polish.md`](plans/PLAN_2026-10-09_impeccable-frontend-polish.md).
This closes the inherited pending work noted on 2026-10-12. No push, release,
deployment, API change, database change, or secret change was performed.

## Authorized production delivery and incident handoff — 2026-10-13

The user subsequently authorized committing all appropriate pending work,
pushing main and deploying production, overriding the earlier local-only
delivery notes above. The local main backlog (18 commits at push time) was
pushed through `3a557f7`; this includes `a274ddf` shared admin controls and
`3a557f7` reviewed pending frontend reliability/keyboard work.

Canonical Immediate Pages release was run once for source
`3a557f7110afc55771c6f1beaaf687e60a1cd889`. The saved receipt status is ACCEPTED
and acceptance.passed is true. Deployment URL:
https://d96bef4c.email-transfer-station.pages.dev . Root/admin/settings/auth
acceptance and asset checks passed for all configured targets. CI run
38294511456 completed successfully for the same source. No remote database
migration, DNS change, secret rotation or second Pages deployment was performed.

The subsequent account Durable Objects quota alert was attributed by Cloudflare
namespace inventory/GraphQL to WANdrop PairRoom, not this product (which has no
DO namespace). Emergency product changes were made in D:/Develop/WANdrop and
released through 0.0.78. Their full ledger, latest still-high write counters and
explicit user pause are recorded in that workspace's
docs/evidence/2026-10-13-do-idle-write-incident.md and docs/CURRENT.md.

This final documentation correction records the already-completed release;
it does not trigger a new product release. The user requested pausing after
checks/recording and will arrange continuation in the WANdrop workspace.

## Server-side admin mail filters — 2026-10-18

The admin inbox domain, address, and unread filters only matched the 25 mails
already loaded (e.g. a domain filter showed 16 of 485 stored mails). The flow
view now sends `domain`/`address`/`unread` to `/api/admin/mails` on load, on
filter change, and for later pages, so counts and pages reflect the whole
store. The Worker accepts `unread=true`; the count query now uses the same
read-state join. The inbox unread badge keeps the last unfiltered count.
Free-text search and the attachment queue remain client-side over loaded rows
(list rows carry no attachment count).

Validation: frontend `admin-api` and `AdminNext` tests (17), Worker
`admin_api_routes` and `mail_read_state` tests (13), Worker typecheck, and
`git diff --check` passed.

Delivery: Worker version `531ba220-10f6-483f-ab64-ccb6fa1d2fc2` deployed; the
Immediate Pages release for `ff1ee97` (which also carries the `e69d3c6` HIG
review) was ACCEPTED at https://edd8eb85.email-transfer-station.pages.dev .
Live check on colin.fnrry.com: 280 matching mails (previously 16 of 485),
page 2 shows 26-50, and `status=unread` sends `unread=true` and shows 150. The
user now authorizes push plus Worker and Pages deployment by default.

## Admin HIG / Material review — 2026-10-18

Reviewed all nine admin views on the live console at desktop, 1024 px and
375 px, dark and light, against Apple HIG, Material 3 and WCAG AA. The per-page
issue list, basis, changes and open items are in
[`plans/PLAN_2026-10-18_admin-hig-review.md`](plans/PLAN_2026-10-18_admin-hig-review.md).

Changed (UI only; no API, data flow, permission or mail-filter code):

- the mail detail `删除` is a plain trash button that turns red on hover;
  checkbox and copy buttons get larger hit areas without visual change;
- `color-mix(in oklch)` → `in srgb` removes a pink cast on light-theme rows;
- 12 px minimum for sidebar group titles, table headers and row actions;
  group titles now meet 4.5:1;
- touch screens get 44 px targets; at ≤900 px the nav is one scrolling row,
  search spans the width, mail rows use two lines and the resource toolbar no
  longer clips its primary button;
- domain and access-package column widths fixed; dates and addresses stay on
  one line; empty channel tables no longer scroll sideways;
- the duplicate channel refresh button is removed; the authenticator empty
  state has an icon, description and create action;
- 62 admin strings rewritten to drop backend terms (`生产`, `raw_mails`,
  `Worker / D1`, `DB_VERSION`), dev-log tone and a false "shown once" claim;
  five test expectations follow the new copy.

Validation: Pages production build and `git diff --check` passed; CSS effects
were measured on the live page with the stylesheet injected locally in the
browser, and the edited sources render the local admin login. Before release,
the two affected frontend test files passed (38 tests) after their delete
button selector was updated (`ff1ee97`).

Delivery: the user authorized push and Pages release in this session. `main`
was pushed through `ff1ee97` (includes `7b3cd53` server-side mail filtering,
whose Worker was already deployed). One Immediate Pages release for source
`ff1ee978d2187e72063b4e73c2cf00be2f5feed6`: status ACCEPTED, acceptance
passed on all configured targets, deployment
https://4aebc8f1.email-transfer-station.pages.dev . No Worker deployment, D1
migration, DNS or secret change was part of this frontend release.

## Server-side admin search and attachment filter (D1 v0.0.20) — 2026-10-18

User-authorized D1 migration. `raw_mails` gains `subject` and
`attachment_count` (`db/2026-10-18-mail-summary.sql`), filled at ingest and
backfilled by `POST /api/admin/db_migration` (500 rows per call, repeat until
`mail_summary.remaining` is 0). `/api/admin/mails` accepts a Gmail-style `q`
(plain words match subject, envelope sender, or recipient; `from:`, `to:`,
`subject:`, `has:attachment`, `is:unread|read`, `after:`, `before:`),
`has_attachment=true`, and `unread=false`. The inbox sends search (debounced
300 ms) and read/attachment status to the server and no longer re-filters the
loaded page. `from:` matches the envelope sender, not the From display name;
body text is not searchable.

Delivery: production D1 exported first to the private archive
`D:/Develop/Email-Transfer-Station-archives/20261018-d1-before-v0.0.20/`
(33 MB, 485 mails). Worker `55d42c0d-a405-4f83-9deb-6b180aa79727` deployed, then
the migration ran through the admin API: v0.0.20, 485 summarized, 0 remaining,
3 mails with attachments. Pages `a5dcff7` released ACCEPTED at
https://bb588271.email-transfer-station.pages.dev after a fresh `pages` build
(the Immediate release uploads the existing `frontend/dist`; an earlier upload
of the stale bundle, a7a5d2b5, was superseded). Live: attachment filter 3,
`from:openai subject:登录` 2, typed `netcraft` 3 with one request.
Validation: Worker database/admin/ingest/read-state tests (30), frontend admin
tests (78), Worker typecheck and lint, frontend lint, `git diff --check`.

## Gmail-style inbox list and reader — 2026-10-18

Using the user's Gmail as the reference (layout only), the inbox counter now
reads "第 1-25 封，共 485 封" for the server-filtered view; the "已载 / 数据库总数"
wording is gone. List dates follow Gmail (time today, month-day this year,
full date before) in local time; stored UTC `created_at` values were previously
shown unconverted. The reader has an icon toolbar (back, delete, mark unread,
More with formatted/plain/original views), "第 N 封，共 M 封" with newer/older
arrows that keep the list page in step, a subject heading, a flat sender row
with address and relative time, and no status tags or "正文" heading. The
attachment chip set an unknown `attachments` status and did nothing; it now
uses `attachment`. The expanded sidebar shows the full unread count.

Delivery: `aab8fc8` released ACCEPTED at
https://69f85640.email-transfer-station.pages.dev after a fresh `pages` build.
Live at 1600 px: list counter and dates, reader toolbar, newer navigation
(8 → 7 of 485), and mark unread (returns to the list, badge 296 → 297) checked.
Validation: frontend lint and admin tests (78), `pages` build.

Follow-up `d9077df`: below 1100 px an open mail takes the whole page (the split
needed 844 px and overflowed), the split toggle is hidden, and Back scrolls the
list to the mail just read. The 1360/1120 px five-track grids, which never
applied, were removed. Released ACCEPTED at
https://9c75dd4f.email-transfer-station.pages.dev ; live at 800 px and 1000 px
the reader fills the page with no horizontal overflow and Back restores the
list with the row in view; 1400 px keeps the split view.

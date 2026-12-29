# Changelog

All notable changes to MessagingMatrix v6 are recorded here. Format follows
[Keep a Changelog](https://keepachangelog.com/).

## [Unreleased]

## [6.144.2] — 2026-12-29

### Fixed
- The Monitoring page shows its list sooner: it asks for the matrix messages, which only feed the
  thumbnails, after the list has arrived instead of beside it. The thumbnails come a little later.
- The dashboard creative strip ordered by CTR ranks a client's creatives by that client's own
  reporting only; another client's report rows on the same MC number no longer count.
- The MCP `list_report_periods` and `report_performance` tools order report periods by date, so
  a January period counts as newer than the December before it.

## [6.144.1] — 2026-12-29

### Fixed
- Creative Library: Generate previews now shoots every audience copy of the MCs in the filtered
  view, not only the row the tile was built from. The other copies used to stay stale, so the
  "MC missing" count did not go down after a run. The button is enabled whenever the view has a
  row to send.

## [6.144.0] — 2026-12-17

### Added
- Every request body has a size limit in the app, checked before the route runs: 1 MiB for JSON,
  5 MiB for a template write, 60 MiB for the four uploads (`files/upload`, `import/xlsx`,
  `adform-snapshots`, `monitoring/import`). Over the limit the answer is 413
  (`{ "error": "payload_too_large", "maxBytes" }`) and nothing is written; each 413 logs one
  `[body-limit]` line. `/mcp` keeps its 4 MiB limit, now set explicitly.
- MCP tools refuse over-long arrays before reading their items, and `tools/list` advertises the
  limits as `maxItems`: `sizes` 50, `variants` 26, every batch 500 (`mc_labels` stays 20). A tool
  call may hold at most 50 000 array items and object keys in all. The REST bulk copy, move and
  delete routes take at most 500 items per list.

## [6.143.1] — 2026-11-30

### Added
- Scripts that write a creative's headline, visual keyword and copy keyword in batches, overlay
  them on share snapshots, and undo either run field by field (`scripts/creative-fields.ts`,
  `scripts/share-field-overlay.ts`). Dry run unless `--live`; not yet run on live data.

### Fixed
- The public share page's history no longer lists a field run's id (`runId`, `restoreOf`) as a
  changed field of a creative.

## [6.143.0] — 2026-11-30

### Added
- A creative has a Headline: its main line as it reads on the picture. It is the first field on the
  Creative Library dialog's Content tab, and the MCP `creative_update` writes it. New column
  `creatives.headline` (migration `0020`).
- The public share page's filter has a "Headline" section after "Keyword & Keyphrase", and finds a
  creative by its headline.

### Changed
- The creative manifest and the image-reading import raise a creative's version when they write it,
  and write only the client's own rows. A dialog opened before such a write gets a conflict instead
  of saving over it. The image-reading import skips and lists a row changed since its read.

### Removed
- The spreadsheet import no longer fills the copy keyword from the old sheet's "Visual_description"
  column, which describes the picture.

## [6.142.0] — 2026-11-30

### Added
- The public share page's filter finds a creative by its copy keyword and offers copy keywords beside
  the visual keywords, in the section now called "Keyword & Keyphrase".

### Changed
- The Creative Library dialog's form is in two tabs, like the draft editor's. Naming: Brand, Product,
  Type, Released version, Template, MC number, MC variant, Drive link, Comment. Content: Visual
  keyword, Copy keyword and what was read off the picture. An edit is kept across tab switches.
- The Released version shows the file name's `_nN` (`n4`) for every creative and can no longer be
  typed; the hand-typed value was empty on every upload since 2026-09.
- The MC export's `banner_version` column holds the released version from the file name. The
  export patch accepts a sheet made before (the typed value) or after (the released version).
- The creative manifest takes one phrase per keyword, written as on the creative
  (`kosárlabdás zsákol`, `15M Ft nagyobb terveidhez`), instead of 3–6 lowercase keywords.

### Fixed
- On a share where one value is both a product and a keyword, the filter offers it once, under
  Product, whatever order the share holds its items in.

## [6.141.0] — 2026-11-30

### Added
- The public share page's filter offers what is worth filtering on: clicking into it lists the
  share's MCs (`mc:412a`), audience and topic keys (`a:`, `t:`), products and visual keywords, each
  with how many items the grid would show after picking it. Typing narrows the list; a pick writes
  the token into the filter (arrow keys and Enter work too). Counts follow the filter already typed
  and the Size / Commented only filters; an option that would leave nothing, change nothing or bring
  every item back is not offered.

### Fixed
- On a share that holds library assets, any filter text no longer hides every asset: the filter now
  reads an asset's file name, product, type, visual keyword, format and size, as it does a creative's.

## [6.140.0] — 2026-11-27

### Changed
- The Creative Library dialog's header follows the draft editor: a status dot before the title
  (green when live, grey when archived) instead of the Active/Archived badge, and the MC number and
  variant as the title (`MC130a`). The file name stays in the File row.
- A creative's versions show as a row of buttons (`n5 n6`, from the file name's `_nN`) instead of
  the `‹ 6 · 2/2 ›` stepper, also when there is only one version.
- The creative form's "Banner version" field is now labelled "Released version".
- The asset dialog shows its status as the same dot.

## [6.139.0] — 2026-11-26

### Fixed
- In the matrix, the header dialog of an Agentic channel column no longer saves to an unrelated
  audience that happens to share the channel's id.

### Changed
- An Agentic channel's header dialog is read-only: it shows the key, name, code and order, and
  points to Settings › Channels for renaming. It has no Autosave, Save, Cancel or Delete.

## [6.138.0] — 2026-11-26

### Fixed
- Typing in a text formatting rule while it saves no longer moves the caret to the end of the line
  or drops what you typed. A failed save or a conflict now shows next to the rule, with Reload on a
  conflict.
- Opening a text formatting rule no longer changes it by itself: a local rule of another MC kept its
  MC, and a size list stored with spaces was not saved again.
- A new text formatting rule keeps the focus and what you type while it is being created.
- The audience/topic and the asset/creative dialogs send one save at a time, and a save that lands
  after you stepped to the next item no longer writes onto it.
- A save the server answers with something unreadable shows "Save failed" instead of staying on
  "Saving…" and blocking every later save.
- In the Message Editor, a late "Save failed" or "Saved" of a card you already left no longer shows
  on the card now open.

### Changed
- When someone else saved the same audience, topic, asset or creative, its dialog now shows the
  conflict bar with Reload, like the Message Editor, and keeps your edits on screen. It no longer
  saves your edits over theirs. Save and Cancel are off until you reload.

## [6.137.0] — 2026-11-25

### Fixed
- After a save the server refuses (a bad value, a deleted card), the editor no longer sends the same
  save again every 400 ms for as long as it is open. It shows "Save failed" and waits until you
  change something or press Save.

### Changed
- After a failed save the editor offers Save also with Autosave on, so the same save can be sent
  again with one click.

## [6.136.0] — 2026-11-25

### Changed
- The editor's Naming tab no longer has an Apply button for the released version. A typed released
  version is saved with the card, by Autosave or by Save when Autosave is off, on this copy or on
  every audience copy as the Global/Local toggle says. It is taken when you leave the field or press
  Enter, so typing a number does not rebuild the PMMID on every keystroke. Esc puts the field back,
  and Cancel drops it. Content changes in the same save go first.
- Saved version, MC Number and Variant are shown as non-editable fields, like Audience key and Topic
  key. On an archived card the released version cannot be changed; the field says to restore the
  card first.

## [6.135.2] — 2026-11-25

### Fixed
- Saving an asset, a creative or a text formatting while someone else saved it now gives the usual
  conflict instead of overwriting their save, and two promotions of one creative no longer leave a
  second MC behind.
- Promoting, deleting or archiving a draft while someone else changed or placed it is refused
  instead of going through: a promote no longer sends out a landing URL that was just edited, a
  second promote no longer moves the card the first one placed, and a draft delete or
  `draft_archive` no longer removes a card that was just placed or edited.
- A bulk purge deletes nothing when one of its cards changed in the meantime (for example went
  ACTIVE), instead of deleting it anyway.

## [6.135.1] — 2026-11-25

### Fixed
- Saving, rekeying or archiving a topic or audience while someone else changed it now gives the
  usual conflict instead of overwriting: a save that overlapped a rekey no longer writes the old key
  back (which left every card pointing at a topic or audience that no longer existed), two rekeys of
  one row no longer both apply, and an archive that overlapped a rekey no longer leaves its cards live.

## [6.135.0] — 2026-11-25

### Added
- Naming tab: a "Released version" field sets the version that goes out in the PMMID (`-n_`), with
  Apply, on the open copy (Local) or on all its copies (Global). The PMMID and the trafficking
  fields are rebuilt; a live card must be re-trafficked, and the next feed export adds the new row
  and keeps the old one with `IsActive=FALSE`. The "Saved version" (the save counter) is shown
  read-only next to it.
- `POST /api/messages/[id]/version` (If-Match) and the MCP tool `mc_version_bump` (its `scope`,
  local or global, is required) set the released version the same way.

### Changed
- The Naming tab, the MCP descriptions and the MCP settings page use the same three terms: variant
  (a/b/c, a parallel alternative), released version (goes out) and saved version (stays in the
  database).

### Fixed
- Two saves of one card with the same If-Match no longer both go through, and a Global save
  rebuilds each copy from the row as it is at write time.
- A rekey, a move or `mc_update_batch` running at the same time as a version bump no longer writes
  the old `-n_` back and no longer fails with a database deadlock; a move batch is all or nothing.
- AdForm reference upload: the default row's MC is found after its released version was bumped,
  and is no longer confused with an Agentic card of the same number.

## [6.134.0] — 2026-11-25

### Added
- Erste HTML template: an AI label (a disc with the "AI" icon, top right, 50% opacity), switched on
  per MC with the new template variant classes `aiLabelWhite` (white disc, black icon) and
  `aiLabelBlack` (black disc, white icon). Without either class nothing shows, so existing MCs look
  the same.

## [6.133.0] — 2026-11-24

### Added
- Shares: a preview column before the title shows the share's MCs and MC variants, one picture each
  (1080x1080, else 300x250, else the most square size), three at a time with ‹ › paging. Archived
  shares and SVG files show the MC label only, so no picture request is counted as a download.
- Shares: a View box in the right toolbar sets the preview height (32 / 64 / 128 / 256 px) and
  remembers the choice.
- Shares: a filter bar, as in the Creative Library, searches the share name, the MCs (`mc:`) and the
  text on the creatives, with a product dropdown.

### Changed
- The add-to-share picker shows one thumbnail per MC, so a matrix share no longer shows one card in
  four sizes.

## [6.132.3] — 2026-11-24

### Changed
- `engines` now requires Node 24 or newer (was 20). The live deploys run on Node 24 since
  2026-11-24; no behaviour change.

## [6.132.2] — 2026-11-23

### Removed
- The unused `better-sqlite3` dependency (and its types and its `serverExternalPackages` entry), with
  the one-off SQLite → Postgres backfill script, its only importer. The app has run on Postgres only
  since the migration; this native module had no Node 24 prebuild and would have been compiled from
  source on every install under the coming Node 24 runtime.

## [6.132.1] — 2026-11-23

### Fixed
- Security: dependency patch that closes every production `npm audit` finding (2 high, 5 moderate).
  zod 4.4.1 → 4.6.7 (GHSA-mrhx-c7xc-m3w5); under the MCP SDK and its unused express and hono
  branches: body-parser 2.4.0, qs 6.17.1, fast-uri 3.1.9, ip-address 10.7.6, hono 4.13.20,
  @hono/node-server 2.1.11. No behaviour change: the MCP tool list and its schemas are unchanged.
  An oversized array of invalid items still costs memory to validate (34–60 % of
  what it did); closing that path is the separate request body-size limit.

## [6.132.0] — 2026-11-21

### Added
- Shares: the Refresh dialog shows what it will swap before you confirm — per share, the old
  version's thumbnail and filename next to the new one's. With nothing newer it says so. The dialog
  reads the same swap plan the Refresh then runs, so it cannot promise a swap that does not happen
  (new read-only `GET /api/share-galleries/[id]/refresh`).

## [6.131.0] — 2026-11-20

### Changed
- Shares: Refresh also brings in a newer version of a creative (`_n2`, `_n3` …) — it takes the n1's
  place in the same link, with the n1's comments; the n1's file leaves the share. Only a higher
  version of the same family (filename + declared size, a zip apart from a picture) replaces, and
  never an archived one. Before, Refresh re-read the same creatives and the n2 never came in.

## [6.130.0] — 2026-11-12

### Added
- Share gallery: a link can open a preview. The address carries the open item (`?open=c-1234`),
  follows the viewer through the previews and drops it on close; a copied link opens on the same
  preview. An item the share does not hold, or one the link's filters hide, leaves it closed.

### Changed
- Videos are shown by the frame a second before their end, where a banner holds its full text,
  instead of frame 0: share tiles, Creative Library cards and draft covers (one server-side rule,
  no recut of existing stills). The badge reads `0:09 / 0:10` at rest and the scrub still reaches
  the opening frame. The share's detail view opens the video on that frame too; Play starts from
  the top.
- WebM download encodes about five times faster (VP9 realtime): 19 s instead of 99 s for a busy
  10 s 1080p clip, same measured quality (SSIM), a quarter more bytes. Clips cached or refused
  under the old settings are encoded again on the next request.

### Fixed
- WebM download: a video whose encode ran past the 240 s limit was encoded again, for another
  240 s, on every request. It is now answered "Too long for WebM" at once for a day, then tried
  again (a busy box can cause a timeout too); a video over the size, length or resolution caps
  stays refused. Only our own timeout counts: another kind of kill is logged, not remembered.
- Share gallery: `?open=` takes only a value shaped like an item key.

## [6.129.0] — 2026-11-12

### Added
- Share gallery: a video downloads **as WebM** too, from its own Download menu (card and detail
  view) and from Download all. Encoded on the server once (VP9 + Opus, fixed quality), then served
  from the cache; the first download of a 10 s 1080p clip takes about half a minute, and the button
  says "Converting…" meanwhile. The route is public, so the encode has ceilings: up to 60 s, 1080p
  and 150 MB per video (above that: 422, "Too long for WebM", take the original), killed after
  240 s, one at a time per process with at most two waiting (then 503, "Busy — try again"). One
  log line per encode.

### Changed
- Share gallery: **Image preview** shows only when the share holds MCs. It never swapped anything
  else, so on a share of videos it sat there with a count of 0.
- Share gallery: **Download all** offers the picture formats (JPG, PNG, WebP, AVIF, GIF) only when
  there is a picture to convert, and the video formats only when there is a video. On a share of
  videos it now reads "as Original MP4" and "as WebM".

### Fixed
- Share gallery: resizing the window or turning the phone with a Download menu open threw an error
  and left the menu floating; it now closes.

## [6.128.4] — 2026-11-11

### Changed
- Share gallery: **Drive** and **Slides** moved to the top row, after the theme switch. On a phone
  they stay in the Actions menu.

### Fixed
- Share gallery: an open **Size** menu over a video tile took no clicks, the tile under it opened
  instead. The video's hover-scrub layer stacked above the sticky header. Video, DCO, HTML5 and
  comment-layer previews now keep their own layers inside their box (`isolate`).

## [6.128.3] — 2026-11-04

### Changed
- `images: { unoptimized: true }` turns `/_next/image` off, so it answers 404. Nothing imports
  `next/image`, but the optimizer was answering on both tenants without auth.

### Fixed
- **Next.js 16.4.2 → 16.4.5** (with eslint-config-next), the November security release with seven
  medium advisories. One reaches mm6: the SVG rejection bypass in the image optimizer
  (GHSA-7qx7-33qx-rqx2). The others need `use cache`, Cache Components, Edge routes or a forwarded
  fetch response, which mm6 does not have.

## [6.128.2] — 2026-11-02

### Changed
- `npm run export:mc` writes a `matrix_status` column on both sheets: what `messages.status` says,
  not what the ad server runs. On the Creative export it is read from the Agentic card of the file's
  MC, because the same number can also name a DCO card in another topic.

### Fixed
- Creative Library: **Filter to these** also clears the Product, Type and Size filters. They persist
  between sessions, so a Product pick from an earlier day could hide a fresh upload of another
  product and the `upload:last` view came up empty.

## [6.128.1] — 2026-10-21

### Fixed
- **Next.js 16.4.0 → 16.4.2** (with eslint-config-next). 16.4.1 closes two critical RCE advisories
  (`use cache` typed arrays, Image Optimization with SVG) and a Server Actions DoS; 16.4.2 is
  Turbopack fixes. mm6 uses none of `use cache`, `next/image` or Server Actions, so this is
  hygiene rather than an open hole. **Correction (6.128.3):** wrong for Image Optimization.
  `/_next/image` answered without auth even though nothing imports `next/image`, so that advisory
  was not ruled out.

## [6.128.0] — 2026-10-21

### Added
- **GIF in the share download menus**, with a palette size to pick (32 / 64 / 128 / 256 colours,
  remembered like the JPG quality). sharp on its own rounds every one of those up to 256 colours;
  the converter passes the exact depth to libvips, and a test counts the colours in the output.

## [6.127.0] — 2026-10-21

### Changed
- A share's Download all zip is named after the share and says how many files it holds —
  "Bird VALL és MASS remarketing v2" with two files downloads as
  `Bird_VALL_es_MASS_remarketing_v2-bundleOf2.zip` instead of `share-bundle.zip`.

## [6.126.0] — 2026-10-21

### Added
- **A share's view lives in its link**, both ways:
  `/share/<id>?theme=dark&layout=grid&size=300x250,300x600&q=hitelkártya&commented&image`.
  The link opens that view (theme without a flash, and without overwriting the viewer's own theme
  setting); what the viewer changes is written back to the address bar, so a copied link hands on
  the current view. Only non-default settings appear — a fresh share's link stays bare.

## [6.125.2] — 2026-10-21

### Changed
- A shared item's Download menu reads like Download all: "as Original PNG" (the file's own format)
  instead of "Original (.png)"; an MC offers "as HTML package", then its preview as "as Original PNG"
  and the other formats.

## [6.125.1] — 2026-10-21

### Changed
- Share Download all menu: the Original row names the format the pictures already are ("as Original
  PNG", or "PNG · JPG" when mixed) and, when they share one format, the row that would only repeat it
  is gone. The "Preview images" label shows only under "as HTML packages", which lost its count (the
  button carries it).

### Fixed
- The share download menus now line up with their button's right edge on a page with a scrollbar.

## [6.125.0] — 2026-10-21

### Added
- **Download as a menu in shares.** The detail view and every card offer the original (with its real
  extension) or the picture as JPG (quality, default 70%, remembered), PNG, WebP or AVIF — the
  original's own format left out. Converted on the server (`?as=` on the share file route and the
  preview PNG). An MC's original is its HTML package; its images come from the stored preview.
- **Download all as a menu.** "as HTML packages" when the share holds MCs, then the preview images —
  original or in any of the four formats. Replaces the old coupling to the Image preview toggle.

### Changed
- Share detail header reads `‹ › 4/11 MC411a 480x480 file name` — the stepper first.
- The share's theme switch moved to the top row, after the capture date.

## [6.124.4] — 2026-10-19

### Changed
- A draft card showing its brief slide no longer adds the "In the preview" strip — the line stays on
  the card only when there is no brief to show.

## [6.124.3] — 2026-10-19

### Changed
- **A draft card with no 300×250 names what it does have.** Instead of "N other files delivered" it
  lists the sizes and types the preview window shows ("In the preview: 1080×1920 video · 160×600
  image"), also as a strip over a brief slide.

### Fixed
- **Shared videos stuck on "Preparing the video preview".** On the server-rendered share page the
  poster could finish loading before hydration attached its onLoad, so the tile never noticed it;
  it now reads the image's own state once mounted.

## [6.124.2] — 2026-10-19

### Fixed
- **A video with no size in its name never showed on its draft.** Uploads measured images only,
  and a draft places delivered files by size. Every upload path (UI and both MCP upload tools) now
  measures a video with ffprobe, at the size it plays (rotation included); the four sizeless
  videos already in the library were measured in place.

## [6.124.1] — 2026-10-19

### Fixed
- **Untagged items vanished behind any filter.** A row with an empty product or type matched no
  selection — not even every option ticked — so 53 of 205 assets (the logo among them) never
  showed. Filters now list such rows under "(none)", on the Assets Product/Type and the Creative
  Library Product pills; the Assets Type pill also gets Select all / none.

## [6.124.0] — 2026-10-18

### Added
- **Assets can be selected and shared.** The Assets page has the Creative Library's select mode —
  Select all (filtered), Share, Add to shared — and a share can now hold assets next to matrix
  cells and creatives: the viewer shows them like a delivered file (image / video), with their own
  comments, history and Download; Refresh and the share thumbnails cover them too.
- **Select button** on the Creative Library and Assets toolbars, next to long-press, to enter select
  mode. Select mode now lasts until Cancel / Esc / a finished share.

## [6.123.0] — 2026-10-14

### Added
- **Share download of DCO creatives is an ad-server-ready HTML5 zip.** A shared matrix cell's
  Download (and Download all) gives the Adform bundle — assets alongside, manifest, Library-style
  name — instead of a single HTML file pointing back at the app (`GET /share/[id]/bundle/[messageId]/[size]`).
  A template the bundle does not know still downloads as HTML.

### Fixed
- **HTML5 bundles were not clickable on the ad server.** The Adform DHTML library stayed commented
  out, so `clickTAG` never resolved and the click went nowhere. `cleanup:bundle` and the share
  download now load it the way Adform's own templates do, and the click falls back to the
  template's clickTAG when an MC has no landing URL.

### Changed
- `cleanup:bundle` keeps the THM layer (thm.json and its loading) — HK/SZK creatives need it.
  Export and cleanup share one transform (`src/lib/html5-bundle.ts`) with the share download.

## [6.122.0] — 2026-10-14

### Added
- **Share Refresh.** Shares → select → Refresh brings a share up to its creatives' current content,
  text styles and custom CSS (`POST /api/share-galleries/[id]/refresh`). Items, order, comments and
  the link stay; an MC or creative deleted since keeps its frozen copy.

## [6.121.0] — 2026-10-12

### Added
- **HTML5 creative packages.** A .zip with index.html (an mm6 bundle, an Adform/DV360 bundle, an
  agency HTML5) uploads to the Creative Library — through the UI or MCP `creative_upload` — and is
  validated first (no index, an entry escaping its folder, or a zip bomb is refused with a readable
  message). Its size comes from the package (`ad.size` meta → manifest → filename).
- **Live playback** in the library grid and detail dialog, the share gallery and its detail stage
  (with comment pins), the draft / MC editor preview and the matrix cell — sandboxed without
  same-origin, so the package's code can't reach the page or the viewer's session. Detail views
  are clickable and have Restart; the share download is the original zip.
- **Posters** (one frame, finite animations finished) for every thumbnail surface: draft covers,
  list rows, the share picker, the editor's Image 1 field.
- `/pkg/<signed>/…` and `/share/[id]/pkg/[fileId]/…` serve package entries; `GET
  /api/files/package-url` hands out the signed link.
- `npm run export:bundle` / `cleanup:bundle` — standalone per-size HTML bundles of an MC's render,
  cleaned for hand-off; `--variant b` re-letters them and writes library-named zips.

### Changed
- A zip keeps its own version ladder — it never displaces the picture family of the same name.
- `rebuild-creatives` no longer deletes HTML5 packages (it never reimported them);
  `export-creatives-for-reading` skips them.

## [6.120.1] — 2026-10-12

### Fixed
- **Uploaded files can no longer run as a page on the app's origin.** Every route that serves
  stored bytes (file, thumbnail, drive proxy, share file, public shortcut) now sends
  `X-Content-Type-Options: nosniff` and `Content-Security-Policy: sandbox` (PDF excepted), so an
  uploaded HTML or SVG opened by its URL — e.g. from a public share — runs scriptless in an opaque origin.

## [6.120.0] — 2026-10-11

### Added
- **"HTML preview" toggle on Agentic drafts.** The draft editor's preview shows the delivered
  file (n1/n2); a checkbox next to reload now swaps in the live Content-tab render, with the
  template's sizes and the skip-animation / image-preview toggles.

## [6.119.1] — 2026-10-09

### Changed
- **sharp 0.34.5 → 0.35.5** (libvips/libheif/librsvg advisories). `npm audit` on the
  production dependencies is now clean. Probed against 400 stored images (png/jpeg): all
  still resize.

### Fixed
- Test fixture: the "smallest valid PNG" in five integration tests had a bad IDAT CRC;
  sharp 0.35 rightly rejects it as corrupt. Replaced with a valid 1×1 PNG.

## [6.119.0] — 2026-10-09

### Changed
- **Next 15.5.27 → 16.4.0, React 19.0.8 → 19.3.0.** Turbopack is now the build
  bundler; `tsconfig.json` takes Next 16's `jsx: react-jsx` and the `dev/types`
  includes, so the box build no longer rewrites it. Closes the remaining Next and
  PostCSS advisories.
- ESLint uses `eslint-config-next`'s native flat config (no `FlatCompat`). The new
  React Compiler rules of `eslint-plugin-react-hooks` 7 run as warnings for now.

## [6.118.2] — 2026-10-09

### Changed
- **Next 15.5.15 → 15.5.27, React 19.0.0 → 19.0.8**, plus `npm audit fix` on the
  transitive dependencies (MCP SDK, nanoid, shell-quote, proxy-addr, qs, …). Closes the
  15.5.x advisories, including the critical AVIF image-optimizer RCE. Rollback point
  before the Next 16 move.

### Fixed
- **`mm6-deploy` runs `npm ci` when `package-lock.json` changed in the pull.** A
  dependency bump used to build against the old `node_modules`.

## [6.118.1] — 2026-10-09

### Fixed
- **Creative Library: "Select all filtered" works again after changing the filter.**
  It compared the selection's size with the filtered count, so a selection carried
  over from an earlier filter disabled it; it now counts the filtered items not yet
  selected ("Add all filtered (k) to selection") and adds them instead of replacing
  the selection.

## [6.118.0] — 2026-10-09

### Added
- **Creative Library: "Add to shared"** under Share — adds the selection to an
  existing share, picked from a searchable list with the first four thumbnails of
  each share. Items already in the share are skipped; new ones go at the end.
- `POST /api/share-galleries/[id]/items`, and `?thumbs=1` on the shares list.

## [6.117.1] — 2026-09-30

### Changed
- **Preview panels: the size picker sits on the far right, refresh on the left**,
  so the size select is in one place in both the stacked and side-by-side layouts.
- **Matrix header dialog: the MC stepper is pinned to the right** (counter, ‹ MC ›);
  the MC name — now larger and bold — and its status sit on the left.

### Fixed
- **Entering edit mode keeps the matrix scroll position** instead of jumping to
  0,0 — the grid's scroll container is no longer remounted.
- **Feed export mode switch: the active option's description is readable in dark
  mode.**

## [6.117.0] — 2026-09-30

### Changed
- **A promoted draft lands as PREVIEW, not ACTIVE** (UI, API and MCP). ACTIVE
  is measurement-locked, so a card promoted into the wrong cell could not be
  moved out of it again.
- **The promote dialog offers only ACTIVE audiences of the draft's product** —
  INACTIVE ones are hidden in the grid, and INCOMING is a holding column.

## [6.116.3] — 2026-09-30

### Changed
- **The promote dialog no longer offers INACTIVE audiences.** The grid hides
  them by default, so a card promoted into one seemed to vanish.

## [6.116.2] — 2026-09-30

### Fixed
- **A Both card promoted onto a DCO row no longer re-drafts itself.** The
  sibling pass only counted a letter as placed when it sat on a channel, so each
  DCO-promoted letter came back as an Untitled draft and none of its delivered
  files reached the Agentic axis (MC410). A letter live on either axis counts.

## [6.116.1] — 2026-09-30

### Fixed
- **The promote dialog preselects the topic the brief's tags describe**, even
  when its key is spelled differently — e.g. one an earlier „Create new topic"
  made before its promote failed.

## [6.116.0] — 2026-09-30

### Added
- **Promote can create the topic the brief planned.** The Topic select offers
  „＋ Create new topic" built from the draft's product + tag1–4 when no topic
  carries those tags yet; a required Topic name becomes the DCO row name. Tags
  are read server-side off the draft; an existing tag set is refused (409).

### Changed
- **The promote dialog offers only the draft product's DCO audiences** — an SZK
  card lists the SZK matrix's cells, not every product's.

### Fixed
- **A Both card's Agentic cells land in the draft's topic.** Promoting onto a DCO
  row used to place the delivered files under a filename-derived topic, so one MC
  sat under two topics on the two axes.

## [6.115.1] — 2026-09-24

### Fixed
- **Promoted drafts no longer come back to the Drafts wall.** A bulk promote
  places each letter's delivered files right after promoting it; with the other
  letters still drafted, the just-promoted letter was mistaken for one the brief
  never named and re-drafted — and its cell never got its file (MC407). A letter
  that already has a live Agentic cell now goes to ordinary placement instead.

## [6.115.0] — 2026-09-24

### Added
- **Signed public image URLs — `/publicshortcut`.** `m<message_id>.<sig>/<size>`
  serves a rendered DCO preview, `c<creative_id>.<sig>` an agentic creative
  file, `?html=1` puts either on a bare page in the top-left corner. The id
  travels in the clear and the HMAC beside it is what cannot be forged, so the
  link is **computable from outside**: an agent holding a message id can build
  one for any size without asking. Addressed by message id rather than by
  preview row id for exactly that reason — and creatives by `creatives.id`,
  because `MC+variant+size` names several different pictures in 616 of 2279
  cases (27%), `MC311a`@480x480 alone holding seven.
- **Settings → API tab.** Every HTTP route the deploy serves, with its methods
  and how it is authenticated — both read off the source tree at request time
  (`/api/routes` → `src/lib/api-docs.ts`), so the list cannot drift from the
  code. Only the one-line descriptions are hand-written, in one registry: four
  of the ~100 handlers declare a zod schema, so unlike the MCP tools there is no
  contract to render. The HMAC secret is managed here too — masked, revealed on
  a click (audit-logged), rotated behind a dialog that says what rotating costs.
- `Creative export` sheet in `docs/mc-export.xlsx`: one row per live agentic
  creative file with its signed link and whatever has been read off the picture
  (`image_text` / `image_description`). 3339 rows, 2302 of them still unread.

### Changed
- **`/api/previews/[id]` is no longer public — it now requires a session.** It
  was deliberately open since 2026-07-15; the signature scheme replaces that.
  Session rather than a signature, because the in-app `<img src>` carries the
  auth cookie by itself and the signing secret then never reaches a browser.
  **Every `/api/previews/<id>` link handed out before this stops working.**
- All eight preview-link emitters now hand out signed URLs: `list_mc`,
  `mc_get`, `preview_generate`, `show_mc_previews`, `draft_get`, `draft_status`,
  `show_draft_previews` and `scripts/gen-mc-export.ts`. The share viewer's
  index route builds the signed URL server-side — the viewer has no session and
  must never hold the secret.
- **No status gate on the signed route.** `DRAFT` and `PREVIEW` previews are
  served like any other: watching a draft take shape is what a client's agent is
  given a link for. Archived rows stay 404 — gone is not private, but it is gone.
  Every refusal answers the same 404, so a probe cannot tell them apart.
- 1568 DCO previews reshot (1416 stale, 152 never taken), 0 failures. Stale
  previews: 1416 → 0.

## [6.114.0] — 2026-09-23

### Fixed
- **A live draft now holds its NUMBER, not just its letter.** "A number never
  spans topics" is a rule about the number, so a delivered letter with no draft
  of its own walked past the per-variant gate, minted a live cell in a topic
  derived from its filename, and took the number's topic with it — after which
  the drafted letters could not be promoted at all. MC406 is the case: `a` was
  drafted and correctly skipped while `b` and `c` placed themselves and carried
  the number off. Axis-scoped, for the same reason promoteDraft's cross-topic
  check is: a DCO draft and an Agentic cell may legally share a number.
- **A delivered letter the brief never named now arrives as a draft variant.**
  Adding it by hand was the old answer, and it is how MC406 ended up with a
  duplicate `b` — the upload had already placed one, the wall did not show it,
  and a second was typed a minute later. The new variant carries the MC-level
  intake, since the brief belongs to the MC and not to the variant.

### Changed
- `creatives.updated_at` restored on 1037 rows. The dashboard's creative strip
  windows and orders on that column, and three bookkeeping passes — the image
  readings and the variant-plan renames — had written it without anything about
  the creative changing, filling the last 30 days with files delivered in 2024.
  Each row went back to its newest real change (an audit entry that is not one
  of those silent passes, else its own `created_at`). The 30-day window went
  from 1153 creatives to 246, and what remains are actual deliveries.
- MC130's broken filename repaired: `..._n5_1080x1080_1.mp4` ended in a stray
  `_1`, which the parser read as part of the size token, leaving
  `file_dimensions` and `family_key` empty. The matrix cell that names the file
  moved with it.

## [6.113.1] — 2026-09-23

### Fixed
- **A draft promoted onto a channel no longer renders as an HTML card.** An
  Agentic placement is image-based — `createMessage` writes the client default
  template only when the target is DCO, and `ensureAgenticMc` inserts
  `template: null` outright — but promote did neither, so it carried the draft's
  own template across and the cell drew the HTML it was drafted as instead of
  the file delivered for it. The brief's headline and copy stay on the row: with
  no template to render them they are a record, not a render.
- **The cell a draft becomes now receives its delivered file.** Promote turns
  the draft row itself into one cell, then the sibling pass fills the other
  channels from the files; for the channel the draft became, that pass found the
  row already there and left empty-handed — so the one cell with a file waiting
  for it was the only one that never got it. `ensureAgenticMc` now fills `image1`
  on an existing row that has none, and still never touches one that does.

## [6.113.0] — 2026-09-23

### Changed
- **Promoting a draft now lands on ACTIVE, not PREVIEW.** A card created
  straight into the matrix still has to be built and looked at, but a draft has
  already been through the brief and its delivered files — PREVIEW was a stop
  everyone clicked past. The new `PROMOTED_STATUS` sits beside `BIRTH_STATUS`
  in `mc-status.ts`, and both the promote dialog and `promoteDraft`'s server
  fallback read it, so the two can no longer drift (the fallback had already
  drifted: it spelled `"PREVIEW"` inline rather than reading the constant).
  Note the cost, because it is real: ACTIVE is measurement-locked, so a card
  promoted this way can no longer be moved to another cell.

### Fixed
- One redundant MC406b draft archived. The 15:47 upload had already placed a
  live MC406b from the delivered files; the draft was added by hand a minute
  later, and promoting it would have bumped it to a fresh letter and duplicated
  the live row.

## [6.112.1] — 2026-09-23

### Changed
- **Every video creative now carries what its picture says.** 97 clips (19 MCs)
  had no `image_text` at all, because an image reader cannot open an mp4 — so
  the library could not search them and the variant planner had nothing to
  judge them by. `export-video-frames-for-reading.ts` cuts the end card out of
  each clip and the readings were imported: **930 → 1077** creatives now carry
  text and a description.
- **75 creatives tidied against the variant action plan.** 35 renamed into a
  version of their reference letter (MC97/99/101/103/115: the same creative
  with a refreshed rate line, `_n1_` → `_n2_`, letters `e…m` → `a`) and 40
  archived as redundant exports. `file_name`, `mc_variant` and `family_key`
  move together, because `family_key` is derived from the filename stem and
  contains the letter — `promote.ts` matches prodlist deliverables on it.

### Added
- `scripts/export-video-frames-for-reading.ts` — takes the last frame a clip's
  creative is still on. Walking back from the end is not enough on its own: an
  ad that spends its last seconds on a bare wordmark passes a flatness test, so
  an "ink" measure (share of pixels far from the dominant colour) separates the
  two — measured over all 97 cards, logo cards sit at 4.3-5.1% and the lowest
  content card at 26.0%. Also writes one 2x2 contact sheet per (MC, letter) so
  a reader can see whether the clip staged its copy earlier.
- `scripts/apply-variant-actions.ts` — carries out the plan. Dry by default;
  `--apply` writes, `--with-ellenoriz` opts the unmeasurable rows in, `--skip`
  excludes one in the command rather than in a hidden filter. Refuses to write
  anything at all if a single row looks wrong.

### Fixed
- **A rename can no longer file the newest delivery under an older one.** The
  plan numbered MC130's newest clip (`b_n5`) as `a_…_n2` while the target
  family already held n3 and n4 — `versionLadder` would then have handed the
  matrix n4 as the current creative. The apply script now refuses a rename that
  lands at or below an existing version, using the same `versionFamilyKey` the
  app uses.
- **`gen-variant-actions` no longer claims a measurement it never made.** When
  the text matched but no pixel diff was possible (an mp4, or a one-pixel
  export size difference), it fell through to "differs over a large area". It
  now reports the actual reason and leaves the row for a human.
- `gen-variant-actions` reads the `idNNNN__` filenames the id-based exports
  write, keeps one row per creative when a file was exported into several
  rounds, and carries the creative id as the plan's first column — which closed
  the last 20 unmatched rows.

## [6.112.0] — 2026-09-22

### Fixed
- **An open draft now holds its MC number until somebody promotes it.**
  Uploading a correctly-named creative placed the Agentic cell straight away,
  even when a draft existed for that number and variant — so the work appeared
  in the matrix while its draft stayed on the wall, and the promote could no
  longer run at all: the cell it wanted to create was already there and the
  duplicate guard refused it. (MC404 and MC405 had sat like that since 10 and
  16 September; their channel cells carry no audit rows, which is what
  identified the upload path as their author.) `ensureAgenticMc` now skips with
  a `draft-open` reason while a live draft holds the number+variant. The
  delivered files still show on the draft card, so nothing is hidden — only the
  placement waits for a person.
- **Promoting then places every channel the files imply.** The gate would
  otherwise strand the other half: a promote converts the draft into one cell,
  and `placeAgenticSiblings` lets each delivered size find its own channel
  afterwards. Wired into both promote routes, so the wall and MCP behave alike.
  A DCO promote finds no channel and is unaffected.

### Changed
- The two stranded drafts (MC404a/b, MC405a/b) were archived — their cells are
  live and carry the real data, so the drafts had done their job. Audited and
  reversible.

## [6.111.0] — 2026-09-21

### Added
- **What a creative SAYS is now in the library, and searchable.** Four new
  columns on `creatives`: `image_text` (the copy read off the picture,
  verbatim), `image_description` (the reading), plus `image_read_at` and
  `image_read_model` so a description can be told from a stale one — the file
  can be replaced by a later version, and then it describes a picture that is
  no longer there. An uploaded creative carries no matrix copy, so until now
  the only way to find one was its filename and its keywords; the free-text
  search now covers both new fields, and the creative detail dialog shows them
  as a dated, read-only block beside Comment — which stays the human's field.
- **`scripts/import-image-readings.ts`** loads the inventory sheet into those
  columns. Re-runnable: it matches a row back to its creative by MC number,
  variant, declared size AND version token (one slot can hold several versions,
  and they are different pictures), skips what has not changed, and writes one
  silent audit row per change. First run: 200 rows across 11 MCs.

## [6.110.0] — 2026-09-21

### Changed
- **Promoting an Agentic draft stops offering DCO audiences.** Its files
  scatter across the channels BY SIZE — a 1080×1080 is Social, a 300×250 is
  Display — so a DCO cell was not a slower answer there, it was the wrong axis.
  The dialog now lists channels only and opens on the one the delivered sizes
  imply. A DCO or "both" draft still sees both groups.
- **The topic picker offers what the card already says**: the brief's planned
  topic and the topic the delivered filenames imply, from the same rule the
  upload path writes with (`agenticTopicFromFilename`), so the promote and the
  upload cannot land the same MC in two near-identical rows.
- **A promote onto a channel takes a free topic string.** The refusal
  ("promoting never mints topics") protects the curated topics dimension, and
  the Agentic axis does not have one: `ensureAgenticMc` writes a string derived
  from the filename and the grid synthesizes its rows from those. Measured on
  the erste tenant: 667 of 714 live agentic messages (93%, 227 distinct
  strings) already sit on a topic with no topics row. DCO still refuses an
  unknown topic; a channel still refuses an empty one.

## [6.109.0] — 2026-09-21

### Fixed
- **A draft showed the creative it was delivered FIRST, not the current one.**
  Both the card's cover and the editor's preview took whichever matching file
  landed earliest, so a re-shot `_n2` sat in the Creative Library while every
  draft still showed the `_n1` it replaced. Both now take the newest version of
  the slot, decided by the filename's `_nN` token — the same authority the
  library groups versions with.

### Added
- **A version picker in the draft editor's preview**, beside the size dropdown,
  whenever the selected size has more than one delivered version: `n1`,
  `n2 · latest`. It opens on the newest — what a draft should answer is "what
  is delivered now" — and the ladder is there to look back.

### Changed
- When an MC carries two different concepts at the same size, the slot stays
  with the one that landed first and only its own versions can replace it; an
  unrelated upload no longer changes the picture on the card.

## [6.108.1] — 2026-09-20

### Fixed
- **A keyword added in Settings now appears in the draft's planned-topic
  pickers.** The tag 1–3 dropdowns were built from the values the topics
  dimension already uses, which made them a mirror of the past: a keyword added
  for work that has not started yet — the exact moment a draft is being briefed
  — could not be picked, because no topic used it. They now offer the curated
  list (Settings → Keywords → Topics · Tag N, in the order an admin put it in),
  and keep any in-use value the list does not carry, so a topic written before
  the list existed cannot lose what it already says. Same react-query key as
  the Settings list, so an edit refreshes the picker without a reload.

## [6.108.0] — 2026-09-19

### Added
- **A daily curve on top of the Activity panel.** The digest says WHAT was
  written; the curve says when — the question a list grouped by kind cannot
  answer. Same window and the same product scoping as the counts under it, so
  the two are one number split two ways and cannot disagree. Days with no
  writes are drawn as zeros rather than skipped, the area is anchored at zero,
  the busiest bucket is the only labelled point, and a window one day wide
  buckets by hour instead (one point is not a series). Server-rendered inline
  SVG with a native tooltip per bucket — no client bundle, the same hover the
  delivery tile's bars already use.

## [6.107.0] — 2026-09-19

### Added
- **A draft card with no creative yet shows its brief slide.** Until an Agentic
  300×250 lands in the library, or a DCO draft has enough copy to render, the
  card falls back to the Google Slides deck the work was asked for on. The
  wall of drafts is how work in flight gets scanned, and "what was this
  supposed to be" is exactly the question a card with no creative raises; a
  grey sentence could not answer it. Drafts with no deck keep the sentence they
  had.
  - The frame is 16:9 at the card's full height, so the slide fills the box and
    loses its right edge rather than sitting in letterbox bars — a deck slide
    reads left-to-right, and a peek at the left of it beats all of it at a
    third of the size. Google's own player chrome is off (`rm=minimal`).
  - What it is gets said where the card already says what is on screen: a grey
    `brief` after the MC number, beside the variant letter and the matched
    count. A corner tag would have covered the slide it labels.

### Changed
- **The draft card's actions button is a close button, not a chip**: a vertical
  ellipsis on a faint ground, no ring and no shadow. `more-vertical` joins the
  icon registry.

## [6.106.1] — 2026-09-16

### Changed
- **"Commented only" joins the rest of the controls in the share's Actions menu on a narrow screen**, instead of wrapping onto a line of its own beside it. It sits in a Filter section at the top of the menu: what it narrows is what everything below it acts on, Download included.

## [6.106.0] — 2026-09-16

### Added
- **The upload table says whether a file is a new creative or the next version of one.** Each row now shows the version read from its name (`_n4` → v4) and, when the library already holds that version family at that size, what the save will actually do — `v3 → v4`. A file whose number is not above what is stored says so instead (`already have v4`): the library shows the highest version of a family, so that one would land without replacing anything. The family key comes from `versionFamilyKey`, the same one the grouping itself uses, so the promise and the result cannot drift apart.
- **A filter on the share page**, using the Creative Library's query language over everything the snapshot carries — `mc:141c`, a keyword, `OR`, quoted phrases. The fields are built from the typed snapshot rather than the rendered item, so pmmid and the keyword columns are searchable too. `Download all` already counted the filtered set, so it follows the filter for free.

### Changed
- **The floating upload queue is laid out for the space it has.** Title row carries only maximize and close; the actions (`Save`, `Filter to these`, `Clear done`) get their own row and stay reachable while collapsed; the Drive folder field is an icon and an input, without the label and the idle hint. Rows show the tail of the filename — every creative filename starts the same way and it is the end that tells them apart — and no longer repeat the parsed metadata, which belongs to the full-size table where there is room to edit it.

## [6.105.0] — 2026-09-16

### Fixed
- **A share came out in an order nobody chose.** Two separate losses, one after the other: the Creative Library collected the selected ids from the unsorted row list rather than from what was on screen, and the snapshot query then fetched them with `IN (...)` and no `ORDER BY`, so the rows arrived in whatever order the query plan produced. A hundred creatives came back cycling through their MCs several times over. The client now sends the ids in display order and the snapshot is written in that order, so a share matches the list it was made from.
- **Equal timestamps sorted by nothing the eye can see.** `created_at` has one-second resolution, so a batch upload puts several rows on each value, and the tie-break was a fixed `b.id - a.id` — which ignored the sort direction (every group of equal values read backwards when sorting oldest-first) and said nothing about the files anyway. Ties now break on file name, which is the field that carries the grouping people look for (`ERSTE_SZK_MC141_c_…`), and they follow the direction.
- **The Creative Library's masonry dealt tiles round-robin.** It never passed a height estimate, so each tile went to the next column in turn rather than to the shortest one; with banners from 970x250 to 300x600 the columns ended ragged and items that belong together were scattered down the page. It now estimates from the size it already knows — the same estimate the share gallery uses, now shared rather than written twice.

## [6.104.0] — 2026-09-16

### Added
- **`date:` and `time:` in the Creative Library filter.** `date:today`, `date:yesterday`, `date:2026-09-16`, a partial `date:2026-09`, and `time:12:*` — `*` matches any run of characters, anywhere in the value (`date:2026-*-16`, `time:*:34:*`). They combine with everything else (`date:today mc:328`). A date is only reachable through these prefixes: bare "2026" should not drag in every row made this year. The values are read from what the Created column renders, so a row showing "today" and a `date:today` match can never disagree.
- **"Filter to these" after an upload**, in both the big batch window and the floating queue panel. It writes `upload:last` into the filter and shows exactly the rows that upload created. A date window would only be close: a long save straddles minutes, and somebody else's upload in the same minute is not part of the batch. The set is recorded per browser and survives a reload; an upload can also land as a new version of an existing family, so a row matches when any version in it came from that batch, not just the one on display.

## [6.103.0] — 2026-09-15

### Added
- **A redeploy shows a page instead of a raw `502 Bad Gateway`.** nginx now answers 503 with a static maintenance page for both mm6 tenants, covering an unplanned crash as well as a deploy. The page reports how long the deploy has actually been running, re-probes every 10 seconds and reloads itself the moment the app answers, so nobody has to guess when to come back. MCP clients get a JSON 503 rather than HTML. Ships as `deploy/nginx/` + `deploy/maintenance/`, with `mm6-maint on|off|status <tenant>` on the box; the flag file is the single source of truth for "a deploy is running".
- `deploy/bin/mm6-deploy <tenant>` — the deploy as one command, with the build outside the live directory and a readiness check before the page comes down. A failed build exits before the gate goes up, so it cannot touch the running app; an app that never answers leaves the page up and the previous build in place for a rollback.

### Fixed
- **`withSession`/`withAdmin` declared a route context Next.js does not use.** They typed the handler's second argument as `{ params?: Promise<T> }`, but Next always supplies `params` — an empty promise for a route without dynamic segments — and its route-export validation requires it. 47 routes inherited the wrong contract. The error had been latent for months because incremental type-checking never re-checked those files; the first full check surfaced it. `params` is now required and awaited directly, which also removes the `?? {}` that existed only to cover the case Next never produces.
- **A deploy no longer takes the app down for the length of the build.** `next build` clears its dist directory, so building in place pulled `.next` out from under the running server and it died on a missing `required-server-files.json` until the build finished — the 10-15 minute outage, visible in the app's own log and as 167 pm2 restarts. `distDir` now honours `NEXT_DIST_DIR`, the deploy builds into `.next-build` while the app keeps serving, and only the directory swap and the restart happen behind the maintenance page.

## [6.102.2] — 2026-09-15

### Fixed
- A failure while pre-filling a new share's still cache could have failed the share creation itself — the lookup feeding the warm-up was awaited in the request path. The share is written first and the whole warm-up is now contained, so a cache pre-fill can never cost the user their share.

## [6.102.1] — 2026-09-15

### Fixed
- `scripts/warm-share-stills.ts` loaded no environment and so connected to nothing. It now loads `.env.local` / `.env` and uses relative imports, matching every other script in `scripts/`.

## [6.102.0] — 2026-09-15

### Added
- **A share cuts its videos' still strips when it is created**, so the person the link was sent to is not the one who waits for them. The strips were already a shared on-disk cache rather than per-viewer work — but somebody has to be first, and it should not be the recipient sitting on "preparing the video preview". Warming runs alongside the response rather than holding it open, since the gap between creating a share and someone opening it is far longer than the warm-up; failures are logged and skipped so one unreadable file cannot fail a share.
- `scripts/warm-share-stills.ts` — cuts the strips for every live share of a tenant. Shares warm themselves from now on, so this covers the one case that cannot: strips already on disk under an older `STILLS_CACHE_VERSION`, which a version bump invalidates all at once. Run it on the box after any deploy that bumps the version.

## [6.101.0] — 2026-09-15

### Changed
- **Previews are cut at half resolution** — 480px masters served at the 400 tier, where they were 960/800. Generating a 10s strip went from 2829ms to **1335ms**, the cache it leaves from 3.5MB to **1.4MB**, and a frame fetched while scrubbing from ~230KB to **85KB**.
- **The box stands on the nearest frame it has** while the one under the pointer loads, instead of only holding the last exact match. Holding the last match was not enough: enter a tile at its left edge and that match is frame 0, so a jump to the right sat on the poster until the fetch landed. The nearest ready frame beats the poster every time, and it walks towards the pointer as the frames in between arrive. Measured: a jump from 0:04 to 0:10 is on 0:10 within 120ms, with nothing in between.

## [6.100.3] — 2026-09-15

### Changed
- **The scrub cuts between frames instead of cross-fading.** Two frames are only ever both part-transparent *during* a fade, and what sits under them is the poster — so every fade was a chance to flash frame 0, and sweeping the pointer quickly took every chance it got. Cutting is also what a scrub wants: the frame under the pointer, now. The wait-until-its-bytes-arrive rule is what keeps the cut clean, and it stays. Removing the fade also removed the layer that existed only to fade over, and the z-index ordering that went with it.

## [6.100.2] — 2026-09-15

### Changed
- The scrub playhead is a **dashed 1px line alternating white and black at 50%** down its length, rather than a solid white line in a black ring — one of the two always reads, whether the frame under it is a bright sky or a black end card. Drawn as a single gradient (`.video-thumb__playhead` in `globals.css`) instead of two offset lines, since two elements can only be offset by a fixed amount and a gradient stays right at any height.
- The playhead **disappears when the pointer leaves** the preview. It marks where the pointer is, so it goes with it; the frame and its time still stay put.

## [6.100.1] — 2026-09-15

### Fixed
- **Every scrub step dissolved through frame 0 instead of the previous frame.** The outgoing frame was faded out while the incoming one faded in, and for those 200ms both were semi-transparent — with the poster underneath, which is frame 0. The outgoing frame now holds its opacity beneath the incoming one rather than fading out, so nothing shows through the pair. The one fade that does reach the poster is a step back to 0:00, where the poster *is* the destination.
- **A recut strip needed a hard refresh to appear.** The video poster is still 0 and its URL carries no strip version — the caller has not read the manifest yet, so it cannot. Cached for a day it survived a recut, leaving the box on "preparing the video preview" or on the previous cut. Posters and stills now carry an `ETag` built from the strip version and revalidate, so an unchanged frame costs a `304` and a changed one arrives on its own.

## [6.100.0] — 2026-09-15

### Changed
- **One still per second instead of one per five** (the Frame.io reference). A 10s clip now scrubs across 11 frames rather than 3. Past the 60-still cap the spacing stretches instead of truncating — a 90s clip goes to 2s, a 10-minute one to 10s — so the strip always spans the whole clip rather than stopping partway through it with nothing on screen to say so. The interval is per-clip and travels in the manifest, so the time readout follows it.
- **A playhead line marks the scrub position** over the picture: 1px white at 50% inside a black 50% ring, so it reads on a bright frame and a dark one alike. It follows the pointer continuously while the picture snaps to the nearest still.
- The scrub is one pointer-tracking overlay rather than one zone per still — a zone can only report that it was entered, and the line needs a continuous x.
- Frames are mounted in a window around the pointer plus whatever has already arrived, replacing the preload-the-whole-strip pass. At one still per second a full strip is tens of megabytes, and mounting it all pulled every frame the moment the pointer touched a tile; now it loads what you actually scrub over.

## [6.99.0] — 2026-09-15

### Changed
- **A share's Drive folder is resolved live instead of read from the snapshot.** A delivery folder linked to a creative after the share was captured never reached the person holding the link — the snapshot had frozen it, and `ShareGallery` said so in a comment. A folder is not part of the content under review; it is the way back to the files, so freezing it only ever cost the reader a link. Everything else on the card stays frozen: the snapshot is still what was shared. Scoped to the share's own client and to the creative ids it holds, following `resolveBriefs`, which already resolves live for the same reason. The snapshot value remains the fallback.

## [6.98.0] — 2026-09-15

### Added
- **Videos on the public share page get the same treatment as in the library:** a poster frame with a hover scrub over the stills, instead of a `<video preload="metadata">` per tile. The share viewer is unauthenticated and cannot reach `/api/files`, so the strip comes through the share's own file proxy — `?stills=1` for the manifest, `?still=N` for a frame, and a `?thumb=` on a video resolves to frame 0, so the gallery's existing poster URL works for video unchanged.
- The share file proxy streams with `Range` support (206 / `Content-Range`, 416 on an unsatisfiable range), so a video in the share's detail view can be played instead of being downloaded whole first.

### Fixed
- **Merely looking at a share counted as a download for every video in it.** Each tile's `<video>` fetched the whole file, and the proxy increments `downloadCount` on every full serve. Tiles no longer fetch the file at all, and only a whole-file request counts — a playing video issues a string of Range requests, and counting those would have turned one viewer into dozens of downloads.
- `VideoThumb` no longer uses react-query. It renders on the share page too, which has no `QueryClientProvider`, and reaching for one there took the whole share page down with a 500.

## [6.97.2] — 2026-09-15

### Fixed
- **The scrub drew two zones on a 10s video and could never reach the closing frame.** The still manifest went out with `Cache-Control: private, max-age=86400` and carries no version in its URL, so a browser that had seen the library before the end-frame change kept serving itself the old `count: 2` for a day — without ever asking the server. Two zones, `0:00` and `0:05`, and no way to tell from the screen why. The manifest is the one resource that cannot be versioned in its own URL (it is what announces the version), so it now revalidates instead; it is a few dozen bytes.
- Frame URLs carry the strip's version (`&v=`), so a regenerated strip is a new URL rather than a stale hit on a day-old cache entry — the same class of staleness that would otherwise have hidden the colour fix from anyone who had already viewed a video.
- The manifest request is now `?manifest=1`, a different cache key from the bare URL it used before, so browsers already holding a stale manifest pick the new one up on their next visit instead of waiting out the day or needing a hard reload.

## [6.97.1] — 2026-09-15

### Fixed
- **Scrubbing to a frame that was not in the browser cache showed the poster while the badge already claimed the new time.** A mounted `<img>` with no bytes yet is transparent, and the layer was flipped to opaque on `mouseenter` — so the first pass over a video (each still is ~230 KB at the 800 tier) appeared to skip frames, the end frame most visibly, since it is the one furthest from the pointer's entry. A frame is now revealed only once its own `onLoad` has fired, the box holds the last frame it actually has until then, and the badge reads the frame on screen rather than the one under the pointer — so the picture and the time can never disagree.

## [6.97.0] — 2026-09-15

### Changed
- The scrub's badge reads **`now / total`** (`0:00 / 0:10`) — which moment is in the box, over the clip's length — instead of showing only one of the two depending on whether the pointer was down.
- **Leaving the preview no longer rewinds it.** The frame you stopped on stays, and the badge keeps its time; the strip's layers now survive the pointer leaving instead of unmounting and letting the poster show through.
- The still manifest is fetched once the poster is up rather than on hover, so the total is on screen at rest. Serving that poster already cut the strip, so it is a small JSON read and never an ffmpeg run. The frames themselves still preload only on hover — eager would pull tens of megabytes of stills nobody asked for.

## [6.96.0] — 2026-09-15

### Changed
- **A video's closing frame now gets a still of its own.** The interval ticks miss it whenever the clip's length is not a multiple of 5s — a 10s ad ticked at 0 and 5 and stopped, so the branded end card never appeared in the scrub. A 10s clip now yields **3** stills, a 17s clip 5. The end frame is skipped when the last tick already lands within a second of the end, so a strip never finishes on two near-identical frames.
- The scrub's time badge reads the closing still as the clip's real end (`stillTimestamp`), not as an interval multiple.
- The still manifest carries a `version`; a strip cut under an older rule is treated as a cache miss and regenerated on next view. Existing caches pick the end frame up on their own — no manual purge.

### Fixed
- **Stills came back visibly duller than the video.** ffmpeg's mjpeg encoder writes YCbCr with the BT.601 matrix JPEG is defined around, but does not convert a BT.709 source into it — a solid Telekom magenta round-tripped as `rgb(206,0,109)` instead of `rgb(222,0,111)`, at **every** quality setting and with or without chroma subsampling, while the same frame written as PNG was correct. ffmpeg now hands over lossless PNG and **sharp does every JPEG encode**, which removes the matrix mismatch and the double lossy encode in one go.

### Added
- `src/lib/still-strip.ts` — the strip's shape and arithmetic, free of node built-ins so the browser-side scrub and the ffmpeg-side extraction share one set of rules. `video-stills.ts` keeps the server half.

### Changed
- Still masters are cut at **960px** (was 640) and encoded at quality 92 with 4:4:4 chroma; derivatives at 88/4:4:4 (was 82). The widest cached tier (800) is now a real downscale instead of an upscale, and the library's cards and tiles request it — on a 2x display the old 400 tier read soft.
- Scrubbing **cross-fades** between frames (200ms) instead of cutting. The strip is mounted as stacked layers only while the pointer is on the box, and every frame is preloaded, so a fade always starts from a decoded image.
- The cache version is part of each derivative's **filename**, not only the manifest — a version bump missed the masters but would have served stale resized copies forever.

## [6.95.1] — 2026-09-15

### Fixed
- Still extraction failed with `EXDEV: cross-device link not permitted` when `STORAGE_ROOT` points at a different filesystem than `os.tmpdir()` — which is now the case on the live box, where the thumb cache was moved onto a mounted volume while the ffmpeg work dir stays on the root disk. The publish step uses `copyFile` instead of `rename`.

## [6.95.0] — 2026-09-15

### Added
- **Video stills**: one frame every 5 seconds is cut from each video on first view and cached on local disk beside the image thumbnails (`ensureStills`, `src/lib/video-stills.ts`). Two ffmpeg passes run at a time, and concurrent viewers of one file share a single pass. **Requires `ffmpeg` on the host** (`apt-get install -y ffmpeg`).
- `GET /api/files/{id}/still` — the still manifest with no query, still `{i}` at a cached width with one.
- A video's `thumbnail` is now its **first still**, so every existing caller (library cards and tiles, draft covers, share gallery) gets a poster with no change of its own.
- **Hover scrub** on Creative Library cards and tiles: running the mouse across a video walks its stills, with a badge showing the clip's length at rest and the scrub position under the pointer.

### Fixed
- **A freshly uploaded video sat behind an empty preview box.** `/api/files/{id}` read the whole object into memory and served it with no `Accept-Ranges`, so a `<video preload="metadata">` could not ask for just the head of the clip — it had to pull the entire file down from the object store before the browser could paint one frame. Bytes now stream and `Range` requests are answered with `206` + `Content-Range`.
- The Creative Library's video boxes now say **"preparing the video preview"** while the stills are being cut, instead of showing nothing.

## [6.94.2] — 2026-09-13

### Fixed
- The Drafts wall's **variant scrub** works again. Running the mouse across a card is supposed to walk its variants, but the media is an iframe preview and that component lays a click-shield over the iframe at `z-10` (`MatrixIframeTile.tsx:302`); the scrub zones carried no z-index of their own, so they sat under the shield and never saw the pointer. Silent on every DCO draft — the card looked interactive and simply was not.

## [6.94.1] — 2026-09-13

### Fixed
- Template files are served with a **font mime type** (`font/woff2`, `woff`, `otf`, `ttf`) instead of `application/octet-stream`. A template that self-hosts its faces loaded them only because the `@font-face` `format()` hint carries the type.

## [6.94.0] — 2026-09-12

### Added
- **Settings › Schema** — a read-only view of the deploy's own Postgres
  catalog: every table with its columns, types, nullability, defaults, primary
  and foreign keys, plus which tables are tenant-scoped (they carry a
  `client_id`) and a planner-estimate row count. It reads the DATABASE, not
  `db/schema.ts`, and reports the difference between them: a column the code
  declares and the database lacks (a migration not applied here) or one the
  database has and the code cannot see. Admin-only; catalog reads only, no
  tenant rows are touched.

### Removed
- **The four dead "CSV column order" fields** in Settings › Structure —
  `audienceStructure`, `topicStructure`, `messagesStructure`,
  `creativeStructure`. Nothing has ever read them: the XLSX export names its
  columns in `lib/export-xlsx.ts`, the upload dialog in `CreativeLibrary.tsx`,
  the grids in their own components — while the tab claimed they were "used by
  exports and the matrix UI". They had also drifted out of the schema
  (`topicStructure` listed a `strategy` column `topics` has never had;
  `messagesStructure` covered 14 of that row's 46 content columns), and all four
  were still byte-identical to the defaults in all four tenants. Their config
  rows were deleted too.

### Changed
- **Feed structure got its own panel** in Settings › Structure, with what it
  actually does written next to it: it drives the matrix Feed view and rejects
  an uploaded reference feed whose columns disagree with it.

## [6.93.0] — 2026-09-12

### Added
- Template editor previews against **drafts**, not only matrix cards. A draft is a `messages` row with no audience, so it renders through the same path — and a template is most often edited exactly when the work is still a draft, before it has a cell. The picker groups the two under `Matrix` and `Drafts`; the stepper arrows walk both.

## [6.92.1] — 2026-09-12

### Fixed
- Matrix empty state no longer tells every tenant to seed **Erste** data — the hint hardcoded `ACTIVE_CLIENT_KEY=erste npx tsx scripts/import-erste-sample.ts`, which is exactly the tenant-name leak the fork study's canary watches for. It surfaced on the fresh `telekom` deploy, where it was also unrunnable advice.
- Same paragraph had the axes backwards: the matrix renders audiences as **columns** and topics as **rows** (`MatrixGrid.tsx:863,875`), not the other way round.

## [6.92.0] — 2026-09-12

### Fixed
- **Dark mode reached the parts the shim never covered.** `globals.css` only
  remapped the neutral ramp (white / slate), so everything else stayed at
  light-mode brightness on a dark surface. Now also themed:
  - **tone tints** — amber / rose / red / emerald / blue / violet / sky at -50
    and -100 mix into the current surface instead of glowing, and their -600…-900
    text moves to the -400 step (the "updates N other audiences" warning, error
    boxes, badge chips, the danger row in a menu);
  - **status badges and the feeds Live cell**, which mixed their colour into a
    literal `white`; they mix into `--surface` now, and in dark mode the label is
    lifted so a tenant's near-black DEAD is legible;
  - **`divide-*` list dividers** (the dashboard Activity panel), which set the
    colour through a child combinator the `border-*` rules never matched;
  - **the draft card's product chip** (`bg-slate-800` → `bg-slate-900`, the pair
    the shim already flips) and **its ellipsis button**, whose `bg-white/90`
    carries an alpha and so is a different class from `bg-white`;
  - **the creative preview's transparency checker in the matrix detail dialog**,
    which was built as an inline style — the one thing that can never follow a
    theme, as `preview-bg.ts` already warned.
- **The template placeholder icons were unsized and uncoloured.** `TypeIcon`
  passed lucide's `size`/`color` props, which the icon registry drops on purpose
  (a generated Core icon has no equivalent), so each glyph fell back to its
  intrinsic size and filled the binding card.

### Changed
- **The matrix's product tags are quiet labels, not filled chips**: no
  background, one step smaller, regular weight. The grid shows one per row and
  one per column, so a hundred filled chips fought the cells for attention —
  and with no surface of its own the tag needs no dark-mode treatment either.
- **The message editor's tabs use the brand primary**, like the Settings tab
  bar — one tab vocabulary across the app.
- **The Creative Library's health buttons take the matrix's action metrics**
  (`px-3 py-1.5`, `text-sm`, 16px icon), so Run check / Generate previews stand
  the same height as Export.

## [6.91.1] — 2026-09-12

### Changed
- **The Creative Library health panels are boxed** like the matrix's Edit mode
  and Export panels — same rule, padding and uppercase title — and the Details
  button moved above the black primary action, so the primary sits at the
  bottom of the box the way Export does.
- **The Design tab's identity preview draws the cobranding logo as the
  toolbars do**: 1.7rem, and inverted in light mode only. The shipped marks are
  white-filled SVGs, so the old fixed `invert` showed a black logo on the dark
  surface — a logo the app never actually renders.

## [6.91.0] — 2026-09-12

### Changed
- **The share page's History tab shows the card and the file as separate
  sections**, divided by a rule. A shared item has two lives and they are
  logged apart: the messaging card (with the draft it was promoted from — one
  `messages` row per cell, all of them the same card, merged into one story)
  and the delivered creative file. "The creative was replaced yesterday" and
  "the copy changed last week" are different answers, so interleaving them
  answered neither. Opening a creative shows its file first, then its card;
  opening a matrix cell shows the card first, then the files for it **that the
  share holds** — nothing becomes reachable that the viewer could not already
  see. Two more integration tests.

## [6.90.0] — 2026-09-12

### Added
- **The Creative Library health panels moved under VIEW and grew a details
  dialog.** Drive links and Previews now sit directly under the view switcher
  and carry only what a 256px rail can hold: a state line, a black primary
  action (Run check / Generate previews) and an outlined Details button. The
  tables — which MCs are missing a preview; the run's per-file outcomes, or
  what carries no Drive file link yet — open in an `AppDialog` built on the
  feed export dialog's header shape.
- **The dashboard activity digest opens on the rows behind a count.** Clicking
  a digest row lists them: when, what (the entity's own name, read out of the
  audit JSON), id, which fields actually moved, and by whom. Scoped by the same
  product expression the digest counts with, so a count of 28 cannot open onto
  31 rows. Admin-only, because the audit log is.
- **A Slides button next to Drive on the share page**, in the gallery header,
  in the creative lightbox and in the small-screen menu, whenever the shared
  cards were briefed on a deck. Resolved live from the cards' brief columns
  rather than from the snapshot — snapshots predate those columns, and a link
  to "the brief" should follow the brief. Buttons read `Drive` and `Slides`.
- **A History tab beside Comments in the share lightbox.** Comments say what a
  reviewer wants changed; History says what actually changed. Its public route
  resolves the item key against the share's own snapshot before it becomes an
  entity, and returns when / what / who (the e-mail's local part) / which
  fields moved by NAME only.

### Fixed
- **The floating dialog close button sat 4px below the header's own buttons.**
  `AppDialog` pinned it at `top-3`; it now centres in the `h-12` toolbar band
  every header it hosts uses. The feed export dialog's header joined that
  height.
- **The dashboard product filter never reached the Shares panel** — with SZA
  selected the panel still listed a MARKET share. A share carries no product
  column, only its frozen snapshot, so `shareProducts()` reads it back out
  (creatives name their product; matrix cells fall back to the topic prefix,
  where the canonical expression ends anyway). Comments are filtered by the
  same rule.
- **An empty Feed exports panel now names the last export before the window**
  (product-scoped), the way the Creatives strip names its latest change.
  "Nothing was exported" and "the query is wrong" looked identical.

## [6.89.1] — 2026-09-12

### Fixed
- **A dev server could exhaust the live database.** `src/db/index.ts` held the
  Postgres client in a module local, and Next dev evaluates that module once
  per server bundle and again on every HMR pass — each evaluation opened its
  own pool and left the previous one open. One dev server was measured holding
  **100 of the database's 100 connections**, against a database shared with the
  live deploy, which then refused everyone with `sorry, too many clients
  already` (it failed a build and a share page mid-session). The client now
  lives on `globalThis`, so every module instance shares one pool: the same
  three routes exercised afterwards hold **2** connections. Production
  evaluates the module once, so nothing changes there.

### Changed
- **The cobranding logo is 1.7rem in the page toolbars** and the `/` separator
  is gone. The tag also moved out of the title's `items-baseline` wrapper: a
  baseline group grows with its tallest member, so at that size the page name
  would have been pushed to the top of the row.
- **The share page header shows the cobranding lockup**: MessagingMatrix `×`
  the client's logo when one is set, the client's name when not. The product
  mark is already in that row, which is what makes a lockup the right shape
  there and not in the app toolbars.

## [6.89.0] — 2026-09-12

### Added
- **Three more icon families**: Streamline Core Solid, Core Remix and Core Pop
  join Core Line in the Icon set dropdown. Solid and Remix come from the same
  Iconify package; Pop only exists in Streamline's GitHub repo and is not
  `currentColor`, so its fixed navy is rewritten to `var(--icon-ink)` — dark
  mode lifts it, while the four accent fills keep their own palette. Names a
  family does not ship keep rendering lucide (no Remix for one icon, no Pop for
  five).
- **The cobranding logo shows in the Design tab preview row**, at the head of
  the icon line, inverted the way the toolbars will draw it.

### Changed
- **Cobranding moved into Identity, next to the page title, and lost its
  checkbox.** An empty URL is off. The stored `enabled` flag could disagree
  with the URL — a logo configured and silently not shown — and the checkbox
  was the only place that difference was visible. Font family and Icon set now
  share a row.
- **The shipped logo paths became a click-to-fill info popover** instead of a
  paragraph of hint text under the input: they are things to pick, not things
  to read. Dismisses on outside click or Escape, like every other popover here.

### Fixed
- Icon ids from Streamline's editor are stripped from the generated Pop family:
  duplicated `id` attributes across icons on one page are invalid HTML, and
  they were a fifth of the file.

## [6.88.0] — 2026-09-12

### Added
- **The fonts the font setting names.** `--font-base` said "Inter" and nothing
  ever loaded Inter: no `@font-face`, no `next/font`, no `public/fonts`. Every
  screen had been falling through to the system face, and the Design tab's
  font field was a free-text box for something the app did not ship. Inter,
  Poppins and TeleNeo (carried over from mm5) are now self-hosted — 356 KB,
  latin + latin-ext, because the Hungarian ő and ű live only in latin-ext —
  and the field is a dropdown of what actually exists.
- **Tenant-switchable icon set** (Settings › Design). Lucide stays the default;
  Streamline Core Line is the first alternative, generated at build time from
  `@iconify-json/streamline` and committed, so the box builds without network.
  Twelve glyphs Core free does not ship — the chevrons, the spinner, the grip
  dots, the 3×3 grid — keep rendering lucide by design.
- **Live Identity preview** in the Design tab: the page title in the chosen
  face, the three weights it ships, and the icons the nav and dialogs are built
  from — switching either dropdown answers immediately, before saving.
- **Dashboard is a nav item**, first in the sidebar.
- **Product tag on the matrix row and column headers** when the grid spans more
  than one product, so a topic row or audience column says which product it
  belongs to. Same chip as the draft card's.

### Changed
- **The tenant's name moved from the sidebar to the page toolbars**, in front
  of the page name ("Erste / Matrix"), and it is where the cobranding logo now
  appears when one is configured. Cobranding had been reaching exactly one
  screen (the login page) with no way to upload or point at a logo; the shipped
  marks are single white-filled SVGs per tenant, inverted to black in light
  mode.
- **68 files no longer import `lucide-react`.** Every icon goes through a
  semantic registry (`<Icon name="delete" />`), which is what makes the family
  switchable at all; `lucide-react` is imported in exactly one file now.
  Bumped 1.11.0 → 1.45.0 in the same pass.

### Removed
- **The "Capsule (rounded) UI" setting.** Nothing had ever read the flag — and
  the erste tenant had it switched on. The stale key was stripped from all four
  live `lookAndFeel` rows.

## [6.87.0] — 2026-09-12

### Added
- **Generate missing previews from the Creative Library toolbar.** The missing-
  preview warning moves out of the header toolbar into the right toolbar, next
  to the Drive link check, and gains the button that actually fixes it: the
  server shoots the PNGs in its own headless Chromium. Previously the warning
  only counted the problem and advised running `npm run gen:previews` on a
  laptop — advice that made no sense for a deployment that can shoot for itself.
- **Live progress, naming what it is shooting.** Each shot is broadcast on the
  existing SSE feed, so the toolbar shows the MC and size currently in Chromium
  plus a running count, instead of a spinner that could mean anything.
  `BroadcastEvent` gained an optional `detail` for events whose payload is the
  point; progress rides its own entity name so it cannot trigger a refetch per
  shot.

### Changed
- The run is scoped to the MCs in the current filtered view — the same scoping
  the Drive link check uses — and chunked, so closing the tab stops it between
  chunks. The count next to the button says how many MCs are in scope; the
  warning underneath still reports the client-wide total.

## [6.86.0] — 2026-09-12

### Changed
- **Image slots are roles, addressed by the name the template gives them.**
  `generate_test_creative` and `draft_update` took `background_images` as a list
  of up to four filenames, which said the four background slots were
  interchangeable positions. They are not: in the html template
  `background_image_1` is the full-bleed background, `background_image_2` the
  cut-out object, `background_image_3` the card image, `brand_image_1` the logo
  and `sticker_image_1` the sticker. Both tools now take one argument per slot,
  each travelling on its own — changing the logo leaves the background alone,
  and an empty string clears a single slot. The slot→column mapping is read off
  the template's own manifest bindings, so a template that declares different
  slots is validated against what it really has.
- An edit validates the image slots it SETS, not every image the draft already
  carries. Judging the end state there would strand a draft whose earlier
  filename has left the library — no headline fix until the images were sorted
  out. The variant-class tokens are still judged on the end state, because they
  are one field where absent means "keep".

## [6.85.0] — 2026-09-12

### Added
- **`draft_update` — the iteration step an agent was missing.** Until now an
  agent could create a draft and archive it, but not edit one: `mc_update`
  addresses cards by PMMID, and a draft has none. It takes the same field
  vocabulary as `generate_test_creative`, touches only the fields passed (an
  empty string clears one), re-renders by default, and takes the optimistic
  lock. Available to `draft`-scoped tokens.
- The template stays fixed: it decides which sizes and variant-class tokens are
  legal, so switching it is a different operation, and the tool says so.

### Changed
- Draft content validation is now shared between create and update, so an edit
  is judged by the same rules as a creation — and judged on the draft as it will
  END UP, not on the patch in isolation.

## [6.84.0] — 2026-09-12

### Added
- **A third MCP token scope: `draft`.** An agent token was all-or-nothing — it
  either created nothing (`read`) or could rewrite the whole matrix (`full`).
  `draft` reads everything, so the agent can decide, but the only writes it can
  make stay in the draft space: `generate_test_creative`, `brief_attach`,
  `draft_archive` and `asset_upload`. A draft carries no audience and no cell,
  so no feed export can reach it.
- **Promotion stays a human decision.** `draft_promote` is registered only for
  `full` tokens: giving a draft a cell is the step that leaves the draft space,
  and the Promote dialog is where it belongs.
- **Row-level guards where the tool list isn't enough.** `brief_attach` takes any
  message id, and `asset_upload` with `replace_existing` changes what an already
  placed card renders (filename resolution is newest-first). Both refuse a
  draft-scoped token on a placed card, checked on the row rather than by which
  tools are registered — so a tool added later can't quietly slip through.

### Changed
- Settings › MCP: the new scope in the token dialog, an amber badge in the list,
  and prose saying what `draft` may and may not do. Demo users are still limited
  to `read`.

## [6.83.0] — 2026-09-10

### Added
- **A filter pill names one or two picks instead of counting them.** Every
  multi-select filter (Product, Status, Size, Platform, Type) showed the same
  "2" whether the answer was HK+SZK or LAK+BIZT, so reading the filter meant
  opening the menu. One or two selected values now spell themselves out; three
  or more stay a count, with the values in the tooltip. Ordered by the option
  list, not by the order you happened to click.
- **The Styles tab offers the selectors the template actually has.** Chips under
  the Custom CSS box insert `.size-300x250`, `.headline_text_1` and
  `#adContainer` at the cursor, spaced so two clicks compose into one descendant
  selector. Classes lead the list because that is what the stored overrides
  target; the ids sit on the containers around them. Both are read from the
  template's own `index.html`.

### Removed
- **Matrix "Color by" dropped from the roadmap.** The audience header already
  carries a strategy/platform edge strip — width for strategy, colour for
  platform — so the planned dropdown, palette and legend would have replaced a
  working, meaningful encoding with a re-derived one.
- **Grouped size filter dropped.** The Size pill's quick-select presets
  (default / social / iab / none) already do the job, and grouping would have
  meant surgery on a component five screens share.

## [6.82.1] — 2026-09-10

### Fixed
- **The intake fan-out now reaches the screen, not just the database.** Writing
  the brief to every variant of the number changes rows the PATCH response does
  not carry, and the client only patched the row that came back — so the other
  variants kept showing their pre-fan-out values until a reload. Worse, their
  cached `version` also stayed behind, and the next edit on one of them sent a
  stale `If-Match`: that is where the "reload" conflict on your own work came
  from. The drafts list is refetched when a save touched an intake field.

## [6.82.0] — 2026-09-10

### Changed
- **A draft's intake belongs to the MC, not to the variant.** The brief deck and
  slide, the note, the planned topic, the product and the production target are
  now written to every variant of the number whenever any one of them is edited.
  Variants are alternative creatives for ONE brief — "a and b are DCO but c is
  Agentic" was a state the model allowed and nothing could mean. Only the
  creative itself (template, content, styles) stays per-variant.
  Divergence that predates this converges on the first edit: the fan-out writes
  the whole intake, not just the field that changed.
  The columns stay on each row rather than moving to a per-MC table, because
  they are not draft-only: a placed card carries its own brief, the matrix
  editor edits it per card, and MCP's `list_briefs` groups by it — normalising
  onto the number would take that away from the surface that needs it.

## [6.81.1] — 2026-09-10

### Fixed
- **Typing in the planned topic's tag 4 no longer moves the text into tag 1.**
  The composer dropped empty parts when it joined, so `tag4 = "t"` became
  `MARKET_t`, which read back as `tag1 = "t"` — the character typed into the
  last field reappeared in the first one and took the caret with it. The join
  now preserves position (empty slots stay as empty segments, exactly what the
  stored key pattern produces), and the four fields hold their own state instead
  of being re-parsed out of the composed string on every keystroke.

## [6.81.0] — 2026-09-10

### Fixed
- **A saved edit no longer un-saves itself when you step to another draft.**
  The editor patches the row it just wrote back into the list cache so the grid
  reflects it immediately — but it only patched `["messages"]`, and the drafts
  page keeps its rows under `["drafts"]`. That copy stayed at the pre-save
  values, and since the editor re-seeds its working state from the cached row
  every time the open row changes, switching variant (or using the ‹ › stepper)
  and coming back loaded the OLD values over the ones just written. It looked
  like "saved" was lying; only a reload showed the truth. Any field on a draft
  was affected, not just the target.
  The matrix editor was never affected: its grid key is
  `["messages", { showArchived }]`, which the existing prefix-matched patch
  already covers.

### Changed
- The planned topic's four parts sit on one row, in key order — they compose a
  key, and stacked they read as four unrelated questions.

## [6.80.0] — 2026-09-10

### Changed
- **"Target" is now "Production target", and the planned topic sits under it** —
  because the target is what decides the shape the topic takes.
- **The planned topic offers the dimension's own vocabulary on the DCO side.**
  Topics are tagged (product + tag1..tag4, joined into the key), so tags 1–3 are
  dropdowns of the values already in use — `NA` first, since "does not apply" is
  the most frequently correct answer on tags 2 and 3 — and tag 4 is free text,
  because it names this campaign and nothing else. The composed key is shown
  under the controls, so the field proposes a key instead of asking the user to
  assemble one in their head. An Agentic draft keeps a single free field: those
  topics are strings synthesized from delivered filenames, with no row in the
  topics table to take a vocabulary from.

## [6.79.0] — 2026-09-10

### Fixed
- **One tile per MC variant in the dashboard creative strip.** A delivery
  arrives in every size, and the strip took BOTH of the two it accepts — so
  MC404a and MC404b, each delivered as a 300×250 and a 1080×1080, filled four of
  the seven slots and read as duplicates. The uploaded side now collapses to one
  tile per (mc_number, mc_variant), the 300×250 winning because that is the
  shape the rest of the strip is. This also settles a contradiction: the MC side
  has always collapsed to one tile per (number, variant), for exactly the reason
  the uploaded side did not.
  Creatives that name no MC are not grouped — there is nothing to group them by,
  and two unnumbered files are two deliveries.

## [6.78.0] — 2026-09-10

### Changed
- **The scrub reads out on the MC label, not over the artwork.** The strip of
  letters along the bottom of the preview is gone; instead the card's MC gains
  the letter it is currently showing — `MC404a` → `MC404b` as the mouse moves
  across. Same answer to "which one am I looking at", given where the eye
  already is, and the picture is left alone. A single-variant card has nothing
  to switch and stays `MC404`.

## [6.77.0] — 2026-09-10

### Fixed
- **A new draft variant takes the next DRAFT letter, not the next letter free
  across the whole matrix.** Uploading `ERSTE_MARKET_MC404_b_….png` mints a live
  Agentic MC404b, and the old rule read that as "b is taken" — so duplicating
  MC404a jumped straight to `c` and left a hole exactly where the delivered
  files were. Those files are not something else: they are what variant b is
  FOR, and they find it by (number, variant). A draft sits in no cell and cannot
  collide with a placed row anyway; the collision that matters happens at
  promote, where the target cell is finally known and the letter already bumps.

### Added
- **Letters the MC carries elsewhere show in the editor header, greyed.** If
  files were delivered under MC404b but no draft variant b was ever written, the
  switcher shows a dashed `b` beside the real ones — there is nothing to edit on
  it, and saying so beats a header that quietly pretends the letter is free.
- **Delete the open variant from the header**, beside `+`. Two clicks, and the
  label names the letter going — in a row of single characters, a bare "Delete"
  would not say which one it meant. The wall's Delete still discards the whole
  MC; this is for a variant just created by mistake.

## [6.76.0] — 2026-09-10

### Changed
- **A draft holds an MC NUMBER, not a number and a letter.** How many creatives
  a brief will end up with is not knowable when the work is taken on, so the
  wall stopped asking: one card per MC, and its variants are read as a group.
  The rows are unchanged — still one per variant, which is what lets each become
  a card of its own after promote — so there is no migration.
- **The card cover scrubs.** It opens on `a`, and running the mouse across the
  media walks the variants: as many hover zones as there are letters, with the
  letters themselves along the bottom edge, because "which one am I looking at"
  is the only question a scrub raises and a row of dots cannot answer it.
- **`matched 18 (a,b)` beside the MC**, replacing the count badge in the
  corner. The number belongs to the MC, and which variants the files landed on
  is the half a corner badge could never say.
- **Variants are switched from the editor header**, beside the card stepper —
  not from a second tab bar. The tabs are shared with the matrix editor, and
  folding variants into them would have meant rebuilding that tab handling for
  one surface. `+` beside the switcher adds one, duplicated or empty.
- **Promote is one decision about the whole MC**, asked from the card's actions
  menu: which variants go, into which cell, in what state, and what happens to
  the ones that stay. `Promote and archive N` shelves the leftovers; plain
  `Promote` leaves them on the wall. The draft's Promote tab is gone.
- **The planned topic is a field on the Brief tab**, above Target. It was
  readable only as a hint under the old Promote tab's picker, and it belongs on
  the intake anyway — it is part of what the work is, written when it is
  briefed. Promotion still never mints a topic from it.

### Added
- `POST /api/drafts/promote` — promote some or all variants of one MC in a
  single call, with an optional archive of the leftovers. A browser-side loop
  would have made one decision arrive as N requests with N chances to
  half-apply.

### Fixed
- **A promoted variant keeps its own letter when the target cell has room for
  it.** Taking "the next free letter" the moment the NUMBER was present renamed
  variants that were in nobody's way: promoting MC404a and MC404c into one cell
  turned the c into a b, silently. A partial promote does that every time.

## [6.75.0] — 2026-09-10

### Changed
- **Every action on a draft now lives in one place: the card's menu.** The
  variant pair moved off the Brief tab and Archive/Delete off the Promote tab,
  so the Promote tab answers the one question it is for — where does this go —
  and the wall-level decisions are reachable without opening the card at all.
- **The card menu is a horizontal ellipsis in the bottom-right corner, and it
  drops UP.** The button sits on the bottom edge of a card in a masonry wall, so
  a downward menu would open past the card and, on the last row, past the scroll
  container.
- **The card's first line is product + MC; the name has the second line to
  itself.** Still exactly two lines, neither wrapping — the name truncates with
  the full text on hover — and the meta keeps a right inset so the menu button
  never sits on top of it.
- **The Brief tab puts Draft name and Product on one row** (the name takes the
  width, the product is the short fixed thing beside it) and drops the grey
  explanation under its inputs. The slide field's placeholder already shows the
  URL shape it wants, and a bad paste is answered by the error line, not by a
  paragraph nobody reads twice.

## [6.74.0] — 2026-09-10

### Added
- **An actions menu on the draft card**: Duplicate as variant, New empty
  variant, Archive, Delete. These are wall-level decisions — "another version
  of this one", "this was a mistake" — and reaching them used to mean opening
  the draft, finding the Promote tab and reading past the promote controls.
  Delete confirms in place, two clicks, and says what happens to the NUMBER,
  which is the only difference between it and Archive: with a sibling draft on
  the number it reads `MC404 stays reserved.` instead of `free the number?`.

### Changed
- **The draft card's meta is two lines: the MC, then product and name under
  it.** The single-line rule it replaces was there to stop WRAPPING — a row
  that grew to two lines on some cards and not others pulled the wall out of
  alignment. A block that is always exactly two lines does not reintroduce
  that: neither line wraps, and the name still truncates with the full text on
  hover.
- The matched-creatives badge moved to the card's top-left corner, since the
  actions menu now owns the top-right.
- The card is a `div` wrapping a button rather than one big button — an actions
  menu inside a button is invalid markup, and the browser closes the outer
  button early, breaking the card's own click on part of itself.

## [6.73.0] — 2026-09-10

### Added
- **A draft can have variants: MC404a and MC404b side by side.** `createDraft`
  would only ever hand out `max + 1`, so a second creative under one number had
  to be arranged by hand in SQL. The Brief tab now offers two actions, because
  the two cases are different work: *Duplicate as variant* carries the copy and
  images across, *New empty variant* keeps only the frame — deck link, product,
  target, template — so the wall shows it as a card still to be written. The
  letter is taken from the whole live set, not just the drafts: if a Creative
  Library upload already minted an Agentic MC404b, the new draft gets `c`.
- **A draft says what the Creative Library already holds for it.** The Promote
  tab lists the delivered files that carry its MC number, with a counter and
  thumbnails, and the wall puts the matched 300×250 on the card instead of the
  local render. Nothing new had to be built for the files to *arrive* — the
  filename has always carried the MC number and a correctly named upload
  already mints the Agentic cell. What was missing was the draft knowing.
- **`draft_target` on `messages` (migration 0018):** `dco` | `agentic` | `both`,
  draft-only like `draft_product`, with a database check on the three values.
  It decides which preview the card and the editor show, and it is read long
  before any file exists — so it is a stored decision, not something inferred
  from "are there creatives yet".
- **Delivery and Matrix coverage show the month that has no report yet.** The
  tiles ended on the newest *import*, so a September dashboard presented August
  as if it were the current month. The series now runs to the day scope's month
  and draws the gap as a dashed, empty column — not a short bar, which would
  read as "almost no delivery" — and names it: `no Sep data yet`. The headline
  figure stays on the last month that was actually measured.

### Changed
- **The draft's Target moved from the Promote tab to the Brief tab.** Promote
  answers WHERE; the target says what the work IS for, and the preview needs
  that answer before anyone reaches Promote. Promote now reads the stored value
  and shows it, so the move leaves a trace rather than a missing control.
- **The dashboard refreshes when its tab is looked at again.** A tab left open
  overnight kept asking for yesterday's window, because the day anchor lives in
  the URL — today's work was genuinely outside it. On `visibilitychange` the
  anchor rolls forward to today if it went stale, otherwise the server
  components re-render in place. No reload, no lost client state, no polling.
- **The Delete confirm on a draft no longer promises a number back when there
  is a sibling.** With two drafts on MC404, deleting one leaves the number held
  by the other; the button now says `MC404 stays reserved.`

### Fixed
- **`promoteDraft` refuses a number that already lives in another topic on the
  same axis**, the rule `createMessage` has always enforced. It was unreachable
  while a number could only ever have one draft, and draft variants are exactly
  what makes it reachable — without it, promoting MC404a and MC404b into
  different topics minted a cross-topic number in silence. The check is
  axis-scoped on purpose: a Creative Library upload mints an Agentic twin in
  its own filename-derived topic, and an unscoped check would have let that row
  refuse the perfectly legal DCO promote of the same draft.
- **`promoteDraft` refuses a twin of an archived row in the target cell**, for
  the same reason `createMessage` does: restoring the archived one would
  resurrect a duplicate PMMID.

## [6.72.0] — 2026-09-07

### Changed
- **A draft card's meta is one line: MC · product · name.** The product tag
  moved up next to the MC label — the two short fixed things first, so the eye
  scans a column of them — and the name takes what is left and truncates, with
  the full text on hover. It used to wrap, and a card that grew a second meta
  row pushed its neighbours out of alignment.
- **"No content yet" is back, now attached to the fact it always meant.** A
  draft with a template but no copy rendered as the empty template — a blue
  rectangle that reads as a finished card whose words failed to load. The tile
  renders only once some content field is filled; until then it says so, in a
  300x250-shaped box that holds the card's place in the wall. (The sentence
  used to fire on the absence of a PREVIEW, which is why it appeared on drafts
  that were full of copy — fixed in 6.70.0.)

## [6.71.0] — 2026-09-06

### Changed
- **MCP `draft_delete` is now `draft_archive`.** It never deleted anything: it
  archives the row and the MC number stays retired, exactly as for any archived
  card. The name promised the opposite, and a tool an agent reaches for to
  "discard" a mistake should say what it actually does. Nothing over MCP
  hard-deletes a row — the drafts editor's Delete button does, and gives the
  number back, but that stays a person's call. Agents calling `draft_delete`
  must be updated; the arguments and the response are unchanged.

## [6.70.0] — 2026-09-06

### Removed
- **The `briefs` table.** A brief's identity is the Google Drive FILE ID, and
  `slides-link.ts` already normalises every spelling of a link to it — so the
  row was a surrogate key for a value that had one. "These six cards came from
  one deck" is now `GROUP BY messages.brief_slides_file_id`, not a join. What
  the table did add: an orphan row every time a link was cleared, 300 lines of
  entity and route code, and a `["briefs"]` fetch in the editor whose only job
  was to turn an id back into the string it was parsed from. Its one possible
  payload — a human label for the deck — was never written by anything.
  Migration `0016` + `0017` (backfill, then drop). `/api/briefs` is gone; MCP
  keeps `list_briefs` (now grouped from the cards) and `brief_attach` (now a
  field write, so `draft_id` is required).

### Added
- **Delete a draft, and get its number back.** `DELETE /api/drafts/[id]` hard-
  deletes a DRAFT row; the Promote tab offers it beside Archive, behind a
  second click that names the number. Archive is right for work that happened —
  it keeps the number retired. A draft created by mistake never happened, and
  archiving one burns an MC number to record that nothing did.

### Fixed
- **A draft card no longer claims to be empty when it isn't.** The tile showed
  a PNG shot by the MCP draft pipeline and, when there was none, said "No
  content yet — this draft has only its number" — which every hand-written
  draft said, headline, copy and all, because it described the absence of a
  PREVIEW. Tiles now render live through the same component the matrix grid
  uses, so a card with a template always shows itself and nothing can go stale.
  A template-less card gets a 300x250-shaped placeholder so the wall stays in
  line.

## [6.69.1] — 2026-09-06

### Fixed
- **/drafts crashed when you arrived from another page.** Its `["audiences"]`,
  `["topics"]` and `["channels"]` queries cached the bare array while the
  matrix, creative library, monitoring and the dimension editors all cache the
  API envelope — so whichever page mounted first decided what the other one
  read. Coming from the matrix handed the drafts view an object to spread
  ("(intermediate value) is not iterable", the page replaced by its error
  boundary); going the other way handed the matrix an array whose `.audiences`
  is undefined, which renders an empty grid and says nothing.

### Added
- `tests/unit/query-key-shape.test.ts` — fails the build when one React Query
  key is stored under two shapes. TypeScript cannot see this (each `useQuery`
  declares its own generic, the key is just a string) and a reload hides it, so
  the rule is now checked instead of remembered. Fifth occurrence of this bug.

## [6.69.0] — 2026-09-06

### Changed
- **The draft editor reads left to right as the work runs.** Brief is the first
  tab and Promote the last, and a draft now opens on Brief. The reserved-number
  line and the Product picker moved off Promote onto Brief, which leaves each
  tab one question: Brief is what the card IS, Promote is where it goes. The
  matrix card's tab order is untouched — it opens on Naming and keeps Brief at
  the back.
- **A draft's name is editable.** It sits on the Brief tab, next to the product.
  A draft has no Naming tab, so the label every drafts card shows was the one
  field nothing could change.
- **The drafts page filters instead of grouping.** One flat wall of cards with
  the product as a tag on each, plus the matrix's own toolbar: the same
  free-text query language (`mc:`, `t:`, OR, quotes) and a Product pill with
  per-product counts, including "(no product)" for the drafts still missing one.
  Product grouping (6.67.0) is gone with it.

### Removed
- The topic chip on a draft card. It showed the draft's working title, which
  promoting never uses — a leftover reading as a fact. It survives as the hint
  under the Promote tab's Topic picker, where it is true.

## [6.68.0] — 2026-09-06

### Fixed
- **A correctly-named creative now reaches the Agentic matrix.** Uploading to
  the Creative Library wrote a `creatives` row and nothing else, so every MC
  named by a filename after the last batch import stayed invisible in the
  matrix — the Agentic grid draws `messages`. The upload now creates the cell
  the filename names, on the channel its declared size implies, in the topic
  that number already occupies. 14 delivered cells across MC324b/c, 333a, 334a,
  335a, 337a and 338a were backfilled.
- **Promote stopped calling a creative "already matrixed" for being named.**
  The guard read `mc_number` + `mc_variant`, which the Creative Library fills
  from the filename at upload — so it refused the very files that had no matrix
  card. It now asks the matrix. A creative that names its own MC is promoted at
  that number instead of being allocated a new one.

### Added
- `scripts/backfill-orphan-mcs.ts` — dry-runs inside a rolled-back transaction,
  writes with `--commit`.

## [6.67.1] — 2026-09-06

### Changed
- **The Brief tab is one field: paste the slide link.** The deck picker, the
  "attach a deck by link" box and its Attach button are gone. A Slides link
  already carries both facts — the deck and the page — so the deck is resolved
  behind the paste instead of being asked about. The picker's only job had been
  choosing which group a draft landed in, and grouping moved to product in
  6.67.0; it outlived its reason and, with the label field also gone, had been
  offering unreadable "Brief 2" options for a choice with no consequence.
  Briefs are still stored as rows keyed on the Drive file id, so "these cards
  came from one deck" stays a fact rather than a string match, and MCP's
  `list_briefs` keeps answering what came of each deck.

## [6.67.0] — 2026-09-06

### Changed
- **Drafts are grouped by product, not by brief.** Product is how the rest of
  the app partitions work — the matrix filter, the creative library, the
  dashboard — and the brief was answering a different question. Drafts with no
  product yet gather in a "No product set yet" group at the end. The brief is
  still attached to each card and lives on its Brief tab; it just no longer
  decides the page's shape.

### Added
- **A draft carries its own product** (`messages.draft_product`, set on the
  Promote tab). A placed card's product is derived from its cell —
  `audiences.product` on the DCO axis, the topic key prefix on the Agentic one
  — but a draft has neither, so for that one state it has to be stored.
  Promotion hands the question back to the cell and the stored value stops
  being read. The column is named `draft_product` rather than `product`
  precisely so it cannot be mistaken for a second source of truth about a
  placed card's product.

## [6.66.0] — 2026-09-06

### Added
- **The drafts page opens the matrix editor.** A draft was already the same
  `messages` row as a card, but it had its own cramped dialog while cards got
  the full editor. Now there is one editor with two tab sets: a draft shows
  `Promote | Template | Content | Styles | Brief`, a placed card shows
  `Naming | Template | Content | Styles | Trafficking | Brief`. Which one you
  get is decided by `audience === null` — the schema's own discriminator, tied
  to `status='DRAFT'` by a check constraint, and the one TypeScript can narrow
  on, so the compiler proves the Naming and Trafficking tabs never receive a
  draft. Preview pane, autosave, conflict handling, revision history and
  prev/next stepping all come along for free.
- **Brief tab, on drafts and on cards.** Attach the Slides deck the work came
  in on and preview the exact slide it was briefed on — not the deck's cover.
  Pasting a slide deep link sets both the deck and the slide in one go. The
  deck stays one brief however it was linked (identity is the Drive file id),
  while the slide anchor is per card in the new `messages.brief_slide_id`,
  because several cards are briefed on different pages of one deck.
- **Promote a draft to DCO, Agentic, or both.** "Both" is promote **plus copy**,
  not two promotes: a draft is one row and can become only one card, so the
  second axis is a clone that keeps the number, the topic and the content —
  one card in two worlds rather than two that happen to share a number.

### Changed
- **nonDCO is now called Agentic** throughout the UI, the identifiers and the
  MCP tool descriptions. The stored axis token stays `"nondco"`: it is
  persisted in `mm6_matrix_state_v1` and an unrecognised value falls back to
  DCO, so renaming it would have silently reset every saved matrix view.
- **The Creative Library's Type filter moved ahead of the filter box and now
  filters DCO vs Agentic** instead of file type. It exposes the `kind` split
  the library already had (`matrix` = template render, `uploaded` = delivered
  file). It uses a new storage key — reusing the old one would have matched a
  saved `{"image"}` against the new options and opened the library empty.
- **Attaching a brief happens in the draft, not from the toolbar.** The
  separate "Attach a brief" button and dialog are gone, and so is the label
  field: paste the link on the Brief tab and you are done.
- **An Agentic MC now has two documented births**, not one: a correctly-named
  Creative Library upload, or promoting a draft onto a channel. The invariant
  comment, the Channels settings copy and the grid's info box all say so.

## [6.65.0] — 2026-09-06

### Fixed
- **Every status dot in the app was transparent except ACTIVE.** The
  `.status-dot--*` and `.status-badge--*` rules lived in `@layer components`,
  but no consumer writes those class names out — they are all built at runtime
  as `status-dot--${statusSlug(s)}`. Tailwind's scanner therefore never saw them
  as candidates and purged the rules. `ACTIVE` survived by pure accident:
  `ClientsTab.tsx` happens to write `status-dot--active` literally. So the
  status filter's option dots, the matrix chips, the feed row stripe and the
  sankey tooltip all rendered their colour as `rgba(0,0,0,0)` for five of the
  six statuses. The rules are now unlayered — the file's existing remedy for
  exactly this, already used by the platform-edge block — so they cannot go
  missing again as literals come and go elsewhere.

### Added
- **The sankey's MC column is coloured by status.** On a leaf the useful
  question is what state the card is in, so status wins there; the other columns
  keep the platform/depth encoding the tree uses, so the two views still read
  alike. A card put out across several audiences can hold more than one status,
  and picking a "dominant" one would paint a 13/11 split solid green — so a
  mixed card gets a proportional gradient with hard stops and shows the split it
  actually has, with the counts named in the tooltip. Colours come from the
  `--status-*` variables, so Settings → Design carries through.

## [6.64.1] — 2026-09-06

### Fixed
- **The sankey called placements "messages".** A row of `messages` is a
  placement, not a message: one card put out in 24 audiences is 24 rows. So a
  topic holding three cards across 24 audiences read as "72 messages" — 72
  different things, when there are three. The tooltip now names both: a non-leaf
  says `3 MCs · 72 placements · 24 audiences`, and a leaf — where the node *is*
  one card — says `24 placements · 24 audiences · 1 topic` instead. The MC-mode
  weight is still the row count (a card node must weigh what its ribbon carries,
  or the flow stops adding up), but the pill's hover title and the `Weight by`
  hint now say `placements` outright.

## [6.64.0] — 2026-09-06

### Added
- **Weight the sankey by delivery, not just by structure.** A `Weight by`
  switch in the right toolbar — `MC` / `Impr.` / `Cost` — drives the ribbon
  widths and the node numbers, with a report-period selector beside it
  (`monitoring` is monthly, so a period is the finest slice that exists). New
  `GET /api/monitoring/message-metrics`, aggregating impressions, cost and
  conversions per message for one period.
  - **Every delivery mode states its own coverage**, because only monitoring
    rows the importer could tie to a matrix message can be drawn on the matrix's
    structure. On the live August report that is 13% of the cost — a weighted
    diagram that stayed quiet about the other 87% would read as "this is where
    the money went" while showing an eighth of it. Under 70% the line turns
    amber.
  - Unlike the dashboard's query this one keeps `impressions = 0` rows. There
    they are the 1x1 click trackers that wreck CTR; here dropping them would
    delete 62% of the spend.
  - A selection where nothing delivered gets an explicit empty state rather than
    a laid-out graph of zeroes.
- **Conversions on the node tooltip**, shown even when zero — a blank would read
  as "no data" when it means "nothing converted", and those are different
  answers. (Today the report attributes 9 of August's 120 conversions to a
  message; the number is there so that gap is visible rather than assumed.)

### Changed
- **The feed preview takes over the matrix canvas instead of opening a dialog.**
  A table inside a dialog cannot open a row's MC without stacking a second
  dialog on it, so rows were dead. On the canvas a row click opens the editor
  like anywhere else. The toggle is now a check button in the export panel,
  matching the preview pane's `Skip animation` control, and switching view
  clears the preview.

## [6.63.0] — 2026-09-05

### Fixed
- **The sankey drew paths where it should have drawn entities.** A tree node is
  a path — `buildTree` keys nodes on the whole chain of ancestors, because in a
  tree every node has exactly one parent. A sankey node is a thing: one topic is
  one node, with ribbons arriving from every audience that uses it. Reusing the
  tree's node identity duplicated every topic and every card once per audience,
  which is the opposite of what the diagram is for — and it is also what made it
  unreadable. On the live Erste filter the two identities differ by an order of
  magnitude:

  | level | as paths | as entities |
  |---|---:|---:|
  | topic | 446 | **27** |
  | MC | 681 | **54** |

  The sankey now walks the structure levels itself and merges on the entity,
  sharing the row assembly and per-level grouping with the tree so the two views
  still cannot disagree about what the structure is. A card carried by several
  audiences is one leaf weighing several messages.
- **Folding is a safety valve again, not a routine crop.** With entity nodes the
  columns are small, so the cap went back to per column — and in a DAG that is
  finally honest: an `Other` inherits its members' own links, so a folded
  audience's flow still arrives at the real topics it feeds. Nothing is left
  leading nowhere and no grey chain has to be strung to the right edge. The cap
  is 120, expandable per column by clicking the `Other`, and `Other (1)` is
  still never rendered.

## [6.62.0] — 2026-09-05

### Fixed
- **A node you can see is now a node you can follow.** The sankey capped each
  *column* at its top 20, which broke the diagram's basic promise: a visible
  audience's every topic could lose the column-wide ranking to other audiences'
  topics and vanish into one shared `Other`, so hovering a node plainly on
  screen led into grey nothing. At the leaf level it was worse — every MC has a
  count of 1, so the tie broke alphabetically and `MC332` fell out simply for
  sorting after `MC330` and `MC331`.
  - The cap is **per parent** now. A visible node always shows its own largest
    children, and only its own overflow folds into its own `Other`. An audience
    with four topics shows four topics and no `Other` at all.
  - Folding a single leftover is skipped — `Other (1)` costs a row and says
    nothing.
  - The root column is never folded: it is the entry point, and there is no
    parent above it whose pill could serve as the handle.

  - The cap is **8 per parent**, deliberately small: per-parent folding
    multiplies down the levels, and the live Erste filter alone holds 90
    audiences over 446 distinct audience/topic pairs. The initial fit also stops
    zooming out at 0.35 — below that the pills are unreadable, so a tall diagram
    opens legible and pans rather than being crushed to fit.

### Added
- **Drill into a fold.** A parent whose children overflow carries the tree's
  chevron; clicking it — or clicking its `Other`, which is a shortcut for the
  same toggle — shows all of them, and clicking again collapses back. What you
  opened is remembered in `mm6_sankey_expanded_v1`, so a branch you drilled into
  is still open when you come back.

## [6.61.1] — 2026-09-05

### Removed
- **The feed-rows block is out of the export dialog.** Putting the table there
  cramped the export's own setup, and the dialog is not the place to browse
  rows — it is the place to decide what goes out. The preview lives outside it,
  on the toolbar panel's `Preview feed rows` checkbox, and only there.

## [6.61.0] — 2026-09-05

### Added
- **Preview feed rows, from the toolbar panel.** The feed table was reachable
  only from inside the export dialog, next to the diff — which answers "what is
  this export sending", not "what does the feed hold right now". A checkbox
  above the Export button now opens the same table for the current selection as
  its own preview, with nothing exported from there. Both places keep their
  copy: one is the pre-flight look, the other the in-flight one.

## [6.60.2] — 2026-09-05

### Fixed
- **The sankey tooltip could open in the wrong corner.** It was placed from the
  last sampled mousemove, but `mouseover` fires before the `mousemove` at the
  same position — so the position was always one move stale, and on the first
  hover after mount there was nothing sampled at all and the tooltip landed at
  the canvas origin. The hover now carries its own coordinates, clamped so the
  box stays on the canvas near an edge.

## [6.60.1] — 2026-09-05

### Fixed
- **Sankey labels sat on top of each other in dense columns.** A node's height
  is proportional to its value, so in a column where one `Other` node holds 90%
  of the flow the remaining twenty are sub-pixel slivers — the gap between
  stacked nodes is the only separation the layout guarantees, and at 10px it did
  not clear an 18px label pill. The gap is now 22px, and the canvas grows with
  the tallest column to make room for it.

## [6.60.0] — 2026-09-05

### Added
- **Sankey view.** The matrix's third view draws the same hierarchy the tree
  draws — the same `treeStructure` string from Settings → Structure, parsed by
  the same `parseTreeStructure` and built by the same `buildTree` — as ribbons
  whose width is the message count. It is one structure with two renderings, not
  a second data model, so the two views can never disagree about what the
  structure is.
  - Layout comes from `d3-sankey` (3 kB, layout only); the drawing is ours, on
    the xyflow canvas the tree already uses. That means pan, zoom and the right
    toolbar's Navigator (minimap + zoom controls) work on the sankey the same
    way they work on the tree, with no second set of controls to learn.
  - **Every column folds to its 20 largest groups.** A leaf column of thousands
    of one-message ribbons is not a diagram. What does not make the cut folds
    into a neutral grey `Other (N)` node, and that node forwards its flow to the
    next column's Other — so the folded mass stays visible all the way to the
    right edge instead of vanishing mid-diagram. Every message is still counted
    exactly once in every column.
  - Hovering a node or a ribbon lights the **whole route** it sits on, ancestors
    and descendants, and dims everything else; the tooltip gives the count and
    its status breakdown. Node bars carry the tree's level and buying-platform
    colours, so a group keeps its colour when you switch views. A leaf opens its
    MC.

### Changed
- **The Feed view is retired; the feed table moved into the feed export.** The
  table was never a view of the matrix — a few thousand rows of feed columns
  answers exactly one question, "what is about to go out", and that question
  belongs to the export. It now sits in the feed-export dialog behind a **Feed
  rows** checkbox, and only renders when asked. A persisted `view: "feed"` falls
  back to the grid.
- **One Export box in the right toolbar, with a Matrix / Feed switch.** Both
  exports are reachable from the grid now, each bringing its own setup: the
  matrix branch its filter chips and XLSX download, the feed branch its gate
  (one product, ACTIVE/INACTIVE only), its live-version summary and its export
  dialog. The switch remembers which branch you used.

## [6.59.1] — 2026-09-05

### Fixed
- **`grep` reported nothing for `feed-export.ts`, silently.** The feed-diff row
  key joins advert_id and reporting_label with a NUL character — a good
  separator, because it cannot occur in feed data — but it was written as a raw
  byte rather than the `\u0000` escape. That made the whole file read as binary
  to text tools, and `grep` answers a binary file with zero matches and no
  error. It is now the escape: the string produced is identical, and the file is
  searchable again. Found while auditing that same file, where the search said
  the code was not there.

## [6.59.0] — 2026-09-05

### Added
- **DRAFT: work can now be taken on before it has a place in the matrix.** A
  draft is not a separate table — it is a `messages` row with `status='DRAFT'`
  and no audience, which is what keeps it out of the grid. Being a real message
  row is the point: number allocation, variants, versioning and previews all
  work on it unchanged, so **a draft's MC number is reserved from the moment the
  work arrives** — the number stops moving between "we agreed to do this" and
  "it is in the matrix".
  - Three DB check constraints hold the model up, rather than convention:
    `DRAFT ⟺ no audience` (both directions), a placed row always has a topic,
    and a draft never has a PMMID (so the by-PMMID lookup that copy and move
    resolve their sources through cannot pick one up).
  - New `briefs` table: the Google Slides deck a draft came in on. Several
    drafts can share one brief. It stores the Drive **file ID**, not the URL, so
    the same deck pasted three ways is one brief.
  - A draft may carry a suggested topic NAME that is not a real topic key yet;
    promotion is what forces it to resolve. Promotion will not mint a topic —
    that is how the topics dimension avoids filling up with near-duplicates.
  - **Promotion updates the row rather than replacing it**, so the number, the
    brief link and the edit history survive it. The audience, the topic and the
    status land in one write, because the schema ties them together.
  - A draft's number is allocated above **both** axes and is held against both,
    so nothing can take it while the work is in progress. Trying to claim it
    says so: "MC number 701 is reserved by a draft".
  - The image-AND-feed-row case: the draft becomes one card, and the second axis
    is a copy of it under the same number.
- **The `/drafts` page is now the intake surface**, grouped by the brief each
  piece of work came in on. Each group header carries `N open · M promoted` —
  the useful half of a close check, with nothing to keep in sync, because both
  numbers are counted from the work itself.
  - **Attach a brief by pasting its link.** The Drive file id is what gets
    stored, so the editor link and the Drive link of one deck are one brief
    rather than two. Pasting a folder link says so instead of storing it.
  - A brief is a pointer, not an owner: archiving or deleting one leaves the
    drafts alone.
  - Draft previews are ordinary message previews now, which means they inherit
    the existing staleness rule — an out-of-date preview is marked as stale
    rather than shown as if it were current.
  - New side toolbar on the page for starting a draft and attaching a brief.
- **Agents work the same surface.** The MCP draft tools keep their names, so
  nothing an agent already calls breaks, but they now drive the same drafts the
  page shows. `generate_test_creative` returns the **claimed MC label** along
  with the draft id — the agent knows which number it just took — and accepts
  `brief_link` and `working_topic` so intake is structured in one call.
  - New `brief_attach` (link → brief, optionally linking a draft in the same
    call) and `list_briefs` (with the open/promoted counts).
  - `draft_status` progress is now **derived** rather than stored: a size counts
    as done when its preview was shot at the draft's current version. Editing a
    draft therefore drops the percentage back, which is the same staleness rule
    the matrix uses — and there is no render-status column or job table left to
    get stuck.
  - `draft_delete` archives rather than hard-deletes, so a discarded draft's
    number stays retired instead of quietly returning to circulation.

- **The MC lifecycle is six statuses instead of twelve**, and lives in one place
  (`src/lib/mc-status.ts`) instead of six:
  `DRAFT → PREVIEW → APPROVED → ACTIVE → INACTIVE`, plus `DEAD`.
  - **A new card is born in PREVIEW.** By the time an MC is placed it has its
    template and its content, so the earlier statuses described a moment that
    had already passed — every new card was being flipped to PREVIEW by hand.
  - Archiving is the `archived_at` column, not a status. It already was: the
    ARCHIVED status held no rows while nine rows were archived.
  - `INCOMING`, `NAMING`, `CONTENT`, `MEMORY`, `ARCHIVED`, `ERROR` and the
    never-quite-legal `PLANNED` are gone.

### Removed
- **The `draft_messages` and `draft_previews` tables**, the `entities/drafts.ts`
  shadow of the message machinery, and the `/api/draft-previews/<id>` route. A
  draft is a message now, so all three were duplicates of something that already
  worked. Both tables were empty on every client; nothing was migrated.
- **Six hand-kept copies of the status list.** The matrix filter, the editor
  dropdown, the Design tab, the template editor, the branding CSS vars and the
  DB defaults each spelled the statuses out, and they had drifted: `PLANNED`
  existed in the filter and nowhere else, so the eight cards carrying it matched
  no filter option and quietly dropped out of every status-scoped view. All six
  now derive from one list, as do the CSS variables and the dot/badge classes.

### Changed
- **Every matrix-facing read now says so explicitly.** Making `audience`
  nullable turned "which code assumes a message has a cell?" into a question the
  compiler answers: 49 call sites across 11 files. The feed export, XLSX export,
  dashboards, MC-count badges, the rekey walker, the monitoring importer and
  `/api/messages` now scope to placed rows in SQL. Two of those were latent bugs
  rather than type noise — see below.

### Fixed
- **A rekey could have swept a draft along.** A draft's topic is free text and
  may happen to spell a real topic key; the rekey walker matched on that string
  and would have tried to regenerate an identity the draft does not have. It now
  scopes by audience, which cuts off the topic-side collision. The same trap was
  live in the per-topic MC counter, where a draft would have inflated a real
  topic's count.
- **Report rows could have matched a draft.** Monitoring's family-level fallback
  keys on (number, variant) — exactly what a draft carries — so an imported
  report row could have resolved onto work that never ran anywhere. The importer
  now reads placed rows only.
- **`mc:` in the matrix filter now means the number you typed.** It matched as a
  raw substring, so `mc:21` also pulled in MC321, MC210 and MC121 — and the
  result looked correct, because those cards are real. The number is now
  anchored: digits may not continue on either side. `mc:21` still matches every
  variant of MC21, `mc:21a` matches only that variant, and a non-label value
  (the matrix packs the PMMID into the same field) keeps the old substring
  behaviour. Same fix applies to the Creative Library, which builds the same
  `mc<number><variant>` label.


## [6.58.0] — 2026-09-04

### Added
- **The dashboard remembers the view you left it in** — the date scope, the
  product filter and the creative-strip ordering. Opening `/` with no
  parameters restores it; any explicit parameter, including a link someone
  shared, still wins.
  - It remembers the **chosen pill, not a frozen date**: "Yesterday" comes back
    as yesterday-relative-to-now, and a day reached with the arrows comes back
    as plain today. Restoring the dashboard onto a stale, empty day would read
    as an outage rather than as a preference.
  - Stored in a cookie rather than localStorage because the reader is the server
    component itself — the alternative is a flash of the default dashboard
    followed by a client-side rewrite.

## [6.57.0] — 2026-09-04

### Added
- **The share page has a phone layout.** The header stacks: a larger logo and
  client name, then the share title on its own line at its own size (the
  "/ Shared Creatives /" crumbs are chrome a small screen can do without), then
  the comment count and capture date left-aligned under it. The filter controls
  grew to a comfortable tap size, and the right-hand action row — download,
  Drive, view, image preview, theme — collapses into one "Actions" menu whose
  rows are full width and say what they do, grouped under section labels.
  Nothing changes above the `sm` breakpoint.

## [6.56.2] — 2026-09-04

### Changed
- Drive icon: heavier stroke and the redrawn geometry, in step with
  `public/google-drive-lucide-outline.svg`.

## [6.56.1] — 2026-09-04

### Changed
- The Drive glyph now uses the outline mark drawn for it
  (`public/google-drive-lucide-outline.svg`), inlined so it takes the button's
  colour. One component for both surfaces: the share page's Drive buttons and
  the Creative Library's Drive link check and folder link.

## [6.56.0] — 2026-09-04

### Added
- **The share page carries the app's light/dark switch**, in front of the view
  buttons, sharing the sidebar's state and its view-transition reveal — both now
  run on one `useThemeSwitch` hook instead of two copies of the same logic. The
  header logo swaps to the white mark in dark, as it does in the app.
- The share footer prints the app version next to the client name.

### Fixed
- **The preview background follows the theme again.** The share views drew the
  transparency checker as an inline style, a copy of the app's CSS that could
  never react to dark mode; they use the app's `preview-viewport--*` classes
  now, whose checker has a dark variant. Same fix in the detail dialog's stage.
- The comment composer sat on `bg-slate-50/60`, an opacity variant the dark
  compatibility layer does not map, so it stayed a pale block on a dark panel.
- A skipped view transition (another one running, document not visible) no
  longer surfaces as an uncaught `InvalidStateError`; the theme applied either
  way, only the animation was lost.

### Changed
- The Drive icon is an outline in `currentColor` rather than the colour brand
  mark, so it sits in a row of lucide icons without shouting over them.
- In the detail dialog the delivery folder is a bordered "Google Drive" button
  next to Download, matching the gallery, instead of an underlined text link
  beside the filename.

## [6.55.0] — 2026-09-04

### Changed
- **The share page's Drive link is a button now**, bordered and carrying the
  Google Drive mark, sitting after "Download all" instead of as a text line
  under the title. With several delivery folders behind one share it becomes a
  menu that names each folder and the MC numbers inside it — with more than one
  folder, "which one holds what" is the only useful thing the list can say.
- **The image-preview switch is hidden when it cannot do anything.** It swaps a
  live render for a stored PNG, so on a share whose items are all delivered
  images it only offered a no-op. (The detail dialog already only showed it for
  live-rendered items.)

## [6.54.2] — 2026-09-03

### Fixed
- **Filter dropdowns open above the selected tiles again.** A selected creative's
  ring and checkbox carried a page-wide z-20, so with a selection active they
  painted over the sticky toolbar (z-10) and through any open filter menu. The
  tile now isolates its own stacking context, which keeps those overlays where
  they belong without touching the toolbar's layer.

## [6.54.1] — 2026-09-03

### Changed
- The Drive link check sits at the bottom of the Creative Library toolbar, under
  "Show archived", and no longer carries its own horizontal padding — the
  toolbar body already provides it, so it lines up with its neighbours.

## [6.54.0] — 2026-09-03

### Added
- **The upload queue and the big upload window are two views of one batch.** The
  Creative Library's upload button now opens the same table-with-a-"Set for all"-row
  window the Assets library has (drop as many files as you like, or click to
  choose), and the floating queue panel gained an expand button that opens that
  window on the batch already in it — nothing is lost on the way there or back.
  The window is now one shared component, `BatchUploadDialog`, with the columns,
  the title and the semantic class prefix supplied by each library.
- **The filename parser fills in MC number and variant.** The shipped parsing
  rules only covered brand, product and type, so `ERSTE_SZA_MC324_b_…` left both
  MC fields empty in the upload queue. The variant rule deliberately takes a
  single lowercase letter only: 48 of the 3145 live creatives carry a different
  token there (`va`, `px`, `bg`, `c1`) which is not a variant, and a blank field
  someone fills in beats a wrong prefill.

### Removed
- The single-file "Upload creative" dialog, which had no drag & drop and no
  batch fields. Its job is done by the big window.

## [6.53.0] — 2026-09-03

### Added
- **Every creative can now carry its Google Drive delivery location** — the
  parent folder link you paste, and the direct file link derived from it. Four
  nullable columns on `creatives` (migration `0011`), holding *ids* rather than
  the pasted URL, so the same folder pasted with `?usp=sharing` or a `/u/0/`
  prefix still groups as one folder.
- **The upload queue takes the folder link once per batch.** Paste it in the
  queue header and it lands on every queued creative, including files dropped
  afterwards; the single-file upload dialog has its own field. A creative's
  folder stays editable in its detail dialog, where the resolved file link is
  shown read-only next to it.
- **"Drive link check" in the Creative Library toolbar** resolves (or
  re-verifies) the file link of every creative in the current filtered view, and
  reports *unreachable folder* separately from *file not found in folder* — an
  unreachable folder means the link is not shared "anyone with the link", which
  would show a share viewer a request-access page instead of the creative.
- **Share pages show where the creatives came from:** the distinct delivery
  folders in the gallery header, and the parent folder on each creative in the
  detail view. The links ride the existing share snapshot, so they are frozen at
  share-creation time like the rest of it.
- **`scripts/drive-backfill.ts`** fills in the links of already-imported
  creatives from a list of folder links (`--file links.txt`), dry-run by
  default. It never repoints a creative that already claims another folder
  unless `--overwrite` is passed.
- **MCP:** `list_creatives` rows carry `drive_folder_url` + `drive_file_url`,
  `list_mc` rows carry `drive_folders` (the distinct folders of that MC's
  creatives), and `creative_update` accepts `fields.driveFolderUrl`. No new
  tool — the links are simply visible where creatives and MCs are listed.

### Changed
- `makeItemRoute` gained the `validationError` hook `makeCollectionRoute`
  already had, so a malformed link is a 400 on PATCH instead of a 500.
- Changing or clearing a creative's folder drops the file link derived from the
  old one, rather than leaving a link pointing into a folder the creative no
  longer claims.

## [6.52.0] — 2026-09-02

### Fixed
- **A nonDCO creative that is a video now plays in the message preview.** The
  static preview rendered every creative through an `<img>`, so an `.mp4` showed
  its alt text on the checkerboard. It picks `<video>` by extension now, using
  the same map the importer classifies uploads with (`mediaKindFromFilename`)
  rather than a fourth private copy of the extension list, and the same
  `controls / preload=metadata / muted / playsInline` treatment as the asset
  previews.

### Added
- **Scrolling or swiping over the preview cycles the size**, wrapping at both
  ends — the sizes of one creative are a ring, not a list with a stop. The wheel
  listener is attached non-passively so the page behind does not scroll along;
  the viewport itself never scrolled, so nothing is being stolen.

## [6.51.0] — 2026-09-02

### Changed
- **The library's Messages tile counts MCs, not rows.** A `messages` row is a
  cell, and one MC lives in as many cells as it has audiences — MC316a occupies
  43 — so the old figure answered "how many times is the same message
  duplicated across audiences". Erste reads 635 MCs (number+variant) in 2,753
  cells, where the tile used to say 2,753. The row count stays underneath as
  context.
- **Monitoring: the report-period label is gone** (two date selects say what
  they are), and **All / Matched / Unmatched moved into the right toolbar**,
  above the upload — it is a view mode, like the view switcher and archive
  toggle that live there on the other screens. Collapsed it becomes three
  icons; the upload is pinned to the bottom of the rail in both states.
- **Assets and the Creative Library get the monitoring upload's drop zone.**
  With the rail open the drop target is right there and files can be dropped
  without opening anything; collapsed it stays the primary icon button that
  opens each page's existing batch dialog. Dropped files go where that page
  already sent them — the asset metadata dialog, or the creative upload queue.
  The shared shell is `_components/ToolbarUpload.tsx` and owns no upload logic.

## [6.50.0] — 2026-09-02

### Added
- **A "Last 30 days" scope**, next to Today / Yesterday / Last 7 days. The
  empty-state link now steps one rung wider too — a day leads to the week and
  an empty week to the month, instead of dead-ending at 7 days.
- **The creative strip can be ordered by measured CTR** instead of by recency,
  from a Time/CTR toggle where the panel's "Open →" was (`?cs=ctr`). The rate
  is summed over every report period from matched monitoring rows only, and an
  MC must have delivered 100k impressions to be ranked at all — otherwise a
  creative shown twice and clicked once tops the list at 50%. Ranking by CTR
  also drops the day window: of the 74 MCs past the floor, a 7-day window holds
  9 and no uploaded creative at all, so "best performing" is an all-time
  question and the panel says so.

### Changed
- **The product filter now reaches the top report row and the library counts**,
  which were the last two things on the dashboard ignoring it. Note that
  Matrix coverage means something different once filtered: the rows carrying no
  product are the unmatched publisher lines, so they leave the denominator too
  and coverage reads 58–100% per product against 35% overall (Aug 2026). Both
  are true; they count different populations.
- Text formatting has no product dimension, so its library tile is deliberately
  left unfiltered and labelled "all products" rather than dropping to zero.
- `entityCounts` moved to `dashboard-products.ts` as `libraryCounts` and the
  DCO/nonDCO product rule is now one shared `messageProduct` expression instead
  of a copy in each query that needs it.

## [6.49.0] — 2026-09-01

### Added
- **Monitoring rows now carry the day they cover.** The AdForm report has always
  had a per-day `Date` column; the importer folded it away into one whole-period
  row per message key. It is now part of the aggregation key, stored as ISO
  `YYYY-MM-DD` in a new `monitoring.day` column (migration `0010`, which also
  extends the period unique index and adds a `(client_id, day)` index).
  A report built without a `Date` column still imports exactly as before, with
  `day = ""` meaning "no day breakdown" — the same convention `size` uses.

### Changed
- A month of AdForm data now stores ~68k rows instead of ~3k (May 2026: 3,002 →
  67,749). Measured on the real reports: parsing takes ~2.1s and the chunked
  insert ~5.0s per month, and an aggregate over a whole day-grained period
  answers in 15ms. Every existing reader groups by report period, so the numbers
  they show are unchanged — pinned by a test that imports the same report folded
  and per-day and compares the two.

### Notes
- Day-level range queries (`?from=2026-06-15`, "last 30 days") are NOT part of
  this release: the column exists, nothing reads it yet. See `W3.k` in
  `tasks/todo.md`. Re-importing the existing report files is what turns the
  stored history day-grained; until a period is re-uploaded it stays folded.

## [6.48.0] — 2026-09-01

### Added
- **Monitoring can now analyse several report periods at once.** The single
  period `<select>` became a from–to pair over the period list, and the API sums
  each message key across the selected slice — the four periods live today are
  15,646 stored rows but only 6,227 distinct keys, so the whole history is about
  the size of the single busiest month on its own. CTR is recomputed from the
  summed clicks and impressions; averaging the per-period rates would weight a
  quiet month like a busy one.
- **The detail dialog breaks an MC down per report period**, next to the
  existing audience × size table, whenever the selected range covers more than
  one period.

### Fixed
- The report-period list is ordered on the parsed date instead of the stored
  `DD/MM/YYYY` text, which would have put December 2025 above January 2026 in
  the selector.

### Notes
- The selector is a period list, not a date picker: `monitoring` has no day
  column, so no slice narrower than a report period is answerable today. The
  source reports *do* carry a per-day `Date` column that the parser currently
  discards — see `W3.j` in `tasks/todo.md` for what a day-grain ingest would
  cost (measured: ~68–73k rows per month instead of ~3k).

## [6.47.0] — 2026-09-01

### Added
- **The dashboard's top row now carries reporting charts instead of two tiles
  that repeated the panels underneath them.** *Delivery* shows impressions per
  report period with the month-over-month change (Aug 2026: 20.1M, +29%), and
  *Matrix coverage* shows what share of that delivery is linked to an MC
  (35% in August, down from 78% in June — unmatched publisher lines growing
  faster than the matched ones). Both are **monthly and ignore the day scope**:
  `monitoring` stores whole report periods, so a Today window would render them
  empty on all but one day of the month. They label their own period instead.
  The "not published to AdForm" count moved into the Feed exports panel header,
  which is where the per-row badges already are.

### Changed
- **The Activity panel now honours the product filter**, like the Feed exports
  and Creatives panels already did. `audit_log` has no product of its own, so it
  is resolved per entity type — messages, topics, feed exports, creatives,
  assets and audiences, which is 97% of the volume. Entity types with no product
  dimension (text formatting, keywords, uploaded files, config) drop out while a
  filter is on, as do rows whose entity has since been deleted.
- Message rows are resolved with `coalesce(audience product, topic prefix)`,
  because a nonDCO cell sits on a channel (`ch_disp`, `ch_soc`) rather than an
  audience, and a channel carries no product — only the topic key prefix names
  one. 688 Erste cells are nonDCO, so filtering on SZK finds 1,452 message
  writes in the last seven days rather than 1,273.
- `periodDateKey` moved out of `mcp.ts` into `src/lib/period.ts`. Report periods
  are stored as `DD/MM/YYYY`, so ordering on the stored text puts December 2025
  after May 2026 — the trend chart sorts on the parsed date instead.

## [6.46.0] — 2026-09-01

### Fixed
- **A monthly AdForm report no longer fails to import once it grows past ~3,300
  message rows.** A monitoring row spends 20 bind parameters and Postgres caps a
  single statement at 65,534, so the whole-slice insert died with
  `MAX_PARAMETERS_EXCEEDED` above 3,276 rows — August 2026 aggregates to 5,733.
  The insert is now chunked inside the same transaction, so the period slice is
  still replaced atomically. June 2026 (3,364 rows) was already over the ceiling
  and would have failed on re-upload.
- **The reporting period is read from the Front Page wherever the label sits.**
  AdForm's own export indents every sheet by one blank column (label in B, value
  in C); reports rebuilt by other tooling start at column A, and the fixed
  column index made those fail with "Could not read Reporting Period From/To"
  even though the dates were plainly there.

## [6.45.1] — 2026-09-01

### Fixed
- **A count segment that is zero for every option is no longer shown.** Erste
  has no channel audiences, so the product menu's nonDCO column read 0 down the
  whole list and only invited the question "what is that middle zero?". It
  reappears on its own once such cells exist. Same rule in the matrix and the
  creative library.
- **Stepping the day no longer clears the product filter** — every scope link,
  including the empty state's "try the last 7 days", carries the selection.

### Changed
- Dashboard toolbar order: the product filter sits after the title, and the day
  scope stays on the right next to the date it resolves to.

## [6.45.0] — 2026-09-01

### Added
- **A Product filter on the dashboard**, in the toolbar beside the day scope.
  It narrows the creatives strip and the feed exports — the two panels whose
  rows carry a product; activity, shares and the library totals have none and
  are left alone. The selection lives in the URL (`?p=SZK,VAL`) like the scope,
  so a filtered view is linkable and survives a reload.
- **Every product filter now has "Select all / none"** — matrix, feeds,
  creative library, assets, monitoring — the row the status filter has had all
  along.
- **Per-product counts in those menus**, in small grey. The dashboard shows
  three numbers per product — DCO cells, nonDCO cells, delivered creatives —
  the matrix shows DCO and nonDCO, the creative library DCO and uploaded, and
  the rest a single row count. A tooltip names the segments. Counted over the
  whole library, not the current result: a product picker is read to decide
  where to look, so the numbers must not collapse to zero on a quiet day.

### Changed
- `STATUS_QUICK_SELECT` is now `ALL_NONE_QUICK_SELECT` — it was never about
  status, and it is now on six filters.

## [6.44.0] — 2026-09-01

### Added
- **A Shares panel on the dashboard**: shares opened in the window with their
  item, view and download counts, plus every comment that landed in the window
  — including ones on shares opened long before it, which the share rows alone
  would never surface. Views and downloads are running totals with no per-day
  history, so they say so rather than passing themselves off as window figures.

### Changed
- **The dashboard opens with the same toolbar as every other screen** — sticky
  bar, title, scope pills, count on the right — instead of a page heading of
  its own. The client name went with it: the sidebar names the client on every
  screen, so repeating it cost a heading's worth of height and said nothing new.
- **The client name in the sidebar is now the way back to the dashboard**, which
  is why the dashboard needs no nav item of its own.

### Internal
- `shareItemCount` moved out of the share-galleries route into `lib/share-metadata`,
  now that the dashboard reads the same snapshot shape.

## [6.43.0] — 2026-09-01

### Changed
- **The creative strip is one recency line over both kinds of creative.** DCO
  banners — matrix cells rendered live through their template — sit next to
  delivered files, ordered by last change, so an MC edited an hour ago leads
  the strip instead of a file batch from weeks back. An MC appears once however
  many cells carry it, and only live cells on templates that render a strip
  size show up, which is what the Creative Library shows too.
- **Ordered by `updatedAt`, not `createdAt`.** A re-upload, a re-tagging or a
  copy edit is exactly the change worth surfacing, and the window ("in this
  window") now means "changed in this window".
- **Two sizes only — 300x250 and 1080x1080.** A delivery arrives in a dozen
  sizes; on a dashboard the point is to recognize the creative, not to audit
  the set. Version families collapse to their newest member within a page.

### Added
- **Hover names the tile**: MC number and variant, and the topic under it.
  Creatives carry no topic of their own, so it is resolved from the message
  their MC number and variant point at — every one of them when a pair fans
  out to several cells, since picking one silently would name the wrong cell.
- **Clicking a tile opens the Creative Library's own dialog** — the uploaded
  detail form for a delivered file, the matrix preview dialog for a DCO banner
  — so a creative opened from the dashboard edits through the same form and
  the same PATCH.

## [6.42.0] — 2026-09-01

### Fixed
- **The creative strip showed the oldest batch, not the newest.** It ordered by
  row id, and this library's highest ids are an import whose `created_at` is
  2025-12-22 — so a strip labelled "new creatives" led with the oldest
  delivery, and the "latest arrived" note repeated that wrong date. It now
  orders by `created_at`, which is also what the Creative Library sorts by, so
  "newest" means the same thing on both pages.

### Added
- **The strip loads as you scroll right** instead of stopping at 24 tiles:
  `GET /api/dashboard/creatives` serves pages of 24 within the current day
  scope, the page renders the first one itself, and the next arrives before the
  scroll reaches it. Paging is guarded by refs rather than state, because
  scroll events fire faster than React commits and two of them would otherwise
  fetch the same page twice.

## [6.41.0] — 2026-09-01

### Changed
- **The dashboard is a day digest instead of a counter page.** It opens on
  today and can be moved a day at a time or widened to the last seven, with the
  scope carried in the URL (`/?d=2026-09-01&r=7d`) so a view can be linked or
  reloaded. The window is a UTC day, which is how every timestamp in the
  database is stored; the header says so.
- **Activity is aggregated, not tailed.** The old page listed the last 15 audit
  rows — on a day that wrote 5085 of them, that list said nothing. It now
  groups by entity and action with a count and the people behind it (email,
  resolved from the audit row's user id, rather than the raw id), longest first,
  capped at 15 kinds with a "+N more" line.
- **The entity counters moved to the bottom** as "Library · all time" and now
  link to the pages they count (Audiences and Topics went to /matrix before).

### Added
- **Three signal tiles**: writes in the window, feeds exported in the window
  with how many are still not published to AdForm, and how old the reporting
  data is. The last one is the point: the monitoring import has been silent
  since 2026-07-16 while the matrix kept moving, and the tile says that out
  loud instead of letting a chart imply freshness.
- **Feed exports of the window**, each linking to its detail page, marked
  published or not published — the uploaded-is-not-exported distinction the
  feed invariants rest on, visible on the front page.
- **A creatives strip** normalized to a single 250px height, so a 300x250
  banner and a 1080x1080 square sit side by side without cropping or
  letterboxing, with step buttons for the overflow. Delivery is bursty and most
  windows have no new creative, so an empty window falls back to the latest
  arrivals and labels itself as doing that, rather than showing a permanently
  empty widget.

## [6.40.0] — 2026-09-01

### Changed
- **Append or New feed, as a switch rather than a checkbox.** "Force new feed
  version" was a modifier on one act; these are two different acts and now say
  so at the top of the dialog, each with a line explaining what it does.
  Appending continues a feed: it requires a baseline, inherits that feed's
  signal header and DEFAULT row, and never deletes a row. A new feed starts
  fresh: you choose the signal and the DEFAULT row, only the current selection
  goes out, and there is no diff — a fresh feed has nothing to be different
  from, so the panel says that instead of showing an empty comparison.
- **Append refuses to build without a baseline**, since the baseline is what it
  would be continuing.

- The feed panel's button reads **Export** rather than "Preview & Export".

### Fixed
- **The diff details showed the first 50 rows of each kind.** A routine export
  changes hundreds, so the row you were looking for was usually past the cut —
  an MC's status flip and an image swap were both in the diff and both
  invisible. The limit is now 1000 (a feed is capped at 500 rows anyway) and
  there is a text filter above the list that matches on any cell, so "331" finds
  the MC and "_n2.jpg" finds the image change.

## [6.39.0] — 2026-09-01

### Changed
- **Continuing a feed means continuing its choices.** With a baseline selected
  and no forced new version, the signal column and the DEFAULT row are the
  baseline's: both fields show what they will be and are disabled, and the
  baseline's own DEFAULT row goes into the export unchanged rather than being
  rebuilt from an MC. Rebuilding it produced a row that could not match the
  baseline's, so every export reported one row added and one switched off,
  permanently. Ticking Force new feed version hands both fields back.
- **Force new feed version drops the rows outside the selection.** Until now it
  only bumped the version number while every row was still carried, which left
  no way to retire a row at all. Issuing a new version is exactly the moment
  rows may leave; updating the current one is when they may not. The checkbox
  moved directly under the baseline picker, where it decides how the fields
  below it behave, and says what it does.

## [6.38.1] — 2026-09-01

### Fixed
- **The DEFAULT row stopped being rebuilt from the wrong MC.** A reference's
  default was read from its `messaging_card_id` / `_variant` columns, which are
  descriptive text and can disagree with the row's own PMMID — a live reference
  said card-id 301/b while its PMMID and ReportingLabel said `-m_302-`. Since
  every match (the diff, the carry-forward, AdForm's reporting) runs on PMMID,
  the export rebuilt the DEFAULT row from a different MC and it never lined up:
  every export showed one row added and one switched off, permanently. The MC is
  now read from the PMMID, including its version — a number+variant can exist at
  several versions, and picking the wrong one regenerates a PMMID that still
  fails to match. The descriptive columns remain the fallback.

## [6.38.0] — 2026-09-01

### Fixed
- **Rows the feed can no longer rebuild are carried instead of dropped.** A
  baseline row whose MC is gone — renumbered, deleted, rekeyed — has no message
  to evaluate patterns against, so it fell out of the export entirely. Those are
  exactly the rows that must not: they already served impressions, and a feed
  update may not delete a row that has run. They are now re-emitted verbatim
  from the baseline with `IsActive=FALSE`. Against the live SZK reference this
  was all 46 of the rows the preview called "switched off" — none of them were
  actually in the file. The baseline's own DEFAULT row is excluded: a feed
  carries exactly one, and the current one is generated from the chosen default.

### Changed
- **The baseline picker shows what each feed is and when it went out** —
  filename, `reference` or `export v1`, whether it is live, and the date —
  instead of a flat list of filenames.
- **No more "automatic" baseline row.** The newest live feed is preselected,
  falling back to the newest built one; a manual pick is never overridden.

## [6.37.1] — 2026-09-01

### Fixed
- **The version decision was made on a diff that could not match anything.** It
  compared rows by (advert_id, ReportingLabel) — an identity only two MM6
  exports share. An uploaded reference carries AdForm's advert_ids and a freshly
  built row set has none, so against a reference the key matched almost nothing
  and nearly every row read as removed: the warning claimed 190 rows while the
  PMMID-matched preview beside it said 46. A reference is now compared on PMMID
  in both places.
- **The baseline's default row is offered even when it sits outside the current
  filter.** The server resolves the DEFAULT row against every message of the
  client, but the dropdown was built from the export's selection, so a baseline
  whose default was filtered out had no option to select and the field silently
  read "no default row". The baseline's own default is carried in as an option,
  labelled as coming from outside the filter.

## [6.37.0] — 2026-09-01

### Fixed
- **The carry-forward rule now applies when the baseline is an uploaded
  reference — which is the common case.** `adform-snapshot.ts` fills a
  reference's `messageIds` with `-1`, because an XLSX from AdForm knows nothing
  about our rows, so the "nothing ever leaves the feed" rule silently did not
  apply to it: rows still vanished. The reference's rows identify themselves by
  PMMID, which is how the diff already matches them, so the carry-forward set is
  resolved the same way.
- **The version reason no longer promises a deletion that cannot happen.** It
  read "N live rows would be removed (sticky-superset rule)"; without a forced
  new version those rows are carried out switched off, so it now says so, and
  only speaks of dropping when Force new version is ticked.

### Added
- **Choosing a baseline fills in the signal column and the default row.** The
  baseline answers both — it is the feed this export continues — and asking
  again only let the two disagree. A later manual change still wins.
- **The diff tiles filter the details.** Added / Changed / Switched off are
  buttons; picking one opens the details list showing only that slice.
- **The dialog header names the file you are about to build**
  (`erste-SZK-adform-feed-v1-new.xlsx`), with the id reading "new" until the row
  exists, and the real name once it does.

### Changed
- **Inputs first, diff underneath.** The comparison readout, the version warning
  and the details sat above the controls that decide them; a diff means nothing
  until you have said what it is against.

## [6.36.0] — 2026-08-31

### Added
- **Choose what the export is compared against.** A "Compare against" picker in
  the export dialog lists this product's earlier feeds — references and exports
  alike — with the newest preselected, which is what the export would have built
  on anyway. The choice is the diff baseline *and* the carry-forward set, which
  is why it has to be selectable: exporting one section of a product must build
  on that section's own previous feed, not on a sibling section's.

### Fixed
- **A feed update no longer deletes the rows you filtered out.** The matrix
  filter was applied before the sticky-superset union, so exporting one section
  of a product dropped every other section's row from the file — the one thing a
  feed update must never do, and it happened precisely in the
  filter-to-a-section workflow. A row the baseline carries that is not in
  today's selection now goes out with `IsActive=FALSE`: still in the feed, no
  longer serving. Deleting is what a new version is for, and the diff labels say
  so — "Switched off" normally, "Dropped" when Force new version is ticked.

### Removed
- **The split-by-platform export.** The matrix filter already decides which
  slice is being exported, so the dialog only has to name the default row and
  the signal header for that slice. The zip endpoint went with it. The platform
  column, the signal picker and the per-(product, platform) live feed stay —
  those are what make two live feeds for one product work.

### Fixed
- **Uploading a feed reference no longer destroys the previous one.** The upload
  was an upsert keyed on (client, product): it deleted the existing snapshot for
  that product before inserting. So uploading SZK's DV360 reference deleted its
  AdForm one — a product legitimately runs a live feed per platform, and may yet
  need several per platform. Uploads now accumulate; the newest reference for a
  (product, platform) is what a new export diffs against, the same rule the
  exports already follow, and older ones stay as history.
- **An export diffed against whichever reference the database returned first.**
  The snapshot lookup that supplies the diff baseline filtered on product alone
  and took `limit(1)` with no ordering, so once a product had both an AdForm and
  a DV360 reference, an AdForm export could be compared against the DV360
  picture — every row of the other platform reading as a difference. It is now
  scoped by platform and ordered newest-first.

## [6.35.1] — 2026-08-31

### Fixed
- **Switching to Feed view after editing in the matrix no longer breaks the
  page.** MessageEditor and FeedView both read the text-formatting rules under
  the react-query key `["text-formatting"]`, but they cached different things
  under it: the editor stored the API envelope (`{ text_formatting: [...] }`),
  FeedView the unwrapped array. Whichever mounted first won the cache entry, so
  opening an MC and then switching to Feed handed FeedView an object where it
  expected an array — `rules.filter is not a function` thrown during render,
  which took the whole matrix route to its error boundary. Reloading appeared to
  fix it only because FeedView then repopulated the key first. Both now go
  through one `useTextFormattingRules` hook, so the shape can only be stated
  once.
- **The same defect, three more times, between Monitoring and the matrix.** A
  scan for query keys shared across files found `["messages"]`,
  `["audiences"]` and `["templates","folders"]` in the same state: the
  monitoring table unwrapped the envelope while all four other consumers kept
  it. Arriving at Monitoring from the matrix handed `templates.map` an object;
  going the other way silently emptied the matrix's template list. Monitoring
  now keeps the envelope like everyone else.

## [6.35.0] — 2026-08-31

### Added
- **The image-preview switch is in the detail dialog too, and it is the same
  switch.** Flipping it in the gallery toolbar or inside the lightbox changes
  both, because the dialog is handed the gallery's own state rather than
  keeping a copy in sync. In image mode the lightbox shows the stored PNG in
  place of the live render, in the same scaled box and inside the same
  annotation layer — so existing pins and boxes keep pointing at the same spot
  on the banner. An item with no stored image falls back to the live render: a
  blank stage would read as "this ad is broken" rather than "no preview yet".

### Changed
- **An uploaded feed reference is listed under its own filename.** The File
  column showed a generated name (`erste-SZK-adform-feed-v0-42.xlsx`) for files
  nobody downloaded from us; it now shows the name of the file that was
  uploaded, which is the one you will look for. Exports are unchanged.

## [6.34.0] — 2026-08-31

### Fixed
- **A megosztott galéria (és a Creative Library) néha üres `</>` placeholdert
  mutatott banner helyett.** Az IntersectionObserver callbackje a legutóbbi
  kézbesítés óta sorba állt **összes** entry-t kapja, legrégebbi elöl, és a kód
  az `entries[0]`-t olvasta. Gyors görgetésnél a sor `[kilép, belép]`, tehát egy
  elavult `false` érkezett vissza: a tile „nem látható" állapotban ragadt,
  mozdulatlanul állva pedig több intersection-esemény nem jött, így soha nem tért
  magához. Ráadásul a látható→nem-látható váltás a repülő render-fetchet is
  eldobta, mielőtt a cache-be került volna. Mindkettő javítva
  (`PublicMatrixPreview`, `MatrixIframeTile`).

### Added
- **Image preview a megosztott galérián.** Pipás kapcsoló a View mellett: a
  bannerek az eltárolt preview PNG-t mutatják élő iframe helyett, a Download all
  pedig ezeket a PNG-ket zipeli. A gomb számlálója mondja meg, hány elemnek van
  egyáltalán képe — ha ez kevesebb a Download all számánál, az a hiányzó
  preview. Amire nem futott még a generátor, az „no preview image" marad és
  kimarad a zipből, nem esik vissza némán HTML-re. Új publikus
  `GET /share/[id]/previews` (ugyanaz a snapshot-alapú kapuzás, mint a
  fájl-proxynál).
- **Select all filtered a Creative Library kijelölő módjában.** A teljes szűrt
  halmazt jelöli ki, nem csak a végtelen görgetéssel betöltött első 200 sort.

### Changed
- **A megosztott galéria fejléce két sávra bomlik.** Fent az azonosítás és a
  share tényei (hány komment, mikor készült), alatta a vezérlők: balra ami szűk
  a halmazt (Size, Commented only), jobbra ami a megjelenítést vagy a letöltést
  intézi (View, Image preview, Download all).
- **A megosztott galéria masonryja a legrövidebb oszlopba pakol.** Minden elem
  magassága előre ismert a banner méretéből, illetve a kreatív tárolt
  dimenzióiból, tehát nem kell megvárni a betöltést a döntéshez. A körbeosztás
  vegyes képarányoknál több képernyőnyi különbséget hagyott az első és az utolsó
  oszlop alja között. A Creative Library olvasási sorrendje változatlan — az új
  `Masonry` viselkedés opcionális.
- **MC export a docs-ba (`npm run export:mc`).** Egy sor minden szolgáló DCO
  kártyáról (MC szám + variáns, ACTIVE vagy INACTIVE státusz), a termékkel, a
  PMMID-kkel, az ACTIVE/INACTIVE bontással és a négy méret publikus preview-PNG
  linkjével → `docs/mc-export.xlsx`. A linkek `?v=` cache-bustere a preview sor
  `updated_at`-je, ezért a `npm run gen:previews` utáni újrafuttatás friss
  képekre mutat. Csak olvas, bármikor ismételhető.
- **A feed export knows which platform it is for.** `feed_exports.platform`
  (migration `0009`; every existing row is AdForm, verified from the stored
  payloads). This is the piece that was missing: a product legitimately has two
  live feeds at once — AdForm and DV360 each carry their own lineitems — so
  `findLiveExport` is now keyed by (product, platform). It used to pick the
  latest upload for the product regardless of platform, which meant a DV360
  reference would become the baseline an AdForm export diffs against: the other
  platform's rows read as removed, and "rows would be removed" is one of the
  three version-bump triggers. The Feeds list gains a Platform column, and Live
  marks the current live export per product **and** platform.
- **Split export.** One action can write both platforms' feeds: the dialog
  partitions the rows by the audience's buying platform, gives each half its own
  DEFAULT row selector and its own signal header, creates one export row per
  platform (each with its own version line), and delivers the pair as a single
  zip. Rows whose audience has no buying platform block the split and are named
  — a feed quietly missing rows is worse than an export that refuses.
- **The default-row and signal selectors moved into the export dialog.** They
  are export options, and with a split there are two of each; the side panel
  keeps the gate, the row count and the live-feed line.
- **Pick the signal column when you export a feed.** A "Signal column" dropdown
  sits under "Default for this export" with the two values the platforms
  actually want — `AdformSignal:ADFPLAID` for AdForm, `ExternalSignal:ExternalSignal`
  for DV360 — so exporting for DV360 no longer means editing the header by hand.
  The choice is remembered per product. Only the header is renamed: the value is
  the audience's `lineitem_id` either way, and an audience already carries the id
  belonging to its own buying platform.

### Fixed
- **The `Live` column marks the export that is actually live.** It showed
  `uploadedToAdformAt !== null` — "was published at some point" — so a newer
  reference left two rows saying `true`. It now marks the most recently
  published export per product **and platform** (two live feeds for one product
  is correct: one per platform). The superseded row keeps its `Published at`
  date — it did go live once. The live cell carries the ACTIVE status colour so
  it is findable at a glance in a long history.
- **A published timestamp could sort above a later one.** The reference upload
  wrote `uploadedToAdformAt` as an ISO string while every other writer uses the
  schema's `YYYY-MM-DD HH:MM:SS`. These columns are compared as strings to decide
  which export is live, and `"T"` sorts above `" "` — so on a shared date an
  ISO-stamped morning reference outranked an export published that afternoon.
  The snapshot route now writes the same format as everything else.
- **A DV360 reference no longer bounces off the upload.** Uploading a feed
  reference compared the header to Settings → Structure → Feed structure
  position by position, so a DV360 file failed with
  `Column 3 mismatch: file has "ExternalSignal:ExternalSignal", expected
  "AdformSignal:ADFPLAID"` — verified against the two SZK files in `docs/`. The
  two signal aliases now count as a match, and the uploaded snapshot is stored
  under the configured name so later diffs don't report the signal as changed on
  every single row.

## [6.33.0] — 2026-08-31

### Changed
- **The Feeds list leads with the file you are about to download.** The first
  column is now the export's real filename (`erste-VAL-feed-v1-1234.xlsx`) and
  carries the link to the export; `Exported` moved down to sit directly before
  `Published at`, so the two dates read as a pair. The name comes from a shared
  `lib/feed-filename.ts` used by both the list and the download route, and now
  carries the platform (`erste-SZA-adform-feed-v1-40.xlsx`) so a split's two
  files differ by more than their trailing id — a second
  copy of that format string would have drifted the first time either changed.

### Fixed
- **An MC can no longer end up with no status.** `messages.status` is now
  `NOT NULL DEFAULT 'ACTIVE'` (migration `0008`, which backfills first). A
  status-less MC was worse than it looked: the matrix status filter matches on
  `m.status && …` and the filter menu only offers statuses that exist, so those
  rows vanished the moment any status was ticked and could not be filtered
  *for* — invisible on the status axis rather than merely uncoloured. Three
  producers are closed at the source:
  - `scripts/rebuild-creatives.ts` did a raw insert that omitted the column
    (it bypasses `createMessage` on purpose, to keep the MC number parsed from
    the filename) — it now sets `ACTIVE` explicitly. This one produced all 676
    status-less MCs on 2026-08-17.
  - The MC editor's Status dropdown offered an explicit `— none —` option that
    wrote `null`. Removed.
  - An empty Status cell in an imported XLSX became `null`; it now imports as
    `INCOMING` — a spreadsheet row that never said "live" must not go live by
    omission.
- **Creative promotion lands ACTIVE.** `promoteCreative` (MCP `creative_promote`)
  used to inherit `createMessage`'s `INCOMING`, which reads as "someone still has
  to write this card". What gets promoted is a finished, delivered creative file.
  Hand-created MCs are unchanged and still start at `INCOMING`.

## [6.32.0] — 2026-08-30

### Fixed
- **The feed export's DEFAULT row renames the audience again.** The rewrite
  that turns `-a_<audience>-m_` into `-a_DEFAULT-m_` in the PMMID and the
  ReportingLabel matched the audience segment with `[^-]*`, so it silently did
  nothing for any audience key containing a hyphen (`SZA_rtg-allvisitors_IDF`)
  — the DEFAULT row went out carrying the donor message's real audience. The
  `-l_<n>` → `-l_ANY` half kept working, which is why it looked half-broken.
  Now matched lazily, the same way `adform-snapshot.ts` already parses PMMIDs.

### Changed
- **The DEFAULT row's clickTAG reports as DEFAULT.** The trafficked URL used to
  carry the donor message's audience key, so a click on the fallback ad was
  indistinguishable in analytics from a click on the donor's own row. Both
  places the key appears — the PMMID inside `utm_cd26` and the standalone token
  in `utm_term` — now read DEFAULT. `utm_campaign` and `utm_source` keep the
  donor key on purpose: they are `audiences[<key>].Field` lookups, and there is
  no audience row named DEFAULT, so rewriting them would emit empty parameters.
  Existing reports segmented on the donor audience will see its numbers drop by
  the fallback's share.

## [6.31.0] — 2026-08-30

### Added
- **The Status filter counts what it would show you.** Each option in the
  Status dropdown now carries a small grey number on the right: how many MCs
  in the current result set have that status. The counts are measured with
  every *other* filter applied but the status filter itself still pending —
  count after it and each selected status would only ever count itself while
  the unselected ones all read 0. The count is an optional `optionCounts` prop
  on the shared `MultiPill`, so any other filter can opt in with one line.
- **The tree view colours nodes by buying platform.** A node whose entire
  subtree shares one recognised platform gets that platform's stripe (dv360
  green, adform teal — the same colours the matrix audience header already
  uses); a node that mixes platforms, or carries none, keeps its depth colour,
  so "no colour" never reads as a platform.

### Changed
- **Platform colours have one home.** The two hex values lived twice in
  `globals.css` (bottom-edge and right-edge variants) and the platform→colour
  branch was hardcoded in `GridView`. The values are now `--plat-*` custom
  properties defined once, and which platform strings get a colour is listed
  once in `matrix/types.ts` (`PLATFORM_TOKENS`). Matching is now trimmed and
  case-insensitive, which `buyingPlatform` being a free-text field warrants.
  No visual change to the matrix header.

## [6.30.2] — 2026-08-30

### Fixed
- The generated key rendered slate, not amber: its amber utilities were merged
  over `readOnlyCls`, and `bg-slate-50` / `bg-amber-50` sit in the same utility
  layer, so the stylesheet order won rather than the class-attribute order. The
  field now carries its own explicit class list, and its label shares the amber
  tone.

### Changed
- The regenerate action reads "Regenerate dependencies" — it moves the cards,
  their PMMIDs and their trafficking fields, not just the key.

## [6.30.1] — 2026-08-30

### Changed
- The header dialog's Key field is full width, with the generated key stacked
  directly underneath it in the same monospace face — the two are meant to be
  compared character by character, which two half-width columns made harder.
  The "out of date" badge is gone; a line under the pair says what Regenerate
  will do, with the action as a link-style button beside it.

### Removed
- The read-only "MC count" field in the audience/topic header dialog. The same
  count is already on screen as the `n/n` next to the MC stepper.

## [6.30.0] — 2026-08-30

### Added
- **Regenerate a topic's or audience's key from its pattern, and carry every MC
  along.** Editing a tag on a dimension that already has messaging cards has
  always left the key behind — the auto-key is frozen so a rename cannot orphan
  cards — but it did so silently, and every PMMID built from that key stayed
  stale. The header dialog now marks such a key "out of date", shows what the
  pattern would produce, and offers a Regenerate action. It previews the change
  first (old → new key, how many cards move, one sample PMMID before/after),
  then rewrites the key, each card's topic/audience, and each card's PMMID and
  trafficking fields in a single transaction.
- The rekey refuses rather than rewriting history: if the old key already
  shipped in a feed export that was uploaded to Adform, if monitoring rows
  reference it, or if the generated key is taken by another row. Feed export
  payloads, monitoring rows and audit snapshots are never rewritten — they
  record what actually shipped or was reported.
- `GET`/`POST /api/topics/[id]/rekey` and `/api/audiences/[id]/rekey` (preview /
  apply). The list endpoints now return `generatedKey` and `keyStale` per row.

### Changed
- The PMMID + trafficking regeneration that create / copy / move / update /
  propagate each open-coded is now one shared `message-identity` helper, so the
  "PMMID first, then trafficking reads it via utm_cd26" ordering exists in one
  place instead of five.
- A cascade writes one audit row per affected card (each keeps its own history)
  but a single SSE broadcast — 120 rewritten cards no longer mean 120 refetch
  signals. `writeAudit` takes a `silent` flag for this.

## [6.29.0] — 2026-08-30

### Added
- **Batch asset upload with a real table.** The Assets Upload button now opens a
  full-size overlay: one row per file with a thumbnail, and above the rows a
  "set for all" header row — type brand / product / type / keywords once, hit
  Apply (or Enter), then override any single row. Filenames still pre-fill the
  fields through the parsing rules, product and type offer the values already in
  use, and Save commits every row. Files can be dropped onto the dialog itself
  to add more.

### Changed
- Dropping files on the Assets grid opens that dialog instead of the floating
  queue panel, so drag-drop and the Upload button lead to the same place. The
  single-file "Upload asset" dialog is gone from Assets (Creative Library keeps
  it). The queue state machine moved into a `useUploadQueue` hook shared by both
  presentations.

### Fixed
- **A file dropped anywhere outside a drop target no longer navigates the app
  away.** The browser's default is to open the file, which is what happened when
  files were dropped on the upload dialog (the modal covered the grid's drop
  target). The shell now cancels stray drops document-wide.

## [6.28.2] — 2026-08-29

### Fixed
- **Edit-mode MC selection was invisible in dark mode.** The selection ring is
  `ring-slate-900`, and unlike the rest of the slate-900 family it had no dark
  remap — a near-black ring on a near-black cell. It now flips to
  `--text-primary` in dark, which also fixes the creative-library tile selection
  ring and the library drop-target rings.

## [6.28.1] — 2026-08-29

### Changed
- The header dialog's Delete moved to the far left of the action row, away from
  Close, and is now a small grey icon-link instead of a red button — a
  destructive action should not sit under the cursor's path to Close, and the
  smaller hit area makes a stray click less likely.

## [6.28.0] — 2026-08-29

### Added
- **Delete an audience or topic straight from the matrix header dialog.** A
  Delete button sits next to the Autosave toggle. It refuses while any messaging
  card of any status (archived included) is still attached, and says which ones:
  the warning lists each blocker as `MC<number><variant> — name — status` and
  offers only Cancel. With no cards attached it asks for confirmation first, then
  hard-deletes. Channel-derived rows on the nonDCO axis have no Delete button —
  they are not audiences and cannot be removed through that route.

### Changed
- The `in_use` refusal from `/api/{topics,audiences}/[id]/hard-delete` now
  returns `referencedBy` as MC objects (`id`, `number`, `variant`, `status`,
  `name`) instead of bare ids, so the UI can name what blocks the delete.
- **The unnumbered `Tag` field is gone from the topic dialog.** Tag 1–4 are the
  fields that feed the generated key; the legacy `tag` column stays in the
  database and on the Topics grid, it is simply no longer offered in the matrix
  form where it read as a fifth, key-less tag.

### Fixed
- **`generateAudienceKey()` had the topic bug from 6.27.4.** A pattern that
  collapses to bare separators now falls back to `aud{N}`, and a generated key
  that is already taken is suffixed instead of failing the insert.
- The matrix header dialog resolves audience rows by id **and** channel. Channel
  rows are merged into the audience axis carrying ids from their own table, so
  an id alone could match the wrong row.

## [6.27.4] — 2026-08-29

### Fixed
- **Adding a topic 500'd.** Erste's `topicKey` pattern
  (`{{product}}_{{tag1}}_…`) evaluates to `____` while a brand-new topic still
  has every field empty, and the "pattern produced nothing" fallback only fired
  on a strictly empty result — so every new topic tried to insert the same key
  and hit the `(client_id, key)` unique index. A separator-only result now counts
  as empty and falls back to `top{N}`, and a generated key that is already taken
  is suffixed (`_1`, the existing duplicate convention) instead of failing the
  insert — which also closes the same crash for two topics sharing product/tags.
- **Editing a topic's tag closed the detail dialog.** The matrix tracked the open
  header dialog by `key`, but saving product/tag1–4 regenerates that key
  server-side, so the post-save refetch could no longer find the row and the
  dialog unmounted mid-edit. The dialog is now keyed by `id`. Audience headers
  were affected the same way and are fixed by the same change.

## [6.27.3] — 2026-08-25

### Changed
- **Two more buttons follow the dark-conform primary style:** the Feed "Preview
  & Export" button and the sidebar theme-switcher's active pill now use the
  invert-in-dark `bg-slate-900` treatment (dark in light, white in dark) instead
  of the brand-blue that didn't adapt. The Feed export gated-warning box also
  gets dark-mode amber variants.

## [6.27.2] — 2026-08-25

### Fixed
- **The Creative Library console 404 flood is gone.** Preview iframes were
  requesting `main.css`, `dynamic.content.js` and `empty.png` from the site root
  and 404ing, because a root-relative `<base href>` doesn't resolve inside a
  `srcDoc` iframe (the browser falls back to the parent origin's root). Two
  fixes: the injected base is now **absolute** (origin from the request, nginx
  forwarded headers aware), so template assets resolve to
  `/api/templates/<name>/…` and load; and the redundant `<link rel=stylesheet>`
  tags for CSS we already inline are stripped (they re-fetched the same CSS and
  were the most-repeated 404). These 404s were always there — 6.27.0's
  `quietConsole` just stopped burying them under the template's own logs.

## [6.27.1] — 2026-08-25

### Fixed
- **More dark-mode polish:** the matrix "Download XLSX" button (Matrix Export
  panel) now inverts to white in dark like the other primary buttons; dark-mode
  scrollbars are themed so the white square where the matrix grid's scrollbars
  meet is gone; Creative Library masonry tiles get a dark backing so the rounded
  corners no longer show a white matte.
- **Dialog backdrop is neutral, not bluish** — was a blue-tinted `slate-900/40`;
  now a neutral `black/30` behind the same blur, so it doesn't clash with the
  dialog's grey.
- **The MC editor remembers the preview background** (light / checker / dark)
  across opens via `mm6_preview_bg` — it no longer snaps back to white every
  time.

## [6.27.0] — 2026-08-25

### Fixed
- **CRITICAL: the matrix no longer crashes the whole app when a filter matches
  zero rows/columns.** A `t:`/`a:`/`p:`/`s:`/`mc:` filter that pruned an axis to
  empty hit a React "rendered fewer hooks" crash (two `useRef`s sat below the
  empty-axis early return, added in 6.24.0) that white-screened the entire app.
  The refs now sit above the return. (Bug hunt Finding 1)
- **Dark mode gaps closed:** the DCO/nonDCO toggle, the MC-editor tab row, the
  audience/topic property panels, and the feed-export warning/success boxes now
  adapt to dark mode. The feed "Build & Download XLSX" button inverts to white
  in dark like the Creative Library upload button. The sidebar version is grey
  (was a bluish `slate-400`) and the switcher/version sit above the user block
  with no divider line.
- **"N MCs missing previews" badge counts distinct MC labels**, not message
  rows — a single MC spans many rows (one per audience), so the count was
  massively inflated. (Bug hunt Finding 6)

### Added
- **Route-level error boundary** (`(app)/error.tsx`): a render crash on a page
  now keeps the sidebar/shell alive and offers Try-again / Reload instead of a
  blank screen. (Bug hunt Finding 2)
- **ESLint is wired up** (flat config, `react-hooks/rules-of-hooks` at error) —
  the static rule that catches the Finding 1 crash pattern. `npm run lint` runs
  it; the build enforces it. (Bug hunt Finding 3)
- **Grid previews silence the ad template's own console logging.** Creative
  Library tiles pass `quietConsole`, so the ~40-50 debug lines each banner
  prints no longer flood the parent DevTools console (~2400/page). warn/error
  stay; the editor + share gallery keep full logs. (Bug hunt Finding 4)

## [6.26.0] — 2026-08-25

### Added
- **Concentric-circle reveal when switching theme.** Toggling light/dark now
  freezes the page and paints the new theme under a circle that grows from the
  exact point you clicked out to the whole viewport (~0.5s), via the View
  Transitions API. Skipped under `prefers-reduced-motion`, and on browsers
  without the API the theme just flips instantly.

### Changed
- **Sidebar theme toggle + version moved above the user block** (was below Sign
  out); they now sit just above `admin@local`.
- **Sidebar version is a neutral grey again** — it was `text-slate-400`, which
  (unlike the other muted labels at `slate-500`) isn't remapped in dark mode, so
  it kept a bluish tint. Now `text-slate-500`, matching every other muted label.

## [6.25.0] — 2026-08-25

### Added
- **Light/dark theme toggle in the sidebar footer** (adopted from ConfAI2's
  placement). Expanded: a two-position Sun/Moon pill with the version beside it;
  collapsed: a round icon button with the version rotated vertically above it.
  It flips the `.dark` class and writes `localStorage.mm6_theme` per browser —
  instant, no server round-trip.

### Changed
- **The theme (colour-mode) switcher moved out of Settings › Design into the
  sidebar**, and the "System" option was dropped (light/dark only). Design saves
  no longer touch the colour mode, so changing brand colours can't flip your
  theme. The version number also moved from the nav into the fixed sidebar
  footer.
- **Matrix hover crosshair is now a neutral grey** (was blue) — a mid grey in
  light mode, a light grey in dark, clearly darker/lighter than the faint
  gridlines. Single `--mx-cross` token.
- **Dense-view dot clusters are vertically centred** in the row height instead
  of top-aligned, so a cell with one or two dots lines up with its neighbours.

## [6.24.0] — 2026-08-25

### Added
- **Subtle hover crosshair on the matrix.** Hovering a cell now tints the
  border-lines that bound its column (left + right) and its row (top + bottom),
  all the way up/left to the column and row headers, so you can trace which two
  headers a distant cell belongs to. Hovering a header alone lights just that
  one column or row. It works in edit mode too. Only existing border colours
  change (no layout shift) and they fade with a 140 ms transition, so nothing
  flickers. Colour is a single `--mx-cross` token. (M4.1)

### Changed
- **Matrix cells now share one uniform background** whether empty or filled —
  the old empty-cell tint (`bg-slate-50/50` / dark `white/[0.03]`) is gone, so
  every cell sits on the same `bg-surface` base. This is the clean canvas the M1
  "Color by" band will sit on. The `matrix-grid__cell--has-messages` class stays
  as a semantic hook (it has no CSS of its own); edit-mode drop-target rings are
  unchanged. (M3)

## [6.23.1] — 2026-08-25

### Fixed
- **The audience strategy/platform colour strip now sits on the right edge when
  audiences are rows (transposed view), not the bottom.** It was always a
  bottom border, so in the rows-as-audiences layout the strip ran along the
  bottom of the label instead of against the cells. Added right-edge CSS
  variants; `audienceEdgeClasses` picks bottom (audiences as columns) or right
  (audiences as rows).

## [6.23.0] — 2026-08-25

### Added
- **"Hide inactive" checkbox in the matrix corner cell.** The top-left corner
  (next to the transpose toggle) now carries a `Hide inactive` checkbox that
  drops every `INACTIVE` audience column and topic row from the grid on both
  axes. It never hides an MC — only the dimension headers — and is independent
  of the archive toggle. The choice persists in `mm6_matrix_state_v1`.
- **Drag-and-drop reordering of matrix rows and columns in edit mode.** An
  always-visible grip appears (only in edit mode) on the left edge of each row
  header and along the bottom of each column header, above the strategy/platform
  colour border, in every density. Dragging one header onto another persists the
  new order into the existing `orderIndex`. New `POST /api/audiences/reorder` and
  `POST /api/topics/reorder` (both `withSession` + `denyDemo`, audited). The
  reorder permutes the dragged group only within the `orderIndex` slots it
  already occupies, so reordering the visible DCO subset never interleaves it
  with the hidden nonDCO audiences.

### Known limitation
- nonDCO **topic rows** are synthesized from creative names on the fly (no stored
  `orderIndex` since 6.18.0), so they carry no reorder grip. Persisting their
  order needs a dedicated overlay table — deferred to a follow-up (M11 Phase 2).

## [6.22.2] — 2026-08-18

### Fixed
- **Stepping to another card mid-save no longer copies that card's content onto
  the one you left.** A save resolves asynchronously — with global edit on it
  writes every audience copy and can take seconds — and its response rebased the
  editor's snapshot unconditionally. Navigating prev/next while one was in
  flight left the snapshot on the *previous* card while the draft already held
  the new one, so the next autosave diffed the two and wrote the new card's
  entire content (texts, images, styling, trafficking) onto the previous card's
  row and all of its audience copies. The snapshot now only rebases while the
  editor is still on the row that save targeted, and a version conflict on a row
  already navigated away from no longer blocks the card now open. This destroyed
  MC301c's content on 2026-08-17; it has been restored from the audit log.
- **A global edit no longer crosses the DCO/nonDCO axis.** Numbering has been
  axis-scoped since 6.17.0 — a DCO card may share its number with its static
  nonDCO twin — but the fan-out still matched on `(number, variant)` alone, so
  editing one overwrote the other. `findSiblings` and `propagateToSiblings` are
  now axis-scoped, and the editor's "updates N other audiences" count matches
  what actually gets written. 31 `(number, variant)` pairs across 20 MC numbers
  currently live on both axes.

## [6.22.1] — 2026-08-18

### Fixed
- **The removal dialog no longer reads as if it deleted the card.** It said
  "Remove 4 Messaging Cards" and listed MC290a four times, when the selection is
  really four *audience copies* of one card. It now counts per card — "MC290a ·
  4 of 32 audience copies" — and flags with a `LAST COPY` badge plus a red note
  the groups whose last copy is in the selection, which is the only case where a
  permanent delete takes the card's content (texts, images, trafficking) with
  it. Copy counts come from the full message list, so a copy hidden by the
  current filter still counts as keeping the card alive.

## [6.22.0] — 2026-08-17

### Added
- **Bulk removal in the matrix edit mode — archive *or* delete.** The Delete
  button in the edit-mode panel was a disabled "coming in v2" placeholder; it
  now opens a chooser for the selection: **Archive** (soft, `archived_at`,
  restorable via Show archived) or **Delete permanently** (the rows are gone —
  so throwaway PREVIEW copies no longer silt up the archive). New
  `POST /api/messages/bulk-delete` (`mode: archive | purge`) backed by
  `archiveMessages()` / `deleteMessages()`, both all-or-nothing and version-
  checked like the bulk copy/move ops.
- Two named guards on the hard delete: a **measurement-locked row**
  (ACTIVE/INACTIVE/ARCHIVED — the same set that already blocks a move) can only
  be archived, since its PMMID still anchors reporting joins; and deleting the
  **last card carrying a (number, variant)** is refused while creatives back-link
  it (`creatives.mc_number` is a plain column, not an FK, so it would dangle).
  The dialog greys out Delete and names the blocking rows before the request.
- Hard delete writes a **per-row audit entry with the full before-state** — after
  the row is gone the audit log is the only record of what the card was.

### Fixed
- **nonDCO MC numbers are deterministic again — the axis no longer climbs into
  the 800s.** `scripts/rebuild-creatives.ts` took the MC number from the
  filename and fell back to `max(number) + 1` for every file still named `MC0`.
  That fallback ran *after* the product's own rows were deleted, so each rebuild
  re-drew ~300 cards from above the global max and the nonDCO axis drifted
  upward on every run (last state: 333–837). The number now comes from the
  filename, or — for `MC0` files — from the `suggested_mc_number` column of
  `static_creatives_export.csv`. The plan is computed over all products at once
  and is a pure function of the folder + CSV, so a re-run reproduces it exactly;
  a file with neither source aborts the script instead of inventing a number.
  Where the CSV suggested a number another product's filename already claimed
  (324–332), the filename wins and the losing group is re-allocated above the
  top of the nonDCO space (`HITEL 324–329 → 389–394`, `MARKET 330–332 →
  395–397`).
- Erste rebuild result: **688 nonDCO messages / 232 numbers, range 2–397**
  (was 826 rows over 333–837), and `creatives.createdAt` re-backfilled from the
  export CSV's file dates.

### Changed
- Source filenames now carry the real MC number: the `MC0` token was substituted
  with the resolved number in all 1259 affected creatives, in both the Drive
  Leadas originals and the flat mirror the rebuild reads (mtimes preserved). The
  DB followed in place — `uploaded_files.filename`, `creatives.fileName`,
  `messages.image1` and `messages.name` — no re-upload needed, since
  `storage_path` is content-addressed, not name-derived. A dry-run of the
  rebuild now reports `from filename: 3145 · from CSV suggestion: 0` and
  reproduces the same 688 messages over 2–397, which is the self-check that the
  filenames and the DB agree.
- `loadSuggestedNumbers` tolerates a CRLF export — a stray `\r` on the last
  column used to hide `suggested_mc_number` and abort the run.
- `mc_create`'s `mc_number: 'new'` description and the `numbering.ts` comments
  now say what the code has done since 6.20.0: the fresh number is the max + 1
  **on the target audience's axis**, not the global max.

## [6.21.0] — 2026-08-17

Channels-entity epic, part 2 of 2 (S4–S6). Channels are now a first-class
entity, separate from audiences. **Ships with schema migration 0007 + a one-time
data migration — deploy migrate+code in one pass.**

### Added
- **`channels` table + Settings › Channels tab.** nonDCO channels (the nonDCO
  matrix columns) live in their own table `(key, code, label, orderIndex,
  archivedAt)` with full CRUD (`/api/channels`, `/api/channels/[id]`). The new
  Settings tab manages the list — add, rename label, archive/restore. nonDCO
  MCs are still minted only via creative upload.
- **`scripts/migrate-channels.ts`** — one-time move of legacy
  `audiences.channel != null` rows into `channels`, then deletes them from
  audiences (nonDCO messages keep their `audience = "ch_disp"` key and resolve
  through the channels table). Idempotent; also seeds the 6 canonical channels.

### Changed
- **Channels no longer pollute the audiences list.** After migration the
  audiences page is DCO-only. Channel keys still resolve everywhere — numbering,
  pmmid/trafficking, and matrix columns — because `findAudienceByKey` falls back
  to the channels table (presented in Audience shape via `channelToAudience`),
  and the matrix merges channels into its audience list. Creative promotion
  resolves the channel via `findChannelByCode`.

### Removed
- **`scripts/seed-channel-audiences.ts` is retired** (now a deprecation shim
  pointing to `migrate-channels.ts`) — seeding channel-audiences would re-dirty
  the audiences list.

## [6.20.0] — 2026-08-17

Channels-entity epic, part 1 of 2 (the low-risk, no-migration slices S1–S3).

### Added
- **Per-client default template for new DCO MCs.** The Templates page has a
  "Set default" star that marks one template (config key `defaultTemplate`).
  New DCO MCs (real matrix audience) inherit it automatically at create time;
  nonDCO/channel placements stay image-based (no template). Read via
  `readDefaultTemplate` (`templates.ts`), applied in `createMessage`.

### Changed
- **New MCs default to `INCOMING` status.** `createMessage` now sets
  `status: input.status ?? "INCOMING"`, covering the matrix create dialog, MCP
  `mc_create`/`mc_create_batch`, and creative/draft promotion. copy/move keep
  cloning the source status.
- **The nonDCO matrix axis has no edit mode.** Add-MC, add-audience/add-topic,
  and duplicate affordances are gone on the nonDCO axis, and the Edit-mode panel
  is replaced by an info box ("nonDCO MCs are created automatically when you
  upload correctly-named creatives to the Creative Library"). nonDCO MCs are
  minted only by creative upload. `editApi.editMode` is forced off on that axis
  (`MatrixGrid.tsx`, new `matrix-nondco-info` block).

## [6.19.0] — 2026-08-17

### Changed
- **Global edit: status and flight dates are now variant-level, not
  number-level.** Setting a status (or start/end date) on `MC331c` with global
  edit on now fans out only to the other audience copies of `MC331c` — the other
  variants (`MC331a`, `MC331b`) are left untouched. Previously status/dates were
  campaign-level and crossed every variant of the number, so `a` and `b` flipped
  together with `c`. `NUMBER_LEVEL_FIELDS` is now empty; all shared fields
  propagate at the same (number, variant) grain as creative fields
  (`messages.ts`, editor tooltips updated). Reverses the 2026-08-14 two-tier
  decision.

### Fixed
- **Sibling status dots refresh instantly after a global-edit save.** The
  `PATCH /api/messages/[id]?propagate=siblings` response now returns the updated
  sibling rows, and the editor patches them straight into the grid cache instead
  of triggering a full `/api/messages` refetch. The other audiences' status dots
  no longer lag several seconds behind the edited cell (`messages/[id]/route.ts`,
  `MessageEditor.tsx`). Cross-tab sync still flows over the SSE broadcast.

## [6.18.0] — 2026-08-17

### Changed
- **nonDCO matrix topic rows are synthesized on the fly, not stored.** The DCO
  `topics` table is reserved for curated DCO topics again; the nonDCO axis now
  derives its row headers directly from the creative-backed messages (each
  message's `topic` = the creative-name keyword, product from the `<PRODUCT>_`
  prefix). `rebuild-creatives.ts` no longer creates a topics row per creative
  keyword — it carries the topic string on the message only. The ~322
  image-derived topics were removed from the table (`MatrixGrid.tsx`).

### Changed
- **MC numbering is now axis-scoped (DCO vs nonDCO).** The "a number never spans
  topics" invariant is enforced only within the target audience's own axis
  (DCO = `audiences.channel IS NULL`, nonDCO = channel set). A DCO MC and its
  static nonDCO twin may therefore share the same MC number in different topics,
  while within either axis a number still maps to a single topic
  (`createMessage`). Two new tests cover the cross-axis pairing and the
  within-axis rejection.

### Fixed
- **`rebuild-creatives.ts` preserves filename MC numbers for DCO-paired
  creatives.** nonDCO messages are now direct-inserted (pmmid + trafficking via
  the real generators) so a creative keeps its filename number even when a DCO
  card already holds it, and a number can carry different variants across channel
  cells. The script is also idempotent — it drops a product's existing nonDCO
  messages before regenerating.

### Added
- **nonDCO static-MC preview size switcher.** The template-less creative
  preview now lists the creative's real stored sizes (all `creatives` rows
  sharing the MC number+variant) in the size dropdown; switching a size shows
  that size's file. Backed by a new scoped route `GET /api/creatives/by-mc?
  number=&variant=` and `listCreativesByMc`. The preview box matches the
  Creative Library dialog — checker background by default, background toggle,
  no template/animation controls (`MessageEditor.tsx`, `PreviewPane.tsx`).

## [6.15.2] — 2026-08-17

### Fixed
- **nonDCO static-image MC preview showed template controls.** For a
  template-less creative MC the preview toolbar rendered the DCO size dropdown
  (300x250 / 300x600 / …), Skip-animation and Image-preview toggles — all
  meaningless for a static image. In static mode the toolbar now shows only the
  creative filename + background toggle, and the viewport is a plain
  Creative-Library-style image box (`PreviewPane.tsx`).

### Changed
- **`rebuild-creatives.ts` sets `product` on generated nonDCO topics.** Without
  it the auto-created topics had `product = NULL`, so selecting the product in
  the matrix filter dropped every nonDCO row. (The already-generated LTP topics
  were back-filled directly.)

### Fixed
- **nonDCO matrix vanished when a product was selected.** The 6 nonDCO channel
  audiences (`ch_disp`…`ch_yt`) carry `product = NULL` (they are shared,
  product-agnostic channel columns), so the product filter pruned all of them
  and left the grid empty. The product filter now narrows only the topic (row)
  axis in nonDCO mode; the channel columns always stay, matching DCO where each
  audience does carry a product (`MatrixGrid.tsx`).

## [6.15.0] — 2026-08-17

### Added
- **Quick-select links in filter dropdowns.** New opt-in `quickSelect` prop on
  `MultiPill` renders a small grey link row above the checkbox list. The Status
  pills (matrix toolbar + audiences/topics/texts grids) get `Select all / none`.
  The creative-library Size pill gets `default / social / iab / none`:
  `default` = 300x250 + 1080x1080, `social` = 1080x1080 + 1200x628, `iab` =
  300x250 + 300x600 + 640x360 + 970x250, `none` flips the whole list between
  all-selected and cleared. Named presets toggle only their own sizes, so
  `social` and `iab` stack instead of replacing each other; presets naming
  sizes absent from the library are hidden rather than rendered inert.
- **Edit-mode hint in the matrix side panel.** One grey line above the
  Enter/Exit button naming what the mode unlocks (add/duplicate topics and
  audiences, add/copy/move Messaging Cards) — the add and duplicate
  affordances only exist inside edit mode, which was not discoverable.

## [6.14.0] — 2026-08-16

### Changed
- **Text-formatting rules now require an exact field-value match.** Rendering
  previously replaced any substring occurrence of `text_original` anywhere in
  the banner HTML, so a rule created on a shorter copy could silently inject
  its formatting (e.g. `<br>`s) into longer texts that merely contained it —
  invisible in the editor, which only lists rules matching the whole field
  value. Rules now apply at placeholder resolution and only when
  `text_original` equals the entire resolved value; size-scoped rules win over
  universal ones (same precedence as feed-export spans). Feed export was
  already exact-match and is unchanged.

## [6.13.1] — 2026-08-15

### Changed
- **Audience-header platform colors separated.** The two edge colors were too
  close on screen: AdForm is now bright teal `#03c9ab`, DV360 grass green
  `#43970b`.

## [6.13.0] — 2026-08-15

### Changed
- **Global edit: status + flight dates now propagate NUMBER-wide.** With global
  edit on, `status`, `startDate` and `endDate` sync to every live row of the
  MC number — all variants included — while creative fields (headline, copies,
  images, styles, template) keep propagating only to the audience copies of
  the same variant. Other-variant rows receive no trafficking rewrite. Editor
  tooltips updated to describe the two tiers.

### Added
- **`--text-disabled` design token** (light `#cccccc` / dark `#4d4d4d`,
  Tailwind `text-text-disabled`) — one step paler than tertiary; the INACTIVE
  matrix-header marking now uses it.
- **Strategy/platform edge on audience headers.** Bottom border on matrix
  audience headers: width encodes strategy (prospecting 3px / remarketing
  5px), color the buying platform (DV360 dark green / AdForm teal). Channel
  (nonDCO) audiences stay plain; works in both grid orientations.

## [6.12.2] — 2026-08-14

### Changed
- **Inactive audiences/topics are visually marked in the matrix.** Column and
  row header text of INACTIVE audiences/topics renders pale gray
  (`text-text-tertiary`, dense vertical labels included); header background
  and behaviour unchanged.

## [6.12.1] — 2026-08-14

### Fixed
- **MC editor no longer conflicts with itself during autosave.** Slow typing
  (especially in style / image-name fields, whose keystrokes queue extra
  render/proxy requests ahead of the PATCH) could fire two overlapping saves
  with the same `If-Match`, so the second 409'd and the editor showed
  "Someone else saved changes…" and halted autosave. Saves are now strictly
  serialized (in-flight guard, drift re-armed against the fresh snapshot;
  manual Save double-click included), the stale-tab check ignores older rows
  echoed back by the editor's own SSE invalidate (only a genuinely NEWER
  version counts as a peer edit), and seven stale-closure `setDraft` spreads
  became functional updates. Real two-tab conflict detection is unchanged.
- **`seed-channel-audiences` script crash on the box** — unawaited
  `getActiveClient()` (SQLite→PG cutover leftover) made `client.id` undefined
  (`UNDEFINED_VALUE`). Nine sibling scripts carry the same latent bug —
  triaged as a NOW roadmap item (retire-vs-fix per script).

## [6.12.0] — 2026-08-13

### Added
- **Agentic test-creative production over MCP.** New `generate_test_creative`
  tool stages a draft creative OUTSIDE the matrix (new `draft_messages` table —
  no audience/topic/MC number) from a template + content fields + uploaded
  image filenames + a size list, then renders each size to a PNG asynchronously
  on the shared server-side Chromium. Agents poll `draft_status` for
  percent/elapsed/per-size preview URLs (migration `0006`).
- **Draft MCP tool set.** `list_drafts`, `draft_get`, `draft_status` and the
  `show_draft_previews` Apps-SDK gallery widget (reusing the MC previews
  widget) are read-scope; `generate_test_creative`, `draft_delete` (hard
  delete incl. preview PNGs) and `draft_promote` (into a matrix cell via the
  standard numbering/PMMID/trafficking pipeline, back-linked through
  `promoted_message_id`) are full-scope.
- **Drafts page.** Thin `/drafts` view (sidebar: Drafts) with masonry preview
  tiles, live render-progress polling, and a detail dialog offering Promote
  (audience + topic picker) and Delete. Public PNG serve route
  `/api/draft-previews/[id]` mirrors `/api/previews/[id]`.

### Changed
- **Preview shooter generalized.** `preview-shooter.ts` now exposes a generic
  `shootItems` (persistence supplied per item); `shootPreviews` keeps its
  exact signature and behaviour for message previews. Draft renders queue on
  the same one-Chromium mutex as message preview shoots.

## [6.11.0] — 2026-07-22

### Added
- **DCO / nonDCO matrix axis.** A segmented toggle in the matrix header switches
  the grid between DCO (template-driven messages) and nonDCO (static image
  creatives). The two worlds partition cleanly on `audiences.channel` (NULL vs a
  prodlist channel), so DCO never shows the channel columns and vice versa. The
  choice persists in `mm6_matrix_state_v1`.
- **Static creatives become first-class MCs.** A nonDCO MC is a template-less
  `messages` row (`image1` = the creative file), so it gets an MC number and is
  addressable everywhere — including MCP `list_mc` / `mc_get` with zero MCP
  changes. Preview surfaces (grid tiles + the editor pane) render the image
  directly instead of attempting an HTML render.
- **`creative_promote` MCP tool.** "Matrixize" an uploaded creative into a nonDCO
  MC: creates the message on the channel-audience at an auto-derived topic (from
  the filename, freeze-safe reuse-before-create) and back-links the creative via
  `mc_number`/`mc_variant`. Channel comes from an explicit arg or a prodlist
  familyKey match.
- **Prodlist ingest (FR-A, deliverable-grain).** New `prodlist_rows` table with
  `list_prodlist` (read) + `prodlist_upsert` (idempotent batch write) MCP tools —
  the source of the 6 channel-audiences (DISP/SOC/PRG/GSN/GNW/YT) and of the
  creative→channel classification.
- **`audiences.channel` column** + `scripts/seed-channel-audiences.ts` to seed the
  6 channel-audiences for a client.

## [6.10.0] — 2026-07-22

### Changed
- **MCP report tools accept a plain ISO `from` date.** `report_performance` and
  `get_mc_reporting` previously matched `from` by exact string against the stored
  `period_from` (`"01/06/2026 00:00:00"`, DD/MM/YYYY), so an agent passing ISO
  (`2026-06-01`) got a silent empty result that looked like "no data". A shared
  `resolvePeriodFrom` helper now normalizes DD/MM/YYYY ↔ ISO, and `get_mc_reporting`
  returns an error listing the available periods (instead of a silent empty) when
  `from` matches nothing.

### Removed
- **`list_mc` `monitoring_status` filter.** It queried the legacy `reporting`
  table, which the current AdForm pipeline never populates (and `monitoring` has
  no status column), so the filter always returned zero rows — a trap that
  misled agents into thinking "no active MCs". Removed the parameter, its dead
  code path, and the description mention.

## [6.9.0] — 2026-07-21

### Added
- **Add an audience/topic straight from the matrix (W1.3).** In edit mode the
  grid grows an MM5-style trailing add cell at the end of each axis — a wide
  whole-cell `+` column for the column axis and a tall `+` row for the row axis;
  clicking it creates a header with a default name (key auto-generates
  server-side) via the existing `POST /api/{audiences,topics}` route, refetches,
  and opens the header dialog for an immediate rename.
- **Duplicate an audience/topic straight from the matrix headers (W1.4).** In edit
  mode, hovering an audience or topic header shows a Duplicate button that clones
  the header (suffixed key + name, no cells) via the existing
  `/api/{audiences,topics}/[id]/duplicate` route and refetches the grid. Failures
  surface in the edit-mode error banner.

### Changed
- **The in-cell "New MC" affordance now shows in dense view too (W1.2).** Dense
  cells are too narrow for the `+ new` pill, so they get a small round `+` icon
  button (revealed on cell hover) — consistent with the wider densities.

### Fixed
- **Matrix status dots now follow the Design-tab colour tokens (W0.1).** The
  matrix grid, feed, message editor, header dialog and status-filter swatches
  read `STATUS_COLOR`, which mapped each status to a hardcoded Tailwind `bg-*`
  class — so editing status colours in Settings → Design had no effect on the
  matrix. `STATUS_COLOR` now points at the CSS-var-backed `.status-dot--*`
  classes (single source of truth). Also fixed a latent gap: `lookAndFeelToCssVars`
  never emitted `--status-archived`, so ARCHIVED dots were unstyled on first paint.

## [6.8.0] — 2026-07-21

### Fixed
- **`get_mc_reporting` was querying the empty `reporting` table** and returned
  `{label:null, banners:[]}` for every input. It now reads the `monitoring` table
  (the live report source), so it actually returns data.

### Changed
- **`get_mc_reporting` gains MC number/variant lookup + richer output.** Look up by
  `mc_number` (+ optional `variant`, the reliable key) or `mc_label` (a message
  PMMID is resolved to its number+variant, since the monitoring PMMID carries an
  extra `-l_<lineitem>` suffix; a full monitoring PMMID matches exactly). Optional
  `from` scopes to one report period. Returns `{ mc, matched_rows, totals,
  by_variant, by_size, by_audience }`, each a `{impressions,clicks,cost,
  conversions,ctr}` block, summed across the audience cells a number+variant spans.

## [6.7.5] — 2026-07-21

### Fixed
- **`show_mc_previews` widget height, take 2.** ChatGPT measures the `#root`
  element height, not the body, so OUTER (body) padding is not counted. Frame
  spacing is now inner margins on the title (`1rem 16px`) and gallery (`1rem`),
  with `#root { display: flow-root }` so those inner margins are contained and
  stretch `#root` to the correct height.

## [6.7.4] — 2026-07-21

### Fixed
- **`show_mc_previews` widget spacing + height, together.** `display: flow-root`
  on the body makes it a block-formatting context, so inner margins are contained
  and counted in the height the Apps SDK reports (a bottom margin previously
  escaped the body, causing dead space). Restored the 1rem spacing around the
  title and between cards, with a 1.5rem body-padding frame.

## [6.7.3] — 2026-07-21

### Fixed
- **Preview dedup now keeps the NEWEST reshot copy of a fan-out variant.** The
  same MC number+variant lives in several audience cells, each with its own
  preview row regenerated at different times. The `(variant, size)` dedup picked
  the first by message id, which could be a stale copy while a fresher one exists
  (e.g. MC244d 300x250 served the 2026-07-12 render instead of 2026-07-21).
  `show_mc_previews` and `get_mc_preview_files` now order by `updated_at` desc, so
  the most recently reshot copy wins.
- **`show_mc_previews` widget height.** Removed the outer 1rem margins on the
  title/gallery — a bottom margin is not counted in the height the Apps SDK
  reports, which left dead space under the widget. Spacing now comes only from the
  body padding, which also lines the title up with the cards.

## [6.7.2] — 2026-07-21

### Fixed
- **Preview URL cache-buster now uses `updated_at`, matching the matrix editor.**
  The MCP tools previously keyed `?v` on a hash of the storage key, a different
  scheme from the UI's `?v=<updated_at>` — so the same preview had two URLs and
  two cache entries. All preview URLs (`list_mc`, `mc_get`, `show_mc_previews`,
  `preview_generate`) now use the row's `updated_at` (bumped on every reshoot),
  identical to `MessageEditor.tsx`, so one cache entry is shared and a regenerate
  reliably invalidates it.

### Changed
- `show_mc_previews` widget: the title gets the same 1rem margin as the gallery so
  it lines up with the cards.

## [6.7.1] — 2026-07-21

### Changed
- **`show_mc_previews` polish.** `sizes` now DEFAULTS to `["300x250"]` (pass other
  sizes explicitly, or `["all"]` for every size). Title no longer uses an em-dash:
  a single variant shows `MC244d · <name>`, multiple distinct variants list their
  labels (`MC244b, MC244c, MC244d`) since their names differ. Widget: 1rem gallery
  margin, and each preview is now a link that opens the full-size image in a new
  tab.

## [6.7.0] — 2026-07-21

### Added
- **`show_mc_previews`: size + multi-variant selection.** New optional inputs
  `sizes` (e.g. `["300x250"]` to show ONE size), `variants` (e.g. `["b","c","d"]`
  to show several distinct cards side by side). Preview items now carry a `label`
  (`MC244b`) so variants are distinguishable in the gallery. Dedup is now by
  `(variant, size)` — a variant fanned out across audiences collapses to one, but
  distinct variants each stay (previously same-size distinct variants were wrongly
  collapsed). Same `(variant, size)` dedup applied to `get_mc_preview_files`.

## [6.6.1] — 2026-07-21

### Fixed
- **Preview URLs are cache-busted** (`?v=<hash-of-storage-key>`) in `list_mc`,
  `mc_get`, `show_mc_previews` and `preview_generate`. The preview row id is stable
  across regenerates while the bytes change, so the old URL kept serving the
  pre-fix image from the browser / CDN / ChatGPT image-proxy cache — regenerating
  "didn't take". The hash flips exactly when the stored image changes. (Note:
  template / THM / copy edits don't bump `messages.version`, so a plain
  `preview_generate` treats those sizes as fresh — pass `force: true` to reshoot.)
- **`show_mc_previews` widget: dark-mode header + duplicate previews + layout.** The
  gallery name/labels track the ChatGPT theme (theme-aware CSS vars via
  `prefers-color-scheme`) instead of a hardcoded dark color invisible on dark
  backgrounds. Previews are deduped to one per size — a card fanned out across N
  audience cells no longer shows each size N times (same size-dedup applied to
  `get_mc_preview_files`). Layout: 2rem padding, masonry (CSS multi-column) instead
  of a fixed grid, and no reserved scrollbar gutter (grows to content height).

## [6.6.0] — 2026-07-21

### Added
- **MCP: `show_mc_previews` OpenAI Apps SDK render widget.** A read-only tool that
  returns `structuredContent { name, previews:[{size,url}] }` (absolute, public
  preview URLs) plus a registered UI resource (`ui://widget/mc-previews.html`,
  `text/html;profile=mcp-app`) so ChatGPT / MCP Inspector render the previews as an
  inline `<img>` gallery. Wired via `_meta.ui.resourceUri` +
  `openai/outputTemplate`; the widget CSP `resourceDomains` is set to the deploy
  origin. Non-widget clients (e.g. Claude) still get the structuredContent + a text
  summary. Declared the server `resources` capability. Complements
  `get_mc_preview_files` (raw bytes for model vision) — this one is the human-facing
  visual card.

## [6.5.0] — 2026-07-21

### Added
- **MCP: image-content file tools for vision analysis.** `get_mc_preview_files`
  returns rendered MC preview screenshots as **native MCP image content** (inline
  image/png bytes, not an auth-token URL) — identify by mc_label or
  mc_number(+variant/audience_key), optional `sizes` filter, multiple sizes per
  call, each image preceded by a naming text line. `get_media_file` returns an
  uploaded asset or creative (by `file_name`, optional `category`) as native
  image content. Both are read-scope; guards: 8MB per-file inline cap, ≤16
  previews per call, non-image files rejected with their mime type.

## [6.4.0] — 2026-07-21

### Changed
- **MCP `mc_get`: preview_urls + number/variant lookup.** Now returns each MC
  with its `preview_urls` map (same shape as `list_mc`), and looks up by EXACTLY
  ONE of `mc_label` (PMMID) or `mc_number` (optionally narrowed by `variant`).
  Since a number can span several cells/variants (card fan-out is a copy), the
  result is now **always an array** (was a single object/null); `include_archived`
  added, archived rows excluded by default.

## [6.3.0] — 2026-07-21

### Added
- **MCP: monitoring performance read tools.** `report_performance` aggregates
  imported monitoring reports by **product × platform**, each split into matched
  vs unmatched (matched = report row resolved to a matrix message), with
  impressions / clicks / cost / ctr per bucket plus per-cell and grand totals.
  Defaults to the newest report period; `from` selects another; optional
  `product` / `platform` filters. `list_report_periods` lists the available
  report periods (newest first, with per-period totals) so an agent can discover
  which `from` values exist. Both are read-scope tools.

## [6.2.0] — 2026-07-21

### Changed
- **MCP: replaced `creative_create` with `creative_upload`.** The `6.1.0`
  `creative_create` only wrote a metadata row and could not attach a file, so it
  produced blank Creative Library tiles (the tile renders from the uploaded file by
  `fileId`; `asset_upload` stores `category:"asset"` files, which the Creative Library
  does not list). `creative_upload` mirrors `asset_upload` — accepts `data_base64` /
  `source_url`, stores bytes as `category:"creative"`, then creates the linked
  `creatives` row (with optional `mc_number` / `mc_variant` to bind it to a matrix
  cell). `creative_update` / `creative_remove` / `creative_restore` are unchanged.

## [6.1.0] — 2026-07-21

### Added
- **MCP: Creative Library tools.** `list_creatives` (read; case-insensitive
  `file_name_contains` / `visual_keyword_contains` LIKE search, exact
  `brand`/`product`/`type`/`mc_number` filters, `include_archived`, `limit` ≤ 1000;
  each row returns `id` + `version`) plus the write set `creative_create` /
  `creative_update` / `creative_remove` (archive) / `creative_restore` (scope `full`
  only, `id` + `version` optimistic lock, rate-limited, audited). Closes the gap where
  the `creatives` table had a full entity layer and REST route but no MCP surface —
  unlike assets (`list_assets`) and messaging cards (`list_mc`).
- Settings → MCP tab: a "Creative library" group in the tool listing so the four CRUD
  tools render together (`list_creatives` lands under "List & read").

## [6.0.0] — 2026-07-21

_First numbered release — graduation from `6.0.0-pre`._

### Changed
- **Database: migrated from SQLite to a self-hosted Supabase Postgres on Hetzner.**
  Local development and the live deploy now read/write the same database, so local
  testing runs against live data. Kept Drizzle ORM; switched the dialect from
  `sqlite-core` to `pg-core` and the driver from `better-sqlite3` to `postgres-js`.
  The data-access layer is now async end to end (entities, lib, ~60 route handlers,
  the MCP server, and Server Components).
- Timestamp columns keep their exact SQLite text format (`YYYY-MM-DD HH:MM:SS`, UTC)
  via a shared `nowUtc` default, so no stored values drift across the move.
- Test harness now targets a shared `mm6_test` Postgres database (migrate-once +
  `TRUNCATE … RESTART IDENTITY` per test); integration test files run strictly
  serially (`fileParallelism: false`).

### Added
- `src/lib/entity-route.ts` — a CRUD route factory (`makeCollectionRoute` /
  `makeItemRoute` / `makeRestoreRoute` / `makeDuplicateRoute` / `makeHardDeleteRoute`)
  that collapses 19 previously byte-identical entity-CRUD route files.
- `scripts/backfill-to-pg.mjs` — one-shot SQLite→Postgres data backfill (idempotent,
  preserves ids + timestamps, resets identity sequences).
- AsyncLocalStorage transaction context in `src/db` so entity functions that use the
  module-global `db` participate in an enclosing `db.transaction(...)` — keeping batch
  MCP tools, snapshot restore, and keyword reorder atomic on Postgres.

### Fixed
- Snapshot restore now resets identity sequences after re-inserting rows with explicit
  ids (SQLite advanced them implicitly; Postgres does not).
- Unique-violation detection uses SQLSTATE `23505` (postgres-js wraps the error in a
  `DrizzleQueryError`, so the constraint text is on `.cause`, not `.message`).
- XLSX dry-run import threads the transaction handle so a "dry" run cannot leak writes;
  keyword imports use `onConflictDoNothing()` (a failed statement aborts a whole
  Postgres transaction, unlike SQLite).
- `count(*)` aggregates cast to `::int` / `::float8` to avoid bigint-as-string results;
  list orderings gained id tiebreakers for second-precision timestamp ties.

### Removed
- The `better-sqlite3` runtime path (`getSqlite`) and the SQLite Drizzle migrations
  (replaced by a single generated Postgres migration).

### Notes
- The 13 one-off `scripts/*` (dev/seed/maintenance) still reference the removed SQLite
  handle and are excluded from the app build's type-checking; they need an async pass
  before use.

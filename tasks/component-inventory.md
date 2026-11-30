# MessagingMatrix v6 — Component Inventory & Naming

> **Scope.** Minden képernyő minden azonosítható UI egysége + a kereszt-screen újrahasznosítható elemek listája. Minden egységhez egy javasolt **emberileg olvasható BEM-szerű név**. Ezek lesznek a kapaszkodók egy következő fázisban a CSS-extraction / design-system munkához.
>
> **Tailwind érintetlen marad.** A class-okat *mellé* tesszük, nem helyette. Pl. egy gomb így nézhet ki később:
> ```tsx
> <button className="toolbar-btn flex items-center gap-1.5 rounded-md ...">
> ```
>
> **Naming convention.**
> - **Block:** kebab-case főnév (`matrix-grid`, `message-editor`, `right-toolbar`)
> - **Element:** `block__element` (`matrix-grid__cell`, `right-toolbar__toggle`)
> - **Modifier / state:** `block--state` vagy `block__element--state` (`right-toolbar--collapsed`, `tab-bar__tab--active`)
> - **Page root** = a screen szemantikus neve, prefix nélkül (`matrix`, `creative-library`, `assets-library`, `template-editor`, `login`, `monitoring`, `users`, `settings`)
> - **Globalisok prefix nélkül** (pl. `multi-pill`, `input-box`, `toolbar`)

> **Resolved döntések (2026-04-26):**
> 1. ❌ `page-` prefix nem kell — page root = screen neve
> 2. ✅ `creative-tile` + `asset-tile` egyesítve → `media-tile`
> 3. ✅ `toolbar` a globalis név (nem `page-toolbar`)
> 4. ✅ Templates editor headerje **külön** speckó név (`template-editor__header`), nem `toolbar`
> 5. ✅ `custom-dropdown` most felkerül minden `<select>`-re
> 6. ✅ Status color modifierek (`status-dot--incoming` stb.) NEM most — Phase 7 settings/design-system fázisra marad. Most csak alap `status-dot` / `status-badge` class.

---

## 0. Globalis / újrahasznosítható elemek

Ezek minden képernyőn ismétlődnek. **Ezeknek lesz a legtöbb haszna ha külön CSS-be kerülnek** — a többi class egyelőre csak hook a kódban.

| Globalis név | Mit takar | Jelenleg hol | Megjegyzés |
|---|---|---|---|
| `app-shell` | Root flex container (sidebar + main + right-toolbar) | `(app)/layout.tsx` | – |
| `app-sidebar` | Bal oldali fix navigation | `_components/Sidebar.tsx` | – |
| `app-sidebar__nav-link` | Egy nav link a sidebarban | Sidebar.tsx ~66–86 | – |
| `app-sidebar__user-profile` | Profil + logout footer | Sidebar.tsx alja | – |
| `right-toolbar` | Jobb oldali kollabálható panel | `_components/RightToolbar.tsx` | shared |
| `right-toolbar--collapsed` / `--open` | Állapot modifier | RightToolbar.tsx | – |
| `right-toolbar__header` | Felső h-12 sáv (cím + toggle) | RightToolbar.tsx 54–66 | – |
| `right-toolbar__title` | "Toolbar" hardcoded label | RightToolbar.tsx 56 | – |
| `right-toolbar__toggle` | Pin-elt toggle gomb (PocketKnife) | RightToolbar.tsx 58–65 | – |
| `right-toolbar__body` | Scrollable belső region (title + content) | RightToolbar.tsx 67 | – |
| `right-toolbar__section-title` | Opcionális prop-driven szekció címke | RightToolbar.tsx 69–71 | – |
| `right-toolbar__content` | Children-render slot (collapsed-aware layout) | RightToolbar.tsx 73–80 | – |
| `dimension-edit-panel` | Right-toolbar edit panel az audiences/topics/texts gridhez (action selector: bulk-set / duplicate / delete) | `_components/DimensionGrid/DimensionEditPanel.tsx` | a régi floating `bulk-edit-panel`-t váltja le |
| `dimension-edit-panel__title` / `__count` | Felső caps cím + "N selected" | DimensionEditPanel.tsx | – |
| `dimension-edit-panel__actions` | Action tab row (3 gomb) | DimensionEditPanel.tsx | – |
| `dimension-edit-panel__action-btn` | Egy action tab | – | – |
| `dimension-edit-panel__action-btn--bulk-set` / `--duplicate` / `--delete` | Variánsok | – | – |
| `dimension-edit-panel__action-btn--active` | Aktív tab (sötét bg) | – | – |
| `dimension-edit-panel__form` | Aktív action belső formja (field+value / hint+button) | – | – |
| `dimension-edit-panel__label` | Caps mini label (`Field`, `Value`) | – | – |
| `dimension-edit-panel__hint` | Magyarázó text (regex pattern, hard delete refusal) | – | – |
| `dimension-edit-panel__apply` | Apply / Duplicate / Delete CTA | – | duplicate=primary, delete=`--danger` (rose) |
| `dimension-edit-panel__apply--danger` | Delete variáns | – | – |
| `dimension-edit-panel__results` / `__results-list` | Bulk run eredmény (`N ok, M failed` + per-row hibalista) | – | – |
| `dimension-edit-panel__clear` | "Clear selection" lábgomb | – | – |
| `dimension-edit-panel__collapsed-icon` / `__collapsed-badge` | Collapsed right-toolbar állapotban: csak pencil ikon + N badge | – | – |
| `structure-tab__section--key-patterns` | Settings → Structure → Key patterns szekció (audienceKey + topicKey text input + `join(...)` info) | `_structure/StructureTab.tsx` | a `structure-tab__section--feed-patterns` előtt él |
| `dimension-grid__cell--frozen` | Key cella amikor `row.mcCount > 0` (auto-key fagyasztva mert MC referenciázza) | `DimensionGrid.tsx` Cell | lock ikont rendel mellé |
| `dimension-grid__cell-lock` | Lock-ikon a frozen key-cellában | DimensionGrid.tsx | – |
| `toolbar` | Sticky top bar (search + filterek + akció gombok) | MatrixToolbar, CL toolbar, Assets toolbar | 3 helyen ismétlődő pattern |
| `toolbar__title` | Cím a toolbar bal oldalán | CL, Assets | – |
| `toolbar__filters` | Filter pill-ek konténere | mindenhol | – |
| `toolbar__actions` | Jobb oldali akció gombok (Clear, Upload, …) | mindenhol | – |
| `multi-pill` | Multi-select filter pill (badge + dropdown) | `_components/MultiPill.tsx` | shared, kontrolállt open state |
| `multi-pill__button` | A pill maga (label + count badge) | MultiPill.tsx 38–49 | – |
| `multi-pill__badge` | A kijelölés badge-e: 1–2 kijelölésnél a **értékek** (`HK, SZK`), 3+-nál a **szám** (tooltipben az értékek) | MultiPill.tsx | `describeSelection()` dönt; `max-w-[12rem] truncate` |
| `multi-pill__badge--values` | Modifier az érték-formára (1–2 kijelölés) | MultiPill.tsx | a szám-forma modifier nélkül marad |
| `multi-pill__menu` | Lefelé nyíló popover | MultiPill.tsx 50–74 | – |
| `multi-pill__option` | Egy checkbox + label sor | MultiPill.tsx 55–70 | – |
| `multi-pill__count` | Opciónkénti darabszám a sor jobb szélén (`ml-auto text-xs tabular-nums text-slate-400`) | MultiPill.tsx | csak ha `optionCounts` prop van; Status-szűrő: MC-szám a szűrt eredményben |
| `multi-pill__bulk` | Quick-select fejlécsor a menü tetején (`text-[10px] text-slate-500`, alul `border-slate-100`) | MultiPill.tsx | csak ha `quickSelect` prop van |
| `multi-pill__bulk-link` | Egy kattintható link (`underline hover:text-slate-900`), ` / ` elválasztóval | MultiPill.tsx | Status: "Select all / none"; Creative library Size: "default / social / iab / none" |
| `custom-dropdown` | Stílusozott `<select>` (státusz, méret, template, MC stepper) | sok helyen raw `<select>` Tailwind class-okkal | most felkerül mindenre |
| `input-box` | Text / search input wrapper (vagy maga az input ha nincs ikon) | mindenhol (search-ek, form input-ok, login) | – |
| `input-box--with-icon` | Wrapper modifier mikor bal-oldali ikon van | CL toolbar | – |
| `input-box__icon` | A bal-oldali ikon az input-box belsejében | – | – |
| `input-box__field` | A tényleges `<input>` elem a wrapper-ben | – | – |
| `toolbar__count` | Számláló a toolbar-ban (visible/total) | CL toolbar, Assets toolbar | – |
| `app-brand-tag` | A tenant azonosítója minden lap-toolbar elején, a lap neve ELŐTT. **Közvetlen toolbar-gyerek**, nem a cím `items-baseline` csoportjában: a logó 1,7rem, magasabb a szövegnél, és egy baseline-csoport a legmagasabb tagjával nő — a lap neve a sor tetejére került volna. Korábban a sidebar brand-sávjában ült és a dashboardra vitt vissza; a dashboard azóta saját nav-itemet kapott, ez már csak identitás, nem link. | `_components/AppBrandTag.tsx`, 10 toolbar | az értéket a `BrandProvider` adja az `AppShell`-ből (SSR) |
| `app-brand-tag__logo` | A cobrand logó, ha a tenant bekapcsolta. Fehérre festett SVG (`public/erste.svg`, `public/telekom.svg`) — light módban `invert`, dark módban `dark:invert-0`. | AppBrandTag.tsx | csak monokróm jelre igaz; többszínű logóhoz külön light/dark pár kellene |
| `app-brand-tag__name` | A kliens neve, ha nincs cobrand logó | AppBrandTag.tsx | – |
| `icon` | Minden ikon ezt viseli — a `<Icon name="…">` regiszteren át (`src/app/_icons/`). A 68 fájl közvetlen `lucide-react` importja megszűnt; a család tenantonként vált (`lookAndFeel.iconSet`). | `_icons/Icon.tsx` | a név szemantikus (`close`, `delete`, `spinner`), nem a lucide-é |
| `icon--core` | Streamline Core ikon jelölője. A Core 14-es gridje kitölti a dobozt, a lucide 24-esében ~2px belső margó van → `padding:1px` a kiegyenlítés (`globals.css`). | generált `families/core-line.tsx` | csak Core családon |
| `icon--bold` | A „kiválasztva" pipa vastagabb vonala. lucide-on `strokeWidth={3}` prop, Core-on CSS. | `<Icon bold />` | 10 helyen |
| `icon-credit` | Streamline CC BY 4.0 forrásmegjelölés. Csak akkor renderel, ha a tenant Core családon van. | `_icons/IconCredit.tsx` | Settings › About + publikus share lábléc |
| `design-tab__preview` (+ `__preview-title` / `__preview-weights` / `__preview-icons` / `__preview-icon`) | Élő minta az Identity szekcióban: page title a választott fonttal, a három súly, és a menü/dialógus ikonjai a választott készlettel. | `settings/_design/DesignTab.tsx` | a font a `--font-base`-ből jön (nincs inline font-family); az ikon-sor saját `IconSetProvider`-t kap, hogy mentés előtt is váltson |
| `matrix-grid__header-product` (+ `--vertical`) | Product-chip a topic-sor és audience-oszlop fejlécén, ha a rács több terméket fog át. Ugyanaz a chip, mint a `drafts-tile__product`. | `matrix/GridView.tsx` | dense oszlopban függőleges, a név alatt |
| `form-field` | Label + input wrapper | MessageEditor `Field` 610–626, CL `Field` 811–826, login | inline duplikátum, később hoisting |
| `form-field__label` | A felső label szöveg | – | – |
| `form-field__hint` | Optional helper text alul | MessageEditor Field | – |
| `form-grid` | 2-oszlopos form rács | MessageEditor minden tab, CreativeMetadataForm | – |
| `toolbar-btn` | Gomb ami toolbarban él (nem primary CTA) | minden toolbar | – |
| `preview-pane__static-video` | A statikus (nonDCO) preview videó-ága; `__static-img` a kép-ág. A viewport fölötti scroll/swipe körbelépteti a méretet. | `PreviewPane` | – |
| `toolbar-upload` + `__header` / `__help` / `__dropzone` (`--over`) / `__btn` | A jobb-toolbar alján ülő feltöltés. Összecsukva a régi primary ikon-gomb (a lap saját dialógusát nyitja), kinyitva maga a drop zone. Nincs benne upload-logika — `onActivate` + `onFiles`. | Monitoring, Assets, Creative Library | a pozicionálás (`mt-auto`) a hívóé, mint az `ArchiveToggle`-nél |
| `toolbar-btn--primary` / `--danger` / `--icon-only` | Variánsok | – | – |
| `toggle-btn` | Pressed / unpressed gomb | MatrixGrid `ToggleBtn` 255–277, CL `ToggleBtn` 430–451 | inline duplikátum |
| `toggle-btn--active` | Aktív állapot | – | – |
| `toggle-group` | Flex row toggle-btn-ekből | MatrixGrid ViewControls, CL ViewControls, MessageEditor TemplateTab variant classes | – |
| `cycle-icon-btn` | Icon button ami opciókon körbeforog | `_components/CycleIconButton.tsx` | shared |
| `library-view-switcher` | Grid/List/Masonry kapcsoló, collapsed-aware (collapsed → cycle-icon-btn, expanded → labeled toggle group) | `_components/LibraryViewSwitcher.tsx` | shared (CL + Assets right toolbar) |
| `library-view-switcher__label` | "VIEW" felső caps címke expanded állapotban | LibraryViewSwitcher.tsx | – |
| `media-entity-dialog` | MC-editor-style detail dialog asset/creative-hez (stepper, autosave, draggable divider, preview bg toggle, archive/restore) | `_components/MediaEntityDialog.tsx` | shared, generic `<E,D>` |
| `media-entity-dialog--landscape` | Landscape layout flip (form fent, preview lent) | – | – |
| `media-entity-dialog__header` | Full-width modal header (stepper + autosave + close) | – | – |
| `media-entity-dialog__title-block` | Title + subtitle stack a header-ben | – | – |
| `media-entity-dialog__status-dot` | Állapot-pötty a cím előtt (a globális `status-dot`, `size-2.5`, mint a `message-editor__status-dot`): élő = `status-dot--active`, archivált = `status-dot--inactive`; a régi Active/Archived `status-badge` helyén (2026-11-27) | – | – |
| `media-entity-dialog__title--mc` | A cím MC-címke (`MC130a`, kreatívnál): `font-mono text-base`, mint a `message-editor__mc-label`; MC nélkül a fájlnév marad | – | – |
| `creative-detail__released-version` | A kreatív dialógus Naming fülén a Released version: `disabled` mező, a fájlnév `_nN`-je (`releasedVersion`), nem a kézzel írt `banner_version` (2026-11-30). A Naming fül többi read-only mezőjének mintája (`bg-slate-50 text-slate-500 disabled:cursor-not-allowed`) | – | – |
| `media-entity-dialog__versions` / `__version` | Kreatív verziócsalád szegmentált gombsorként (`n5 n6`, a fájlnév `_nN`-jéből), a globális `tab-bar tab-bar--segmented` + `tab-bar__tab` / `--active` rétegen, mint a `draft-variants__list`; egy verziónál is látszik. A régi `nav-stepper` (`‹ 6 · 2/2 ›`) helyén (2026-11-27) | – | – |
| `media-entity-dialog__nav-prev` / `__nav-next` / `__nav-counter` | Stepper bal/jobb chevron + N/M számláló | – | szemantikailag `nav-stepper` réteg fölött |
| `media-entity-dialog__autosave-toggle` | Autosave checkbox + label (slate-900 active) | – | – |
| `media-entity-dialog__modified-tag` | "modified" amber tag manual-mode + dirty | – | – |
| `media-entity-dialog__body` | Pane container (row/col landscape-tól függően) | – | – |
| `media-entity-dialog__pane--form` / `__pane--preview` | Bal/jobb (vagy fent/lent) pane | – | – |
| `media-entity-dialog__form-content` | Scrollable belső a form pane-ben | – | – |
| `media-entity-dialog__file-info` | Read-only fájl-metadata `<dl>` a form alján | – | – |
| `media-entity-dialog__preview-toolbar` | Preview pane toolbar (light/checker/dark) | – | – |
| `media-entity-dialog__preview-viewport` | Centered scaling container, bg-style toggle-tól függően | – | – |
| `bg-toggle` | Segmented light/checker/dark group | MediaEntityDialog + PreviewPane | hasonló pattern, külön block-ok |
| `bg-toggle__btn` / `bg-toggle__btn--active` | Egy bg gomb | – | – |
| `scaled-preview` | Natural-size-vagy-scale-down media preview ResizeObserver-rel | `_components/ScaledMediaPreview.tsx` | shared (MediaEntityDialog body) |
| `save-indicator` / `--saving` / `--saved` / `--conflict` / `--error` | Save status pill a MessageEditor, MediaEntityDialog és HeaderDetailDialog headerében; a szövegformázó sor mellett csak `--error` / `--conflict` | `_components/SaveStatus.tsx` `SaveIndicator` (shared, 2026-11-26) | a három inline duplikátum helyett; conflict-szöveg mindenhol „Conflict — reload needed” |
| `preview-pane` | Live preview konténer (toolbar + iframe) | `_components/PreviewPane.tsx` | shared (MC editor + Templates) |
| `preview-pane__toolbar` | Header toolbar (size + skip-anim + bg + extras) | PreviewPane.tsx 61–121 | – |
| `preview-pane__size-select` | Size `<select>` | PreviewPane.tsx 63–74 | + `custom-dropdown` globalis |
| `preview-pane__skip-anim` | Skip-animation toggle button | PreviewPane.tsx 75–96 | – |
| `preview-pane__skip-anim--active` | Aktív (skipAnim=true) | – | – |
| `preview-pane__image-toggle` (`--active`) | "Image preview" checkbox-toggle (stored PNG mód) | PreviewPane.tsx | skip-anim ikertestvére |
| `preview-pane__html-toggle` (`--active`) | "HTML preview" checkbox-toggle — Agentic draft: élő Content-render a leszállított fájl helyett | PreviewPane.tsx | skip-anim ikertestvére |
| `preview-pane__image` / `__image-stale` / `__image-placeholder` | Stored preview PNG natív méretben + amber stale badge / dashed "no preview" placeholder | PreviewPane.tsx | – |
| `preview-pane__image-footer` (`__image-open`, `__image-generate`, `__image-error`) | Footer sáv image módban: open-in-new-tab link, Generate/Regenerate gomb, inline hiba | PreviewPane.tsx | – |
| `preview-pane__bg-group` | Rounded segmented container 3 bg btn-nek | PreviewPane.tsx 99–109 | – |
| `preview-pane__bg-btn` | Egy bg toggle (sun/grid/moon) | PreviewPane.tsx 133–158 | – |
| `preview-pane__bg-btn--active` | Aktív bg modifier | – | – |
| `preview-pane__refresh` | Opcionális refresh gomb | PreviewPane.tsx 110–118 | – |
| `preview-pane__viewport` | Scrollable scaling container ahol az iframe él | PreviewPane.tsx 122–128 | – |
| `preview-pane__iframe` | Skálázott iframe | PreviewPane.tsx 177–215 | – |
| `preview-pane__static-wrap` / `__static-img` | nonDCO static-image MC preview (template nélkül, image1 a /api/drive/proxy-ról, object-contain) | PreviewPane.tsx | – |
| `matrix-static-preview` / `__img` | Static creative kép-tile a grid/masonry cellákban (thumb-checker shell, MatrixIframePreview ága) | `_components/MatrixIframeTile.tsx` | – |
| `upload-dialog` | Single-file upload modal (belül `modal` is) | `_components/UploadDialog.tsx` | shared |
| `upload-dialog--picking` / `--uploading` / `--metadata` / `--saving` / `--done` | Phase modifier (a block-on) | UploadDialog.tsx | – |
| `upload-dialog__title` | "Upload {category}" h2 | UploadDialog.tsx 121 | – |
| `upload-dialog__dropzone` | Dashed-border kattintható upload terület | UploadDialog.tsx 136–152 | – |
| `upload-queue` | Fixed bottom-right multi-file queue panel | `_components/UploadQueue.tsx` | shared |
| `upload-queue--open` / `--collapsed` | Open/collapsed modifier | UploadQueue.tsx | – |
| `upload-queue__header` | Felső klikkelhető fejléc (title + count + actions) | UploadQueue.tsx 194–238 | – |
| `upload-queue__title` | "Upload queue" label | UploadQueue.tsx 198–200 | – |
| `upload-queue__count` | "N/M done" számláló | UploadQueue.tsx 201–204 | – |
| `upload-queue__items` | Belső scrollable list | UploadQueue.tsx 240 | – |
| `upload-queue__item` | Egy queue sor | UploadQueue.tsx 275 | – |
| `upload-queue__item--queued` / `--uploading` / `--metadata` / `--saving` / `--done` / `--error` | Status modifier | – | – |
| `upload-queue__item-name` | Filename | UploadQueue.tsx 278 | – |
| `upload-queue__item-discard` | Trash gomb | UploadQueue.tsx 284–290 | – |
| `drop-overlay` | Drag-over feedback overlay | CL 307–313, Assets, UploadQueue useDropTarget consumers | – |
| `masonry` | CSS-column masonry wrapper | `_components/Masonry.tsx` | shared |
| `masonry__item` | Egy masonry tile | Masonry.tsx | – |
| `media-tile` | Egységesített tile (creative + asset masonry) | CL/Assets `ImageTile` | tile most `<button>`, kattintásra detail dialog |
| `media-tile__thumb` | Thumbnail wrapper (csak ahol van keret) | – | – |
| `media-tile__image` | A kép vagy `<video>` maga | – | – |
| `media-tile__placeholder` | Kép helyett placeholder | – | – |
| `media-tile__meta` | Tile alatti metadata (opcionális — CL ImageTile-ban nincs) | – | – |
| `media-tile__filename` | Filename a meta-ban | – | – |
| `media-tile__tags` | Tag-chip-ek konténere | – | – |
| `creative-card` / `asset-card` | Grid-view card (`<button>` 2026-05-02-től, click-to-open dialog) | CL `Card`, Assets `Card` | hover archive overlay megszűnt |
| `creative-row` / `asset-row` | List-view row (`<button>` 2026-05-02-től, 2026-05-17 óta CSS grid: thumb / name / product / type / size / created / updated; CL-ben 2026-07-16 óta +versions cella) | CL `ListRow`, Assets `ListRow`, `MatrixIframeListRow` | `LIST_GRID_TEMPLATE` (assets) / `LIST_GRID_TEMPLATE_VERSIONS` (CL) constans tartja egyben a column width-eket |
| `creative-row__name` / `__product` / `__type` / `__size` / `__versions` / `__created` / `__updated` (és `asset-row__*`) | Egy-egy oszlop cella a list-row gridben; `__versions` = "N versions" vagy "—" (CL only) | CL/Assets `ListRow`, `MatrixIframeListRow` | – |
| `list-sort-header` | Sticky sortable column header a list-view tetején; 6 kattintható oszlop (Name/Product/Type/Size/Created/Updated), CL-ben `withVersions` prop +Versions oszloppal | `_components/ListSortHeader.tsx`, CL + Assets list view | grid template egyezik a row-okkal |
| `list-sort-header__cell` / `--active` | Egy header gomb; `--active` az aktuálisan rendezett oszlop | ListSortHeader | – |
| `media-field` | MC-editor Content-tab image/video mező (thumbnail + autocomplete input + clear gomb) | MessageEditor `MediaField`, 7× (image1-6 + video1) | `__control` / `__thumb` / `__input-wrap` / `__clear` |
| `asset-autocomplete` | Asset-Library typeahead dropdown a `media-field` input alatt (≥2 karakter után nyílik) | MessageEditor `MediaField` | `__item` / `__thumb` / `__name`, `--empty` no-match állapot |
| `thumb-checker` | 16px conic-gradient kockás minta áttetsző PNG/SVG mögé | mind a 6 thumb wrapperben + dialog viewport | global, `app/globals.css` |
| `video-thumb` | Videó poster-kép (a thumbnail-route 0. stillje) `<video>` helyett, hover-scrubbal a stillek között | `_components/VideoThumb.tsx`, CL `Card` / `ImageTile` / `ListRow` | `compact` prop = list-row 40px thumb (ikon-only, scrub nélkül) |
| `video-thumb__pending` | "Preparing the video preview" állapot, amíg a poster meg nem jött (a stillek első nézéskor készülnek) | VideoThumb | masonryben `aspect-[4/3]`, mert a tile-nak addig nincs magassága |
| `video-thumb__failed` | "No preview for this video" — a poster nem töltődött be | VideoThumb | – |
| `video-thumb__time` | Bal-alsó badge: videó-ikon + a klip hossza nyugalomban, a scrub pozíciója hover közben | VideoThumb | hossz csak a manifest megjötte után látszik (hover), addig csak az ikon |
| `video-thumb__scrub` | EGY overlay a poster fölött, `onMouseMove`-ra követi az egeret (nem zónánkénti `onMouseEnter`, mert a playheadnek folytonos x kell) | VideoThumb | `z-20`, a kártya gombja alatta marad kattinthatónak |
| `video-thumb__playhead` | Függőleges scrub-pozíció vonal a képen (Frame.io-minta): 1px széles, **szaggatott**, hosszában váltakozó fehér/fekete 50% (`repeating-linear-gradient`, `globals.css`) — így világos és sötét kockán is látszik | VideoThumb | `z-30`, `pointer-events-none`; egérlevételkor eltűnik (a kocka és az idő marad); a `left` az egyetlen valóban számított érték, ezért inline |
| `status-dot` | Színes pötty (státusz / state) | FeedView, MessageEditor, TemplateEditor MC stepper | szín később (Phase 7) |
| `status-badge` | Pötty + szöveg pill | MessageEditor SaveIndicator 546–581, FeedView | szín később (Phase 7) |
| `empty-state` | Centered card "no data" üzenettel | MatrixGrid 279–298, CL 828–859, Assets, `_placeholder.tsx` | inline duplikátum |
| `empty-state__icon` | Felső ikon | – | – |
| `empty-state__title` | Cím | – | – |
| `empty-state__hint` | Másodlagos szöveg | – | – |
| `modal` | Generic fixed overlay modal | MessageEditor (slide-in), UploadDialog | – |
| `modal-backdrop` | Sötétített háttér overlay — most a `ModalBackdrop` komponens rendereli (`_components/ModalBackdrop.tsx`). Csak akkor zár, ha a kattintás a backdrop-on **kezdődik ÉS végződik** (input-ból kihúzott szövegkijelölés nem zárja a dialógust). 9 click-to-close dialógus használja. | `_components/ModalBackdrop.tsx` (shared) | ClientsTab / UsersView nem ezt használja (azoknak nincs click-to-close) |
| `modal__header` | Sticky header sáv | MessageEditor 347–440, UploadDialog | – |
| `modal__body` | Scrollable belső | – | – |
| `modal__close` | X gomb | – | – |
| `tab-bar` | Vízszintes tab nav | MessageEditor 5 tab; a kreatív dialógus Naming/Content füle (`creative-detail__tabs`, a `MediaEntityDialog` `formTabs` helyén, 2026-11-30) | – |
| `tab-bar__tab` | Egy tab gomb | `_components/TabBtn.tsx` (a MessageEditorból kiemelve 2026-11-30; a kreatív dialógus is ezt használja) | – |
| `tab-bar__tab--active` | Aktív tab | – | – |
| `nav-stepper` | "Prev / N / Next" navigátor | MessageEditor header, TemplateEditor MC stepper (a MediaEntityDialog verzióléptetője 2026-11-27 óta `media-entity-dialog__versions`) | inline duplikátum |
| `nav-stepper__btn` | Bal/jobb chevron gomb | – | – |
| `nav-stepper__counter` | "3 / 27" szöveg | – | – |
| `divider-handle` | Húzható elválasztó pane-ek között | MessageEditor + TemplateEditor | inline duplikátum, ugyanaz a logika |
| `divider-handle--horizontal` / `--vertical` | Orientáció | – | – |
| `tag-chip` | Kis színes pill (brand/product/template/size jelzők card-on) | CL `Card` meta footer | új globalis |
| `loading-spinner` | Forgó betöltő ikon | SaveIndicator, UploadDialog, render hooks | – |
| `error-alert` | Piros figyelmeztető doboz | login error, MessageEditor conflict, TemplateEditor save error | – |
| `conflict-bar` | Borostyán sáv a header alatt, ha egy másik szerkesztő felülírta a sort — egyetlen "Reload" akció (reload-only conflict resolution) | `_components/SaveStatus.tsx` `ConflictBar` (shared, 2026-11-26) — MessageEditor, HeaderDetailDialog, MediaEntityDialog | `__icon` / `__msg` / `__btn` elemekkel |
| `text-format-rule__status` | A szövegformázó sor mentési jelzése: `save-indicator` hibánál / conflictnál, conflictnál „Reload” `link-button` | MessageEditor `TextFormattingRuleRow` | 2026-11-26 |
| `entity-history` | Jobb oldali revíziós drawer (`modal` overlay) az audit-log `before`/`after` snapshotokból; soronként diff + "Restore this version" | `_components/EntityHistoryDrawer.tsx` (shared) — topics/audiences grid + MessageEditor | `__header` / `__body` / `__list` / `__entry` / `__entry--current` / `__diff` / `__restore` / `__error` |

---

## 1. App shell

**Fájl:** `src/app/(app)/layout.tsx` (+ `src/app/layout.tsx` root)

| Egység | Javasolt név | Hol |
|---|---|---|
| Root html/body wrapper | `app-shell` | `app/layout.tsx` |
| Sidebar + main konténer (flex row) | `app-shell__main` | `(app)/layout.tsx` |
| Main content area (sidebar és right-toolbar között) | `app-content` | `(app)/layout.tsx` |

### 1a. Sidebar — `_components/Sidebar.tsx` (111 sor)

| Egység | Javasolt név | Sor |
|---|---|---|
| Sidebar root | `app-sidebar` | 1–112 |
| Sidebar collapsed modifier | `app-sidebar--collapsed` | – |
| Logo + branding | `app-sidebar__brand` | felső |
| Logo SVG (mmatrix.svg, hamburger szerepben) | `app-sidebar__logo` | – |
| Client name (pl. "Erste") | `app-sidebar__client-name` | – |
| Nav lista wrapper | `app-sidebar__nav` | 66–86 körül |
| Nav link | `app-sidebar__nav-link` | – |
| Nav link aktív | `app-sidebar__nav-link--active` | – |
| Nav link ikon | `app-sidebar__nav-icon` | – |
| Nav link címke | `app-sidebar__nav-label` | – |
| Verziószám (halvány, utolsó nav item alatt) | `app-sidebar__version` | nav alja |
| Footer (user profile + logout) | `app-sidebar__footer` | alja |
| User név + email | `app-sidebar__user` | – |
| Logout gomb | `app-sidebar__logout` | – |

---

## 2. Login — `src/app/login/page.tsx` (133 sor)

| Egység | Javasolt név | Sor |
|---|---|---|
| Page root (centered, frosted bg) | `login` | 1– |
| Login card | `login__card` | 68–130 |
| Brand wrapper (logo + title + client name) | `login__brand` | 69–85 |
| Logo | `login__logo` | – |
| Cím | `login__title` | – |
| Client név (Erste / Telekom / …) | `login__client-name` | 80–84 |
| Form | `login__form` | – |
| Email field wrapper | `form-field` (globalis) | 88–100 |
| Email label | `form-field__label` | – |
| Email input | `input-box` | – |
| Password field wrapper | `form-field` | 102–114 |
| Password label | `form-field__label` | – |
| Password input | `input-box` | – |
| Hibaüzenet doboz | `error-alert` (globalis) | 116–120 |
| Submit gomb | `login__submit` + `toolbar-btn--primary` | 121–128 |

---

## 3. Matrix workspace

### 3a. MatrixGrid (host) — `matrix/MatrixGrid.tsx` (298 sor)

| Egység | Javasolt név | Sor |
|---|---|---|
| Page root (flex row: content + RightToolbar) | `matrix` | 1– |
| Content area | `matrix__content` | – |
| ViewControls (RightToolbar nyitva) | `matrix-view-controls` | 199–253 |
| ViewControls szekció (View / Density) | `matrix-view-controls__section` | – |
| ViewControls szekció címke ("View", "Density") | `matrix-view-controls__label` | – |
| Toggle button group | `toggle-group` (globalis) | – |
| ToggleBtn (inline) | `toggle-btn` (globalis) | 255–277 |
| EmptyState (no messages) | `empty-state` (globalis) + `matrix-empty-state` | 279–298 |
| Sample import command kód-doboz | `matrix-empty-state__hint` | – |

### 3b. MatrixToolbar — `matrix/MatrixToolbar.tsx` (69 sor)

| Egység | Javasolt név | Sor |
|---|---|---|
| Toolbar root (sticky) | `toolbar matrix-toolbar` | 20 |
| Brand wrapper (cím + count) | `matrix-toolbar__brand` | 21–27 |
| "Matrix" cím | `matrix-toolbar__title` | 22 |
| DCO / nonDCO segmented toggle | `matrix-axis-toggle` + `matrix-axis-toggle__btn` | MatrixToolbar.tsx |
| Message count szöveg ("12 of 27 · …") | `matrix-toolbar__count` | 23–26 |
| Search input | `input-box` (globalis, ikon nélkül itt) | 29–37 |
| Product MultiPill | `multi-pill` (globalis, root már megvan) | 39–44 |
| Status MultiPill | `multi-pill` (globalis) | 45–50 |
| Clear filters gomb | `toolbar-btn` (globalis) | 52–66 |

### 3c. GridView (matrix table) — `matrix/GridView.tsx` (197 sor)

| Egység | Javasolt név | Sor |
|---|---|---|
| Table wrapper (scrollable) | `matrix-grid` | 13–121 |
| Sticky thead | `matrix-grid__head` | 55–86 |
| Corner cell + transpose toggle gomb | `matrix-grid__corner` | – |
| Transpose toggle (`╲ ↔ ╱`) | `matrix-grid__transpose-btn` | – |
| Hide-inactive checkbox a sarok-cellában | `matrix-grid__hide-inactive` | – |
| Column header cell | `matrix-grid__col-header` | – |
| Column header címke (audience/topic name) | `matrix-grid__col-header-label` | – |
| Column header kulcs (alsó kis szöveg) | `matrix-grid__col-header-key` | – |
| Sticky bal oszlop (row header) | `matrix-grid__row-header` | 91–99 |
| Row header címke | `matrix-grid__row-header-label` | 95 |
| Row header kulcs | `matrix-grid__row-header-key` | 96–98 |
| Hover Duplicate gomb az audience/topic header-en (edit mode) | `matrix-grid__header-dup-btn` | – |
| Drag-reorder grip a row-headeren (edit mode, bal szél) | `matrix-grid__row-reorder` | – |
| Drag-reorder grip a col-headeren (edit mode, alsó él, szín-border felett) | `matrix-grid__col-reorder` | – |
| Reorder drag-overlay (a húzott header neve) | `matrix-grid__reorder-overlay` | – |
| Trailing "add column" cella a fejlécsor végén, MM5-stílus széles cella (edit mode) | `matrix-grid__col-add` | – |
| Trailing "add row" sor a body végén, MM5-stílus magas cella (edit mode) | `matrix-grid__row-add` | – |
| Kitöltő sáv az add-row sorban (spanning td) | `matrix-grid__row-add-fill` | – |
| Teljes-cellás + gomb az audience/topic hozzáadáshoz (col-add / row-add) | `matrix-grid__header-add-btn` | – |
| Body row | `matrix-grid__row` | – |
| Cell (intersection) | `matrix-grid__cell` | 123–162 |
| Cell with messages modifier | `matrix-grid__cell--has-messages` | – |
| McChip (kompakt badge) | `mc-chip` | 164–197 |
| McChip density modifier (informative) | `mc-chip--informative` | – |
| McChip density modifier (minimal) | `mc-chip--minimal` | – |
| McChip színes pötty | `mc-chip__dot` (= `status-dot` globalis) | – |
| McChip "MC#" címke | `mc-chip__label` | – |

### 3d. FeedView (sortable list) — `matrix/FeedView.tsx` (215 sor)

| Egység | Javasolt név | Sor |
|---|---|---|
| Table wrapper | `matrix-feed` | 20–157 |
| Sticky thead | `matrix-feed__head` | 66–92 |
| Sortable column header (`Th`) | `matrix-feed__col-header` | 181–215 |
| Aktív col header | `matrix-feed__col-header--sorted` | – |
| Sort chevron ikon | `matrix-feed__sort-icon` | – |
| Body row | `matrix-feed__row` | – |
| Row hover/click modifier | `matrix-feed__row--clickable` | – |
| Status cell (színes pötty + szöveg) | `matrix-feed__status` (a pötty `status-dot`) | – |
| Cell wrapper | `matrix-feed__cell` | – |

### 3e. MessageEditor (slide-in modal) — `matrix/MessageEditor.tsx` (1062 sor) ⭐ legnagyobb

| Egység | Javasolt név | Sor |
|---|---|---|
| Fixed overlay backdrop | `modal-backdrop` (globalis) | 125– |
| Modal root | `message-editor modal` | 125–526 |
| Header full-width | `message-editor__header modal__header` | 347–440 |
| Prev / Next nav (stepper) | `nav-stepper` (globalis) | – |
| MC label ("MC1A v2") | `message-editor__mc-label` | – |
| Status badge | `status-badge` (globalis) | – |
| SaveIndicator (idle/saving/saved/conflict/error) | `save-indicator` | 546–581 |
| Autosave toggle | `message-editor__autosave-toggle` | – |
| Manual Save / Cancel gombok | `toolbar-btn--primary` / `toolbar-btn` | – |
| Close (X) gomb | `modal__close` | – |
| Tab bar | `tab-bar` (globalis) | – |
| Tab gomb (`TabBtn`) | `tab-bar__tab` | `_components/TabBtn.tsx` |
| Aktív tab | `tab-bar__tab--active` | – |
| Tab content area | `message-editor__body` | – |
| Draggable divider | `divider-handle--vertical` / `--horizontal` (globalis) | – |
| Editor pane (form bal/lent) | `message-editor__pane--form` | – |
| Preview pane (`MessagePreview`) | `message-editor__pane--preview` (belül `preview-pane`) | 962–1048 |
| Pane order modifier wide aspect-ben | `message-editor--landscape` | – |
| **NamingTab** | `message-editor-tab message-editor-tab--naming` | 628–702 |
| Form (`form-grid` 2-col) | `form-grid` (globalis) | – |
| Field wrapper | `form-field` (globalis) | – |
| Read-only field (Naming: `disabled` input, `text-slate-500 disabled:cursor-not-allowed`, nem fókuszálható: MC Number, Variant, Saved version, Audience key, Topic key; a Trafficking másolható mezői `readOnly` maradnak) | nincs saját osztály; a `form-field--readonly` név sehol nincs a kódban (2026-11-25) | 2026-11-25 |
| Released version mező (kiadott verzió: a `version_no`, PMMID `-n_`: szám-input; kilépéskor vagy Enterre függő változás, a kártya mentésével megy, Autosave vagy Save; Esc visszaállít; nincs Apply gomb; Global/Local a szerkesztő kapcsolója szerint) | `message-editor__version-field` / `__version-input` | `VersionField`, 2026-11-25 |
| Saved version (mentett verzió: a `version` mentésszámláló, `disabled` mező, nem megy ki) | `message-editor__saved-version` + `form-field` | 2026-11-25 |
| Status `<select>` | `custom-dropdown` (globalis) | – |
| **ContentTab** | `message-editor-tab--content` | 704–774 |
| Headline / copy textarea-k | `input-box` + `form-field` | – |
| **StylesTab** | `message-editor-tab--styles` | 776–825 |
| Style input rows (per-element CSS) | `form-field` | – |
| Custom CSS textarea | `input-box input-box--code` | – |
| **TraffickingTab** (read-only) | `message-editor-tab--trafficking` | 827–863 |
| **TemplateTab** | `message-editor-tab--template` | 865–959 |
| Template select | `custom-dropdown` | – |
| Variant classes button group | `toggle-group` | – |
| Variant classes input | `input-box` | – |

### 3f. RightToolbar contents on Matrix

A `RightToolbar` (globalis) `children`-ként kapja:
- **Open mód:** `matrix-view-controls` (3a fent)
- **Collapsed mód:** 2× `cycle-icon-btn` (View + Density)

### 3g. HeaderDetailDialog (audience/topic edit + steppable preview) — `matrix/HeaderDetailDialog.tsx`

A row/col header kattintásra nyíló osztott modal: bal pane szerkeszthető audience/topic form, jobb pane stepperrel végigmegy az adott audience/topic-ra eső MC-ken, élő iframe preview-val.

| Egység | Javasolt név | Sor |
|---|---|---|
| Modal root | `matrix-header-dialog modal` | – |
| Pane order modifier wide aspect-ben | `matrix-header-dialog--landscape` | – |
| Header strip | `matrix-header-dialog__header modal__header` | – |
| Heading kind (Audience / Topic kis label) | `matrix-header-dialog__kind` | – |
| Címke (entity name) | `matrix-header-dialog__title` | – |
| Kulcs (font-mono kis szürke) | `matrix-header-dialog__key` | – |
| SaveIndicator | `save-indicator` (globalis, lásd 3e) | – |
| Autosave toggle | `matrix-header-dialog__autosave-toggle` | – |
| Manual Save / Cancel gombok | `toolbar-btn--primary` / `toolbar-btn` | – |
| Delete (hard delete, szürke ikon-link, a sor elején) | `matrix-header-dialog__delete` | – |
| Delete-blokkoló MC-lista (AlertDialog message) | `matrix-header-dialog__blockers` / `__blockers-list` | – |
| Rekey preview (AlertDialog message: régi→új kulcs + minta-PMMID) | `matrix-header-dialog__rekey-preview` / `__rekey-sample` | – |
| Key mező (teljes szélességű, stale esetén alatta a generált kulcs + magyarázat + Regenerate link) | `key-field` / `__generated` / `__explain` / `__regenerate` | `KeyField`, HeaderDetailDialog |
| Close (X) | `modal__close` | – |
| Body flex container | `matrix-header-dialog__body` | – |
| Edit form pane | `matrix-header-dialog__pane--form` | – |
| Form scroll content | `matrix-header-dialog__form-content` | – |
| Audience/Topic form grid | `matrix-header-form form-grid` | – |
| Csatorna-sor (Agentic csatorna az audience-tengelyen): csak olvasható Key / Name / Code / Order, nincs Autosave, Save, Delete | `matrix-header-form--channel` | `ChannelForm`, HeaderDetailDialog, 2026-11-26 |
| Draggable divider | `divider-handle--vertical` / `--horizontal` (globalis) | – |
| Preview pane | `matrix-header-dialog__pane--preview` | – |
| Stepper strip (prev/next + label + counter) | `matrix-header-dialog__stepper` | – |
| Prev nav | `matrix-header-dialog__nav-prev` | – |
| Next nav | `matrix-header-dialog__nav-next` | – |
| Counter (3/12) | `matrix-header-dialog__nav-counter` | – |
| Current MC label | `matrix-header-dialog__mc-label` | – |
| Current MC name (cím melletti truncate) | `matrix-header-dialog__mc-name` | – |
| Empty preview placeholder | `matrix-header-dialog__empty-preview` | – |
| Belső preview (`PreviewPane`) | `preview-pane` (globalis) | – |

A header `<th>` kattintható lett: `matrix-grid__col-header-btn` és `matrix-grid__row-header-btn` belső gomb. A korábbi `matrix-grid__col-header-label` / `matrix-grid__row-header-label` továbbra is a gombon belül él.

Persisted localStorage kulcsok:
- `mm6_media_dialog_preview_bg` — **shared** a `MatrixDetailDialog`-gal (light/dark/checker).
- `mm6_matrix_header_dialog_size` — utoljára választott méret (string vagy null).
- `mm6_matrix_header_dialog_skip_anim` — bool.
- `mm6_matrix_header_dialog_split` — divider %-os pozíciója (number).

---

## 4. Creative Library — `creative-library/CreativeLibrary.tsx` (860 sor)

| Egység | Javasolt név | Sor |
|---|---|---|
| Page root | `creative-library` | 1– |
| Toolbar | `toolbar creative-library__toolbar` | 453–533 |
| Cím | `toolbar__title` | – |
| Search box | `input-box input-box--with-icon` | 494–503 |
| Product / Type / Size MultiPill | `multi-pill` | – |
| Clear gomb | `toolbar-btn` | – |
| Upload gomb | `toolbar-btn--primary` | – |
| Scroll area (wrapping a grid/masonry/list) | `creative-library__scroll` | – |
| Drop overlay | `drop-overlay` (globalis) | 307–313 |
| **Masonry view** | `creative-library__view--masonry` (belül `masonry`) | 323–356 |
| Tile (masonry — `ImageTile`) | `media-tile` (globalis) | 593–627 |
| **Grid view** | `creative-library__view--grid` | – |
| Card | `creative-card` | 535–591 |
| Card thumbnail wrapper | `creative-card__thumb` | – |
| Card delete | `creative-card__delete-btn` | – |
| Card metadata footer | `creative-card__meta` | – |
| Meta — MC label | `creative-card__mc` | – |
| Meta — filename | `creative-card__filename` | – |
| Meta — tags (brand/product/template/size) | `creative-card__tags` + `tag-chip` (globalis) | – |
| **List view** | `creative-library__view--list` | – |
| ListRow | `creative-row` | 629–685 |
| ListRow thumbnail | `creative-row__thumb` | – |
| ListRow metadata (middle) | `creative-row__meta` | – |
| ListRow delete | `creative-row__delete-btn` | – |
| **EmptyState** | `empty-state` + `creative-library__empty` | 828–859 |
| Empty Upload gomb | `toolbar-btn--primary` | – |
| **BatchUploadDialog** (a nagy feltöltő ablak) | `creative-upload-dialog` + `creative-upload-table` (a közös `_components/BatchUploadDialog` `block` prefixe) | – |
| Feltöltési sor kinyitása a nagy ablakba | `upload-queue__expand` | – |
| **QueueItemForm** | `upload-queue__item-form` + `form-grid` | 777–809 |
| **DriveFolderBatchField** (batch-szintű Drive mappalink a queue fejlécében) | `drive-folder-field` + `form-field` / `form-field__label` / `form-field__hint` | – |
| **DriveHealthCheck** (jobb-toolbar akció) | `drive-health` (`--collapsed`), belül `drive-health__stat`, `drive-health__details` (`toolbar-btn`, körvonalas), `drive-health__run` (`toolbar-btn--primary`, fekete, ALUL), `__title`, `__scope`, `__error`; gomb-metrika = a mátrix Export gombja (`px-3 py-1.5 text-sm`, `size-4` ikon) | 6.90.0: a panel a VIEW alá került és csak állapot + két gomb; 6.91.1: **dobozos** (`rounded-md border p-3`, mint az `edit-mode-panel` / export-panel), a Details a fekete akció FÖLÖTT; a `__report`/`__line` táblázat a `drive-health-dialog`-ba költözött |
| **PreviewHealth** (jobb-toolbar akció) | `preview-health` (`--collapsed`), belül `preview-health__stat`, `preview-health__run` (`toolbar-btn--primary`, fekete), `preview-health__details` (`toolbar-btn`), `__title`, `__scope`, `__dot`, `__progress`, `__current`, `__failed`, `__error` | a `drive-health` mintája; a 6.87.0 előtt `creative-library__preview-warning*` volt a *header* toolbarban, listázás-only; 6.90.0: a `__missing*` lista a `preview-health-dialog`-ba került; 6.91.1: dobozos, a Details a fekete akció fölött |
| **DriveHealthDialog / PreviewHealthDialog** (6.90.0) | `drive-health-dialog` / `preview-health-dialog` + `__header` (`toolbar`, `h-12`), `__body`, `__hint`, `__table`, `__row`, `__report`, `__line`, `__error`, `__pending-head` | `AppDialog`-ban, a `feed-export-dialog` fejléc-mintájával: cím + elsődleges gomb a fejlécben, tábla a törzsben. A panel nem böngészésre való — ami táblázat, az ide jön |
| **ActivityDigest / ActivityDetailDialog** (dashboard, 6.90.0) | `activity-digest__row--button` (a digest sor kattintható változata), `activity-dialog` + `__header`, `__body`, `__table`, `__row`, `__when`, `__what`, `__id`, `__changed`, `__by`, `__loading`, `__error`, `__more` | a digest-sor mögötti audit-sorok; ugyanaz a dialog-váz, mint a health-dialogoké |
| Drive-linkek a kreatív-detailben | `drive-links` + `drive-links__link` / `drive-links__pending` | – |
| **ViewControls** (right toolbar nyitva) | `creative-library-view-controls` | 400–428 |
| ToggleBtn (grid/list/masonry) | `toggle-btn` (globalis) | 430–451 |
| **Local `Field`** (form label wrapper, duplicate) | `form-field` (globalis) | 811–826 |

---

## 5. Assets Library — `assets/AssetsLibrary.tsx` (453 sor)

A Creative Library kistestvére, egyszerűbb metadata-val. Csak masonry view (nincs grid/list).

| Egység | Javasolt név |
|---|---|
| Page root | `assets-library` |
| Toolbar | `toolbar assets-library__toolbar` |
| Search box | `input-box input-box--with-icon` |
| Filterek (Product / Type) | `multi-pill` |
| Upload gomb | `toolbar-btn--primary` |
| Masonry view | `masonry` (globalis) |
| Tile | `media-tile` (globalis — egységesítve creative + asset) |
| UploadDialog | `upload-dialog` |
| EmptyState | `empty-state` + `assets-library__empty` |
| Drop overlay | `drop-overlay` |

---

## 6. Templates editor — `templates/TemplateEditor.tsx` (1181 sor) ⭐ legnagyobb

| Egység | Javasolt név |
|---|---|
| Page root | `template-editor` |
| Wide aspect modifier (preview top, editor bottom) | `template-editor--landscape` |
| **Header sáv (speckó, NEM `toolbar`)** | `template-editor__header` |
| Template selector `<select>` | `custom-dropdown template-editor__template-select` |
| Default-template jelölő gomb (per-client) | `template-editor__default-toggle` (+`--active`) |
| New Template gomb | `toolbar-btn--primary` |
| **Files panel (slide-in left)** | `template-files-panel` |
| Files panel toggle (chevron, code header-ben) | `template-files-panel__toggle` |
| File tree item | `template-files-panel__file` |
| Aktív file | `template-files-panel__file--active` |
| Modified marker | `template-files-panel__file--dirty` |
| **Code editor pane** | `template-editor__code` |
| Code header (filename + Save + Cancel + Files toggle) | `template-editor__code-header` |
| Filename | `template-editor__code-filename` |
| Save / Cancel gombok | `toolbar-btn--primary` / `toolbar-btn` |
| Save indicator (modified/saving/saved/error) | `save-indicator` (globalis, már MC editorban is) |
| CodeMirror konténer | `template-editor__code-mirror` |
| **Preview pane** | `preview-pane` (globalis) |
| MC stepper a preview header jobb oldalán | `nav-stepper` (globalis) + színes pötty `<select>` `custom-dropdown` |
| Bindings panel toggle (preview header-ben) | `template-bindings-panel__toggle` |
| **Bindings panel (slide-in right)** | `template-bindings-panel` |
| Type filter chip-ek (Text/Image/Video/Link/Tag/Palette) | `template-bindings-panel__type-filter` + `toggle-btn` per chip |
| Placeholder card | `binding-card` |
| Binding name | `binding-card__name` |
| Resolved value (slate, italic amber default, halvány no-default) | `binding-card__value` |
| Value modifier — from message | `binding-card__value--resolved` |
| Value modifier — default | `binding-card__value--default` |
| Value modifier — missing | `binding-card__value--missing` |
| Unbound warning (`AlertTriangle`) | `binding-card__warning` |
| Type-color border (per placeholder type) | `binding-card--type-text` / `--type-image` / `--type-video` / `--type-link` / `--type-tag` / `--type-style` |
| **Draggable divider** (editor / preview között) | `divider-handle` (globalis) |

> **Class injection itt több commit-ra bomlik** (header / files panel / code editor / preview-area / bindings panel), hogy egyik se legyen óriási diff.

---

## 7. Placeholder pages

### 7a. Monitoring — `monitoring/page.tsx`

| Egység | Javasolt név |
|---|---|
| Page root | `monitoring` |
| Placeholder card | `empty-state monitoring__placeholder` |
| RightToolbar (üres) | `right-toolbar` (globalis, üres `children`) |

### 7b. Users — `users/page.tsx`

| Egység | Javasolt név |
|---|---|
| Page root | `users` |
| Placeholder | `empty-state` |

### 7c. Settings — `settings/page.tsx`

| Egység | Javasolt név |
|---|---|
| Page root | `settings` |
| Placeholder | `empty-state` |

### 7d. `_placeholder.tsx` (shared)

| Egység | Javasolt név |
|---|---|
| Card | `empty-state placeholder-card` |
| Title | `empty-state__title` |
| Phase label | `placeholder-card__phase` |
| Description | `empty-state__hint` |

---

## 8. Inline duplikátumok flag-elve (későbbi hoisting)

Ezeket NEM most refaktoráljuk, de jelölöm hogy ne felejtsük el:

| Inline komponens | Hányszor | Hol | Javasolt globalis név |
|---|---|---|---|
| `Field` (label + input wrapper) | 3× | MessageEditor 610–626, CreativeLibrary 811–826, login fields | `form-field` |
| `ToggleBtn` | 2× | MatrixGrid 255–277, CreativeLibrary 430–451 | `toggle-btn` |
| `EmptyState` | 3× | MatrixGrid 279–298, CreativeLibrary 828–859, Assets, `_placeholder.tsx` | `empty-state` |
| Draggable divider logic | 2× | MessageEditor + TemplateEditor | `divider-handle` (komponens + class) |
| Status dot+badge logic | 3× | FeedView, MessageEditor, TemplateEditor MC stepper | `status-dot` / `status-badge` |
| MC stepper (prev/next + colored-dot select) | 2× | MessageEditor header, TemplateEditor preview header | `nav-stepper` |
| `inputCls` constant | 1× | CreativeLibrary 774–775 | hardcoded Tailwind string → `input-box` |

---

## Mi következik

1. **Te jóváhagyod ezt a doc-ot** (vagy jelzed ha még valamit változtassak).
2. **Csak ezután** kezdek hozzá a `tasks/todo.md` C1–C15 lépéseknek, fájlonként, a véglegesített nevekkel.

---

## Változások 2026-05-02

**Új shared komponensek:**
- `_components/LibraryViewSwitcher.tsx` — Grid/List/Masonry toggle (collapsed-aware), CL + Assets right toolbar.
- `_components/MediaEntityDialog.tsx` — generic MC-editor-style detail dialog asset/creative-hez (stepper, autosave, draggable divider, preview bg toggle persisted, archive/restore).
- `_components/ScaledMediaPreview.tsx` — natural-size-vagy-scale-down media preview ResizeObserver-rel.
- `_components/usePersistent.ts` — lifted localStorage hook + `STRING_CODEC` / `SET_CODEC` (CreativeLibrary-ből).

**Új globalis class:**
- `.thumb-checker` (`app/globals.css`) — 16px conic-gradient kockás minta áttetsző PNG/SVG mögé.

**Új BEM block-ok:** `media-entity-dialog`, `scaled-preview`, `library-view-switcher`, `bg-toggle`, `creative-card`, `asset-card`, `creative-row`, `asset-row`.

**Megszűnt:**
- `_components/ArchiveOrRestoreBtn.tsx` — archive/restore most a detail dialog header-ben él, nem hover overlay-ként.
- `_components/EntityDetailDialog.tsx` (rövid életű előd) — `MediaEntityDialog` váltotta le.
- `media-tile__delete-btn` class — már nincs hover delete gomb tile-okon.

**Tile szemantika változott:** `Card` / `ImageTile` / `ListRow` mind `<button>`-ok mindkét library-ben (CL + Assets) — kattintásra nyitja a detail dialog-ot. Az archive/restore overlay-ek megszűntek (a dialog header-jében van Archive/Restore gomb).
3. Sorrend: kicsi shared komponensek → page-szintű komponensek → nagyok (MessageEditor, TemplateEditor több commitra). Minden lépés után typecheck + te ránézel hogy nem tört semmi.

---

## Változások 2026-05-02 — MC iframe creative-ek a Creative Library-ben

**Új komponensek:**
- `_components/MatrixIframeTile.tsx` — három variánsban (`MatrixIframeTile` / `MatrixIframeCard` / `MatrixIframeListRow`) a CL masonry / grid / list view-jaiba. Belül `MatrixIframePreview` IntersectionObserver-rel lazy-mount-olja az iframe-et és cache-eli a `/api/render` HTML-t modul-szintű `Map`-ben (key: `msgId|version|template|size`).
- `creative-library/MatrixDetailDialog.tsx` — read-only fullscreen iframe preview MC virtuális creative kattintásra; „Open in matrix →" link a `MessageEditor`-re.

**Új BEM block-ok:** `matrix-iframe-tile`, `matrix-iframe-card`, `matrix-iframe-row`, `matrix-iframe-preview` (`__frame`, `__placeholder`, `__error`), `matrix-detail-dialog` (`__header`, `__stage`).

**Reuse:** a card / list variánsok a meglévő `creative-card` / `creative-row` chrome-ot hordják (közös meta-blokk + tag-chip-ek), így a vizuális rítmus megegyezik az uploaded creative tile-okkal.

---

## Változások 2026-05-17 — Matrix edit-mode v1

**Új BEM class-ok:**
- `selection-actions--inline` — horizontal modifier on the shared `selection-actions` block (top-toolbar use vs the existing vertical sidebar use in CL / Feeds / Shares).
- `selection-actions__btn--apply` — green commit button shown while a copy/move target picker is open.
- `mc-chip--selectable` — edit-mode cursor + outline hint on every chip.
- `mc-chip--selected` — visible ring when the chip is in the current selection.
- `mc-chip--ghost` — preview chip rendered in target cells during the toolbar Copy/Move picker (dashed border, no DB write).
- `mc-chip--ghost-source` — dimmed source-cell chip during a pending move.
- `cell-add-btn` — `+ new` quick-create button rendered in every cell while edit mode is on. `cell-add-btn--dense` is the dense-view variant: a small round `+` (SVG icon only, no label) since the `new` text pill doesn't fit a 28px cell.
- `toolbar-btn--toggle`, `toolbar-btn--toggle--active` — generic on/off toolbar button (used by the matrix `Edit` toggle; pattern can be reused elsewhere).
- `matrix-grid__col-header--target`, `matrix-grid__col-header--target-disabled` — column-header states while a Copy/Move target picker is open.
- `matrix-grid__cell--drop-target`, `matrix-grid__cell--drop-rejected` — drop-zone affordances during DnD.

**Reuse:**
- `useLongPress` (`_components/useLongPress.ts`) — same hook CreativeLibrary uses for selector-mode entry.
- `selection-actions` block reused horizontally rather than introducing a new `selection-toolbar`.
- `@dnd-kit/core` added as a new dependency (no `sortable`/`utilities` — this UX has no list reordering).

---

## Változások 2026-05-17 (later) — Edit-mode UI moved to side toolbar

The Edit toggle and the entire selection-actions block moved out of the top `matrix-toolbar` into the right side toolbar, mirroring the visual chrome of `FeedExportPanel`. Top toolbar is back to just search + multi-pills + counts.

**Új BEM block-ok:**
- `edit-mode-panel` — the box itself (`rounded-md border border-slate-200 bg-white p-3`), positioned in the right toolbar's expanded body below `ViewControls` when `view === "grid"`. Visual twin of `feed-export-panel`.
- `edit-mode-panel__title` — uppercase label ("Edit mode"), same `text-[10px] font-medium uppercase tracking-wider text-slate-500` as `feed-export-panel__title`.
- `edit-mode-panel__hint` — one-line `text-[10px] leading-snug text-slate-500` blurb between `__title` and `__toggle`, naming what edit mode unlocks (add/duplicate topics+audiences, add/copy/move MCs). Static copy, always visible.
- `edit-mode-panel__toggle`, `edit-mode-panel__toggle--active` — full-width Enter/Exit edit mode button inside the panel.
- `edit-mode-panel__selection` — selection sub-section (only when `editMode && selection.mcIds.size > 0`); separated from the toggle by a top border + `pt-3`.
- `edit-mode-panel__count` — "N selected · topic Foo" header.
- `edit-mode-panel__actions` — 2×2 grid of Copy / Move / Delete / Cancel.
- `edit-mode-panel__pending` — stacked Apply (N) / Cancel shown while a target picker is open.
- `edit-mode-panel__error` — rose box (`border-rose-200 bg-rose-50 text-[10px] text-rose-700`) at the panel bottom showing the last failed bulk copy/move (Apply or DnD), e.g. "MC330a is ACTIVE — measured cards keep their PMMID and can't be moved". Clears on pending-action change or edit-mode toggle.
- `edit-mode-toggle`, `edit-mode-toggle--active` — collapsed-mode icon-only Edit button, rendered in the right toolbar's narrow column below the density CycleIconButton. Hidden on the nonDCO axis (no edit mode there).
- `matrix-agentic-info` (2026-08-17, renamed from `matrix-nondco-info` 2026-09-06) — visual twin of `edit-mode-panel` (`empty-state` tone) shown in the right toolbar's expanded body IN PLACE OF the Edit mode panel when `view === "grid" && axis === "nondco"` (the stored axis token stays `"nondco"`; only the vocabulary is Agentic). `__title` ("Agentic"), `__hint` names the two ways an Agentic MC is born: a correctly-named Creative Library upload, or promoting a draft onto a channel. The Agentic axis disables edit mode entirely (`editApi.editMode` forced off in MatrixGrid).
- `feed-export-panel__signal` (2026-08-31) — „Signal column" `form-field` select **közvetlenül a „Default for this export" alatt**, azonos stílussal (`text-[10px] uppercase tracking-wider` label + `input-box`). Két érték: `AdformSignal:ADFPLAID` (AdForm) és `ExternalSignal:ExternalSignal` (DV360) — a lista egy helyen él: `lib/feed-signal.ts` `SIGNAL_COLUMN_OPTIONS`. Perzisztencia terméken­ként: `mm6_feed_export_signal_<product>` (a default-sor `mm6_feed_export_default_<product>` mintájára).
- `share-gallery__image-toggle` (2026-08-31 kiterjesztve) — a kapcsoló kikerült a `ShareGallery`-ből saját modulba (`share/[id]/ImagePreviewToggle.tsx`), mert a **detail-dialog fejléce is ezt használja**. Opcionális `ready`/`total` (a galéria adja, a dialog nem → nincs count-badge) és `compact` (a dialogban csak ikon, felirat nélkül). A mögötte lévő állapot EGY darab: a `ShareGallery` `imagePreview`-ja, amit prop-ként ad le a dialognak — nincs szinkronizáló effect.
- `mode-switch` + `feed-export-dialog__mode` (2026-09-01) — kétállású, leírásos kapcsoló az export-dialog tetején (`Append` / `New feed`). Nem pipa, mert **két különböző cselekvés**, nem egy módosító: az Append meglévő feedet folytat (alap kötelező, a signal és a DEFAULT sor onnan öröklődik), a New feed újat kezd (nincs mihez diffelni, a signalt és a defaultot te választod). Al-osztályok: `__option`, `__option--active`, `__title`, `__desc`.
- `diff-details__filter` (2026-09-01) — szabadszöveges szűrő a Diff details tetején; minden cellaértéken keres, tehát „331" megtalálja az MC-t és „_n2.jpg" a képcserét anélkül, hogy tudni kéne, melyik oszlopban vannak.
- `baseline-picker` (2026-09-01) — egyszeres választó popover a „Compare against"-hez (`matrix/BaselinePicker.tsx`). Natív `<select>` helyett, mert opciónként HÁROM külön olvasandó dolog van: fájlnév (mono), mi ez (`reference` / `export v1`, `· live` ha publikált), és a dátum. A popover-mechanika (kívül-kattintás, Escape, aria-haspopup/listbox) a `MultiPill`-t követi, hogy a kettő egyformán viselkedjen. Al-osztályok: `__button`, `__name`, `__meta`, `__menu`, `__option`, `--empty` (nincs korábbi feed).
- `feed-export-dialog__options` / `__signal` / `__default` / `__split-blocked` / `__leg-heading` (2026-08-31) — az export-dialog opció-blokkja. A **default-választó és a signal-választó a side toolbarból ide költözött** (a splittel platformonként több default kell, tehát ott a helyük, ahol a split kapcsoló is van). `__default` a `Leg`-enkénti default-sor select (fejlécében a platform + sorszám), `__signal` csak nem-split módban látszik, `__split-blocked` az amber doboz, ha van `buyingPlatform` nélküli audience, `__leg-heading` a platform-címke a preview/eredmény blokkok fölött. Perzisztencia: `mm6_feed_export_default_<product>_<platform>`.
- `feeds-table__cell--live` (2026-08-31) — a Feeds lista `Live` cellája a **teljes cella** hátterén az ACTIVE státusz-színt viseli, ha az a sor az adott termék ÉLŐ exportja. Ugyanaz a szín-képlet, mint a `status-badge--active` (`color-mix(in srgb, var(--status-active) 18%, white)` + `var(--status-active)` szöveg), csak pill helyett a cellán — a cella maga a megjelölt dolog. A `--status-active` var-on keresztül követi a Design tab státusz-színeit.
- `feeds-table__file-link` / `feeds-table__exported` (2026-08-31) — a `/feeds` lista első oszlopa mostantól a letöltés VALÓDI fájlneve (`feeds-table__file-link`, mono, kék, a detail-re linkel; a link a dátum-cellából költözött ide, mert az első oszlop a sor identitása), az `Exported` dátum pedig sima cellaként (`feeds-table__exported`) a `Published at` ELÉ került. A fájlnevet a szerver adja (`lib/feed-filename.ts` — közös a letöltő route-tal, hogy a kettő ne csússzon szét). A `feeds-table*` család többi tagja továbbra sincs leltárazva.
- `matrix-export-panel` (2026-07-16) — third visual twin of `edit-mode-panel`/`feed-export-panel`, right toolbar expanded body directly under the Edit mode panel (`view === "grid"`). `__title` ("Matrix export"), `__filters` chip row reusing `filter-chip` (selected products/statuses vagy "All products"/"All statuses"); Download gomb = `toolbar-btn--primary` a FeedExportPanel mintájára. GET `/api/export/matrix-xlsx?products=&statuses=`.

**Reuse:**
- `selection-actions__btn--copy`, `--move`, `--delete`, `--cancel`, `--apply`, `selection-actions__pending` — kept verbatim inside the new panel (same buttons, new container).

**Removed from the inventory in practice (still defined but no longer rendered):**
- `selection-actions--inline` — was the horizontal modifier on the top-toolbar version. Now unused; can be deleted in a future cleanup.
- `toolbar-btn--toggle`, `toolbar-btn--toggle--active` — were the top-toolbar Edit button styles. Now unused (the new toggle lives inside `edit-mode-panel__toggle` instead).

---

## Változások 2026-05-23 — Settings → Keywords tab + autocomplete cell

`/audiences` and `/topics` 5 freeform-text + 1 `select` columns become `autocomplete` cells driven by a new `keywords` table (per-client). A new Settings → Keywords tab curates the lists; the matrix `HeaderDetailDialog` shares the same widget.

**Új BEM block-ok:**
- `autocomplete-field` — shared input + native `<datalist>` widget used by both DimensionGrid inline editors and HeaderDetailDialog forms. Single class on the `<input>`; the datalist itself has no class (it's invisible).
- `keywords-tab` — Settings tab container (2-column flex: 240px sidebar + flex-1 pane).
- `keywords-tab__sidebar` — left column listing the 12 `(form, field)` pairs.
- `keywords-tab__section` — sidebar group per form (Audiences / Topics).
- `keywords-tab__section-label` — `text-[10px] uppercase tracking-wider` form heading, matching the matrix-header-form `SectionHeader` pattern.
- `keywords-tab__field-list`, `keywords-tab__field-btn`, `keywords-tab__field-btn--active`, `keywords-tab__field-count` — the per-field selector buttons with a small count chip on the right.
- `keywords-tab__pane` — right column with header + add-row + value list.
- `keywords-tab__pane-header`, `keywords-tab__pane-title`, `keywords-tab__archived-toggle` — pane top bar.
- `keywords-tab__add-row`, `keywords-tab__add-input` — the "Add value…" inline form.
- `keywords-tab__error` — rose-bg error banner under the add form.
- `keywords-tab__empty` — slate-bg dashed-border empty-state for fields with no values yet.
- `keywords-tab__list`, `keywords-tab__row`, `keywords-tab__row--archived` — the value rows themselves; archived rows get the `opacity-60` + `bg-slate-50` modifier.
- `keywords-tab__row-reorder`, `keywords-tab__row-up`, `keywords-tab__row-down` — per-row up/down arrows.
- `keywords-tab__row-value` — the read-mode value button (click → edit mode).
- `keywords-tab__row-edit`, `keywords-tab__row-edit-input`, `keywords-tab__row-edit-cancel` — edit-mode input + X cancel button.
- `keywords-tab__row-archive`, `keywords-tab__row-restore` — eye-off / archive-restore action icons (mutually exclusive per row).

**Új DimensionGrid CellType:**
- `kind: "autocomplete"` (alongside the existing `text | number | select | select-dynamic`). Source = `{ form, field }` lookup into the Settings → Keywords list. Inline cell renders the same `<input list=…>` + `<datalist>` pair as `autocomplete-field`, just without the shared class hook (the input already has `autocomplete-field` baseline styling implicitly).

**Reuse:**
- `toolbar-btn--primary` for the Add button.
- `Field` / `SectionHeader` / `inputCls` in `HeaderDetailDialog` unchanged — only the inner `<input>`/`<select>` is swapped for `<AutocompleteField>`.
- The Audiences/Topics editor pages stay structurally identical — only `keywordOptions={...}` was threaded into `<DimensionGrid>`.

**Hooks:**
- `useKeywordOptions` (`_components/useKeywordOptions.ts`) — single react-query call returning the grouped `{form: {field: values[]}}` shape. Shared by audiences/topics editors, the matrix HeaderDetailDialog, and any future consumer. Query key `["keywords"]` aligns with the SSE `entity: "keywords"` broadcast wired in `usePresenceConnection` (Phase B), so any Settings edit live-refreshes every open editor.

---

## Változások 2026-05-23 (cont.) — Template kind + matrix preview auto-switch

`TemplateInfo` gains a production-type `kind` field (`html | adobe | figma | after_effects`). The matrix-side preview surfaces — `MatrixIframePreview` (used by Creative Library tile/card/list) and `PreviewPane` (used by MessageEditor + matrix HeaderDetailDialog) — branch on kind: HTML stays iframe-rendered; non-HTML shows the template folder's `preview.{png,jpg,…}` image with a small kind badge.

**Új BEM block-ok:**
- `template-preview-image` — wrapper for non-HTML template preview (matches the matrix-iframe-preview chrome — `thumb-checker` background, identical layout modes).
- `html5-package-frame` (`__frame`, `__click-shield`, `__placeholder`) — live uploaded HTML5 package (Html5PackageFrame.tsx; `LibraryPackageFrame` = signed /pkg link). Same layout modes + thumb-checker chrome as `matrix-iframe-preview`, but loads by URL in a sandbox WITHOUT allow-same-origin; `interactive` drops the click shield.
- `scaled-preview__restart` — "Restart" button over a detail dialog's live HTML5 package (ScaledMediaPreview); remounts the frame.
- `share-package-stage` (`__restart`) — share detail dialog's stage for a live HTML5 package (ShareDetailDialog `PackagePreviewStage`); same scaled box + AnnotationLayer as the DCO stage.
- `package-poster` (`--pending`) — an HTML5 package's poster by filename only (Html5PackageFrame.tsx `PackagePoster`): MC editor Image 1 field, matrix detail asset rows.
- `template-preview-image__img` — the `<img>` itself; `object-contain` so banners letterbox cleanly.
- `template-preview-image__empty` — empty-state when the template has no preview file (`ImageOff` icon, slate-300).
- `template-preview-image__link` — wraps the image in an `<a target=_blank>` when `kind=figma` and `figma_url` is set (so click → opens in Figma).
- `template-kind-badge`, `template-kind-badge--adobe`, `template-kind-badge--figma`, `template-kind-badge--after-effects` — bottom-right corner badge with the kind label + optional ExternalLink icon for figma. Reuses `status-badge`-style geometry (rounded, slate border, white/90 bg, `text-[10px] uppercase tracking-wider`).
- `preview-pane__image-wrap` — new sibling to `preview-pane__iframe` inside the `preview-pane__viewport`; absolute-sized container for the `TemplatePreviewImage` so it sits where the iframe would.

**Types:**
- `TEMPLATE_KINDS` constant + `TemplateKind` type in `src/lib/templates.ts`.
- `TemplatePreviewMeta` exported from `_components/MatrixIframeTile.tsx` — small subset of `TemplateInfo` (`kind`, `previewFile`, `externalUrl`) passed through tile/card/list/PreviewPane.
- `templateMetaFor(t)` helper in the same file — converts any TemplateInfo-shape into the subset; returns `undefined` for missing input so call sites fall back to iframe rendering safely.

**Reuse:**
- `thumb-checker` (already in inventory) — same checker background under both iframe and image previews so cells line up visually.
- `status-badge` token geometry — `template-kind-badge` mirrors it without claiming the same class to keep status- and kind-pill semantics separate.
- `ImageOff` (lucide) — same icon family the rest of the app uses for "no media" states.
- `ExternalLink` (lucide) — flags the figma click-through inline on the badge.

**Manifest schema (filesystem, no DB):**
- `templates/<name>/manifest.json` accepts new optional fields: `kind` (defaults to `"html"`), `figma_url` (only honored for `kind=figma`), `preview` (filename inside the folder; auto-discovers `preview.{png,jpg,jpeg,webp,gif}` for non-html when unset). HTML-template-only fields (`width`, `height`, `events`, `clicktags`, `source`) untouched.

**Behaviour matrix:**
- `kind=html` (or unset, or unknown) → existing iframe render path unchanged. **Zero regression on existing templates.**
- `kind=adobe|after_effects` → preview image + kind badge, no link.
- `kind=figma` → preview image + kind badge wrapped in an external link if `figma_url` is set.

**Not in this round (explicit):**
- `creative_id`-based override (D5 "linked creative beats template preview"). Until 3.x punch list lands, non-html cells always show the template's preview image.
- Share Gallery non-HTML support — uses its own `PublicMatrixPreview` against `/api/render/public`; needs a public-safe templates endpoint. Public shares of non-HTML MCs would currently render-fail; treat that as the lower-priority follow-up.
- Creative Library "matrix items" synthesizer filters out templates with `sizes.length === 0`, which now excludes non-html templates. Showing non-html MCs as creative-library cards needs the synthesizer to handle the "no size" case — separate slice.
- Template Editor (`/templates`) UI for picking kind / uploading preview / entering figma_url. Admin edits `manifest.json` text in the existing CodeMirror editor for v1.

---

## Változások 2026-05-23 (cont.) — `ARCHIVED` workflow status

Added an 11th workflow status `ARCHIVED`, sitting next to `INACTIVE` semantically (both lock the row against placement changes — see "PMMID regen on audience move" todo block). Distinct from the existing `archived_at` soft-delete column: that column is a system-level safety net; the status is user intent ("hide from default views, but remember it existed").

**New CSS hook:**
- `.status-dot--archived` in `globals.css` — sibling of the existing `.status-dot--{incoming,naming,…,memory}` classes. Reads `var(--status-archived)` (default `#4b5563`, slate-600-ish, one shade darker than `--status-inactive` so the two read as related-but-distinct in dropdowns).

**Touched files (status enum is fanned out across UI + DB defaults; no central source yet — kept consistent by-hand for now):**
- `src/app/(app)/matrix/types.ts` — `STATUS_OPTIONS` + `STATUS_COLOR` (Tailwind class map, `bg-slate-500`).
- `src/app/(app)/matrix/MessageEditor.tsx` — local `STATUS_OPTIONS`.
- `src/app/(app)/settings/_design/DesignTab.tsx` — `STATUS_KEYS` + `STATUS_VAR` (CSS variable map).
- `src/db/defaults.ts` — `DEFAULT_LOOK_AND_FEEL.statusColors` (hex default).
- `src/app/globals.css` — `--status-archived` declaration + `.status-dot--archived` class.

**Not in this round (explicit):**
- Filter UX for default-hiding ARCHIVED in matrix/library views. Current `EMPTY_FILTERS.statuses = new Set()` means "show all" — no notion of default-hidden statuses yet. Separate slice (see Open Question in the todo block).
- Centralizing the status enum into a single source-of-truth module. Today it's hand-mirrored across 4 files; tolerable while we still have a small fixed set, but a `src/lib/mc-status.ts` central export would be the right move once we touch this area again.

---

## Változások 2026-05-27 — Decision Tree view (xyflow)

**Új komponens:** `_views/TreeView.tsx` (`(app)/matrix/_views/`) — xyflow-alapú decision-tree nézet a Matrix editor view-selectorjában a Grid / Feed mellé. Read-only, leaf-en (Messages) kattintásra megnyitja a meglévő `MessageEditor` side-panelt (`onOpenMessage` prop).

**Új tiszta segéd modulok:** `_tree/parseTreeStructure.ts` (arrow-string → `TreeLevel[]`), `_tree/buildTree.ts` (`{auds, tops, msgs}` × `TreeLevel[]` → xyflow `{nodes, edges}`). Mindkettő pure-fn, unit-tesztelt (`tests/unit/parse-tree-structure.test.ts`, `tests/unit/build-tree.test.ts` — 12 új teszt).

**Új semantic class-ok:** `tree-view`, `tree-view--loading`, `tree-view--error`, `tree-view--empty`, `tree-view__node`, `tree-view__node--leaf`, `tree-view__node-label`, `tree-view__node-count` (`app/globals.css` `@layer components`).

**Node-csík (`tree-view__node-wrap--*`):** a node bal oldali 4px-es csíkja vagy a mélységet kódolja (`--lvl-0..5`), vagy — ha a node alatti ÖSSZES üzenet ugyanazt a felismert buying platformot hozza — a platformot (`--plat-dv360`, `--plat-adform`). A `TreeView` pontosan az egyiket adja rá, nem mindkettőt. A platform-színek ugyanazok a `--plat-*` CSS-változók, amiket a mátrix audience-header éle használ; hogy melyik platform-string kap színt, egy helyen dől el: `matrix/types.ts` `PLATFORM_TOKENS`.

**Settings bővítés:** Settings → Structure tab új section "Decision tree structure" (`_structure/StructureTab.tsx`). Új semantic class `structure-tab__section--tree`. Persistence a meglévő `config` táblába key=`treeStructure`, category=`structure` (semmi új API route, a generikus `/api/config` GET/PUT-on megy). Default seed (`db/defaults.ts`): `"Product → Strategy → Audience → Topic → Messages"`.

**View enum bővítés:** `View = "grid" | "feed" | "tree"` (`matrix/types.ts`). MatrixGrid CycleIconButton + ViewControls toggle group új `tree` opciót kapott (`GitFork` lucide icon). `mm6_matrix_state_v1` localStorage rehydration is felismeri.

**Új dependency:** `@xyflow/react@^12.10.2`.

**Reuse:** semmi MM5-ös tree kód nem lett áthozva (külön döntés). Az UI a meglévő tokenekre épül (`empty-state`, `form-field`, `input-box`, `toggle-btn`, `structure-tab__section`).

---

## Változások 2026-05-28 — Tree view NAVIGATOR a RightToolbar-ban

**Új komponens:** `_views/TreeViewNavigator.tsx` (`(app)/matrix/_views/`) — a tree view MiniMap + zoom Controls párosa, kiemelve a canvas top-right sarkából a globális `RightToolbar` "NAVIGATOR" section-jébe. Csak akkor renderelődik, ha `view === "tree"`.

**Új tiszta hook:** `_views/useIsDarkMode.ts` — eddig TreeView-on belüli, most megosztva a Navigator-rel is.

**Új semantic class-ok:** `tree-view-navigator`, `tree-view-navigator__label`, `tree-view-navigator__minimap-wrap`, `tree-view-navigator__controls-wrap`, `tree-view__minimap--docked`, `tree-view__controls--docked` (`app/globals.css` `@layer components`). A `--docked` variánsok kinullázzák a Panel absolute-positioning rétegét, hogy a MiniMap/Controls a toolbar dobozán belül álljon.

**Architektúra delta:** a `ReactFlowProvider` átkerült `TreeView.tsx`-ből `MatrixGrid.tsx`-be, hogy a toolbar és a canvas ugyanazt az xyflow store-t lássa. Provider mindig fent van; üres store ha nincs `<ReactFlow>` mountolva, ami olcsó.

---

## 2026-05-31 — Wave 3 Monitoring ingest

**Új page-komponens:** `monitoring/_components/MonitoringUpload.tsx` — az AdForm Creative-report XLSX feltöltő widget a Monitoring oldal placeholderje helyén (drag-drop + klikk, eredmény-összegző kártya).

**Új semantic class-ok:**
- `monitoring-upload` (page-szintű blokk), `monitoring-upload__header`
- `monitoring-upload__dropzone` — dashed-border kattintható/drag-drop terület; az `upload-dialog__dropzone` mintáját követi, de inline (nem modal)
- `monitoring-upload__result` — import-eredmény kártya (`rounded-lg border bg-white`)
- `monitoring-upload__stats` / `monitoring-upload__stat` — `<dl>` grid a számokkal (Messages / Matched / Unmatched / Raw rows), a `text-[10px] uppercase tracking-wider` section-label konvencióval
- újrahasznált: `tag-chip` (platform chipek), `error-alert`

**W3.f lista-nézet** (`monitoring/_components/`): `MonitoringView.tsx` (wrapper: upload + tábla, `reloadToken`-nel frissít import után), `MonitoringTable.tsx`.
- `monitoring-view` (wrapper blokk)
- `monitoring-table` + `__toolbar` (period-range/platform `select` + match-filter) + `__period-range` / `__period-dash` / `__period-count` (KÉT `select` — a riport-periódus-lista két markere, nem naptár: a `monitoring`-ban nincs nap-dimenzió, egy dátumválasztó nem létező pontosságot ígérne; a `__period-count` csak 1-nél több periódusnál látszik) + `__match-filter` (All/Matched/Unmatched pill-group, a `tab-bar`-szerű inline rounded group) + `__totals` / `__total` (dl grid) + `__wrap` / `__table` (a `users__table` mintát követő `table-auto border-collapse text-sm`)
- `status-badge--unmatched` — amber badge a nem-mátrixolt sorokra (a W2.7-ben tervezett tokennel egyezik); újrahasznált `tag-chip` a platform-oszlopban

**W3.f layout-revízió** (Creative Library list-view mintára): a Monitoring oldal mostantól `monitoring flex h-full` + `monitoring__content` (table) + `RightToolbar`. `MonitoringView` birtokolja a layoutot és a RightToolbart (a feltöltés `reloadToken`-nel frissíti a táblát).
- A szűrők a `monitoring-table__toolbar`-ba kerültek (`toolbar ... sticky top-0 min-h-12 border-b` — a `creative-library__toolbar` mintája): title + Report period from–to select-pár + Platform select (`w-36`, keskeny) + match-pillek + Clear + jobbra compact totál (`toolbar__count`).
- A feltöltés a `RightToolbar` aljára került (`mt-auto`), collapsed-aware: ikon-gomb összecsukva, dropzone + help-szöveg + compact eredmény kibontva. Period szűrő = **riport-periódus** dropdown (a sorok periódusonként aggregáltak, nincs napi bontás → dátum-tartomány szűrő nem értelmezhető sor-szinten).

**W3.f finomítás (Creative Library list-parity):** szürke sticky sort-header (`bg-slate-50`, oszloponként kattintható sort-nyilakkal — a `list-sort-header` stílusát követi, de a monitoring oszlopaira); `monitoring-row__preview` mini MC-preview cella (exportált `MatrixIframePreview` fit-rect, lazy iframe), kattintásra `MatrixDetailDialog` (újrahasznált a creative-library-ből, `MatrixNavItem` itemmel). Preview-pipeline: `/api/messages` + `/api/templates/folders` + `/api/audiences` (react-query) → `previewById` map a matched üzenetekhez. Period dropdown és match-pillek count nélkül; `toolbar__count` = `látszó/összes rows · CTR` (impr/cost kivéve).

**W3 product mező:** `monitoring.product` oszlop (migráció `0018`). Importkor feloldva: audience→product (mátrix-autoritatív), különben kulcsszó→termék szabály (topic + PMMID substring). Szabályok: Settings → Structure → **MONITORING szekció** (`structure-tab__section--monitoring`, `monitoring-rule-row` szerkeszthető lista, config `monitoringProductRules`, category `structure`). A Monitoring lista `Product` oszlopa + `MultiPill` szűrője a tárolt `product`-ot használja.

**W3 size grain + detail dialog:** `monitoring.size` oszlop (migráció `0019`), parser `extractSize` (első `NxN` token a Banner/Adgroupsból), aggregálás size-szinten. Tábla: új sortable **Size** oszlop; minden sor (matched ÉS unmatched) kattintható → **`MonitoringDetailDialog`** (`monitoring-detail`, `modal` shell): matched → `MatrixIframePreview`, unmatched → `status-badge--unmatched` placeholder; mindkettőnél **audience × size bontó tábla** (impr/clicks/CTR + total) az adott MC összes sorából. A `MatrixDetailDialog` használat megszűnt a monitoringban. **W3.i (6.48.0):** a dialógus két táblát fog egy `monitoring-detail__tables` oszlopba — `monitoring-detail__periods` (periódusonkénti impr/klikk/CTR, csak ha a választott tartomány 1-nél több periódust fog át) és a meglévő `monitoring-detail__breakdown`.

**Multi-number cells + show-archived (2026-07-12):**
- `create-mc-dialog` — a Matrix `+ new` occupied-cell választója (`modal` shell, `max-w-xs`, ShareCreateDialog-minta): `__cell` (topic/audience uppercase label), `__options` (gomblista), `__option` (per-szám "New variant of MCn" `toolbar-btn` stílus) + `__option--new` ("New MC number", `toolbar-btn--primary`), `__divider`, `__error` (rose hibadoboz, az `edit-mode-panel__error`-ral azonos stílus).
- `archive-toggle` kapott `className` propot (mt-auto pinneléshez); mostantól a Matrix / Creative Library / Assets right-toolbar ALJÁN ül (az Upload gomb felett, ahol van Upload), nem a view-switcher alatt. Collapsed módban is alulra tűzve.
- Archivált MC-k a Matrixban: `mc-chip--archived row--archived` (+ `row--archived__title` a labelen) a grid chipeken, `matrix-feed__row--archived row--archived` a feed sorokon, `tree-view__node-wrap--archived row--archived` a tree leaf-eken. Edit módban az archivált chip PlainChip (nem kijelölhető/húzható).

**Per-user MCP tokenek (2026-07-15):**
- `mcp-tokens` — Settings → MCP tab "Tokens" szekció (a `mcp-tab__section` kártya-shellben): `__header` (cím + `toolbar-btn--primary` "New token"), `__table` / `__row` (a `clients-tab__table` mintát követő `w-full table-auto border-collapse text-sm`; oszlopok: Label / User / Scope / Token / Last used / Created / akciók). Scope badge = újrahasznált `status-badge` (emerald=full, slate=read).
- `TokenRevealModal` a ClientsTab-ból ide költözött (általánosított `title` + `token` prop, copy szövege "re-revealable"-re enyhítve); a ClientsTab MCP-token oszlopa/rotate gombja megszűnt (tokenek mostantól per-user, `mcp_tokens` tábla).
- Új token modal: `modal` + `form-field` konvenció (NewClientModal-minta) — user select + scope select + label input.

**Monitoring tiered match (2026-07-16):**
- `status-badge--family` — sky badge a Message oszlopban a family-szinten (egyedi MC szám+variáns) linkelt sorokra, a messageName mellett; `status-badge--family-known` — sky badge a messageId nélküli, de a mátrixban létező (több cellára fan-outolt) MC-family sorokra, az amber `status-badge--unmatched` helyén. Mindkettő a `status-badge--unmatched` geometriáját követi (`rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase`), title-tooltippel.

**Drafts oldal — agent-staged teszt-kreatívok (2026-08-13):**
- `drafts-view` — a `/drafts` oldal wrapper blokkja (`assets-library` layout-minta): `__toolbar` (globális `toolbar` + `toolbar__title` + `toolbar__count`), `__promoted-toggle` (Show promoted checkbox), `__scroll`, `__empty` (globális `empty-state` shell).
- `drafts-tile` — masonry tile egy draftra: `__media` (preview img / placeholder), `__img`, `__placeholder` (Rendering… spinner), `__status` (globális `status-badge` + emerald/amber/red státusz-szín, rendering alatt `done/total` számláló), `__promoted` (sötét sarok-badge), `__meta` / `__name` / `__sub`.
- `draft-detail` — `AppDialog` (`modal` shell) tartalma: `__header`, `__body` (previews + side kolumna), `__previews` / `__figure` / `__img` (méretenként PNG, `text-[10px] uppercase tracking-wider` felirattal), `__errors` (per-size render-hiba doboz), `__side`, `__fields` (globális `form-field` dl), `__promote` (audience+topic select + `toolbar-btn--primary` Promote), törlés `toolbar-btn--danger`-rel.

**Drafts oldal ÚJRAÉPÍTVE — draft = `messages` sor audience nélkül (2026-09-04):**
A régi `draft_messages`-alapú változat blokk-nevei nagyrészt megmaradnak, de a jelentésük változott, és a tartalom-státusz blokkjai (`drafts-tile__status`, `__promoted`) eltűntek — egy draft már nem „renderel/promótált", hanem egyszerűen még nincs cellája.
- `drafts-view` — a lap most **két oszlop**: `__main` (toolbar + `__scroll`) és a jobb oldali `right-toolbar`. Új: `__groups` (briefenkénti szekciók függőleges listája). Megszűnt: `__promoted-toggle`.
- `brief-group` — egy brief és a hozzá tartozó draftok: `__header` (alsó szegélyes, `text-xs uppercase tracking-wider` cím), `__icon`, `__title` (a Slides-linkre mutató `<a>`), `__progress` (`N open · M promoted`, `text-[10px]`), `__empty` ("minden a mátrixban van"). Brief nélküli draftokra a cím szürke „No brief yet".
- `drafts-tile` — most a globális `creative-card` shellre ül rá (`creative-card__thumb` / `__meta` / `__mc`), a Creative Library kártyáival azonos nyelven. Saját elemei: `__media`, `__img`, `__placeholder` („csak sorszáma van"), `__stale` (amber `status-badge` az elavult previewre), `__meta`, `__name`, `__topic` (globális `tag-chip`).
- `drafts-panel` — a side-toolbar tartalma a `right-toolbar` render-prop mintájával: `__hint`, `__new` (`toolbar-btn--primary`), `__attach` (`toolbar-btn`), `__collapsed-icon` (összecsukott ikonsor).
- `draft-detail` — `AppDialog` tartalma: `__previews` / `__preview` / `__preview-grid` (méretenként PNG, elavultnál „· stale" felirat), `__form` (globális `form-field` + `input-box`), `__promote` (szürke dobozban audience+topic select + `toolbar-btn--primary`). Archiválás `toolbar-btn--danger`.

**Drafts oldal — szűrés csoportosítás helyett (2026-09-06):**
- `drafts-view__toolbar` — most a **mátrix toolbar nyelvét** beszéli: `input-box input-box--with-icon` szabadszöveges szűrő (ugyanaz a `parseSearchQuery` nyelv), `MultiPill` „Product" (`ALL_NONE_QUICK_SELECT`), `toolbar-btn` Clear, jobbra `toolbar__count` (`N/M open`, `tabular-nums`).
- Megszűnt: `product-group` (és előtte `brief-group`) — a lap egyetlen `Masonry` fal, nincs `drafts-view__groups`.
- `drafts-tile__product` — a termék `tag-chip`-je a kártyán (sötét `bg-slate-800 text-white`; termék nélkül szaggatott keret + halvány szöveg, „no product"). Ez váltja ki a csoportfejlécet.
- Megszűnt: `drafts-tile__topic` — a draft munkacíme nem tény, a Promote fül Topic-hintjében él tovább.
- `brief-tab__reserved-note` — a Brief fül draft-only intake-blokkjának bevezető sora („MC400a is already reserved…"), a Promote fülről ideköltözve. Vele jött a Draft name + Product `form-field` is; placed kártyán az egész blokk hiányzik (`intake` prop nélkül).

- `brief-tab__target` — a DCO / Agentic / Both szegmentált vezérlő (globális `tab-bar tab-bar--segmented` + `tab-bar__tab` / `--active`), a Promote fülről ideköltözve. Nem a hely változott csak: itt **döntés**, ami eldönti, melyik preview megy a kártyára és a jobb panelre. `null` = egyik pill sem aktív (a mező előtti draftok őszinte állapota).
- `brief-tab__variant` — két `toolbar-btn` egy sorban: `Duplicate as variant` / `New empty variant`. Draft-only, ugyanabban az intake-blokkban. A falon szándékosan NINCS párja: a csempe maga egy `<button>`, és a meta sora egysoros.
- `promote-tab__target` — a Target **olvasható** sora a Promote fülön (a vezérlő helyén), hogy a költözés nyomot hagyjon.
- `promote-tab__matched` + `__matched-count` / `__matched-strip` / `__matched-thumb` — „Creative library matched": `tabular-nums` számláló (`N matched · M videos`) és vízszintesen görgethető 64px-es bélyegkép-sor; videónál `<video …#t=0.1>` poszter, képnél `/api/files/{id}/thumbnail?w=96` — a Creative Library csempéivel azonos ág. Üres állapot a globális `empty-state` hangnemben.
- `drafts-tile__library-cover` — a csempe médiája, ha a draft Agentic/Both és van hozzá **300×250** a Creative Libraryban: `aspect-[300/250]` + `object-cover`. Csak ez a méret veheti át a rendert; egyéb esetben a `drafts-tile__placeholder` mondja ki („No 300×250 agentic preview yet").
**Drafts fal — egy kártya = egy MC (2026-09-10):** a draft már csak a SZÁMOT fogja; a variánsok
ugyanazon a számon lévő `messages` sorok, és a fal egy csempeként olvassa őket.
- `drafts-tile__scrub` / `__scrub-zone` — a médián fekvő N hover-zóna (ahány variáns): vízszintesen áthúzva a cover arra a variánsra vált, a kártyát elhagyva visszaáll `a`-ra. `div`-ek, nem gombok — a kattintást a kártya saját gombja veszi, ezek csak azt terelik, melyik variánsra.
- **Megszűnt:** `drafts-tile__variants` / `__variant` — a betűcsík a preview képről lekerült (user, 2026-09-10). A scrub kiolvasása a `__mc` címke végén ülő betű, ott ahol a szem amúgy is van.
- `drafts-tile__mc` — `MC404`, és **több variáns esetén** a végén az épp mutatott betű (`MC404a` → `MC404b`, ahogy a scrub halad). Egy variánsnál nincs mit váltani, marad `MC404`; `drafts-tile__matched` már **nem** sarok-badge, hanem a meta első sorában szöveg: `matched 18 (a,b)` — a szám az MC-hez tartozik, és hogy mely VARIÁNSOKRA érkezett anyag, azt egy sarok-badge sosem tudta elmondani.
- `draft-variants` (`_components`-en kívül, `matrix/DraftVariantSwitcher.tsx`) + `__list` / `__item` (`--ghost`) / `__add` / `__delete` / `__menu` / `__menu-item` — variánsváltó a szerkesztő fejlécében. `--ghost`: szaggatott, halvány betű, amit az MC **máshol** már visz (a Creative Libraryben MC404b néven leszállított fájlok), de nincs mögötte draft sor — nincs mit szerkeszteni rajta, de a fejléc így mondja el a teljes igazságot arról, mely betűk léteznek. `__delete` a nyitott variánst törli, két kattintással, és a címke kiírja MELYIK betű megy (egy karakteres gombsorban a puszta „Delete" nem mondaná meg), a `‹ MC404a › 1/5` léptető mellett. **Szándékosan nem második fülsor** (user, 2026-09-10): a fülök a mátrixszal közösek, a variánsok beléjük hajtása egy felület kedvéért újraírta volna a fülkezelést.
- `promote-dialog` + `__header` / `__body` / `__field` / `__variants` / `__variant` / `__actions` — a kártya menüjéből nyíló promote-dialógus (`ModalBackdrop` + `modal`, `max-w-md`). **Nincs `<form>`**: a két gomb MAGA a döntés (`Promote N` / `Promote and archive N`), és abban különböznek, mi lesz a bent maradó variánsokkal; egy formban ehhez rejtett mező vagy submitter-vizsgálat kellene, az Enter pedig némán választana egyet.
- **Megszűnt:** `promote-tab__*` (a fül és a fájl is) — a promote a kártya dialógusába költözött.

- `drafts-tile__open` — a csempe kattintható törzse. A külső elem **`div`, nem `button`**: az akció-menü maga is gomb, és gomb a gombban érvénytelen markup (a böngésző lezárja a külsőt, és a kártya saját kattintása elromlik egy részén).
- `drafts-tile__meta` — **két sor, mindig pontosan kettő** (2026-09-10): `__sub` = `__product` + `__mc` az elsőn, `__name` a másodikon. `pr-8`, mert a jobb alsó sarkot az akció-menü foglalja. A korábbi egysoros szabályt a *wrapping* indokolta (egyes kártyákon két sorra nőtt a sor, másokon nem); a fix magasságú kétsoros blokk nem hozza vissza ezt, egyik sor sem tördel, a név csonkol és `title`-ben viszi a teljes szöveget.
- `drafts-tile__menu` + `__menu-btn` / `__menu-list` (globális `dropdown`) / `__menu-item` / `__menu-divider` — vízszintes ellipszis a kártya **jobb alsó** sarkában, **felfelé nyíló** menüvel (`bottom-full mb-1`): a gomb a kártya alsó élén ül egy masonry falban, lefelé nyílva kilógna a kártyából és az utolsó soron a görgetőből is: Duplicate as variant · New empty variant · ─ · Archive · Delete. A gomb `opacity-0 group-hover:opacity-100`, nyitott menünél mindig látszik. Kívülre kattintás + Escape zárja (a `creative-library__preview-warning` mintája). A Delete **helyben, két kattintással** erősít, és azt mondja ki, mi lesz a SZÁMMAL — testvér-draft esetén „MC404 stays reserved.", egyébként „free the number?".
- `drafts-tile__matched` — sarok-badge a médián (`status-badge`, `bg-slate-900/80`, `tabular-nums`): hány library-fájl viszi ezt az MC-t, videószámmal. Bal felül ül.
- `brief-tab__target` a Brief fülön most **„Production target"** néven fut, és **alatta** ül a planned topic — mert a target dönti el, milyen alakot vesz fel.
- `planned-topic` + `__row` (a négy rész EGY sorban, kulcs-sorrendben) / `__tag` / `__tag4` / `__preview` (`matrix/PlannedTopicField.tsx`) — a tervezett topic szerkesztője. **DCO / Both**: `tag1`–`tag3` legördülő a dimenzióban ténylegesen használt szótárból (`NA` elöl, mert az a leggyakrabban helyes válasz a 2–3. tagre), plusz `tag4` szabad szöveg; a négy rész `{{product}}_{{tag1}}_{{tag2}}_{{tag3}}_{{tag4}}` alakban áll össze, és a `__preview` sor kiírja, mi lett belőle. **Agentic**: egyetlen szabad mező, mert azok a topicok fájlnevekből szintetizált stringek, nincs mögöttük topics sor, amiből szótár jönne. A mérvadó generátor az `entities/topics.ts` `keyFromPattern`-je; ez `_`-ra fűz és `_`-nál bont, hogy a két fél egymással konzisztens legyen.
- `brief-tab__intake-row` — Draft name + Product egy sorban (a név `flex-1`, a product `w-36 shrink-0`), a kártya olvasási sorrendjében. A Brief fül `Field`-jei **hint nélkül** állnak (user, 2026-09-10): a Brief slide inputnak placeholdere van, a hibát pedig a mező alatti `form-field__error` mondja ki.
- **Megszűnt:** `brief-tab__variant` (a két variáns-gomb a kártya akció-menüjébe költözött) és a Promote fül `promote-tab__discard` párosa (Archive/Delete ugyanoda). A Promote fül egy kérdést válaszol meg: hova.
**Inactive header jelölés a mátrixban (2026-08-14):**
- `matrix-grid__col-header-label--inactive` / `matrix-grid__row-header-label--inactive` — INACTIVE státuszú audience/topic fejléc-szövege halványszürke (dense függőleges labelre is). Csak a szöveg halványul, a cella/fejléc háttere változatlan.
- `text-text-disabled` — új globális text-token (`--text-disabled`: light `#cccccc` / dark `#4d4d4d`), a tertiary-nél egy fokkal halványabb, inaktív/de-emphasized tartalomra. Első használó: az inactive mátrix-fejlécek.

**Audience-fejléc strategy/platform él (2026-08-14):**
- `matrix-grid__header--strat-pro` (3px) / `--strat-rem` (5px) — bottom-border vastagság a stratégia szerint; `matrix-grid__header--plat-dv360` (zöld #43970b) / `--plat-adform` (teal #03c9ab) — bottom-border szín a buying platform szerint. Mindkét mező kell hozzá; a globals.css VÉGÉN, rétegen kívül (szándékosan, hogy a `border-b`/`border-border` utility-ket felülírja). Mindkét orientációban él (audience sor- ÉS oszlop-fejléc).

**Hover crosshair él-rail (2026-08-25, M4.1):**
- `matrix-grid__x--edge-r` (border-right-color) / `--edge-b` (border-bottom-color) — hoverkor a cellához tartozó oszlop (bal+jobb) és sor (alsó+felső) él-vonala `--mx-cross` színt kap. Imperatívan toggle-ölve (`GridView.paintCrosshair`, nincs state/re-render); `data-col-key`/`data-row-key` a headereken + cellákon. Csak border-COLOR vált (0 layout-shift), `transition: border-color 140ms`. globals.css VÉGÉN, rétegen kívül. Token: `--mx-cross` — semleges szürke (light `rgba(0,0,0,0.4)` / dark `rgba(255,255,255,0.4)`), NEM brand-szín (6.25.0).

**Sidebar theme toggle + verzió (2026-08-25, 6.25.0, Confai2-minta):**
- `app-sidebar__theme` — a footer aljára pinnelt theme+verzió blokk. Expanded: `app-sidebar__theme-pill` (két `app-sidebar__theme-btn` Sun/Moon, aktív = `bg-brand-button`) + inline `app-sidebar__version` (font-mono `text-[10px]`). Collapsed: függőleges `app-sidebar__version` (`-rotate-90` egy `h-11` box-ban) + `app-sidebar__theme-round` (kör-ikon gomb). A toggle a `.dark` class-t váltja + `localStorage.mm6_theme`-et ír (per-böngésző, light/dark only). A verzió a nav-ból ide költözött; a `DesignTab` `color-mode-field` (light/dark/**system** pill) MEGSZŰNT.

**Settings › Channels (2026-08-17):**
- `channels-tab` (+`__header`/`__add`/`__list`/`__row`/`__label`/`__key`) — nonDCO channel-lista kezelő a Settings Channels tabon (KeywordsTab tónusa). Add-form (`form-field` + `input-box` + `toolbar-btn--primary`), soronként code = `status-badge`, label inline szerkeszthető, archive/restore `toolbar-btn` ikongomb. GET/POST `/api/channels`, PATCH/DELETE `/api/channels/[id]`.
- `matrix-agentic-info` már fent — az Agentic tengely edit-panel helyettesítője.

**Bulk Delete a mátrix edit-módban (2026-08-17):**
- `delete-mc-dialog` — a kijelölés archive-vagy-delete választója (`modal` shell, `max-w-sm`, `create-mc-dialog` mintája): `__hint` (a kijelölés = audience-másolat, nem kártya), `__groups` / `__group` (kártyánként egy sor) `__label` (MC-pill slate chipben) + `__count` („4 of 32 audience copies") + `__last` (rose „LAST COPY" badge), `__warning` (rose doboz: az utolsó másolat törlése a kártya tartalmát is viszi), `__locked` (amber figyelmeztetés a mérés-zárolt sorokról, `ShieldAlert`), `__actions` (gomb-oszlop), `__action--archive` (`toolbar-btn--primary` slate), `__action--delete` (rose `bg-rose-600`, disabled ha van zárolt sor), `__action--cancel` (`toolbar-btn`), `__error` (rose hibadoboz, `create-mc-dialog__error`-ral azonos).
- `selection-actions__btn--delete` már nem disabled placeholder: rose szöveg + `hover:bg-rose-50`, megnyitja a `delete-mc-dialog`-ot.

### Asset batch upload (AssetUploadDialog.tsx)

| Mi | Class | Megjegyzés |
| --- | --- | --- |
> **2026-09-03 óta közös komponens:** a nagy feltöltő ablak a `_components/BatchUploadDialog.tsx`, az osztálynevek prefixe a hívó `block` propja — Assets: `asset-upload`, Creative Library: `creative-upload`. A queue-t a hívó birtokolja (`useUploadQueue`), így a Creative Library ugyanazt a batch-et mutatja a lebegő panelen és a nagy ablakban is.

| Modal root | `asset-upload-dialog modal` | 90vw × 90vh, max-w-6xl (header-dialog méret) |
| Header strip | `asset-upload-dialog__header modal__header` | – |
| Cím / fájlszámláló | `asset-upload-dialog__title` / `__count` | – |
| Üres dropzone | `asset-upload-dialog__dropzone` | dashed, drag-over-ra `border-slate-900` |
| Táblázat | `asset-upload-table` | – |
| Sticky fejléc | `asset-upload-table__head` | – |
| Batch-sor (oszloponkénti „set for all") | `asset-upload-table__batch` + `__apply` | – |
| Sor / kész sor | `asset-upload-table__row` / `--done` | – |
| Thumbnail / fájlnév / discard | `asset-upload-table__thumb` / `__filename` / `__discard` | – |

### Megosztott galéria fejléc + image preview (ShareGallery.tsx, 2026-08-31)

A fejléc két sávra bomlott. Amit meglévő névből vettünk: `commented-only-toggle`, `multi-pill` (Size), `toggle-group`/`toggle-btn` (View), `toolbar-btn--primary` (Download all) — mind változatlan.

| Mi | Class | Megjegyzés |
| --- | --- | --- |
| Share tényei a fejléc jobb felső sarkában | `share-gallery__meta` | komment-szám + „captured" dátum; korábban külön alsó sorban élt |
| Leírás sor (opcionális) | `share-gallery__description` | csak ha a share-nek van description-je |
| Drive ikon (globális, 2026-09-04) | `_components/GoogleDriveIcon.tsx` | a user rajzolta outline mark (`public/google-drive-lucide-outline.svg`) inline-olva, `currentColor` stroke — a share Drive-gombjai és a Creative Library Drive-vezérlői is ezt használják |
| Mobil akció-menü (2026-09-04) | `share-actions-menu` + `__trigger` / `__panel` / `__section` / `__section-label` / `__row` (`share/[id]/ShareActionsMenu.tsx`) | `sm:hidden`; a jobb oldali gombsor (Download all · Drive · nézet · image preview · téma) egyetlen „Actions" lenyílóba tömörítve, szekció-címkékkel és teljes szélességű, feliratos sorokkal. Desktopon a régi gombsor él (`sm:flex`). |
| Téma-kapcsoló (2026-09-04) | `theme-toggle` + `theme-toggle__btn` (`_components/ThemeToggle.tsx`) | a sidebar light/dark pilljének toolbar-méretű változata; közös állapot a `useThemeSwitch` hookon |
| Verzió a láblécben (2026-09-04) | `share-gallery__version` | `Shared from … · MessagingMatrix v6.x.y` |
| Drive-gomb a share első sorában (2026-09-04, 2026-11-11-től az első sorban) | `share-gallery__drive-btn` — több mappánál `share-gallery__drive` (wrapper) + `__drive-count` + `__drive-menu` / `__drive-menu-item` | a `share-gallery__links`-ben, a témaváltó UTÁN (korábban a vezérlő sávban, a Download all után), borderes gomb Google Drive ikonnal (`GoogleDriveIcon.tsx`, mert a lucide nem szállít márkajelet); egy mappánál sima link, többnél dropdown, ami MC-szám szerint mondja meg, melyik mappában mi van |
| Drive-mappa a detail-dialog fejlécében | `share-detail-dialog__drive` (+ `toolbar-btn`) | 2026-09-04: aláhúzott szövegből **borderes gomb** lett a Download mellett, ugyanazzal az outline Drive-ikonnal, mint a galéria; 6.90.0-tól a felirata csak `Drive` |
| Brief-deck gomb a share első sorában (6.90.0, 2026-11-11-től az első sorban) | `share-gallery__slides-btn` — több decknél `share-gallery__slides` (wrapper) + `__slides-count` + `__slides-menu` / `__slides-menu-item` | a Drive-gomb ikertestvére, ugyanazzal a szerkezettel; `slides` ikon (lucide `Presentation`). Feliratok párban: `Drive` / `Slides` |
| Letöltés-menü (6.125.0) | `download-menu` + `__trigger` / `__panel` / `__row` / `__label` / `__divider` / `__jpg-row` / `__quality` / `__gif-row` / `__palette` (`share/[id]/DownloadMenu.tsx`) | a share Download gombja (részletes nézet, kártya, lista-sor) és a `share-gallery__download-all`: Original + as JPG [q]% / PNG / WebP / AVIF. A panel `createPortal`-lal a `<body>`-ba megy, `fixed` koordinátákkal, mert a kártya `overflow-hidden`; ha alul nincs hely, felfelé nyílik. Görgetésre bezárul. Az Esc csak a menüt zárja be. |
| Téma a share első sorában (6.125.0) | `share-gallery__theme` | a `ThemeToggle` a „captured …” után, `sm:inline-flex`; mobilon az Actions menüben marad |
| Drive + Slides a share első sorában (2026-11-11) | `share-gallery__links` | a témaváltó után, `sm:inline-flex`; csak akkor renderelődik, ha van mappa vagy deck. Mobilon mindkettő az Actions menüben marad |
| Brief-deck a detail-dialog fejlécében (6.90.0) | `share-detail-dialog__slides` (+ `toolbar-btn`) | a megnyitott kártya saját briefje (MC szerint), a Drive-gomb mellett |
| Comments / History tabok az oldalsávban (6.90.0) | `share-detail-dialog__side-tabs` (`tab-bar` + `tab-bar__tab`), `share-detail-dialog__history` (`-section`, `-label`, `-row`, `-action`, `-by`, `-at`, `-fields`, `-loading`, `-empty`, `-error`) | a fejléc-szöveg helyére két tab került; a History a `/share/[id]/history` publikus route-ból tölt. 6.91.0: **szekciókra bontva** (kártya vs. kreatív fájl), `__history-section` vonallal, `__history-label` szürke sáv-fejléccel |
| Vezérlő sáv (2. sor) | `share-gallery__controls` | balra a szűrők, jobbra a `__control-actions` |
| Jobb oldali vezérlő-csoport | `share-gallery__control-actions` | View + Image preview + Download all |
| Szűrő-javaslatok (2026-11-30) | `share-gallery__suggestions` (listbox) + `__suggestion-group` / `__suggestion` (`--active`) / `__suggestion-count` (`share/[id]/ShareFilterInput.tsx`) | a `share-gallery__search` alatt nyílik fókuszra/kattintásra: az MC-k, audience/topic kulcsok, productok és visual keywordök a query-nyelv tokenjeként, darabszámmal (a `multi-pill__menu` / `__drive-menu` tónusa; a darabszám a Size pillé). Gépelésre a gépelt szóra szűkül; ↓/↑ + Enter vagy kattintás írja be; Enter kijelölés nélkül nem nyúl a szűrőhöz. Az opciókat a `lib/share-filter-suggestions.ts` számolja |
| Image preview kapcsoló | `share-gallery__image-toggle` (+`--active`) | a `preview-pane__image-toggle` (MC editor) formája, slate palettán |
| Kapcsoló számlálója | `share-gallery__image-toggle-count` | `multi-pill__badge` tónusa; amber, ha kevesebb elemnek van képe, mint amennyi látszik — a Creative Library hiányzó-preview nyelvét követi |
| Eltárolt preview PNG egy tile-ban | `stored-preview` | `block w-full` + `aspectRatio` a betöltés előtti helyfoglaláshoz |
| Ugyanaz, ha nincs generált kép | `stored-preview--missing` | „no preview image", megtartja a banner képarányát |

### Dashboard — napi digest (`(app)/page.tsx` + `_dashboard/CreativeStrip.tsx`, 2026-09-01)

A lap gyökere `dashboard`. Meglévő névből vettük: `toolbar-btn` (nap-léptető + scope pill inaktív állapota), `status-badge` (published / not published, action-badge), `empty-state__hint`, `media-tile` / `media-tile__image` / `media-tile__placeholder` / `thumb-checker` (a Creative Library tile nyelve).

| Mi | Class | Megjegyzés |
| --- | --- | --- |
| Lap gyökér | `dashboard` | – |
| Fejléc | `dashboard__toolbar` + `toolbar` / `toolbar__title` / `toolbar__subtitle` / `toolbar__count` | ugyanaz a sticky sáv, mint az aloldalakon (Feeds, Shares); a cím után a szűrők, jobbra a dátum |
| Görgethető törzs | `dashboard__body` | a toolbar alatt |
| Jobb hasáb (feed + shares panel) | `dashboard__column--right` | – |
| Shares lista | `share-digest` + `__row` / `__title` / `__meta` | a nézet/letöltés szám ALL-TIME, a `title` attribútum kimondja |
| Shares: komment-sor | `share-digest__row--comment` + `__badge--comment` / `__author` / `__on` | az ablakban érkezett komment, akár régi share-en |
| Shares: archivált jelölés | `share-digest__badge--archived` | – |
| Product szűrő a toolbarban | `multi-pill` (globalis) | `ALL_NONE_QUICK_SELECT` + `optionCounts` tömbbel (DCO · nonDCO · creatives), a kijelölés az URL-ben (`?p=`) |
| Nap-scope sáv | `day-scope` | `<nav>`; a szűrő maga a nap-választó, nem generikus filter-sáv |
| Előző/következő nap | `day-scope__step` (+`--disabled`) | a „következő" ma inaktív, mert jövő nincs |
| Today / Yesterday / Last 7 days | `day-scope__pill` (+`--active`) | aktív = slate-900 tömb, mint a `toggle-btn--active` |
| Az aktuális nap kiírva | `day-scope__date` | mono, `YYYY-MM-DD UTC` |
| Felső jelző-csempe sor | `dashboard__signals` | 3 csempe: delivery-trend, coverage, reporting-freshness |
| Egy jelző-csempe | `signal-tile` + `__label` / `__value` / `__hint` | `href`-fel linkké válik; tónus: ok / warn (amber) / muted |
| Delivery-trend csempe | `delivery-trend` + `__delta` / `__chart` / `__bar` (`--current`, `--missing`) / `__axis` | a `signal-tile` dobozában él; HAVI grain, nem követi a nap-scope-ot; oszlopmagasság = adat, ezért inline `style`. `--missing` = még nem importált naptári hónap: szaggatott, teljes magasságú keret, **nem** rövid oszlop (az „majdnem nulla delivery"-t jelentene) |
| Matrix-lefedettség csempe | `coverage-tile` + `__chart` / `__bar` (`--current`, `--missing`) / `__axis` | ugyanaz az oszlop-nyelv, de fix 0–100 %-os skálán; `--current` amber, ha < 50 %; `--missing` a delivery-csempével azonos szaggatott placeholder |
| Két-hasábos törzs | `dashboard__columns` | `items-start` — a rövidebb panel nem nyúlik |
| Panel keret (cím + hint + „Open →") | `panel` + `__header` / `__title` / `__hint` / `__link` | a dashboard általános doboza |
| Activity aggregátum lista | `activity-digest` + `__row` / `__action` / `__entity` / `__actors` / `__count` | entity × action, darabszámmal |
| „+N more kinds of change" | `activity-digest__more` | 15 sor után |
| Feed-export lista | `feed-digest` + `__row` / `__product` / `__meta` | – |
| Publikálva / nem publikálva | `feed-digest__badge--live` / `--pending` | `status-badge` tónusai |
| Kreatív-csík | `creative-strip` + `__scroller` / `__tile` / `__step` | egységes 250px MAGASSÁG, változó szélesség (a méret a médián van, nem az anchoron) |
| Csík: hover-felirat | `creative-strip__caption` + `__caption-mc` / `__caption-topic` | MC szám+variáns és topic, `group-hover`-re |
| Csík: DCO (mátrix) tile doboza | `creative-strip__mc` | a `MatrixIframePreview` `fit-rect` befoglalója; szélessége a size-tokenből SZÁMÍTOTT, ezért inline |
| Csík: lapozás-jelző | `creative-strip__loading` | a jobb szélen, amíg van következő lap |
| Üres állapot + kiút | `empty-state__hint` + `empty-state__link` | „Try the last 7 days" |
| Alsó összeszámláló csempék | `count-tile` + `__label` / `__value` / `__note` (két használat: „all products", illetve az MC-csempén „in N cells") | „Library · all time"; a `__note` („all products") csak azon a csempén és csak aktív product-szűrőnél, aminek nincs product-dimenziója (Text formatting) |
| Panel akció-slot | `panel__action` | a `panel__link` („Open →") helyén; egy panelnek vagy linkje van, vagy akciója |
| Kreatív-csík rendezés-váltó | `creative-sort` + `__option` (`--active`) | Time / CTR; a jobb-toolbaros inline rounded group nyelvén |

### Sankey view + egyesített Export box (6.60.0, 2026-09-05)

**Új semantic class-ok:** `sankey-view`, `sankey-view--loading`, `sankey-view--error`, `sankey-view--empty`, `sankey-view__node-wrap` (+ `--lvl-0..5`, `--plat-dv360`, `--plat-adform`, `--other`), `sankey-view__node` (+ `--dim`, `--leaf`), `sankey-view__bar`, `sankey-view__pill`, `sankey-view__label`, `sankey-view__count`, `sankey-view__handle`, `sankey-view__ribbon-group`, `sankey-view__ribbon` (+ `--lvl-0..5`, `--other`, `--dim`, `--on`), `sankey-view__ribbon-hit`, `sankey-view__tooltip` (+ `-title`, `-value`, `-status`, `-status-name`, `-status-count`) — mind `app/globals.css` `@layer components`.

**A színek nem újak:** a `--lvl-0..5` és `--plat-*` értékek ugyanazok, mint a `tree-view__node-wrap--*` csíkoké; a sankey a bar háttereként és a szalag stroke-jaként használja őket. Egy csoport ugyanazt a színt viszi a két nézet között. Az `Other` ág szándékosan semleges szürke (`#94a3b8`) — látszódjon a tömege, de ne versenyezzen figyelemért.

**Node-geometria:** az xyflow node doboza szélesebb (`14 + 6 + 190` px), mint a látható sáv, hogy a `fitView` helyet hagyjon a címkének. A doboz `pointer-events: none`, csak a `__bar` és a `__pill` fogad egeret — így a mögötte futó szalagok hoverelhetők maradnak.

- `export-panel` (6.60.0) — a jobb toolbar egyetlen export-doboza grid view-ban (`rounded-md border border-slate-200 bg-white p-3`), az `edit-mode-panel` vizuális ikertestvére. `__title` = "Export", `__switch` = `toggle-group` + `ToggleBtn` (Matrix `Table2` / Feed `Rss`), `__body` = a választott ág. A választás perzisztál: `mm6_matrix_export_mode`.
- `matrix-export-panel` és `feed-export-panel` **már nem hozzák a saját dobozukat és címüket** — azt az `export-panel` viszi. Csak a saját setupjukat renderelik; a feed ág gated (amber) változata továbbra is a saját figyelmeztető dobozát adja.
- `ToggleBtn` átköltözött `matrix/MatrixGrid.tsx`-ből `_components/ToggleBtn.tsx`-be, mert most két modul használja (View/Density kapcsolók + Export kapcsoló). A markup és a `toggle-btn` / `toggle-btn--active` osztályok változatlanok.
- ~~`feed-export-dialog__rows`~~ (6.60.0-ban bevezetve, **6.61.1-ben törölve**) — a tábla a dialóguson belül szűkítette az export saját setupját, és a dialógus nem sorböngészésre való, hanem a döntésre, hogy mi megy ki. A preview kint él, a panel `Preview feed rows` checkboxán, és csak ott.
- `feed-export-panel__preview-toggle` + `feed-preview-dialog` (`__header`, `__hint`, `__body`) (6.61.0) — „Preview feed rows" checkbox **közvetlenül az Export gomb fölött** a toolbar feed-ágában; `AppDialog`-ban nyitja a `FeedView`-t a jelenlegi szűrésre. Külön a `feed-export-dialog__rows`-tól: az a diff mellett azt mondja meg, *mit küld ez az export*; ez azt, *mi van most a feedben*.
- `sankey-view__node--expandable` + `sankey-view__chevron` (6.62.0, 6.63.0-ban egyszerusitve) — fold-fogantyu az `Other` node-on: kattintasra az **egesz oszlop** kinyilik. A chevron a `tree-view__chevron` `ChevronRight`-ja, hogy a ket nezet ugyanugy mondja azt, hogy van meg. Expand-allapot: `mm6_sankey_expanded_v2` (oszlop-indexek, a `mm6_tree_expanded_v2` mintajara).
- `sankey-metric-panel` (6.64.0) — a jobb toolbar `Weight by` doboza sankey nezetben, az `edit-mode-panel` / `export-panel` vizualis ikertestvere. `__title`, `__switch` = `toggle-group` + `ToggleBtn` (MC / Impr. / Cost), `__period` = `form-field` select a riport-idoszakra, `__hint` = magyarazo sor MC modban, `__coverage` (+ `--low`, amber `AlertTriangle`-lel 70% alatt) = mennyi kotheto uzenethez. Perzisztencia: `mm6_sankey_metric`, `mm6_sankey_period`.
- `feed-export-panel__preview-toggle` (6.61.0, 6.64.0-ben atalakitva) — mar nem checkbox, hanem **pipas gomb** a `preview-pane__skip-anim` mintajara (keretes gomb + kis negyzet, aktivan kitoltve). A feed tabla nem dialogusban nyilik, hanem **atveszi a matrix vasznat** — dialoguson belul egy sor nem tudna megnyitni az MC-t egy masodik dialogus nelkul. Nezetvaltasra torlodik.
- `sankey-view__node-wrap--status` (6.65.0) — MC-level bar szinezese statusz szerint; az erteket a `SankeyView` adja at `--sankey-status-bar` custom propertyben (egyszinu, vagy kevert kartyanal aranyos `linear-gradient` kemeny stopokkal). A `--plat-*` / `--lvl-*` csik csak a nem-level oszlopokon marad.
- ⚠️ **`status-dot--*` / `status-badge--*` UNLAYERED** (6.65.0) — nem kerulhetnek vissza `@layer components`-be. Az osztalynevek futasidoben allnak ossze (`status-dot--${statusSlug(s)}`), a Tailwind scanner nem latja oket jeloltkent, es kipurgalja a szabalyt. Ez elesben megtortent: csak az `ACTIVE` maradt eletben, mert a `ClientsTab.tsx` veletlenul kiirja szo szerint.

### MessageEditor › Styles tab — selector chips (2026-09-10, M7)
- `styles-tab__selectors` — a Custom CSS textarea alatti chip-blokk (a `Field` `<label>`-en KÍVÜL, hogy a chip-klikk ne aktiválja a labelt).
- `styles-tab__selector-row` — egy sor (`Sizes` / `Classes` / `Elements`), `flex flex-wrap gap-1`. A Classes sor a lényegi: a mentett override-ok osztályokra hivatkoznak (`.headline_text_1`), az id-k a konténereken ülnek.
- `styles-tab__selector-label` — sor-címke, a projekt szokásos `text-[10px] uppercase tracking-wider text-slate-400` szekció-label tokenje.
- `styles-tab__selector-chip` — kattintható token-chip a globális `tag-chip`-re ülve (`font-mono text-[10px]`, slate keret + hover). Beszúrás a kurzorpozícióba, szóköz-normalizálással.

| **SchemaTab** (Settings › Schema, 6.93.0) | `schema-tab` + `__totals`, `__total`, `__drift`, `__search`, `__tables`; táblánként `schema-table` (`__head`, `__name`, `__scope`, `__orphan`, `__meta`, `__body`, `__columns`, `__missing`, `__refs`), oszloponként `schema-column` (`__pk`, `__drift`) | csak olvasható; az `about-tab` hangja (read-only info), de listás, mert 23 tábla × 323 oszlop |
| **StructureTab feed-panel** (6.93.0) | `structure-tab__section--feed` | a négy halott CSV-mező helyére; a `feedStructure` önálló szekció, mert **él** (FeedView + referencia-feed validálás) |

| **DraftTile brief-fallback** (6.107.0) | `drafts-tile__brief` + `__brief-frame` (a médiadobozban), `drafts-tile__brief-label` (szürke „brief" az MC-szám mellett) | akkor látszik, ha se agentic cover, se renderelhető DCO tartalom nincs, de van `briefSlidesFileId`. A frame 16:9 a doboz **magasságára**, balra igazítva → jobbra levágódik, nem letterbox |
| **DraftTileMenu gomb** (6.107.0) | `drafts-tile__menu-btn` | borderes chipből **close-gomb**: `more-vertical` ikon, `bg-white/70` + `backdrop-blur-sm`, ring és shadow nélkül |
| **ActivitySparkline** (dashboard, 6.108.0) | `activity-sparkline` + `__svg`, `__base`, `__area`, `__line`, `__peak`, `__hit`, `__axis`, `__peak-label` | szerver-renderelt inline SVG az Activity panel tetején; egy széria → nincs legend, a panelcím nevezi meg. Minden szín `currentColor`-ból (a dark-shim a `stroke-*`-ot nem fedi) |
| **PreviewPane verzió-választó** (6.109.0) | `preview-pane__version` (a `rightExtras` slotban) | csak akkor renderel, ha az adott mérethez több leszállított verzió van; `n1` / `n2 · latest`, alapértelmezés a legmagasabb. A létrát a `versionLadder` adja, ugyanaz, amivel a drafts-kártya borítója választ |

| **ApiTab** (Settings › API, 6.110.0) | `api-tab` + `__section`, `__section-title`, `__section-body`, `__def`, `__group`, `__group-title`, `__routes`, `__recipe`, `__secret`; útvonalanként `api-route` (`__header`, `__methods`, `__path`, `__description`) | a `mcp-tab__*` család ikertestvére, mert ugyanaz a dolga: generált inventár + kézi próza. Az auth-jelvény a globális `status-badge`-re ül, nem új családot nyit. A `__recipe` a HMAC-egysoros `<pre>`-je, a `__secret` a felfedés/rotálás doboza (`modal` + `token-reveal__box` újrahasználva a McpTab-ból) |
| **ShareAddDialog** (Creative Library, 6.118.0) | `share-add-dialog` + `__toolbar`, `__count`, `__list`, `__row` (`--picked`), `__thumbs`, `__thumb` (`--empty`), `__meta`, `__error`, `__success`, `__url-row`, `__url`; gomb: `selection-actions__btn--add-to-shared` | a `share-create-dialog` ikertestvére (ugyanaz a `modal` váz és siker-nézet), plusz share-lista 4 thumbnaillel; a kereső a globális `input-box--with-icon` |
| **Selection** (közös, `_components/Selection.tsx`, 6.124.0) | `selectable-item` (`--selected`) + `__ring`, `selector-checkbox`; a sávban `selection-actions` (`--collapsed`, `__count`, `__btn--add-to-shared`) és az új `selection-actions__btn--select` (a „Select” gomb select módon kívül) | a Creative Library helyi komponenseiből kiemelve, `useSelection()` hookkal; az Assets oldal is ezt használja. Select mód a Select gombbal vagy hosszú nyomással indul, és Cancel / Esc / kész share zárja (nem az utolsó elem kipipálása) |
| **DraftTile leszállított méretek** (6.124.3) | `drafts-tile__delivered` | ha nincs 300x250-es borító, de más méret le van szállítva: „In the preview: 1080×1920 video · 160×600 image” (méret szerint csökkenő). Csak a placeholderben; ha van brief-slide, a brief látszik, a sor nem (felhasználó, 2026-10-19) |
| **Share Refresh előnézet** (Shares, 6.132.0) | `share-refresh-preview` + `__none`, `__list`, `__share`, `__share-title`, `__count`, `__pair`, `__item`, `__thumb` (+ globális `thumb-checker`), `__image`, `__arrow`, `__name` | a Refresh megerősítő ablakának (`alert-dialog__message`) törzse: share-enként régi → új thumbnail-pár a fájlnévvel. A párokat a szerver `GET /api/share-galleries/[id]/refresh` adja, ugyanabból a tervből, amit a Refresh lefuttat |
| **Shares előnézet-oszlop** (Shares, 2026-11-24) | `shares-table__cell--preview` (fejléc és sor); benne `share-preview-strip` + `__nav` (‹ ›, a globális `nav-stepper__btn` rétegre ülve, ≤3 MC-nél `invisible`, hogy a sorok egy vonalban maradjanak), `__thumb` (+ globális `thumb-checker`; kép nélkül `__thumb--empty`), `__image`, `__label` (az MC-címke, ha nincs kép) | share-enként MC/variánsonként egy kép (1080x1080 → 300x250 → legnégyzetesebb), hármasával lapozva. A doboz mérete osztály (`size-8/16/32/64`), nem inline style; a sormagasság a választott magasság + 8 px |
| **Shares View doboz** (Shares, 2026-11-24) | `shares-view-controls` + `__label` („View”), a kapcsoló a globális `toggle-group` + `ToggleBtn` (32 / 64 / 128 / 256); összecsukva `cycle-icon-btn`, benne `shares-view-controls__cycle-label` | a `matrix-view-controls` ikertestvére a jobb toolbarban. Perzisztencia: `mm6_shares_preview_height` (alap 64). A Shares fejléc szűrősávja új nevet nem hoz: `input-box--with-icon`, `multi-pill` (Product), `toolbar-btn` (Clear), mint a Creative Libraryben |

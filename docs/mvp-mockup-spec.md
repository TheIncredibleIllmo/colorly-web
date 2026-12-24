# MVP Mockup / Wireframe Spec

This doc is the handoff between the app and the Figma file: every MVP screen, its purpose, its states, and the exact components it's built from, cross-referenced to the real folder/component names in [folder-structure.md](folder-structure.md). The Figma file is edited from Claude Code through the Figma MCP server (see [claude-code-setup.md](https://github.com/TheIncredibleIllmo/colorly-api/blob/main/docs/claude-code/claude-code-setup.md)), and this doc is kept in step with what is built. Low-fidelity ASCII layout, not pixel-precise: the goal is unambiguous structure and content, not visual polish.

Scope: **Phase 1 (Weeks 1-4) + the auth/account shell** from [colorly_mvp.md](https://github.com/TheIncredibleIllmo/colorly-api/blob/main/docs/general/colorly_mvp.md) — paint browse, camera color-match, your own recipes, Existences (your paint stock, filled by scanning pots — screens 11 and 12), favorite paints, auth. Phase 2 stretch items (brand conversion) are included but marked **(Phase 2)** so a designer knows what's core vs. stretch. **There are no community or social screens** (pendings #49): no comments, no notifications, no public recipe browse, no sharing. Recipes are private to their owner, and Favorites holds paints.

Visual direction: **clean and minimalistic, strictly within shadcn/ui's components and Colorly's design tokens** — see [Enforcement rules](#enforcement-rules) below before mocking anything. This isn't a loose stylistic preference; it's a constraint. A mockup that introduces its own colors, spacing, icons, or component shapes outside that system produces something the frontend can't actually build faithfully — restraint here is what keeps the eventual Figma-to-code handoff (via Dev Mode MCP or manual translation) accurate instead of aspirational.

> **Library history**: this doc first specified shadcn/ui + Tailwind CSS, then PrimeReact v9 + PrimeFlex + PrimeIcons, and since 2026-12-18 **shadcn/ui on Base UI + Tailwind CSS v4 + Lucide** again — see [ui-styling-strategy.md](ui-styling-strategy.md) for why. Every screen and rule below reflects the current stack, and the Figma file was restyled to match (see [Figma handoff structure](#figma-handoff-structure-recommended)).

## How to use this doc

1. **Design system first** (below), so every screen mockup pulls from the same component set instead of one-off invented UI.
2. **One Figma frame per screen**, named after its route (e.g. `recipes/[id]`) — makes the mapping back to `app/[locale]/...` unambiguous when it's time to build.
3. **Mobile frame first, desktop second**, per screen — this app's signature feature (camera color-match) is phone-first, and [mobile-pwa-strategy.md](mobile-pwa-strategy.md) already commits to a responsive PWA, not a desktop-primary design.
4. **Light frame first, dark second**, per screen — see [Theming](#theming-lightdark-mode) below; both are shipped, neither is optional, and dark mode is a mode swap of the same tokens, not a separate design pass.
5. Every component named in a wireframe below (`PaintRow`, `RecipeIngredientList`, `Skeleton`, ...) is a real name from [folder-structure.md](folder-structure.md) or a shadcn/ui component from [ui-styling-strategy.md](ui-styling-strategy.md) — reuse the name in Figma layer/component naming so Dev Mode annotations line up with actual code later.

---

## Design system

The app's look is shadcn/ui's `base-nova` style with Colorly's design tokens, exactly as configured in [ui-styling-strategy.md](ui-styling-strategy.md). **Nothing below is a suggestion to riff on.** A mockup that introduces a custom color, a custom spacing value, a non-Lucide icon, or a component shape shadcn/ui doesn't have is not a valid MVP mockup, however good it looks in isolation — the frontend would have to build it from scratch or quietly ignore it. If a screen genuinely needs something outside this list, that's a design-system gap to flag and resolve in [ui-styling-strategy.md](ui-styling-strategy.md) first, not a one-off to draw and hope gets built as-is.

### Enforcement rules

- **Lists and rows**: a paint's details sit on the left and its actions on the right. Text that can be long (names, brands, categories, codes) is cut with an ellipsis at a set number of lines (two for titles and subtitles) or the container grows in height; it never overflows or pushes the actions out.
- **Components**: shadcn/ui components only, used with their default anatomy (don't redraw a `Dialog` with a custom close-button position, don't invent a `Card` with different padding than the component has). The [component inventory](#component-inventory-shadcnui-components-this-mvp-needs) below is the full list — nothing outside it.
- **Styling surface**: Tailwind utilities and the design tokens only — no hand-picked hex colors, no arbitrary one-off CSS. **One narrow, explicit exception**: paint swatches render a specific paint's actual `HexCode` — that's real per-record data, not a design choice, so an inline `style={{ backgroundColor: hex }}` on the swatch element specifically is correct and expected, not a violation of this rule.
- **Color**: the **Design Tokens** (Light and Dark, see [ui-styling-strategy.md](ui-styling-strategy.md#theme-the-design-tokens)): neutral surfaces with **indigo** (`primary`) as the **one** accent for primary actions (search, capture, save, favorite-filled). No second accent, no gradient, no decorative color. Status color comes only from a component variant (`Button variant="destructive"`, `Badge variant="info" | "success" | "warning" | "destructive"`), never a hand-picked shade.
- **Typography**: **Geist**, one family. Hierarchy comes from Tailwind's size/weight utilities (`text-sm`/`text-base`/`text-lg`/`text-2xl`, `font-medium`/`font-semibold`) and `text-muted-foreground`, not from a second typeface.
- **Corner radius & elevation**: the theme's radius (`--radius`, 10px): `rounded-lg` on buttons and inputs, `rounded-xl` on cards and dialogs, pills on badges. Cards and dialogs have a hairline ring, not a shadow; only menus and popovers get `shadow-md`. No custom radius or shadow on one screen.
- **Spacing**: Tailwind's 4px scale (`p-2` = 8px, `gap-3` = 12px, `p-4` = 16px) — snap every gap, padding and margin in Figma to a step of 4. Vertical stacking is `flex flex-col gap-{n}` on the container.
- **Icons**: **Lucide** exclusively (`lucide-react`, e.g. `<SearchIcon />`) — see the [icon mapping](#icon-mapping) below for exactly which icon stands in for which wireframe placeholder. No emoji, no other icon library, anywhere in the actual UI (the emoji used in the ASCII wireframes throughout this doc are placeholders for *this document's* readability only — never render an emoji as UI chrome).
- **Motion**: the components' own enter/exit animations (`Dialog`, `Sheet`, `DropdownMenu`, `Select`, through `tw-animate-css`), plus Motion — already a dependency via NextStep, see [onboarding-strategy.md](onboarding-strategy.md) — for the tour specifically. Don't add a second animation library for a hover effect or a page transition.
- **One primary action per screen**: exactly one `Button` per screen uses the `default` variant (Explore's search, Match's capture button, Create Recipe's save button); every other action uses `outline`, `secondary` or `ghost`, so nothing competes with it for attention. This is the main mechanism for the "clean, minimalistic" goal — restraint on emphasis, not fewer features.

### Breakpoints

Tailwind defaults: `sm` 640px, `md` 768px, `lg` 1024px, `xl` 1280px. Mobile-first: design the phone frame (375–390px wide) as the source of truth per screen, then adapt up — never the reverse.

### Icon mapping

The ASCII wireframes in this doc use emoji as compact placeholders (for this document's own readability in plain text). Each one maps to exactly one **Lucide** icon — use the mapped icon, not a similar-looking alternative, so every mockup and the eventual build render the same glyph. In Figma the icons are components named `lucide/<name>`.

| Wireframe placeholder | Meaning | Lucide icon |
|---|---|---|
| 🧭 | Explore nav | `compass` |
| 🔍 | Search | `search` |
| 📷 | Camera / Match nav | `camera` |
| 📋 | Recipes nav | `book-open` |
| 👤 | Account / avatar fallback | `user` |
| ♥ | Favorite paint (toggle on a paint row or paint detail, and the Favorites nav tab) | `heart` (outline default, filled with `fill-current` when active) |
| 🔄 | Convert brand | `refresh-cw` |
| 🚫 | Discontinue / suspend | `ban` |
| 🗑 | Delete / remove from Existences | `trash-2` |
| 📦 | Existences nav (owned paints) | `package` |
| ▥ | Scan a barcode / open the scanner | `barcode` |
| ✕ | Remove row / close | `x` |
| 🛡 | Admin (top bar link, phone header button, avatar menu) | `shield` |
| ⚪ | Camera capture shutter | not an icon — a plain circular `Button` (see screen 2) |
| 🌙 / ☀️ | Theme toggle | `moon` / `sun` (swap based on active theme — see [Theming](#theming-lightdark-mode)) |

Icon sizing: Lucide icons are SVGs sized with `size-*`: `size-4` (16px) inline with text and inside buttons (the `Button` sizes them for you), `size-5` (20px) for the bottom tab bar, larger only for an empty-state illustration. They take the text color (`currentColor`), so color them through the parent's `text-*`.

### Theming: light/dark mode

The app ships a **user-facing, explicit** Light/Dark toggle — not just an app that silently respects `prefers-color-scheme` and calls it done. Full implementation detail (the `.dark` class, persistence decision) lives in [ui-styling-strategy.md](ui-styling-strategy.md#theming-lightdark-mode-mvp-requirement); what matters for mockups:

- **Every screen needs both a light and a dark mockup frame** — not just the app shell. Both bind to the same **Design Tokens** variables; the dark frame only switches the collection's mode to **Dark**. Same anatomy, spacing and layout, never a separately hand-tuned dark design.
- **Toggle placement**: nav bar, next to the locale switcher, on every screen — see [App shell & navigation](#app-shell--navigation) below.
- **No screen-specific dark-mode exceptions** — if a color needs adjusting for legibility in dark mode (e.g. a paint swatch border), that's a fix to make in how the swatch reads the active theme, not a one-off override on that screen.

### Component inventory (shadcn/ui components this MVP needs)

The full list — nothing outside it, per the enforcement rules above. Each is added to `src/components/ui/` with `npx shadcn@latest add <name>` when a screen first needs it:

`Button`, `Input`, `Textarea`, `Select` (single choice; a `null` item is the "All …" option), `Card`, `Dialog`, `Sheet` (mobile slide-over panel, e.g. the phone filters and paint detail), `DropdownMenu` (the avatar/account menu), `Avatar`, `Badge` (status/label chips — "Discontinued", a finish, confidence score, "Calibrated", "Exact", import status; Colorly's `info`, `success` and `warning` variants), `ToggleGroup` (segmented switches: Match's mode, EN | ES, availability), `Tabs` (Admin dashboard), `Alert` (inline notices), `Skeleton` (see [folder-structure.md](folder-structure.md#loading-states)), `Sonner` (toasts, see [error-handling-strategy.md](error-handling-strategy.md)), `Table` (Admin lists, with TanStack Table for sorting and pagination), `Pagination` (e.g. the My Recipes list), `AlertDialog` (confirm a destructive action), `Checkbox`, `Switch`, `Progress` (import progress), `Slider` (recipe ingredient ratio input), `Field` (label + control + error for React Hook Form, with `aria-invalid` and `FieldError` for validation state; see [forms-strategy.md](forms-strategy.md)). Plus small **custom compositions**, not components themselves: the theme toggle (a ghost icon `Button` that flips the `.dark` class, sun/moon icon swap — see [ui-styling-strategy.md](ui-styling-strategy.md#theming-lightdark-mode-mvp-requirement)), and the file pickers for the catalog CSV, brand logos and the profile photo (a hidden `<input type="file">` behind a `Button` with an upload icon; `components/file-picker.tsx` is the shared one, and the import adds `Progress`).

### App shell & navigation

Two nav patterns, chosen by breakpoint, not one responsive component pretending to be both. This shell is identical on every screen except Match (full-bleed camera, see screen 2's note) — screen wireframes below show page *content* only and don't redraw this header each time:

```
Mobile shell (< 768px)                    Desktop shell (≥ 1024px)
┌─────────────────────────┐              ┌─────────────────────────────────────────────┐
│ [Logo]         [🌙][👤] │              │ [Logo]   🧭Explore 📷Match 📋Recipes 📦Existences ♥Favorites  [🌙][EN|ES][👤]│
├─────────────────────────┤              ├─────────────────────────────────────────────┤
│                           │              │                                                 │
│      (page content)       │              │                (page content)                  │
│                           │              │                                                 │
├─────────────────────────┤              └─────────────────────────────────────────────┘
│ [🧭][📷][📋][📦][♥]     │  ← bottom tab bar (5)
└─────────────────────────┘
```

- **Mobile (< 768px)**: bottom tab bar, 5 destinations (the practical maximum for a bottom bar) — mirrors the onboarding tour's own 5 target elements in [onboarding-strategy.md](onboarding-strategy.md#tour-content), so the tour and the persistent nav teach the same mental model: **Explore** (`#explore-nav`, `compass`, the brands, categories and paints of the catalog, with the search box `#paint-search` inside it), **Match** (`#camera-match-nav`, camera icon, visually emphasized — it's the flagship feature), **Recipes** (your own recipes; `#create-recipe-button` lives on this tab), **Existences** (`#existences-nav`, `package`, the paints you own, filled by scanning — screen 11, pendings #50), **Favorites** (`#favorites-nav`, `heart`, your favorite paints). The Favorites tab replaced Community when the community features were removed (pendings #49). Match, Recipes, Existences and Favorites need a signed-in user; tapping any of them while signed out goes to sign-in. Theme toggle and avatar/account sit in the top header, not the bottom tab bar. **The header on a phone always has the app name at the left and its icons (Admin shield, theme, language, avatar) together at the right edge**; the avatar shows the person's photo (small size), and the first letter of the name until there is one.
- **Desktop (≥ 1024px)**: top horizontal nav bar — logo left, the same 5 links centered/left, then **Admin** (`shield`) as a sixth link for the Admin role only (active on every Admin page), and theme toggle + locale switcher + avatar `DropdownMenu` right-aligned.
- **Admin entry on a phone**: the bottom bar stays at 5 tabs, so an Admin gets a `shield` icon `Button` in the header (left of the theme toggle, Admin role only) that opens `/admin`, plus the **Admin** item in the avatar menu.
- **Avatar menu (`DropdownMenu`)** (the avatar in the header, on a phone and on a desktop): **Admin** (`shield`, only when the signed-in user's token carries the `Admin` role), Account settings, My Recipes, Replay tour, then a divider and Sign out. The visible entry points to the Admin dashboard (screen 8) are the top-bar **Admin** link on a desktop and the header shield on a phone; the avatar menu item is the third way in. None of them is ever rendered for a Painter.
- **Locale switcher**: two-option toggle (EN | ES) in the nav, always visible, not buried in a settings page — matches [localization-strategy.md](i18n/localization-strategy.md)'s decision that locale is a first-class, URL-visible concern (`/en/...`, `/es/...`).
- **Theme toggle**: single ghost icon `Button` (`moon`/`sun`, swapping per active theme), always visible next to the locale switcher — same "first-class, not buried" treatment, since both are global display preferences a user reaches for often, not settings-page trivia.

---

## Screens

### 1. Explore — `/[locale]/explore` (public)

**Purpose**: the landing page and the way into the catalog. Three levels, one tap each: **brands**, then a brand's **categories** (its ranges, such as Vallejo's Model Color, Game Color, Xpress Color and Inks), then the **paints** of that category as a list like the Existences list. `/[locale]` redirects here. Flow, filters and caching: [explore.md](https://github.com/TheIncredibleIllmo/colorly-api/blob/main/docs/workflows/explore.md).

```
Level 1: brands  /explore                 Level 2: categories  /explore/vallejo
┌─────────────────────────┐              ┌─────────────────────────┐
│ #browse-all-paints       │              │ ← Explore  Vallejo        │
│ ┌───────────────────┐   │              │ 230 paints · 4 categories │
│ │⊞ Browse all paints  │   │              ├─────────────────────────┤
│ └───────────────────┘   │              │ ┌───────────────────┐   │
├─────────────────────────┤              │ │ All Vallejo paints   │   │  tile → level 3, whole brand
│ ┌─────────┐ ┌─────────┐ │              │ │ 230                  │   │
│ │ Vallejo   │ │ Citadel   │ │  BrandTile:  │ └───────────────────┘   │
│ │ 230 paints│ │ 180 paints│ │  logo or name,│ ┌───────────────────┐   │
│ │ 4 ranges  │ │ 6 ranges  │ │  counts       │ │ Model Color    120  │   │  CategoryTile: name, count,
│ └─────────┘ └─────────┘ │              │ │ ●●●●●               │   │  five preview swatches
│ ┌─────────┐ ┌─────────┐ │              │ └───────────────────┘   │
│ │ AK        │ │ Monument  │ │              │ ┌───────────────────┐   │
│ │ 0 paints  │ │ ...       │ │              │ │ Game Color      90  │   │
│ └─────────┘ └─────────┘ │              │ │ ●●●●●               │   │
└─────────────────────────┘              │ └───────────────────┘   │
                                          └─────────────────────────┘

Level 3: paints  /explore/paints?brandId=1&category=Model%20Color
┌─────────────────────────┐   ┌─────────────────────────────────────────────────────┐
│ ← Vallejo · Model Color   │   │ ← Vallejo · Model Color                  [Sort: Code ▾]│
│ 120 paints                │   │ 🔍 Search name or code…   [Color ▾][Finish ▾][Mine ▾]  │
│ 🔍 Search name or code…   │   │ ● White · Black · Red · … colour chips (family)        │
│ [Filters (2)]  [Sort ▾]   │   │ 120 paints                                             │
│ ● ● ● ● ● ● ● ●  families │   ├─────────────────────────────────────────────────────┤
├─────────────────────────┤   │ ●  White            70.951 · Matt        [♡][📦]       │
│ ●  White          [♥][📦] │   │ ●  Black            70.950 · Matt        [♥][📦]       │
│    Vallejo · 70.951       │   │ ●  Red              70.947 · Matt        [♡][✓]        │
├─────────────────────────┤   │            (PaintRow list, load more)                  │
│ ●  Black          [♡][✓]  │   └─────────────────────────────────────────────────────┘
│    Vallejo · 70.950       │
│        [Load more]        │
└─────────────────────────┘
```

- **Components**:
  - Level 1: a "Browse all paints" link (`browse-all-paints`) to level 3 with no brand (where the name and code search is one of the filters), a search box that filters the brand tiles by name as you type (ignoring case and accents, and forgiving a typo: one wrong letter from 3 letters, two from 6, `src/lib/fuzzy.ts`; "No brand matches that name." when none), `BrandTile` (`Card`: a full-width `7rem` logo box on white across the top with `object-contain` and a little padding — capped at `256px` wide so stored 512 px logos are never upscaled — or a `7rem` `bg-muted` box with up to three uppercase initials in the heading font when the brand has no logo; underneath, the brand name up to two lines in `font-heading` and one muted line with both counts, "N paints · N categories"; a brand with 0 paints is shown dimmed and not tappable), `Skeleton` tiles matching the tile height while loading.
  - Level 2: `Breadcrumb` (Explore › brand), the brand header with the brand's logo (`4rem` tall, up to `8rem` wide, on a white box) beside its title and counts when the brand has one, an "All {brand} paints" tile first (this is also where a brand's paints with no category are reached), then a `CategoryTile` per category: name, count and a `3rem` tall `SwatchStrip` (`rounded-lg`, equal-width color segments with no gaps) of up to five preview colors from `SampleHexCodes`. A brand with no categories shows only the "All" tile. A brand with eight or more categories also gets a search box above the tiles that filters them as you type (ignoring case and accents); the "All" tile stays.
  - Level 3: the **same row as the Existences list** (`PaintRow`: a `5rem`-wide full-height `rounded-xl` color block on the left — `min-h-20`, `self-stretch`, with `py-2` between rows so adjacent blocks do not touch, a thin border for light/dark contrast, and a hatch for clear paints — plus name, "brand · category · brand code", `Badge`s for finish (`info`) and Discontinued (`warning`)), with two icon toggles on the right: favorite (`heart`) and Existences (`package`, filled with a check when owned), both hidden for signed-out visitors. Above the list: `Input` search, the **filter bar** below, a result count and a sort `Dropdown`. Rows are a list, not the card grid the screen used to have, so a screen of paints can be compared by color, name and code at a glance.
  - The heart and the box each have a `Tooltip` saying what pressing it does, on hover and on keyboard focus.
- **Filters on level 3** (the same bar is used by Favorites and Existences, see screens 6 and 11; each is a query parameter of the list endpoint, kept in the page URL so a filtered view can be shared and the back button restores it):

| Filter | Control | Parameter | Why it is on the list |
|---|---|---|---|
| Search | `Input`, debounced 300 ms | `q` | Find a paint by part of its name or by the code on the pot ("70.951" and "70951" both work). |
| Color | Row of 12 round chips (Red, Orange, Yellow, Green, Blue, Purple, Pink, Brown, White, Grey, Black, and **No color** with a slashed circle: paints that have no color, such as varnishes and mediums), multi-select off, tap again to clear | `colorFamily` | Painters think "I need a dark green", not a code. Most useful with a brand or category chosen. |
| Mine | `ToggleGroup`: All, In my Existences, Not in my Existences (signed in only; shown as a sign-in hint otherwise) | `owned` | "What do I already have?" and "what is left to buy?". |
| Favorites | `ToggleButton` "♥ Favorites" (signed in only) | `favorite` | A shortlist across brands. |
| Finish | `Select` of finishes | `finish` | Matt, gloss and metallic are different jobs. |
| Availability | `ToggleGroup`: Any, Available, Discontinued | `discontinued` | Hide retired paints when shopping, or look for them when matching an old model. |
| Brand and category | `Select`s, only on `/explore/paints` without a brand (global search); on a brand's page the breadcrumb is the filter | `brandId`, `category` | The two levels above; brand options from `GET /api/explore/brands`, category options from `GET /api/explore/brands/{id}`. |
| Sort | `Select`: the default order, Name, Code, Color (rainbow order) | `sort` | The default order is named for the screen: "Catalog order" in Explore, "Recently saved" in Favorites, "Recently added" in Existences, and "Best match" while searching. Color order puts the greens together. |

  On a phone the filters collapse into one `Filters (n)` `Button` that opens a `Sheet`, with the count of active filters on the button and a "Clear all" action. The search box and the color chips stay visible.
- **Data**: `GET /api/explore/brands` (level 1), `GET /api/explore/brands/{id}` (level 2), `GET /api/paints` with the filters above (level 3). Paginated with `skip`/`take` 20, "load more" (infinite query), not numbered pages. All three are public and sent with `ETag` and `Cache-Control` ([caching-strategy.md](https://github.com/TheIncredibleIllmo/colorly-api/blob/main/docs/architecture/caching-strategy.md)), so the browser is the cache that matters: TanStack Query `staleTime` 60 s (the API's `max-age`), `placeholderData: keepPreviousData` on level 3 so changing a filter keeps the old rows until the new ones arrive instead of flashing a skeleton, and level 2 for a brand is prefetched when its tile is hovered or in view.
- **States**: loading (`Skeleton` tiles or rows), empty brand ("Nothing here yet" tile), empty list ("No paints found" + the active filters as removable `Badge`s + "Clear all"), error (toast via [error-handling-strategy.md](error-handling-strategy.md); the last good rows stay on screen), signed out (the favorite and Existences toggles and the "Mine" and "Favorites" filters are not shown; nothing asks the visitor to sign in until they open a personal screen).
- **Favorite and Existences toggles**: the heart adds/removes the paint via `PUT`/`DELETE /api/v1/users/me/favorite-paints/{paintId}`, the box via `PUT`/`DELETE /api/v1/users/me/inventory/{paintId}`; both optimistic (the icon flips at once, flips back with an error toast on failure). Which ones are filled comes from the rows themselves: a signed-in caller's `GET /api/paints` response carries `isFavorite` and `inExistences` for each paint, so no separate "load all my favorites" request is needed. After a toggle the cached page is updated in place (`setQueryData`), not refetched.
- **Interaction**: tapping a `PaintRow` opens a `Sheet` (mobile) / `Dialog` (desktop) with full paint detail (brand code, its bottles with size, printed code and barcode, RGB/hex swatch large, release year, discontinued status) — no separate route, since [folder-structure.md](folder-structure.md) doesn't list a `paints/[id]` page. Fetches `GET /api/paints/{id}` on open (not just reusing the list's already-loaded paint — the list response doesn't carry `topEquivalencies`, only the detail endpoint does, see below).

```
Paint detail Sheet/Dialog — appended section, below the full-width 7rem rounded-xl color band and the hex/release-year/finish/discontinued line
The same heart, Existences box and shopping-cart button sit under the color band on the right (signed-in only for heart/box); they start from the marks the list that opened the dialog has, and stay pressable if that list drops the paint (un-hearting in Favorites removes the row).
┌───────────────────────────┐
│ Similar in other brands      │
│ ┌───────────────────────┐ │
│ │●swatch Death Guard Green │ │  top 3 by confidence, ranked —
│ │  Vallejo · 92% match      │ │  see schema.md's
│ ├───────────────────────┤ │  vw_TopPaintEquivalencies
│ │●swatch Warlord Purple     │ │
│ │  AK · 88%                   │ │
│ ├───────────────────────┤ │
│ │●swatch Balor Brown         │ │
│ │  Green Stuff World · 81%  │ │
│ └───────────────────────┘ │
└───────────────────────────┘
```

- **Equivalencies section components**: reuses `Swatch` (`3rem` rounded square from the equivalent paint's own `HexCode`, not the source paint's color; harmony rows also use `3rem` squares and harmony target colors use `2rem` squares) + name + brand + a confidence-score label, capped at 5 rows (`GET /paints/{id}` returns the 5 closest in other brands), behind the "Show the 5 closest in other brands" button (see "Similar in other brands" below).
- **Equivalencies states**: closed by default. Open, the closest paints from other brands are listed best first. If the first is a `PoorMatch`, a "No close match" note comes above the list. With no paint in any other brand the list says so; a paint with no color has no section.
- **Add to Existences**: the paint detail also has a `outline` `Button` (`package`, "Add to Existences" / "In your Existences ✓" when already owned) for signed-in users — the no-camera way to add a paint you found by searching (`PUT /api/v1/users/me/inventory/{paintId}`).
- Tapping an equivalency row to open that paint's own detail is **not built**; the rows are not pressable yet.

### 2. Camera Color Match — `/[locale]/match` (authenticated)

**Purpose**: the flagship feature — point the camera at a paint pot/swatch, get ranked matches. Lives in `(authenticated)` so signed-out visitors are sent to sign-in. Full flow: [camera-color-match.md](https://github.com/TheIncredibleIllmo/colorly-api/blob/main/docs/workflows/camera-color-match.md).

**Mobile-only capture — not just "mobile-first."** A laptop's built-in webcam is front-facing, fixed in position, and built for arm's-length video calls, not for holding a small paint pot up close and steady — the entire interaction this feature depends on (see the ROI-alignment note below) assumes a handheld rear camera. So this isn't a responsive-breakpoint concern the way every other screen is: **the live capture UI only renders on a phone-class device**; desktop gets a hand-off screen instead of a redesigned/centered copy of the same capture UI. See [camera-color-match.md](https://github.com/TheIncredibleIllmo/colorly-api/blob/main/docs/workflows/camera-color-match.md) for the device-detection approach and [mobile-pwa-strategy.md](mobile-pwa-strategy.md) for why this feature was the reason PWA installability got promoted into MVP scope in the first place.

```
Mobile (< 640px) — the only device that gets live capture
┌─────────────────────────┐
│ ← Back        Match      │
├─────────────────────────┤
│ [Scan pot|Read brand code|Measure color] ← ToggleGroup: mode (see below)
│ [◐ Calibrate] or          │   ← Measure mode only; becomes a
│ [Calibrated ✓][Recalibrate]│     "Calibrated" Badge once done
│   ┌─────────────────┐   │   live camera feed, full-bleed
│   │                   │   │
│   │    ┌─────────┐    │   │   ← fixed ROI guide overlay (dashed box,
│   │    │  guide  │    │   │      ~20% of frame — see camera-color-extraction.md;
│   │    │  box    │    │   │      align paint surface inside this box)
│   │    └─────────┘    │   │
│   │                   │   │
│   └─────────────────┘   │
│                           │
│      ┌─────────────┐    │
│      │  ⚪ Capture  │    │   large, thumb-reachable capture button
│      └─────────────┘    │
├─────────────────────────┤
│ Results (after capture)  │
│ ┌─────────────────────┐ │
│ │●swatch Leadbelcher    │ │   ranked list, top 10, confidence
│ │Citadel · 94% match    │ │   score per match
│ ├─────────────────────┤ │
│ │● ... (x9 more)        │ │
│ └─────────────────────┘ │
└─────────────────────────┘

Desktop / non-touch (≥ 768px, or any device that fails the capability
check in camera-color-match.md) — hand-off screen, not a capture UI
┌─────────────────────────────────────────────┐
│ (inside standard app shell — this variant     │
│  keeps the shell; it isn't the flagship        │
│  full-bleed capture experience)                │
│                                                 │
│              📷  (camera, large, muted)        │
│                                                 │
│      Camera Match works best on your phone      │
│   Scan this code to open Match on your phone,   │
│         or continue browsing on desktop.         │
│                                                 │
│              ┌───────────────┐                 │
│              │  ▓▓░░▓░▓▓░░▓  │   QR code → same  │
│              │  ░▓▓░▓░░▓▓░▓  │   locale-prefixed  │
│              │  ▓░▓▓░▓▓░░▓░  │   /match URL        │
│              └───────────────┘                 │
│                                                 │
│         [Browse paints instead →]  (secondary) │
└─────────────────────────────────────────────┘
```

- **Three modes** (a wrapping `ToggleGroup` at the top, in this order — see [camera-color-extraction.md](camera-color-extraction.md#improvement-1-scan-the-pot-instead-identify-dont-measure); accepts `?mode=scan|read|measure`, with missing or unknown values falling back to `scan` and preserved in the desktop hand-off QR when non-default):
  - **Scan pot** (first and default): the barcode scanner (opened only on tap, with a "Count many pots" rapid-scan switch) and the "Type a code" form (brand + code, or barcode). Opening Match starts here without turning on the camera. The result shows the identified paint with an "Exact — identified from the pot" `Badge`, its swatch, name, brand, category and brand code, its top 3 equivalents in other brands, and **Add to Existences**. A paint already in Existences shows "In your Existences" and, under it, how many pots the person has with a small **Add another pot** option; it asks for confirmation ("You will have N pots of …") and then raises the count by one (`PUT /users/me/inventory/{paintId}`). Use it whenever the user has the pot in hand.
  - **Read brand code** (second): opens the rear camera in the page with a guide box for the code printed on a pot (or lets the person choose and crop a gallery photo; see [camera-color-extraction.md](camera-color-extraction.md)). Closing it returns to **Scan pot**.
  - **Measure color** (third): the live color capture flow drawn above (the camera starts only when "Turn on camera" is tapped), with optional **Calibrate**. Use it for swatches, painted models and pots with no readable code.
- **Calibrate** (Measure mode, optional — see [camera-color-extraction.md](camera-color-extraction.md#improvement-2-white-reference-calibration)): tapping it changes the guide text to "Point at white paper in the same light" and the capture button to **Set white**. Errors appear inline under the guide: "Too bright — move away from the light", "Too dark", "That doesn't look white". Success shows a "Calibrated" `Badge` (expires after 10 minutes, or on leaving Match) with **Recalibrate**. Without calibration, the results show a small tip: "Calibrate with white paper for better matches".
- **Components (mobile capture)**: `<video>` element (native `getUserMedia`, not a shadcn/ui component), a custom ROI overlay (`CameraCapture` component per [folder-structure.md](folder-structure.md)), `Button` (capture — large, high-contrast, positioned for one-thumb reach at the bottom third of the screen), result list reusing `PaintCard` with an added confidence-score `Badge`.
- **States (mobile capture)**: camera-permission-pending (native browser prompt), permission-denied (a message with **Try again**, which asks the browser again, and the steps for the browser's site settings, since a remembered "Don't allow" can only be undone there; the camera is shared by Measure, Scan barcode and Read code, so changing tab does not ask again), capturing (about half a second while 5 frames are averaged — the guide shows "Hold still…"; if the camera moved, "Hold still and try again", see [camera-color-extraction.md](camera-color-extraction.md)), matching (network call to `MatchColorQuery` — `Skeleton` list, this *does* show a loading state), no-close-match (rare, but design a "closest matches shown, none under ΔE 5" caveat state), error (toast).
- **Components (desktop hand-off)**: `Card` (the hand-off panel itself), a large `camera` icon (muted/secondary color, not the accent — this isn't a call to action, it's an explanation), a QR code image encoding the current locale-prefixed `/match` URL (client-generated, e.g. via a small QR library, or server-rendered — an implementation detail, not a design one), `Button` (`text`/secondary variant, "Browse paints instead" → routes to screen 1).
- **Why a hand-off, not a disabled state**: a plain "not available on desktop" message dead-ends the user; the QR code gives them an actual next step (pick up their phone) without leaving the page or re-typing a URL, and it's a well-understood pattern (most people have scanned a QR hand-off before). Nothing here calls `getUserMedia` on desktop at all — this is a routing/detection decision made before the camera UI would ever mount, not a graceful-degradation fallback after a permission failure.
- **This screen keeps the standard app shell on desktop** (unlike the mobile capture variant, which drops it — see below) since the hand-off panel isn't fighting for viewport space the way a live camera feed is.
- **Mobile-capture note**: this is still the one screen that deliberately drops the [standard app shell](#app-shell--navigation) (bottom tab bar, theme toggle) in favor of a minimal `← Back` header on the phone variant specifically — every pixel of vertical space goes to the camera viewport, and the bottom tab bar would sit awkwardly under the thumb-reach capture button anyway.

- **Similar in other brands** (paint detail): an `outline` `Button` "Show the 5 closest in other brands" (`aria-expanded`) opens the list, best first, each row a button with swatch, name, brand, owned/favorite marks (when signed in) and a "% match" score that opens that paint in the same dialog (with a Back button to return to the previous paint); pressed again it hides them. The dialog also shows `otherBarcodes` ("Also sold with these barcodes: …") under the bottle barcodes when present, offers "Add to shopping list" next to the heart and box (signed-out visitors go to `/login`), "Add to recipe" to open `/recipes/new?paintId=…`, "Mix this color with paints I own" (signed in, when the paint has a color) to open `/recipes/mix?hex=…`, and a collapsed "Shadow, highlight and contrast" harmonies section (`GET /paints/{id}/harmonies`, using the painter's color wheel so it agrees with `/match/wheel`, loaded only when opened, with an "Only paints I own" switch and an "Open in color wheel" link to `/match/wheel?hex=…` when signed in; each paint opens in the same dialog with Back). When no other brand has a paint yet the list says "No paints from other brands yet."; a paint with no color has no similar or harmonies section. The old note on barcodes ("worked out from the code") is no longer in the dialog: "Not confirmed" lives only in the Admin paint form.
- **Color wheel (`/[locale]/match/wheel`, authenticated)**: shares the Match nav tab via the top "Match | Color wheel" segmented switch (`MatchSwitch`, built on `SectionSwitch`, shown on both phone and desktop hand-off). Uses the **painter's color wheel** (RYB: red faces green, blue faces orange, yellow faces purple), matching the API's paint harmonies. Stacked top-to-bottom on phones; on desktop the base color, wheel and brightness stay sticky on the left, and the harmony, palette and matching paints scroll on the right:
  - **Base color**: big swatch with hex (and source paint name until changed), hex input (applied on Enter/blur; invalid code shows an inline error without changing the color), native `<input type="color">`, and "Choose a paint" opening `PaintPicker` in a `Dialog` (clear paints without color are rejected with an explanation).
  - **The wheel**: CSS-only circle (conic gradient of the 24 painter's wheel hues, radial white center, black brightness overlay, up to `22rem`), lines from center to markers, draggable markers (dragging any marker or tapping turns the whole palette; `setPointerCapture` and `touch-action: none` on the wheel only), and a keyboard-accessible `role="slider"` base marker (Left/Right 1° or 10° with Shift, Up/Down saturation). Only the base marker renders for Shades.
  - **Brightness & harmony**: native range slider with percentage, wrapping `ToggleGroup` of the 6 harmonies (Complementary, Split complementary, Analogous, Triadic, Tetradic, Shades) each with a dot-ring SVG icon (`HarmonyIcon`) and a plain-words hint underneath. Base hex (`?hex=`) and harmony (`?harmony=`) sync to the URL with `replace` once an interaction finishes.
  - **Palette & closest paints**: `4rem`-tall swatch strip with hex under each color (pressing copies the hex with a toast), "Only paints I own" `Switch`, and per-color groups showing role, swatch, hex and the 3 closest paints from debounced `POST /paints/match-colors` (`3rem` swatch, localized name, brand/category, confidence badge, `PaintMarks`, radio selection defaulting to the closest, row opens `PaintDetailDialog`). When "Only paints I own" finds nothing, an empty state offers to show all paints.
  - **New project with these paints**: primary button linking to `/projects/new?paints=…` (deduplicated chosen paint IDs; `ProjectFormView` loads up to 12 positive IDs, shows a skeleton while loading, sets `Basecoat` on the first step and `Layer` on the rest, leaves name empty, and skips paints that fail to load).
  - **Ways in**: "Open in color wheel" button in `PaintDetailDialog`'s harmonies section (signed in, paint with color), next to the measured color in `CameraCapture`, and next to the combined mix result in `MixView`.
- **Match results** (screen 2): each match shows an owned badge and a heart when `inExistences`/`isFavorite` is true (refreshing after a toggle), and a "Mix it with paints you own" section below the results that calls `POST /paints/suggest-mixes` only on button press and links each suggested mix to `/recipes/new?paintId=id1:ratio1,id2:ratio2`.
- **Detail dialog focus**: the dialog takes focus itself, not the heart, so no tooltip ("Remove from favorites") opens on its own.
- **Name or code search**: it is the first control of the list's filter bar (`PaintFilterBar`, prop `search`), counted by "Clear all" like any filter.
### 3. My Recipes — `/[locale]/recipes` (authenticated)

**Purpose**: the signed-in user's own recipes — the only recipes they can see. Replaces the former Community browse screen (pendings #49).

```
┌─────────────────────────┐
│ My Recipes   [+ New recipe]│  #create-recipe-button — the screen's
├─────────────────────────┤  one primary action
│ ┌───────────────────┐   │
│ │ RecipeCard          │   │
│ │ "Tyranid Flesh Mix" │   │
│ │ ●●● 3 ingredients    │   │  color-preview dots = ingredient swatches
│ │ edited 2d ago        │   │
│ └───────────────────┘   │
│    (x N, newest first)   │
│ ┌─────────┐              │
│ │Pagination │              │
│ └─────────┘              │
└─────────────────────────┘
```

- **Components**: `RecipesSwitch` ("Recipes | Projects | Mix" segmented switch at the top, shared with Projects and Mix so all three stay under the Recipes bottom-bar tab), `Button` ("+ New recipe", id `create-recipe-button` for the onboarding tour, routes to screen 5), `Card` (`RecipeCard` — name, a `2rem` tall `SwatchStrip` across the card with "+N" overflow, ingredient count, last-edited relative time; tap → screen 4), `Pagination`, `Skeleton` cards while loading.
- **Data**: `GET /api/v1/recipes` (`skip`/`take`) — the caller's own recipes only, read from SQL Server (`sp_ListUserRecipes`), newest first. No search box for MVP: one painter's list is short enough to scan; add a client-side name filter if lists grow.
- **Delete**: each card has a trash icon to its left; it asks for confirmation, then deletes the recipe and shows a "Recipe deleted." toast.
- **States**: loading (`Skeleton` cards), empty ("You haven't saved a recipe yet" + "Create your first recipe" CTA), error (toast), signed out (redirect to sign-in — this route lives in the `(authenticated)` route group).

- **Results are rows you can press**: each match (Measure color) and each scanned pot (Scan pot) opens the paint's detail dialog. When the answer arrives, on a phone it is often below the camera: a toast says how many were found and the list scrolls into view.
### 4. Recipe Detail — `/[locale]/recipes/[id]` (authenticated, owner only)

**Purpose**: one of your recipes — ingredients, description, edit/delete, and brand conversion (behind the `RecipeConversion.Enabled` flag).

```
┌─────────────────────────┐
│ "Tyranid Flesh Mix"       │
│ created 12 Mar · edited 2d │
├─────────────────────────┤
│ [Edit] [🗑 Delete]          │
│ [🔄 Convert brand]          │  target brand picked from a Select
│                                │  sourced from GET /api/v1/brands
├─────────────────────────┤
│ Ingredients                │
│ ┌───────────────────┐   │
│ │ 1. ●Leadbelcher · Citadel  0.70│   RecipeIngredientList — ordered,
│ │ 2. ●Thinner · Vallejo      0.30│   ratio per RecipeIngredients.Ratio
│ └───────────────────┘   │   (ratios sum to 1.0), brand shown
│ Description: "..."         │   alongside name
└─────────────────────────┘
```

- **Components**: `RecipeIngredientList` (each row: swatch, paint name, brand — `RecipeIngredientDto.paint.brand` — an owned/missing mark from `inExistences`, and ratio), an "Estimated mix" preview swatch when `predictedHex` is present, an "Add missing paints to the shopping list" `Button` (`POST /api/v1/users/me/shopping-list/from-recipes?recipeId=`) when at least one ingredient is missing, a "Save as picture" `Button` that draws a 1080×1350 dark PNG locally on a canvas (recipe name, estimated mix swatch, ingredients, and "Colorly" footer) and shares it via `navigator.share({ files })` or downloads `"<recipe-name>.png"`, `Button` ("Edit" → `/recipes/[id]/edit`, reusing screen 5's form pre-filled, saved with `PUT /api/v1/recipes/{id}`), `Button` (`variant="destructive"`, "Delete" → confirmation `AlertDialog` → `DELETE /api/v1/recipes/{id}`), `Button` + `Select` ("Convert brand", shown only when the `RecipeConversion.Enabled` flag is on — see [feature-flags-consumption.md](feature-flags-consumption.md)).
- **Data**: `GET /api/v1/recipes/{id}`; conversion via `GET /api/v1/recipes/{id}/convert?targetBrandId=` (see [recipe-brand-conversion.md](https://github.com/TheIncredibleIllmo/colorly-api/blob/main/docs/workflows/recipe-brand-conversion.md)).
- **States**: ingredients removed (an Admin deleted a paint the recipe used: an alert above the list says how many were removed, or that all were, from `missingIngredients`; the recipe stays, and saving it clears the notice; the list card shows a one-line warning), loading (`Skeleton`), not-found (404 → "This recipe doesn't exist or was removed" — also what any other user's recipe id returns, by design, see [schema.md](https://github.com/TheIncredibleIllmo/colorly-api/blob/main/docs/database/schema.md#recipe-visibility-owner-only)), deleting (confirm `AlertDialog`, then redirect to screen 3 — no success toast, the list itself shows the result), delete error (toast, stay on the page), conversion pending (inline `Skeleton` in the comparison panel; if conversion runs async, a toast arrives when it's ready, see [realtime-signalr.md](realtime-signalr.md)), render-time error handled by this route's own `error.tsx` per [error-handling-strategy.md](error-handling-strategy.md#render-time-errors-nextjs-errortsx).

### 5. Create Recipe — `/[locale]/recipes/new` (authenticated)

**Purpose**: build a new recipe — name, description, ordered ingredient list with ratios, public/private toggle.

```
┌─────────────────────────┐
│ New Recipe                 │
├─────────────────────────┤
│ Name        [___________]  │  React Hook Form + Zod,
│ Description [___________]  │  see forms-strategy.md /
│             [___________]  │  validation-strategy.md
├─────────────────────────┤
│ Ingredients   #create-recipe-button (nav anchor target)
│ ┌───────────────────┐   │
│ │ ● [Brand ▾][Add paint ▾] ratio│  useFieldArray row — Brand narrows
│ │   [═══●═══] 1.0      │   │   the paint picker's options before
│ │              [✕]     │   │   name search, + Slider for ratio
│ └───────────────────┘   │
│ [+ Add ingredient]         │
├─────────────────────────┤
│ [Save Recipe]               │
└─────────────────────────┘
```

- **Components**: `Input`/`Textarea` in a `Field`, bound via React Hook Form `Controller` (Zod-validated, `aria-invalid` and `FieldError` for errors — see [forms-strategy.md](forms-strategy.md)), `useFieldArray`-driven ingredient rows: `Select` (brand — sourced from `GET /api/brands`, optional pre-filter so a user picking "Vallejo Thinner" isn't scrolling past 400 Citadel paints first; leaving it unset searches all brands, same as today) + paint picker (reuses the paint search `Select`/combobox pattern, scoped by the selected brand when one's chosen) + `Slider` or numeric `InputText` for `Ratio`, drag-handle or up/down buttons for `Order`). There is no public/private toggle: recipes are always private.
- **Why a brand filter needed a real `Brands` table, not just a client-side `Array.from(new Set(paints.map(p => p.brand)))`**: a distinct-values list built from free text can't guarantee "Citadel" and a stray "citadel"/"Citadel " aren't silently treated as two different options — see [schema.md](https://github.com/TheIncredibleIllmo/colorly-api/blob/main/docs/database/schema.md#why-a-brands-table-not-a-free-text-column) for the full reasoning; this dropdown is the concrete UI moment that reasoning is for.
- **Data**: `GET /api/brands` (populates the brand filter), `POST /api/v1/recipes` (`CreateRecipeCommandHandler`).
- **States**: validation errors inline (`FieldError` text under the field, per-field — not a toast, per [error-handling-strategy.md](error-handling-strategy.md)'s "validation errors already render inline, don't double-show as toast" rule), submit-pending (button disabled + a spinning `loader-circle` icon in it), submit-error (toast, form stays populated — never clear a form on failure), submit-success (redirect to the new recipe's detail page).
- **Empty state N/A** — this is a create form, not a list; the meaningful "empty" moment is zero ingredient rows, which should visually nudge toward "+ Add ingredient" rather than look broken.

- **Paint picker**: a `ToggleGroup` chooses where to look: all paints (results once something is typed), My Existences or My favorites (their paints show at once, typing narrows them). Only the chosen source is queried.
- **Painting projects (`/[locale]/projects`, `/projects/new`, `/projects/[id]`, `/projects/[id]/edit`, authenticated)**: shares the Recipes nav tab via the top "Recipes | Projects | Mix" segmented switch (`RecipesSwitch`, built on `SectionSwitch` alongside `ExistencesSwitch` and `MatchSwitch`). List cards show the project name, a `6rem`-wide full-height cover photo (`ProjectCoverPhoto`, lazy-loaded via `GET /projects/{id}/photos/{coverPhotoId}/sm`) at the left when `coverPhotoId` is set, a `2rem` tall `SwatchStrip` across the card of up to 8 colors in order (with "+N" overflow), `"done of total steps done"`, a thin `Progress` bar, delete with confirmation, and "Load more". The form uses React Hook Form + Zod (name, notes, up to 50 steps with stage `Select`, 1 to 6 ordered unique paints via `PaintPicker` with Up/Down reordering or one of the user's recipes, note, and accessible Up/Down step reorder buttons; accepts `?paints=` on `/projects/new` to pre-fill up to 12 paints as `Basecoat` then `Layer` steps; shows a plain-words error on 409 when the 100-project limit is reached). The detail page renders a **Photos** section (`ProjectPhotosSection`) between the title and steps — a horizontal snap-scrolling row on phones (wrapping on desktop) of `7rem` square thumbnails (`GET /projects/{id}/photos/{photoId}/sm`, authenticated blob via object URL) with color dots and a count badge, an "Add photo" dashed tile (JPEG/PNG/WebP redrawn locally to at most 2,048 px JPEG via `preparePhoto`, spinner over a local preview while uploading, up to 6 photos per project), or a compact dashed empty card explaining the flow. Tapping a thumbnail opens **`ProjectPhotoDialog`** (synced to `?photo=id` in the URL so phone Back closes the photo without leaving the project, alongside Escape and the 40 px close button, restoring focus to the thumbnail on close): full-screen on phones with safe-area insets (`env(safe-area-inset-top)` on the header so the counter, delete and close buttons stay clear of the iOS status bar, `env(safe-area-inset-bottom)` under the scrolling panel, and left/right insets for landscape), two-column on desktop (full `object-contain` photo left, scrolling panel right). Pressing or dragging reads a 7×7 pixel average from a single offscreen canvas with a `7rem` 6× round magnifier kept away from the finger, and arrow keys + Enter support keyboard sampling with an `aria-live` hex readout; below/beside it sit the active color block, hex, "Keep color", "Open in color wheel" (`/match/wheel?hex=…`), the 5 closest paints (`POST /paints/match-colors`, debounced 250 ms, `3rem` swatches, confidence badge, `PaintMarks`, "Only paints I own", "Use this paint", and `PaintDetailDialog` on name click), the numbered "Colors in this photo" list (up to 12, mirrored as numbered pins on the photo, half-photo/half-paint swatch, selecting a pin or row reassigns its paint, "Add to steps" stage menu via `PUT /projects/{id}`, remove), and "Delete photo" with confirmation. Below the photos, the detail page renders ordered steps with serialized optimistic checkboxes (`PUT /projects/{id}`, rolling back with a toast on failure without losing rapid clicks), shows every paint of a step (`3rem` rounded square swatch, with owned mark or "You don't have it", opening `PaintDetailDialog` on click), links recipe steps to the recipe, and shows "No longer available" when a referenced paint or recipe is gone. See [projects.md](https://github.com/TheIncredibleIllmo/colorly-api/blob/main/docs/workflows/projects.md).
- **Mix paints (`/[locale]/recipes/mix`, authenticated)**: third segment of `RecipesSwitch` ("Mix"), keeping the Recipes nav tab highlighted. Two modes via `ToggleGroup`: **Combine paints** (pick 2 to 6 paints with `PaintPicker` and a 1–20 parts stepper; debounced `POST /paints/mix` shows a large result swatch with hex, estimate note, "Closest paints to this mix" reusing `MatchResults`, "Save as recipe" linking to `/recipes/new?paintId=…` with two-decimal ratios summing to 1, and "Open in color wheel" linking to `/match/wheel?hex=…`) and **Reach a color** (target by hex input/color picker or `PaintPicker`, also accepting `?hex=RRGGBB` in the URL, showing `MixSuggestionsSection` for that color).
### 6. Favorite Paints — `/[locale]/favorites` (authenticated)

**Purpose**: the paints the user has hearted — a quick way back to the paints they use or want to match. Reached from the **Favorites** nav tab (`#favorites-nav`). Favorites used to hold public recipes; with recipes now private it holds paints (pendings #49).

```
┌─────────────────────────┐
│ Favorite Paints            │
├─────────────────────────┤
│ 🔍 Search…  [Filters (1)]   │  the Explore filter bar
│ ● Mephiston Red     [♥][✓]  │
│   Citadel · Base · 21-03    │  same PaintRow as screen 1,
│ ● White             [♥][📦] │  heart filled
│   Vallejo · 70.951          │
│      (x N, newest first)   │
│                              │
│ (empty state)                │
│ "No favorite paints yet —   │
│  tap ♥ on any paint"         │
│  [Browse paints →]           │
└─────────────────────────┘
```

- **Components**: reuses `PaintRow` and the **filter bar** from screen 1 (heart filled), the same paint detail `Sheet`/`Dialog` on tap, `Button` (empty-state CTA → screen 1), `Skeleton` rows while loading.
- **Filters**: search (`q`), brand, category, color family, finish, availability and sort, as on screen 1, applied to the user's favorites. Favorites adds one: **Existences** (`ToggleGroup`: All, In my Existences, Not in my Existences; `owned`), the "favorites I still have to buy" view. The Favorites toggle of screen 1 is not shown here. Filters live in the page URL.
- **Data**: `GET /api/v1/users/me/favorite-paints` (the filter parameters, `skip`/`take`, "load more" like screen 1; not cached, since it changes with every heart); un-hearting calls `DELETE /api/v1/users/me/favorite-paints/{paintId}`.
- **States**: loading, empty (above), unfavorite (the card is removed optimistically; on error it comes back and a toast fires), a **discontinued** paint stays with its "Discontinued" `Badge` (that's when its equivalents matter most), a paint **removed** from the catalog by an Admin simply disappears from the list.

### 7. Account Settings — `/[locale]/account` (authenticated)

**Purpose**: the user's own settings. Reached from the avatar menu. (This used to be a tabbed "Account Dashboard" that also held My Recipes and Favorites; both now have their own nav tabs, screens 3 and 6, so this screen is settings only.) Not yet in [folder-structure.md](folder-structure.md)'s tree — add `(authenticated)/account/` there before it's built.

```
┌─────────────────────────┐
│ Account settings           │
├─────────────────────────┤
│  ┌────┐                      │
│  │ ●  │ [Change photo]      │  Avatar — 'md' (256x256) variant,
│  └────┘                      │  user icon if none set yet      
│  Preferred language [EN|ES] │  → Users.PreferredLocale
│  ─────────────────────      │
│  [Replay onboarding tour]    │  → onboarding-strategy.md
│  ─────────────────────      │
│  [Delete my account]         │  → GDPR erasure, DELETE /api/v1/users/me,
│                                │    confirmation Dialog required — irreversible
└─────────────────────────┘
```

**No "Preferred brand" field here, and no email/name/password fields either** — see ["What this app owns about a user vs. what Entra owns"](https://github.com/TheIncredibleIllmo/colorly-api/blob/main/docs/auth/authentication-strategy.md#what-this-app-owns-about-a-user-vs-what-entra-owns). Email/name/password are owned by Entra External ID, which has no page where a customer edits them: a password is changed with "Forgot password?" on the sign-in page, and an Admin changes the rest in the Entra admin center. (The app keeps a read-only copy of the email, refreshed at each sign-in, for Admin search and support; it is never shown as an editable field here.)

- **Components**: `Avatar` (the 'md' variant — see [user-avatar-storage.md](https://github.com/TheIncredibleIllmo/colorly-api/blob/main/docs/architecture/user-avatar-storage.md) — with the `user` icon as the fallback), `Button` (ghost variant, "Change photo" — opens the native file picker; the browser cuts the biggest centered square out of the picture and redraws it at most 512 px as a JPEG before sending, so a photo straight from a phone works; the type is checked first and the API has the last word), `Select` (language), `Dialog` (delete-account confirmation — a destructive, hard-to-reverse action needs explicit "type DELETE to confirm" friction, and says that all recipes and favorites are deleted too).
- **Avatar upload states**: selecting a file previews it locally (`URL.createObjectURL`) before the upload call resolves, uploading (the preview dims slightly + a small inline spinner), success (the real uploaded image replaces the preview, no toast — the visible change is confirmation enough), error (validation error inline under the control — "Photo must be between 1KB and 5MB," "Photo must be a JPEG, PNG, or WebP image," or "Photo must be at least 200x200 pixels," matching [user-avatar-storage.md](https://github.com/TheIncredibleIllmo/colorly-api/blob/main/docs/architecture/user-avatar-storage.md)'s limits).
- **Data**: `PATCH /api/v1/users/me/locale` for the language preference (not yet in [api-contract.md](https://github.com/TheIncredibleIllmo/colorly-api/blob/main/docs/api/api-contract.md) — a scoping gap to flag), `POST /api/v1/users/me/avatar`, `DELETE /api/v1/users/me`.

### 8. Admin Dashboard — `/[locale]/admin` (Admin role only)

**Purpose**: paint catalog, brand, user and import management. Mirrors backend `Features/Admin/` and `Features/Brands/` (the Admin routes). **Reached from the top bar's Admin link (desktop), the header shield (phone) or the avatar menu → Admin** (see "App shell & navigation"); it opens on the Paints tab.

```
┌──────────────────────────────────────┐
│ [Paints] [Brands] [Users] [Import]  ← Tabs    │
├─────────────────────────┤
│ Paints tab:                  │
│  [+ Add paint]  [🔍 search]│
│  ┌────────────────────┐   │
│  │Table: Brand|Name|Hex    │  row actions:
│  │☐ ...      [Edit][🗑] │   │  Edit, Delete (soft, with a confirmation); Discontinue is a field of Edit
│  └────────────────────┘   │
├─────────────────────────┤
│ Users tab:                   │
│  [🔍 search users]          │
│  ┌────────────────────┐   │
│  │Table: User|Role|...    │  UserTable component per
│  │ ... [Assign role ▾] │   │  folder-structure.md, [Suspend]
│  └────────────────────┘   │  action per row (soft delete, reversible)
│                              │  and [Restore] on a suspended one
├─────────────────────────┤
│ Brands tab:                  │
│  [🔍 search]  [Add brand]   │
│  Table: Logo|Name|Slug|      │  row actions: Edit (brand Dialog),
│   Paints|Status  [✏][☁]   │  Upload logo; no delete (retire instead)
├─────────────────────────┤
│ Import tab:                  │
│  File picker: catalog CSV    │  then each import: status Badge,
│  Imports: name, Progress,    │  Progress while Processing,
│   totals, failed rows        │  failed rows table when done
│  [Rebuild search index]      │
└─────────────────────────┘
```

- **Components**: `Tabs`, `Table` with TanStack Table (sorting and pagination — `Pagination` under it), `UserTable` (per [folder-structure.md](folder-structure.md)'s `features/admin/`), `Select` (role assignment; the add/edit paint form's Brand field — sourced from `GET /api/brands`, replacing what used to be a free-text input, see [schema.md](https://github.com/TheIncredibleIllmo/colorly-api/blob/main/docs/database/schema.md#why-a-brands-table-not-a-free-text-column), `Dialog` (add/edit paint form — reuses the paint fields from screen 1's detail `Sheet`, but editable), confirmation `Dialog` for suspend actions (soft-delete and reversible, but it locks the person out, so it's worth a confirm step).
- **Paint form: category, brand code and barcode** — the add/edit paint `Dialog` has a `Category` field (free text with the brand's existing categories as suggestions from `GET /api/brands/{id}/categories`, so one spelling is kept) and a `BrandCode` field, plus a **Bottles** list (needed by the Existences scanner): one row per bottle with `Size (ml)`, `Printed code` (only when it differs from the brand code) and `Barcode`, and an **Other barcodes** list (up to 20 alternate barcodes carried by past bottles of the same paint; sent as the full list on edit so removals persist). Most paints have one bottle or none; primers and auxiliary products have one row per size (17, 60, 250 ml). A barcode marked `barcodeDerived` shows a "not confirmed" hint, and saving the form confirms it. On a phone, each Barcode field has a `barcode` button that opens the same scanner as screen 12 in "fill this field" mode, so an Admin can fill barcodes by scanning pots.
- **Paints tab list**: the newest paints first (`sort=newest`), with an **Uploaded** column (date and time the paint was added to the catalog, "—" when unknown), so what an import or an edit just added is on top. A search keeps its best match first instead. The table also shows each paint's brand **Code** and **Barcode** (its first bottle's), and every column title sorts the table: Brand, Name, Code, Barcode, Color and Uploaded; pressing the same title again reverses the order (`sort` plus `reverse=true`; the order is not kept in the URL).
- **Brands tab**: `Table` (logo thumbnail `3rem` tall and up to `6rem` wide on a white box, or "—", name, slug, paint count, `Badge` Active/Retired) and `Add brand`. The brand `Dialog` has Name, Slug (blank = made from the name), the logo (a file picker: PNG, JPEG or WebP; a picture over about 900 KB is redrawn smaller in the browser first (PNG for PNG and WebP, so transparency stays), the API takes up to 1 MB and stores it as WebP fitted in 512 px, replacing the current one) or a hosted https logo address, and an `InputSwitch` "Offered in the brand pickers" (off retires the brand; its paints stay). A name or slug another brand has is shown under the fields (409). See [../workflows/admin.md](https://github.com/TheIncredibleIllmo/colorly-api/blob/main/docs/workflows/admin.md#brands-and-logos).
- **Users tab** statuses: `Badge` Active (`success`), Suspended (`warning`, with `Restore`) or Erased (the owner erased the account; no action, it cannot be restored). An Admin's own row has no actions.
- **Import tab**: a file picker for the catalog CSV (the accepted columns listed under it), then the imports, newest first, ten at a time with a **Show older imports** `Button` below (it appears only when older ones exist): file name, when it was uploaded and by whom (the uploader's email, left out when the account is erased or has none), a status `Badge`, a `Progress` bar (polled every few seconds while `Processing`, full once `Completed`) and "N of M rows", totals and a `Table` of failed rows (row, brand, paint, reason) once `Completed`; a **Cancel import** `Button` on an import that is `Processing`, and an **Undo import** `Button` on one that is `Completed`, each opening an `AlertDialog` ("This undoes everything the import did") and then calling the cancel route; the status `Badge` shows `Cancelling`, then `Cancelled` with the count of undone rows; and a "Rebuild search index" `Button` (once every 5 minutes). See [../workflows/database-seeding.md](https://github.com/TheIncredibleIllmo/colorly-api/blob/main/docs/workflows/database-seeding.md).
- **Paint form, barcodes**: a barcode the import worked out shows a "Not confirmed" `Badge` (`warning`); re-saving the paint keeps it so, and a `Checkbox` "I checked these barcodes on the bottles" sends `confirmBarcodes: true` (a changed or new barcode is confirmed anyway).
- **Activity tab**: `GET /api/v1/admin/actions` paged with the shared `Pagination`, shown as cards on phones and a `Table` from `md` up: relative time (full date in `title`), actor username or "Deleted account", human-readable label for every known Admin endpoint (raw name for unknown ones), and an outcome `Badge` (2xx Done, 4xx Refused, 5xx Failed).
- **Data**: `GET /api/v1/brands` (the paint form's Brand dropdown), `POST`/`PUT /api/v1/paints`; `DELETE /api/v1/admin/paints/{id}` and `POST /api/v1/admin/paints/delete` (soft delete of one paint, or of the ticked ones); `POST /api/v1/admin/brands`, `PUT /api/v1/admin/brands/{id}`, `PUT /api/v1/admin/brands/{id}/logo`; `GET /api/v1/admin/users`, `PATCH /api/v1/admin/users/{id}/role`, `DELETE /api/v1/admin/users/{id}` (suspend), `POST /api/v1/admin/users/{id}/restore`; `POST /api/v1/admin/paints/imports`, `GET /api/v1/admin/paints/imports/{id}`, `POST /api/v1/admin/paints/imports/{id}/cancel`; `POST /api/v1/admin/search/reindex`.
- **Access control note for the mockup**: this route renders nothing (or redirects) for a `Painter` role — don't mock a "you don't have access" page as if it's a real destination non-admins land on; the top-bar link, the phone shield and the avatar menu's Admin item show only to the Admin role, so a Painter never sees the way in.

- **After an import**: when the import stops running, the Paints tab and Explore refresh by themselves (`['paints']` and `['explore']` queries are invalidated), and the API clears its catalog cache the first time it reads the import as finished, so nothing needs a reload. Saving or deleting a brand or a paint refreshes them the same way.
### 9. Sign-in / Sign-up

**Two parts: one screen to design, one to restyle.** (1) The app's own `/login` page: themed and localized (EN/ES), a logo, a short value line and a single **Continue** `Button` that starts the `next-auth` Entra sign-in; plus a "Sign in" `Button` in the nav for anonymous users and the post-redirect loading state while `next-auth` establishes the session. (2) Microsoft Entra External ID's hosted sign-in page, which can't be redesigned but is restyled with company branding and custom CSS to match the app (logo, colors, background, light/dark, footer links); see [authentication-strategy.md](https://github.com/TheIncredibleIllmo/colorly-api/blob/main/docs/auth/authentication-strategy.md#making-the-sign-in-page-look-like-this-app-not-microsoft). Social buttons for Google and Apple appear on that hosted page from Phase 2; the MVP is email-based. **The login page shows no navigation tabs** (Explore, Match, Recipes, Existences, Favorites) while the user is signed out and on `/login`: the top bar has only the logo, the theme toggle, the language switch and "Sign in" (the phone has no bottom tab bar there either). The four `login` frames in the Figma file follow this.

### 10. Onboarding tour overlay

**Not a screen — an overlay on top of screen 1 (or wherever the authenticated shell first mounts).** Per [onboarding-strategy.md](onboarding-strategy.md), it's 5 sequential tooltip cards (`TourCard`, shadcn/ui `Card`/`Button`) pointing at `#paint-search`, `#camera-match-nav`, `#create-recipe-button`, `#existences-nav`, `#favorites-nav` in order, with "Skip" and "Next" actions. Mock this as an annotation layer over the Home screen frame rather than a separate frame — it's not a distinct piece of UI, it's the Home screen with a spotlight/tooltip treatment on top.

```
Step 1 of 5 — mobile, over the Home screen (screen 1)
┌─────────────────────────┐
│ [Logo]         [🌙][👤] │
│▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓│  ← dimmed scrim over the rest of the
│▓┌───────────────────┐▓▓▓│    page (NextStep's default overlay,
│▓│🔍 Search paints... │◄──┼────  not custom-drawn) — everything
│▓└───────────────────┘▓▓▓│    except the spotlighted element sits
│▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓│    under this scrim
│ ┌───────────────────┐   │
│ │🔍 Find any paint     │   │  TourCard — anchored below the
│ │Search 500+ paints    │   │  spotlighted element (side: 'bottom'
│ │across five brands by │   │  in tourSteps.tsx), same shadcn/ui
│ │name or brand.         │   │  Card/Button as the rest of the app
│ │                        │   │
│ │ ● ○ ○ ○ ○ [Skip][Next →]│   │  step-dot progress indicator +
│ └───────────────────┘   │  the two actions onboarding-strategy.md
│                           │  specifies
└─────────────────────────┘
```

- **Components**: `Card` (the `TourCard` itself — title + body copy + step-dot progress + `Button`×2), a Lucide icon inside the card (`<SearchIcon />`) matching the spotlighted nav element's own icon (not a decorative one-off — see [onboarding-strategy.md](onboarding-strategy.md)'s tour steps, whose `icon` is that Lucide component), `Button` (ghost variant, "Skip") + `Button` (default/primary, "Next →" — the tour's one screen-specific exception to "one primary action per screen" doesn't apply since this *is* the primary action while the tour is active), the dimmed backdrop and spotlight cutout (NextStep's own overlay rendering, not a custom-built scrim).
- **The other 4 steps** follow the identical card treatment, anchored at their own target (`#camera-match-nav`, `#create-recipe-button` — side `left`, `#existences-nav`, `#favorites-nav`), each with its own icon/title/copy from `onboarding-strategy.md`'s `tourSteps.ts` and the step-dot indicator advancing (`○ ● ○ ○ ○` … `○ ○ ○ ○ ●`). Not re-drawn individually here since the only things that change are the anchor position, copy, and which dot is filled.
- **States**: steps 1-4 show "Skip" + "Next →"; step 5 (the last) shows "Skip" + "Done" (or equivalent finishing label) instead of "Next →", since there's nowhere left to advance to — both `onComplete` and `onSkip` call the same `markCompleted()` per [onboarding-strategy.md](onboarding-strategy.md), so this is a copy-only difference, not a different completion path.
- **Desktop**: same card content and behavior; the anchor points differ only in *where* on screen they land (top nav links instead of a bottom tab bar) — not mocked as a separate frame set since nothing about the card itself changes, only its on-screen position, which Figma's own frame for the desktop Home shell already shows the target elements' locations for.

---

### 11. Existences — `/[locale]/existences` (authenticated)

**Purpose**: the paints the user owns (their stock) and how many pots of each. Design and decisions: [existences.md](https://github.com/TheIncredibleIllmo/colorly-api/blob/main/docs/architecture/existences.md). Reached from the **Existences** nav tab. Built as `PaintCollectionView kind="existences"`, the same view as Favorites (screen 6) with the pot count added.

```
Mobile (< 640px)
┌──────────────────────────────┐
│ Existences                     │
├──────────────────────────────┤
│ 🔍 Search name or code…        │  the Explore search and filters,
│ ● ● ● ● ● ● ● ● ● ● ●          │  kept in the page URL
│ [Brand ▾] [Any|Available|Disc] │
│ [Sort: Code ▾]                 │
├──────────────────────────────┤
│ 37 paints                      │
├──────────────────────────────┤
│ ● Mephiston Red           ♥ 📦 │  details on the left: swatch, name,
│   Citadel · Base · 21-03       │  brand · category · code, then the
│   [Matte] 1 pot                │  finish tag and the pot count;
├──────────────────────────────┤  actions on the right
│ ● Pearlescent Transparent…  ♡ 📦│  long names and subtitles are cut at
│   Green Stuff World · Pearl…   │  two lines with an ellipsis
│   [Satin] 2 pots               │
├──────────────────────────────┤
│        [Load more]             │
└──────────────────────────────┘
```

- **Components**: `ExistenceRow` (Figma component set, `Favorite` Off/On; the code is `PaintRow`, shared with Explore and Favorites). **The paint's details are on the left, the actions on the right**: the color swatch (the documented `HexCode` exception), the **name** (`font-medium`), **brand · category · brand code** (`text-sm`, a missing part is left out) and, on a line under them, the finish `Badge` (`info`), a "Discontinued" `Badge` (`warning`) when relevant and the pot count as **plain text** ("1 pot", "2 pots", `text-sm text-muted-foreground`; not editable in the list). The right side holds only the favorite heart and the Existences box (pressed here; unticking removes the paint). **Long labels never grow the row**: the name and the subtitle stop at two lines with an ellipsis (`line-clamp-2`), the tags wrap. Tapping the row body opens the paint detail dialog from screen 1.
- **Filters**: the same bar as Explore (search `q`, color family, brand, availability, sort), applied to the paints the user owns. The count line follows the filters ("12 paints"). Filters live in the page URL. `GET /api/v1/users/me/inventory` is not cached.
- **Pots**: the count is edited only in the paint's dialog (tap the row): a "Pots you own" line with the `QuantityStepper` (`−` and `+` icon `Button`s, `outline`, `size="icon-sm"`, the count and the unit; `−` is disabled at 1, `+` at the maximum). `PUT /api/v1/users/me/inventory/{paintId}?quantity=n` sets it (1 is the least; remove the paint with the box in the list).
- **No scan panel here**: scanning a pot is the **Scan pot** mode of Match (screens 2 and 12), which adds to Existences (with a "Count many pots" rapid-scan switch that calls `POST /api/v1/users/me/inventory/{paintId}/adjust?delta=1` continuously with 1.5 s per-barcode cooldown, Undo with `delta=-1`, and refreshes Existences on close).
- **Running low & Shopping list (`/[locale]/shopping-list`, authenticated)**: both Existences and Shopping list share a two-part segmented switch ("Existences | Shopping list") at the top while keeping the Existences nav tab highlighted (no sixth bottom tab). Each Existences row has a "Running low" toggle (`PUT /api/v1/users/me/inventory/{paintId}/low?isLow=`). Shopping list shows each paint's swatch, localized name, brand/range/code, owned count, "Running low" badge, `QuantityStepper`, "Bought" (`POST .../bought`), remove, "Add what my recipes need" (`POST .../from-recipes`), and "Copy list" (fetches every page, grouped by brand, using `navigator.share` when available or `navigator.clipboard`).
- **Data**: `GET /api/v1/users/me/inventory` (each item has `hexCode`, `name`, `nameEs`, `brand`, `brandCode`, `category`, `finish`, `colorFamily`, `isFavorite`, `quantity`), `PUT`/`DELETE /api/v1/users/me/inventory/{paintId}`, `PUT`/`DELETE /api/v1/users/me/favorite-paints/{paintId}`.
- **States**: loading (`Skeleton` rows), empty ("Nothing in your Existences yet. Tap the box on a paint to add it." under the search and filters; with filters on, "No paints in your Existences match these filters."), error loading (retry).
- **Figma**: `existences / mobile`, `/ empty`, `/ desktop`, each light and dark, all using `ExistenceRow`, and `Dialog / Paint detail / in Existences` (light and dark) with the "Pots you own" stepper. The older `existences/scan` and "Add a paint (manual entry)" frames are kept, renamed "[Not built: …]".

### 12. Scanner — the **Scan pot** mode of Match, not a separate route

**Built as**: the *Scan pot* mode of `/[locale]/match` (screen 2): live camera barcode scanning (`LiveBarcodeScanner`, `barcode-detector` WASM ponyfill), a brand `Select` and a code `Input` ("Find"), "Read code from photo", the result with "Exact — identified from the pot", the closest paints in other brands and **Add to Existences** / "In your Existences". The text below is the original design, kept as the target for that step; there is no `/existences/scan` route. **Purpose**: identify a paint pot with the camera and add it. Full flow: [scan-to-existences.md](https://github.com/TheIncredibleIllmo/colorly-api/blob/main/docs/workflows/scan-to-existences.md). Like Match (screen 2), it drops the app shell for a full-bleed camera and only renders on phone-class devices.

```
┌──────────────────────────────┐
│ ← Existences        Scan      │
├──────────────────────────────┤
│   ┌──────────────────────┐   │  live rear camera, full-bleed
│   │   ┌──────────────┐   │   │
│   │   │ ▥▥ guide ▥▥  │   │   │  ← wide guide box (barcode-shaped)
│   │   └──────────────┘   │   │
│   └──────────────────────┘   │
│ Point at the barcode,          │
│ or at the paint's code         │
│ [Read code]  [Type it]         │  secondary actions
├──────────────────────────────┤
│ Found:                         │  result card (after a read)
│ ●  Mephiston Red               │
│    Citadel · Base · 21-03      │
│ [Add to Existences]            │  primary
└──────────────────────────────┘
```

- **Components**: `<video>` (shared rear-camera hook from `features/camera/`), a barcode-shaped guide overlay, `ScanResultCard` (swatch, name, brand · category · brand code · size when `matchedVolumeMl` is set, primary `Button` "Add to Existences" or a disabled "Already in your Existences"), `Button`s "Read code" (takes one photo for OCR) and "Type it" (manual entry `Dialog`), a candidate list (`ScanResultCard`×n) when OCR finds several matches.
- **Flow**: barcode decoding runs continuously; a successful read pauses the camera, vibrates, and shows the result card. After **Add**, the card collapses into a small confirmation and scanning resumes, so a user can scan a whole shelf of pots in a row.
- **States**: camera permission pending / denied (same copy and fallback as screen 2, plus "Type it"), scanning (guide box pulses), barcode found (result card), **unknown barcode** ("We don't know this barcode yet — try Read code"), reading code (photo taken, `Skeleton` card while the OCR call runs, ~1-2 s), several candidates (pick one), **nothing recognized** (shows the text that was read and opens "Type it"), already owned (card with disabled button), offline (barcode decoding still works on the device, but lookup needs the network: "You're offline — scanning needs a connection"), rate-limited (error toast "Too many reads, try again in a minute").

- **Reading a code from a photo**: the browser redraws the photo as a JPEG of at most 1,600 pixels a side and about 900 KB before sending it (the API takes 1 MB and a phone photo is several). A photo the browser cannot read says so ("The photo could not be read"), apart from the API's own errors.
## Global states (apply across screens, don't re-derive per screen)

| State | Pattern | Reference |
|---|---|---|
| **Loading (route-level)** | `Skeleton` matching the shape of the real content, via `loading.tsx` | [folder-structure.md](folder-structure.md#loading-states) |
| **Loading (client query)** | Same `Skeleton` component, triggered by TanStack Query's `isPending` | [folder-structure.md](folder-structure.md#loading-states) |
| **Background job finished** | `info` toast ("Your recipe conversion is ready") — Phase 2, async conversion only | [realtime-signalr.md](realtime-signalr.md) |
| **Mutation error** | Error toast (Sonner), global, not per-form | [error-handling-strategy.md](error-handling-strategy.md) |
| **Mutation success** | No toast — every MVP mutation has a visible effect (heart fills, list updates, redirect). The opt-in success-toast pattern stays available for a future case | [error-handling-strategy.md](error-handling-strategy.md#success-toasts-opt-in-per-mutation-not-global) |
| **Validation error** | Inline `FieldError` text under the field, never also a toast | [error-handling-strategy.md](error-handling-strategy.md) |
| **Render crash** | Route-segment `error.tsx`, scoped so one broken component doesn't blank the page | [error-handling-strategy.md](error-handling-strategy.md#render-time-errors-nextjs-errortsx) |
| **Empty list** | Short explanatory copy + one clear CTA — never just a blank area | (per-screen above) |
| **Offline** | Every address opens `/offline`: the shopping list, Existences and favorites saved on the device, read only, with the date they were saved and "Try again" | [mobile-pwa-strategy.md](mobile-pwa-strategy.md#reading-without-a-connection) |

## Toast / notification designs

Toasts weren't previously represented as their own mockup artifact — every screen above just said "toast" in prose. This section is the missing piece: one mockup frame for the toast itself, plus a copy matrix so every success/error case in the app has an exact string to design against, not a placeholder.

### Toast frame (mount once, at the app root — not per-screen)

The `Toaster` is a single instance mounted at the root layout (per [error-handling-strategy.md](error-handling-strategy.md#why-one-toaster)), so it needs exactly **one** Figma frame, not one per screen — annotate it as an overlay that can appear on top of any screen, docked `top-right` on desktop and full-width-inset at the top on mobile (Sonner's own responsive default, not a custom position):

```
Info (toast.info)                         Error (toast.error)        
┌───────────────────────────┐            ┌───────────────────────────┐
│ ℹ  Your recipe conversion ✕│            │ ⚠  Something went wrong.  ✕│
│    is ready                │            │    Please try again.       │
└───────────────────────────┘            └───────────────────────────┘
   auto-dismiss after 5s                     auto-dismiss after 5s
   (life: 5000, per error-handling-strategy.md)  (life: 5000)
```

- **Components**: Sonner's toast only, its default anatomy (icon + title + close `✕`) — no custom layout, no custom color (the `richColors` error and info colors, not a hand-picked hex, per the [Enforcement rules](#enforcement-rules)).
- **Two severities for MVP**: `error` for failed mutations, and `info` for the background-job event ("Your recipe conversion is ready", Phase 2, async path only — see [realtime-signalr.md](realtime-signalr.md)) and the Existences remove-with-Undo toast (screen 11). No MVP flow needs a `success` toast any more: the two that used one ("Comment posted", "Link copied") were removed with the community features. Don't mock unused severities.
- Multiple toasts stack, newest on top, each dismissing independently — Sonner's default stacking behavior, not a custom queue.

### Toast copy matrix

Two kinds of copy appear here: **fixed client-side strings** (exact, deterministic — mock these verbatim) and **backend-driven strings** (the toast's text is whatever `ProblemDetails.title` the API returns, per [error-handling-strategy.md](error-handling-strategy.md#decision-sonner-shadcnuis-toast-wired-to-tanstack-querys-global-onerror) — mock these with the *representative* copy shown below so the frame reads correctly, but the real string is dynamic, not hardcoded in the frontend).

| Screen | Trigger | Severity | Copy | Kind |
|---|---|---|---|---|
| Home / Paint Browse (1) | Search request fails | error | "Something went wrong. Please try again." | backend/fallback |
| Camera Color Match (2) | Match request fails | error | "Something went wrong. Please try again." | backend/fallback |
| My Recipes (3) | List fails to load | error | "Something went wrong. Please try again." | backend/fallback |
| Recipe Detail (4) | Delete fails | error | "Couldn't delete this recipe. Please try again." | backend/fallback |
| Recipe Detail (4) | Async conversion finished (Phase 2) | info | "Your recipe conversion is ready" | fixed |
| Create Recipe (5) | Save fails (non-validation) | error | e.g. "A recipe with this name already exists" (Conflict) or the generic fallback | backend/fallback |
| Existences (11) | Paint removed | info | "Removed from Existences" + **Undo** action | fixed |
| Existences (11) | Remove/add fails | error | "Something went wrong. Please try again." | backend/fallback |
| Scanner (12) | Too many OCR reads | error | "Too many reads, try again in a minute" | backend/fallback |
| Favorite Paints (6), Home (1), Existences (11) | Favorite/unfavorite a paint fails | error | "Something went wrong. Please try again." | backend/fallback |
| Account Settings (7) | Preference save fails | error | "Something went wrong. Please try again." | backend/fallback |
| Account Settings (7) | Account deletion fails | error | "Couldn't delete your account. Please try again." | backend/fallback |
| Admin Dashboard (8) | Paint/user action fails (edit, discontinue, role change, suspend) | error | e.g. "You don't have permission to do that" (Unauthorized) or the generic fallback | backend/fallback |
| Any authenticated action while signed out | Session expired mid-action | error | "Please sign in to continue" | backend/fallback |

- **Validation errors never appear here** — a 400 with field errors renders inline (`FieldError`) only, never also a toast, per the existing "don't double-show" rule in the [Global states](#global-states-apply-across-screens-dont-re-derive-per-screen) table above.
- **Every other successful mutation in the app** (favoriting a paint, admin edits, saving or deleting a recipe) relies on its own visible state change instead of a toast — per [error-handling-strategy.md](error-handling-strategy.md#success-toasts-opt-in-per-mutation-not-global), no MVP mutation needs a success toast.
- Copy here is illustrative for backend-driven rows — if [api-contract.md](https://github.com/TheIncredibleIllmo/colorly-api/blob/main/docs/api/api-contract.md) or a `ProblemDetails` response defines different exact wording for a given failure, that wording wins; update this table to match once it's confirmed rather than treating this as the source of truth for backend copy.

## i18n note for mockups

Every string mocked above needs an English **and** Spanish version considered before layout is finalized — Spanish UI strings commonly run 15-30% longer than English ("Preferred language" → "Idioma preferido", but some labels grow more). Design buttons/labels/nav items with headroom for that, not tightly fit to the English string length, per [localization-strategy.md](i18n/localization-strategy.md). Locale-prefixed URLs (`/en/...`, `/es/...`) don't change any layout — they're routing, not a visual concern. This applies to the [toast copy matrix](#toast--notification-designs) too — a toast's fixed-width container needs headroom for the longer Spanish string, same as any other label, and the fixed-string rows ("Your recipe conversion is ready", etc.) need an `es` translation same as any other UI copy.

## Figma handoff structure (recommended)

**Current file:** [Paint Recipe Manager — MVP Mockups](https://www.figma.com/design/AdcB25BI5XLuWr4LInPNyE/Paint-Recipe-Manager-%E2%80%94-MVP-Mockups) (single page). Updated in December 2026 to this spec: Colorly name, 5-tab navigation, no community screens, My Recipes, owner-only recipe detail, Favorite Paints, Existences (list, empty, desktop), and Match's Scan pot and Calibrating states. All Existences screens (list, empty, desktop; light and dark, plus the superseded scanner and manual-entry frames) sit together in the **Existences** section at the top of the canvas. Added on 2026-12-18, to the right of that canvas: the **Explore** section (brands, categories, paint list with filters, paint detail with bottles; mobile and desktop, light and dark), the **Admin** section (Brands with the brand dialog, Users with suspend and restore, Import, the paint form; desktop, light and dark), **Recipe conversion**, **Sign-in** (`/login`) and **Flows** (each new workflow step by step with its API calls, starting with how an Admin opens the Admin pages). Every Admin frame's top bar has the active **Admin** link (`NavLink / Admin`, `shield`), the phone Admin frames have the header shield, `DropdownMenu / Avatar / Admin role` holds the menu entry, and the original `admin` frames show the four tabs. The first tab is **Explore** (`compass`) everywhere. The original `home` frames (a flat search list) are superseded by the Explore section.

**Existences brought up to date on 2026-12-18.** `ExistenceRow` is a component set with `Favorite` (Off/On) variants: category in the subtitle, then a line with the finish tag and the pot count as a plain label ("1 pot"), heart and Existences box on the right (the stepper lives in the paint dialog); `PaintRow` has the same shape with the finish tag; one layout works at every width; the name and the subtitle are cut at two lines with an ellipsis; the trash icon and the `ScanPanel` are gone from the screen. The search, color chips and filter row come from the Explore frames. Layer names that still said `pi-…` (PrimeIcons) now say `lucide/…`.

**Restyled for shadcn/ui on 2026-12-18.** The **Design Tokens** variables now hold the values in [ui-styling-strategy.md](ui-styling-strategy.md#theme-the-design-tokens) (neutral surfaces, indigo accent, info/success/warning; Dark mode's border is white at 10%), and every frame binds to them, so a dark frame is the same frame with the collection's mode set to Dark. Type is **Geist**. Icons are **Lucide** components named `lucide/<name>` (the real `lucide-static` 1.94 SVGs, 2px stroke on a 24px grid, scaled to 1.33px at 16px), colored through their stroke. The shared pieces in **Components (Colorly)** carry their shadcn/ui names and anatomy: `Button` (`default`, `outline`, `ghost`, `destructive`; 36px, 10px radius), `Badge` (`info`, `success`, `warning`, `destructive`, `secondary`; tinted pills), `Input`, `Select`, `ToggleGroup / 3 options` and `/ Match mode` (outline, the pressed item muted), `Tabs / Admin` (muted list, active trigger on the background), `Checkbox`, `Switch`, `Progress`, and the Colorly compositions `PaintRow` and `ExistenceRow` (flat rows with a bottom border, as in the web app), `BrandTile`, `CategoryTile`, `ScanPanel`, `ScanResultCard` (cards: 14px radius, hairline border, no shadow), `Nav/BottomTabBar` and `FlowStep`. The paint detail panel is `Sheet / Paint Detail`, the avatar menus `DropdownMenu / Avatar / …`, and the toasts follow Sonner. The frames are hand-built to match shadcn/ui's `base-nova` style, not a shadcn Figma kit, so treat fine spacing as approximate and the code as the reference.


```
Colorly (Figma file)
├── 🎨 Design System        — color/type/spacing tokens (Design Tokens, Light + Dark), component set (shadcn/ui-matched)
├── 📱 Mobile · Light        — one frame per screen above, mobile breakpoint
├── 📱 Mobile · Dark          — same frames, dark theme tokens applied
├── 🖥️ Desktop · Light        — one frame per screen above, desktop breakpoint
├── 🖥️ Desktop · Dark          — same frames, dark theme tokens applied
├── 🔔 Toast                  — the single toast frame (info + error variants) from [Toast / notification designs](#toast--notification-designs), plus the copy matrix as frame annotations
└── 🧭 Flows                 — a few key user-journey flow diagrams (arrows between frames):
                                 camera color-match, create-recipe, sign-up-to-first-recipe,
                                 favorite-a-paint, scan-a-pot-into-existences
```

Four frame variants per screen (mobile/desktop × light/dark), not just two — see [Theming](#theming-lightdark-mode) above for why dark mode isn't optional polish here. In Figma, this should be a **theme swap on one underlying component set**, not four independently-drawn frames — if a dark frame needs manual touch-ups beyond swapping the theme's color tokens, that's a sign a screen used a hard-coded color somewhere instead of the theme, which is the exact mistake the [Enforcement rules](#enforcement-rules) are there to prevent.

**Exception: `match`'s desktop frame is a different screen, not a theme/breakpoint variant of the mobile one.** Per screen 2 above, desktop `match` is the QR hand-off panel, not a redesigned capture UI — name it `match-handoff` (desktop light/dark) to keep it from being confused with a responsive variant of `match` (mobile light/dark, the live capture UI) during Dev Mode handoff.

Name frames after the route (`home`, `match`, `recipes` (My Recipes), `recipes/[id]`, `recipes/new`, `favorites` (favorite paints), `existences`, `existences/scan` (phone only, like `match`), `account`, `admin`) and name components after their real code identifiers (`PaintRow`, `RecipeIngredientList`, `CameraCapture`) so that once Figma's Dev Mode MCP server is connected (see the setup steps discussed when this doc was requested), pulling design data back out maps cleanly onto the actual `features/{domain}/components/` files in [folder-structure.md](folder-structure.md) instead of needing a manual re-mapping pass.

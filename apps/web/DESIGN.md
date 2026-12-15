# Raydr design system (N7 Gara Signal)

Locked. Every page and screen in `apps/web` follows this file. Pages share one theme, type, accent and component
set; they differ only in composition. Tokens live in `src/app/tokens.css`; shadcn names map onto them in
`src/app/globals.css`.

## Read first

- Raydr is a free accelerator for open-source projects that serve the public, built by Christex Foundation in
  Freetown. It checks a repository against the nine indicators of the DPG Standard, turns gaps into tasks for
  contributors and lets funders back milestones. Readiness is an internal estimate, never DPG certification.
- Three audiences: maintainers (register a project, fix gaps), contributors (pick up tasks), funders (back
  milestones). Admins run the console.

## Colour (tokens only; never a literal colour, never a Tailwind palette colour like `amber-300`)

| Role           | Utility                                                                                 | Notes                                                |
| -------------- | --------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| Page           | `bg-background` (paper)                                                                 | cotton in light, indigo in dark (device setting)     |
| Raised surface | `bg-card` (paper-2), `bg-secondary`/`bg-accent` (paper-3)                               | one step per nesting level, never a card in a card   |
| Text           | `text-foreground` (ink), `text-ink-2`, `text-muted-foreground` (ink-3)                  |                                                      |
| Lines          | `border-border` (rule) for dividers; `border-field` for control edges (3:1)             |                                                      |
| Action         | `bg-primary text-primary-foreground` (marigold / indigo ink)                            | marigold is for the action and for "met" only        |
| Marigold text  | `text-signal-text`                                                                      | never `text-primary` for text                        |
| States         | `text-warn`/`bg-warn/8`, `text-error`/`bg-error/15`, `text-success`, `text-destructive` | warn is rust, not marigold                           |
| Indigo band    | add class `night` to a section                                                          | stays indigo in both modes; components inside follow |
| Morse marks    | `text-dye` (MorsePattern, the margin field)                                             | indigo dye on cotton; cotton on indigo               |

In dark mode the page is indigo, so `.night` bands go a step deeper (midnight) to keep the rhythm that light mode gets from indigo against cotton. Never set a band's colour by hand: add `night` and the tokens do it.

## Type

- Display (`h1`–`h3`, buttons, wordmark, numbers with `data-num`): Martian Mono via `font-display` / `font-heading`.
- Body, labels, captions, table heads, nav: Hanken Grotesk (`font-sans`, the default). Labels are sentence case,
  untracked, a step smaller. No uppercase tracked labels, no eyebrows above headings.
- Sizes: `text-[length:var(--text-display)]` (landing h1), `var(--text-display-s)` (page h1),
  `var(--text-section)` (section h2 on marketing pages: put `className="sections"` on `<main>`), `var(--text-title)`
  (bare `h2`/`h3` default). App screens: page title `text-2xl sm:text-3xl`, section heads `text-lg`.
- Martian Mono is wide: headings stay short (under ~8 words) and use `text-wrap: balance` (in base.css).
- Body 16px minimum for reading text; `max-w-[65ch]`.

## Shape and depth

- Radius: `rounded-card` (6px) for cards, panels, images; `rounded-control` (2px) for buttons, inputs, chips; `rounded-full` only for avatars, counts and dots.
- Flat: no drop shadows. Elevation is a surface step plus a `border-border` line.
- Controls: `Button` / `buttonVariants` from `@/components/ui/button` (variants default, outline, secondary, ghost, link,
  destructive; sizes sm, default, lg, xl). Marketing CTAs use `xl` (48px); app actions `default`/`lg`. Inputs use the
  `field` utility. Every control keeps hover, focus-visible, active, disabled.
- Text links: `underline decoration-signal decoration-2 underline-offset-4 hover:decoration-current`, never an arrow glued
  to the text without a gap.

## Brand pieces (reuse; do not redraw)

- `ReadinessSignal` (`@/components/brand/readiness-signal`): a project's readiness as Morse, one marigold dot per check met,
  dashes for the rest. The signature: use it wherever readiness shows, always beside the count in words.
- `MorsePattern` (`@/components/brand/morse-pattern`): the dyed cloth pattern; `cover` to fill a box. For empty states,
  stand-ins and bands. Never as a background behind body text.
- `Dit` (`@/components/brand/dit`): the mascot, moods idle/happy/thinking/concerned. One per screen at most, never decoration
  in a list.
- `PhotoSlot` (`@/components/brand/photo-slot`): owner photographs from `public/images` with a Morse stand-in.
- `Wordmark`, `SignalMark`: in `text-foreground`.
- `Reveal`, `CountUp`, `MeterFill`, `shouldPlay`, `EASE` from `@/components/motion`.

## Layout

- Public pages: container `mx-auto max-w-7xl px-5 sm:px-8`; section rhythm `py-[var(--section-gap)]`. Each section one
  idea and one composition family; never the same composition twice in a row; no three equal cards in a row; no
  split header (big heading left, small paragraph floating right) unless the right column carries a visual or control.
- App screens live in `WorkspaceShell` (sidebar + top bar, content `max-w-6xl`). A screen leads with what the person
  must do next, then the state, then history. Lists use rows with one divider style (`divide-y divide-border`), not
  boxes around every row. Long histories are capped with "show more", never a wall.
- Empty states: one sentence saying how to fill it, one action, optionally Dit or a small MorsePattern.

## Motion (public: expressive; app: quiet)

- `motion/react` for scroll (useScroll / useTransform / sticky scenes) and reveals; never `window` scroll listeners.
- Animate `transform` and `opacity` only. Every motion has a `prefers-reduced-motion` fallback that shows the final state.
  Content is visible with scripting off.
- App screens: state changes only (a check landing, a row added), no scroll scenes.
- The signal layer, site-wide (globals.css, end of file):
  - `<Wordmark animated>` sends the mark as Morse (dot, dash, dot key on, hold, fade). Used in the header, footer, app
    sidebar and admin. Exported GIFs for use outside the site: `public/brand/raydr-*.gif`.
  - `SignalField` (root layout): faint drifting Morse marks and grain behind everything, seen only in open space;
    marks near the pointer light in marigold. Sections that paint their own background cover it.
  - `PointerFx` (root layout): one pointer listener, mouse only. `data-spotlight` gets the pointer position for a glow;
    `data-magnetic` pulls a primary control a few pixels (the `translate` property). Use magnets on one or two actions
    per screen, never on forms.
  - `.card-fx` on a card that is a link: 3px lift plus the glow. `.glow-fx` on a panel that is not a link: glow only.
  - The header morphs from a bar into a floating pill after 40px of scroll (`HeaderShell`: the two backgrounds swap
    by opacity and transform); nav links share a gliding hover highlight.
  - Public pages carry no animation library: their motion is CSS (transitions, and scroll timelines for the landing
    scenes and the nine checks). The page-weight budget (e2e/weight.spec.ts, 220 KB of JS) depends on it; keep
    `motion/react` to app screens.
  - `PageTransition` wraps page content in the site, app shell and admin: a view transition keyed by path, so
    filters and form refreshes never animate.

## Copy

- Plain words, short. No em dashes or en dashes. No middle-dot meta strings on public pages. No invented numbers,
  quotes, logos or partners. "Raydr" in user-facing text; code, DB and env names keep "pipeline".
- All visible strings come from `messages/en.json` (next-intl). New strings get new keys; do not reword legal, consent or
  disclaimer text.

## Wiring (never break)

- Keep every URL, link `href`, form, field `name`, handler, server action, `id`, `data-testid`, `aria-*` relationship and
  the logic of every component. Recompose markup inside the component that owns it. Do not edit tests to pass.
- Do not delete files or routes. Unused old components may stay unused.
- Check with `pnpm -s typecheck` (in `apps/web`) and look at the screen in light and dark before calling it done.

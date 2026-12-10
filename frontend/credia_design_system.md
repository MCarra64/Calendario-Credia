---
name: "CREDIA — Calendario Ambiental"
description: "Editorial-playful mobile discovery design system for Fundación CREDIA, pairing organic booklet geometry and Honduran biodiversity photography with a crisp institutional palette."
---

## Overview

**CREDIA — Descubre la naturaleza cada día** is a mobile-first environmental discovery web app designed for visitors scanning QR codes at Fundación CREDIA (La Ceiba, Honduras) and nature enthusiasts exploring daily ecological celebrations.

Inspired by the editorial dynamism and daily-habit rhythm of **Nintendo Today**, the visual direction combines **Editorial Boldness** with **Organic Tactility**: oversized date compositions, asymmetric color blocks, overlapping circles and ovals from CREDIA's printed booklets, and the signature blue butterfly motif integrated directly with photography. The tone is warm, curious, modern, and distinctly non-institutional—feeling like a lively nature discovery companion rather than a formal portal.

**Target Polarity:** Light mode only, anchored on crisp white (`#FFFFFF`) and light gray (`#F2F2F2`) surfaces so tropical photography and institutional blues and greens stay vibrant.

## Colors

The palette uses Fundación CREDIA's exact institutional colors—Azul (`#2B88D9`), Celeste (`#80D2F2`), Verde (`#A2BF39`), Verde oliva (`#A2A63C`), and Gris claro (`#F2F2F2`)—without introducing any foreign brand hues. Neutral darks (`#1A1C1C`, `#151C25`) and tonal companions ensure WCAG AA contrast for all text and interactive controls.

- **Brand Accents (`azul`, `celeste`, `verde`, `verde-oliva`, `gris-claro`):** Used for asymmetric graphic blocks, overlapping oval/circle shapes, organic photo frames, and the blue butterfly motif. When placing text on `celeste`, `verde`, or `verde-oliva`, pair with dark neutral ink (`on-surface`) rather than white.
- **Interactive Primary (`light-primary` / `#0061A4` & `azul` / `#2B88D9`):** High-contrast blue for primary buttons and active navigation states.
- **Surfaces:** Crisp white (`light-surface`) as the main canvas, with `gris-claro` (`#F2F2F2`) and soft tonal containers (`azul-soft`, `celeste-soft`, `verde-soft`) creating editorial rhythm without heavy borders.

```yaml
colors:
  azul: "#2B88D9"
  celeste: "#80D2F2"
  verde: "#A2BF39"
  verde-oliva: "#A2A63C"
  gris-claro: "#F2F2F2"
  azul-soft: "#EAF1FF"
  celeste-soft: "#DEF4FF"
  verde-soft: "#FAFFE4"
  ink: "#151C25"
  light:
    primary: "#0061A4"
    on-primary: "#FFFFFF"
    primary-container: "#D1E4FF"
    on-primary-container: "#001D36"
    secondary: "#526600"
    on-secondary: "#FFFFFF"
    secondary-container: "#D0EF64"
    on-secondary-container: "#171E00"
    tertiary: "#006781"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#B9EAFF"
    on-tertiary-container: "#001F29"
    surface: "#FFFFFF"
    on-surface: "#1A1C1C"
    surface-container-low: "#FCFCFC"
    surface-container: "#F2F2F2"
    surface-container-high: "#E2E2E2"
    on-surface-variant: "#454747"
    outline: "#767777"
    outline-variant: "#C6C6C7"
```

## Typography

**Poppins** is the sole typographic family across the entire CREDIA digital platform (mobile and desktop), never paired with any other typeface. Its full weight range from Light (300) to Black (900) builds an expressive, modern editorial hierarchy:

- **Poppins Black (900):** High-impact graphic headlines and oversized hero date numerals (`display-black`).
- **Poppins ExtraBold (800):** Main titles and featured dates (`display-lg`, `headline-lg`).
- **Poppins Bold (700):** Module titles and card headings (`title-lg`, `title-md`).
- **Poppins SemiBold (600):** Section headers (`headline-md`).
- **Poppins Medium (500):** Subtitles, navigation labels, buttons, and category tags (`label-lg`, `label-sm`, `mono-sm`).
- **Poppins Regular (400):** Paragraphs and descriptions (`body-md`).
- **Poppins Light (300):** Secondary information and complementary texts (`body-sm`).

```yaml
typography:
  display-black:
    fontFamily: "Poppins"
    fontSize: 56px
    fontWeight: 900
    lineHeight: 58px
    letterSpacing: -1.5px
  display-black-mobile:
    fontFamily: "Poppins"
    fontSize: 32px
    fontWeight: 900
    lineHeight: 36px
    letterSpacing: -0.8px
  display-lg:
    fontFamily: "Poppins"
    fontSize: 48px
    fontWeight: 800
    lineHeight: 52px
    letterSpacing: -1px
  display-lg-mobile:
    fontFamily: "Poppins"
    fontSize: 30px
    fontWeight: 800
    lineHeight: 34px
    letterSpacing: -0.5px
  headline-lg:
    fontFamily: "Poppins"
    fontSize: 34px
    fontWeight: 800
    lineHeight: 40px
    letterSpacing: -0.6px
  headline-lg-mobile:
    fontFamily: "Poppins"
    fontSize: 26px
    fontWeight: 800
    lineHeight: 32px
    letterSpacing: -0.4px
  headline-md:
    fontFamily: "Poppins"
    fontSize: 22px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: -0.2px
  title-lg:
    fontFamily: "Poppins"
    fontSize: 18px
    fontWeight: 700
    lineHeight: 24px
    letterSpacing: -0.1px
  title-md:
    fontFamily: "Poppins"
    fontSize: 16px
    fontWeight: 700
    lineHeight: 22px
    letterSpacing: -0.1px
  body-md:
    fontFamily: "Poppins"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 23px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Poppins"
    fontSize: 13px
    fontWeight: 300
    lineHeight: 19px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Poppins"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0.1px
  label-sm:
    fontFamily: "Poppins"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.3px
  mono-sm:
    fontFamily: "Poppins"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.4px
```

## Layout & Spacing

Designed mobile-first for a `390px` viewport (QR-code scan entry) with generous touch targets (`>= 44px`) and comfortable thumb-zone navigation at the bottom. Content flows in asymmetric vertical modules separated by `24px`–`32px` section rhythm, avoiding repetitive uniform card grids.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 40px
  page-margin: 20px
```

## Elevation & Depth

Depth is achieved through **overlapping organic layers and tonal color blocks** rather than heavy drop shadows. Photographic cutouts sit over or beside solid institutional color shapes (`azul`, `celeste`, `verde`, `gris-claro`), with subtle ambient lift reserved only for the floating bottom navigation dock.

## Shapes

CREDIA's booklet identity relies on **contrasting organic geometry**: pill buttons (`9999px`), oversized editorial ovals (`rounded-oval` / CSS `border-radius` ellipses), overlapping circles, and asymmetric rounded blocks (`24px`–`32px`) paired with crisp photographic cutouts.

```yaml
rounded:
  sm: 8px
  DEFAULT: 16px
  md: 20px
  lg: 24px
  xl: 32px
  full: 9999px
```

## Motion & Micro-interaction

Interactions feel buoyant and organic, inspired by playful daily-reveal cards. Tap feedback is immediate (`120ms`), while featured celebration reveals decelerate smoothly (`260ms`).

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 260ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 160ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone:** Warm, curious, inviting, and nature-proud in natural Latin American Spanish (Honduras). Never dry, bureaucratic, or overly academic.
- **Capitalisation:** Sentence case for headings, buttons, and navigation labels.
- **Action Labels:** Inviting verb phrases such as «Descubrir celebración», «Ver especie», «Explorar guía».
- **Dates:** Clear, celebratory Spanish format (e.g., `08` / `DIC` / `Día de la Biodiversidad del Caribe`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`

## Do's and Don'ts

- **Do:** Integrate ovals, overlapping circles, and the blue butterfly motif directly with photographs and asymmetric color blocks so they feel part of the editorial composition.
- **Do:** Use custom linear `<svg>` icons for the bottom navigation (`Inicio`, `Calendario`, `Explorar`, `Recursos`).
- **Don't:** Introduce any brand colors outside `#2B88D9`, `#80D2F2`, `#A2BF39`, `#A2A63C`, `#F2F2F2`, white, and neutral darks.
- **Don't:** Use generic repeated card grids, cliché decorative leaf vectors, heavy gradients, or `backdrop-blur` glassmorphism.

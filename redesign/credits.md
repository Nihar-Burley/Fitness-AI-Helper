# Credits and licences

## Fonts (Google Fonts, loaded from fonts.googleapis.com in the prototype)

| Font | Use | Licence |
|---|---|---|
| Outfit | Headings and figures (v2, current) | SIL Open Font License 1.1 |
| Manrope | Body and UI text (v2, current) | SIL Open Font License 1.1 |

v1 (archived): Big Shoulders Display, IBM Plex Sans, JetBrains Mono (all SIL OFL 1.1).

v1 style tiles only: Newsreader, Geist, Geist Mono, Bricolage
Grotesque, Manrope (all SIL OFL 1.1).

For production, self-host with `next/font/google` (no runtime request, no layout shift).

## Icons

Lucide (ISC licence): path data inlined as an SVG sprite, one set, 2 px stroke. The app already
uses `lucide-react`.

## Imagery

None. The prototype uses designed placeholders (neutral tile + initials, with a play marker where
the real app has a loop video) instead of stock photos. Real exercise media comes from the existing
RepDB import (see the repo's data pipeline and its licence terms). The existing landing-page photos
(`public/images/home/*.jpg`) are not used in the redesign.

## 3D / animation assets

None used. Task screens deliberately have no 3D (see 03-review.md).

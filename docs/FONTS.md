# Fonts

Spark uses Satoshi (Indian Type Foundry, ITF Free Font License). The licence allows embedding it in an app but forbids
distributing the font files, including through a public repository, so `assets/fonts/` is git-ignored.

To set up a fresh clone:

1. Download "Satoshi" from https://www.fontshare.com/fonts/satoshi and unzip it.
2. Copy `Satoshi-Regular.ttf`, `Satoshi-Medium.ttf`, `Satoshi-Bold.ttf` and `Satoshi-Black.ttf` (from `Fonts/WEB/fonts`)
   into `assets/fonts/`. Do not edit, subset or convert them.

Satoshi has no 600 or 800 weight. The app maps 600 to Bold and 800 to Black, the same fallback a browser applies in the
design canvas.

A cloud build (EAS) only receives committed files, so it will not have the fonts. Build locally, or ask before changing
how fonts are supplied.

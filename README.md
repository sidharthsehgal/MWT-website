# MyWunderTale website

Static site for https://mywundertale.com: no framework and no build step. The
pages are plain HTML with inline CSS. The app's code, story content and the
scripts that generate this site's images, audio and legal text live in the
app repository (`MyWunderTale`, folder `MyWunderTale/`). Check out both repos
side by side:

```
GitHub/
  MyWunderTale/            app repo (scripts live in MyWunderTale/scripts/)
  MyWunderTale-website/    this repo
```

## What's here

| Path | What it is |
|---|---|
| `index.html` | Home page: hero (with the working sample player, `#listen`, in front of the library screenshot), how it works (three steps), features (personalized, Story of the Day, then offline and privacy side by side), "a story for every mood" (`#library`: a shelf of 18 story covers, free stories and earlier Stories of the Day marked Premium, then three library points), bedtime controls, pricing (a Free overview, then the Premium card `#premium` with what it adds), FAQ. Inline CSS, JSON-LD (app, offers, audio sample, FAQ). Phones get jump links under the header and a sticky store bar. |
| `free-month.html` | Landing page for the Meta ads' Cyber Monday offer (`/free-month`): logo and tagline, store buttons, the "Cyber Monday deal" "One month of Premium access FREE" offer (wording follows `Marketing/Ads/thanksgiving-2026/free-month-*` in the app repo), how to claim it (download, then Settings › Premium), and the subscription fine print. Not indexed and not in the sitemap. **For each campaign, change the "Ends …" line and `data-offer-ends` on `<main>` together**: after `data-offer-ends` the page shows an "offer has ended" note instead of the offer. Analytics (after consent) records the page view, section views (`offer_brand`, `offer_deal`, `offer_claim`), scroll and time milestones, and `store_click` with `placement` `offer_top` or `offer_claim`. Use ad URLs like `https://mywundertale.com/free-month?utm_source=meta&utm_medium=paid_social&utm_campaign=cyber_monday_2026&utm_content={{ad.name}}`: Google Analytics reads the UTMs as the session's source, and `site.js` copies them into the store links (Play `referrer`, App Store `ct`). |
| `get.html` | Target of the desktop QR code (`/get`): sends iPhones to the App Store and Android phones to Google Play; not indexed. `assets/qr-get.svg` is its QR code. |
| `privacy.html`, `terms.html` | Privacy Policy and Terms of Use, served at `/privacy` and `/terms`. The sections between the `<!-- legal:… -->` markers are generated; don't edit them by hand. |
| `_legal/` | Website-only legal sections (website visits and analytics; website terms), inserted into the generated pages. Edit these by hand. Not indexed (`robots.txt`, `X-Robots-Tag`). |
| `assets/site.js` | Shared script: cookie consent and Google Analytics, store-link tagging, the sample player, engagement events. |
| `assets/screens/`, `art/`, `covers/`, `brand/`, `fonts/`, `share-preview.jpg` | Generated images and fonts. `mywundertale-share-preview.png` is the source for the share image and bedtime art. |
| `assets/audio/sample-fridge-magnet.m4a` | Generated story sample (the free story *Maya, Leo, and the Fridge Magnet Mystery*, 0.75x). Its timings are written into `index.html` (`data-start` on each `data-s` span of the hidden `#sample-transcript`) by the same script. |
| `llms.txt`, `sitemap.xml`, `robots.txt`, `site.webmanifest` | Search and AI-assistant discovery files. Hand-edited. |
| `_headers`, `vercel.json` | Security and cache headers (both kept in step). |

## Regenerating content (run from the app repo's `MyWunderTale/` folder)

```bash
# Screenshots, artwork, covers, share image, icons, fonts
python -m pip install pillow fonttools brotli
python scripts/build_landing_page_assets.py

# Narrated "Listen" sample (needs the extracted Kokoro model, see the app's CLAUDE.md)
python -m pip install sherpa-onnx==1.13.2 numpy soundfile imageio-ffmpeg
python scripts/build_landing_page_sample.py

# Privacy Policy and Terms of Use, from lib/core/legal/legal_documents.dart
python scripts/sync_website_legal.py          # rewrite the pages
python scripts/sync_website_legal.py --check  # exit 1 if out of date
```

All three find this repo next to the app repo, or take `--site <path>` (or the
`MYWUNDERTALE_WEBSITE_DIR` environment variable).

- Screenshots come from `assets/ios-store/<version>/raw/` in the app repo; the
  file mapping is the `SCREENS` table in `build_landing_page_assets.py`. When a
  new store set is captured, update that table, re-run, and update the alt
  text in `index.html` to describe the new screens.
- If the sample changes, update `SEGMENTS` in the sample script (dumped from
  the app's `TextPreprocessor`, as its docstring explains), the hidden
  `#sample-transcript` in `index.html` (one `<span data-s="N">` per segment,
  each tag on one line), the player's title and first line, and the
  `AudioObject` in the JSON-LD (transcript and duration). Then re-run the
  sample script; it rewrites the `data-start` times and stops with an error
  if the transcript doesn't match its segments.
- After any change to the app's legal text: run the sync, review the diff,
  and publish. The app links to `/privacy` and `/terms`, so the site must
  match the version the app asks parents to accept.

## Rules for content

- Describe only features that are live in the store build.
- The core sections (hero through bedtime controls) don't mention prices.
  Premium appears only in the pricing section, the FAQ, and the story shelf's
  badges and note.
- Keep these in step when prices or plan contents change: the pricing cards,
  the FAQ (HTML and the FAQPage JSON-LD), the `offers` in the
  MobileApplication JSON-LD, and `llms.txt`. Free vs Premium limits come from
  the app (`AppConstants` profile limits, `VoiceRegistry`, daily-story rules).
- Anything `assets/site.js` collects must be described in
  `_legal/privacy-website.html`.
- Every section shows the app screen for the feature it describes, and each
  screenshot appears once. The captures use one family (Maya, Leo and Mom) and
  live in the app repo's `Marketing/website-files/` (A to I), plus three from
  the 1.0.2 store set. The `SCREENS` table in `build_landing_page_assets.py`
  maps them to these files:
  - hero, behind the sample player: `library-colorful` (G)
  - steps: `setup` (A), `library-free` (B), `player-start` (C)
  - personalized: `name-check` (D, an Android capture) and `player` (7.png,
    The Night Train)
  - Story of the Day: `daily` (3b, the reminder) with the `daily-banner` card
    (E, cropped above the free family's Premium box)
  - bedtime controls: `player-sleep-timer` (F)
  - Premium card: `ipad-premium-library` (J2's status bar, J1's header with
    the Premium badge, then J2's grid and nav bar; iPad 1640 x 2360) with
    `premium-library` (H2's header joined to H1's ribbon covers) in front
  - `free-month.html`: `library-playing` (6.png, the screen in the Meta ads)
  The 1.0.2 `library-*` and the `favorites`, `names`, `offline`, `privacy`,
  `search` and `themes` files, and `assets/art/bedtime-scene-*` (the removed
  "best part of their day" band), are used only by the previously published
  `index.html`; delete them once the new one is published.
- The story shelf mixes free stories with Stories of the Day that have
  already run (gold award badge = Premium, like the ribbon in the app; all
  playable during the 7-day trial), so a family can find every one in the app. Only use released
  stories, and only daily stories whose day has passed; unreleased Premium
  stories never go on the shelf. Covers come from `LIBRARY_COVERS` in
  `build_landing_page_assets.py` (cropped 4:3 like the app's cards, in
  `assets/covers/library/`); titles and theme labels are in `index.html`, in
  the same order. 18 cards, 6 across on desktop; 16 at 4 across, 18 at 3
  across, and the first 10 at 2 across on phones.
- The sample player (`.iphone` in the hero) copies the app's player screen:
  iPhone 16 Pro proportions (a 402 x 874 point screen scaled with `--w`) and
  the measurements, colors and icons of `lib/features/player/` (story text
  on). When the app's player changes, change it here too. Only Play works;
  every other control has `data-demo` and shows "Feature available in the
  app" beside it until the next tap. Play pulses until it is first used. The
  speed shown must be one the app offers (`kNarrationSpeeds`), and the clip
  must be built at that speed. The theme chips are labels. Don't add timed
  popups.
- Keep sections from looking alike. The small gold label (`.kicker`) is used
  only on Story of the Day, Pricing and the Premium card. Other sections use prose, the two-column
  `.promises` block (offline, privacy) or the `.specs` list (bedtime
  controls). Don't bring back icon-card grids, floating badges on the hero
  phone, or a search-engine "What is" block; the FAQ and its JSON-LD cover that.
- Write like a parent talking to a parent: concrete moments ("slip out to do
  the dishes") over adjectives ("thoughtful", "seamless", "restful").

## Previewing

All references are relative (`assets/...`, `privacy.html`, `./#pricing`),
never root-relative (`/assets/...`), so the pages work when opened straight
from disk, on a local server, and on preview URLs under a sub-path. Links point
at `privacy.html` and `terms.html`; the host redirects those to the clean URLs
`/privacy` and `/terms`, which are the canonical ones. Opening the files from
disk works for checking layout and the sample; only the font preload hints
are blocked there (the fonts still load).

After publishing, check: the pages and `/privacy`, `/terms` load; the sample
plays; Lighthouse scores; the structured data in Google's Rich Results Test;
and that no request goes to Google before you accept the cookie banner.

## Hosting

Cloudflare sits in front of the site and serves clean URLs (`/privacy.html`
redirects to `/privacy`). Bump the `?v=` query on `assets/site.js` in all
three pages when that file changes, because assets are cached for a day.

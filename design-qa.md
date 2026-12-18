# Brisbane waterfront design review

## Findings

All P1 and P2 issues found during review were fixed. The final review found no P0, P1 or P2 issues.

| Pass | Finding | Change and evidence from the next pass |
| --- | --- | --- |
| 1 | P2. The blue title line was too narrow, and the main action inherited a pill shape. | Adjusted the DM Sans size, weight and tracking on the second line. The cursor now falls around x550. The square-cornered action measures 257 × 59 px at x1117, y227, against 258 × 59 at x1114, y227 in the target. |
| 1 | P2. On a 1366 × 768 laptop the tower spire touched the last letter in Community. | Gave wide landscape layouts a smaller first line. Recaptured at 1151, 1366, 1536 and 1920 px. The spire clears the title. |
| 2 | P2. At the ends of the ferry route the caption could run outside the viewport by up to 29 px. | Applied a horizontal correction based on the projected boat position. The two ends of the route now leave at least 11 px in the tested 320–1440 px range. |
| 2 | P2. Small phone screens cut off the bottom of the pause button. The original gallery crop cut people out of the opening group shot. | Fit the river to the space between the invitation and the controls. Retested 320 × 625, 360 × 740, 375 × 667 and 600 × 800. The 390 px gallery now displays the full-width group portrait at its original 2.33 ratio. |

## Visual target and captures

The first concept provided the desktop composition. Its local source is `~/.codex/generated_images/01a267f4-78b3-79c3-a36d-57285ff87c58/exec-cddb2793-cab6-41f2-9b57-a1c9f260c582.png`. The [existing site](https://codex-brisbane-community-website.peterdchan2017.chatgpt.site/) supplied the identity and content. [muShenzhen](https://mushenzhen.xyz/) informed the city panorama, navigation, section dividers and staggered photography.

[Desktop capture](design-qa/desktop.webp) · [Phone capture](design-qa/mobile.webp)

The production build was captured at the top of the page, with fonts loaded, the menu closed and the animation running. The target and desktop capture both measure 1586 × 992 pixels. The browser viewport was 1586 × 992 CSS pixels at device scale 1. The mobile adaptation measures 390 × 844 at scale 1. Neither capture needed density correction.

![Browser capture of the implemented homepage](design-qa/desktop.webp)

## Comparison

Compared target and implementation side by side in one 3172 × 992 image. Also reviewed aligned pairs at original resolution for the header (1586 × 88), heading (1000 × 272), event action (475 × 179) and river (620 × 250).

- **Typography.** The self-hosted variable DM Sans uses weights 580 and 605 for the main lines. The local clock uses the existing monospace stack. The header, two-line desktop title, mobile three-line title and action labels stay readable without truncation. Small glyph and antialiasing differences are expected.
- **Spacing.** The header rule sits at y82 with 58 px gutters at the reference width. The invitation sits to the right in the open sky. The phone layout stacks it before the illustration and retains the Our story shortcut.
- **Colour.** The site's original CSS values take precedence over the slightly different blues in the concept. Blue remains `#194bff`, ink `#101116`, paper `#f9fafc`, grey `#515967` and rule `#d7dce5`. The dark artefacts section remains `#0c1427`.
- **Images.** The generated background contains only the city, river and ribbons. The live ferry, its wake, moving wheel cabins, light points and foreground current are rendered separately. Fine bridge lines and the skyline stay sharp at the target width. The boat heading, highlights and clock change over time. The community gallery and organiser portraits use the existing photographs.
- **Content.** The headline, tagline, chronological recaps, local July wording, eight-photo sequence, external channels, Code of Conduct and independence notice are intact. The empty calendar state links to Luma. The event registration state is covered by a fixture.

## Verification

- [x] Checked the production build and single-file offline export locally. All six Node tests passed.
- [x] Inspected desktop, tablet and phone renderings. Checked for horizontal overflow across 320–2560 CSS pixels.
- [x] Exercised navigation, menu dismissal, sticky-header anchors, four expandable recaps, keyboard activation and touch selection of the ferry, gallery scrolling, swiping, focus restoration and the artefact carousel.
- [x] Used isolated test data for admin sign-in and sign-out, an HTML deck preview and a repository. Verified channel URLs against the configuration without joining groups or registering.
- [x] Checked animation pause and resume, reduced motion, WebGL loss and recovery, WebGL disabled, and JavaScript disabled. The archive and project links remain readable without the scene.
- [x] Ran axe on the public page at desktop and phone sizes with zero reported violations. No uncaught page exceptions or application console errors were observed. Chromium emitted GPU readback warnings during screenshot capture and an iframe policy warning for the same-origin test slide.

The 1440 × 900 production sample recorded about 60 animation callbacks per second over 2.5 seconds. A second run at 390 × 844 with device scale 2 averaged 59 callbacks per second while the ferry visited all four event links. Moving the scene off screen stopped its progress. These are headless Chromium samples with software WebGL. Physical devices, Safari and third-party sign-ins or embedding policies were outside the local run.

final result: passed

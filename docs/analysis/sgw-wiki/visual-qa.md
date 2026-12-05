# Visual QA: every page is looked at before it counts

> **Type:** Explanation and specification (design; nothing built)
> **Audience:** The wiki architect, `page-designer`, `design-reviewer`, `infra-dev` and the new `visual-qa` agent
> **Last updated:** 2026-12-05

The owner's rule: Playwright visual views and inspections are **required** whenever anyone authors content, and every page must be properly viewable on desktop and mobile, wide and narrow, landscape and portrait.

Confidence tags: **high** means documented Playwright or MediaWiki behaviour; **medium** means documented but not tried here; **low** means design.

## 1. The viewport matrix

| Project | Viewport (CSS px) | Engine | Stands for |
|---|---|---|---|
| `desktop-wide` | 1920 × 1080 | Chromium | Desktop monitor |
| `desktop-ultrawide` | 2560 × 1080 | Chromium | Very wide screens: line length and empty space |
| `desktop-narrow` | 1280 × 720 | Firefox | Small laptop, half-screen window |
| `tablet-portrait` | 768 × 1024 | WebKit | iPad-class portrait |
| `tablet-landscape` | 1024 × 768 | WebKit | iPad-class landscape |
| `phone-portrait` | 390 × 844 | WebKit, iPhone device descriptor (touch, device scale 3) | Most phones |
| `phone-landscape` | 844 × 390 | WebKit, same descriptor rotated | Phone held sideways: very little height |
| `phone-small` | 360 × 740 | Chromium, Android descriptor | Small Android phones, the narrowest case |

Each project runs in **both colour modes**: dark (the default, D-W22) and light. That is 16 renders per page. Playwright's device descriptors set the viewport, user agent, touch and scale together; landscape descriptors exist for the common phones. *High (Playwright projects and device descriptors); medium for the exact landscape key names, which come from third-party guides: check `Object.keys(devices)` in the pinned Playwright version before writing the config.* Wikimedia's own visual tool, Pixel, runs BackstopJS with axe-core in pinned Docker images and calls itself an experimental proof of concept; the lesson taken from it is to pin fonts and browser in one Linux container. *Medium.* WebKit on Linux is close to Safari but not identical, so one manual check on a real iPhone happens at each skin release. *Medium.*

## 2. What every render is checked for

Screenshots alone catch only what a human or a model notices. Each render also runs deterministic inspections, and any failure blocks the step.

| Check | How | Why |
|---|---|---|
| No horizontal page scroll | `document.documentElement.scrollWidth <= innerWidth` | The most common mobile break: a wide table or infobox |
| Wide tables scroll inside themselves | Every `table.wikitable` wider than the viewport sits in a scroll wrapper | Same |
| Infobox placement | On viewports under 720 px the infobox renders above or inside the lead, full width | Citizen and mobile layout |
| Accessibility | axe-core with the WCAG 2.2 AA rule set, in both colour modes | Contrast was promised for both modes (D-W21, D-W22) |
| Tap targets | Interactive elements at least 24 × 24 px on touch projects (WCAG 2.2, 2.5.8) | Phones |
| Images | Every `img` has loaded (`naturalWidth > 0`) and has alt text or is marked decorative | Broken icons and missing alt text |
| Render errors | No `.scribunto-error`, no "Template loop detected", no `.error` spans, no tracking categories for broken files, broken references or parser errors | Lua and template mistakes that still save |
| Headings | One `h1`; heading levels do not skip | Screen readers and the TOC |
| Console | No JavaScript errors on the page | Gadgets and extensions |
| Weight | Page HTML and images under a set budget on `phone-small` | Phones on slow links |

*High (the techniques), low (the thresholds, which the first build campaign tunes).*

Static renders miss whatever only happens when someone uses the page. Added after the [design review](design-review.md), these run on the review wiki for template and skin PRs, and on the live wiki before launch (gate 9):

| Workflow check | How |
|---|---|
| Keyboard only | Tab through the page: every link, button and form field reachable in a sensible order, focus always visible, no keyboard trap; the skin's menus and search open and close with the keyboard |
| Zoom and text size | 200% browser zoom and 400% at a 1280 px window (WCAG 1.4.4, 1.4.10): no lost content, no two-axis scroll except in tables |
| Search | Type a known page name: suggestions appear, Enter reaches the page, no results shows a helpful page |
| Sign-in | Both providers on the review wiki's test apps: the button works, the return lands on the starting page, a denied consent shows a message |
| Edit | A test account opens VisualEditor and source edit, saves a change, sees it live; an edit conflict shows the conflict screen |
| Upload | A test account uploads a file, sees it in the queue, and a moderator approves it; before approval the file is unreachable (gate 13) |
| Feedback | A test report on `Feedback:` saves, shows its acknowledgement at once, and appears in the moderator queue |

*High (the WCAG criteria), low (the scripts).*

## 3. Where it runs

### 3.1 Content (every page an agent or the pipeline authors)

```text
page-enricher -> fact-checker + style-reviewer
  -> visual-qa: render the draft on the review wiki, 16 renders, inspections
       inspection failure -> fix note back to the drafter (counts as a review pass)
  -> design glance: the reviewer model looks at the phone-portrait and desktop-wide
     screenshots and flags anything that reads badly (cramped lead, giant image, empty infobox)
  -> publisher (script) publishes the approved hash
  -> post-publish check: the same inspections against the live page, read-only
```

- **The review wiki** is a container copy of the wiki with the templates, modules and skin from `main` and a small seeded dataset. It renders drafts without saving anything to the live site. CI starts it from the same image as production, so a draft is judged with exactly the templates it will meet. *Low (design).*
- **Human edits are checked after they save.** A nightly job renders every page changed that day, live and read-only, and the patrol digest lists any page that fails an inspection. A human author is never blocked by the check; an agent author always is. *Low (design).*

### 3.2 Templates, modules and the skin (PRs, D-W14)

- Pixel comparisons with Playwright's `toHaveScreenshot` against committed baselines of a **specimen set**: one page per article type, the main page, and edge cases (a 60-character item name, an infobox with every field empty, a 50-row table, a page with no image, right-to-left text in a quote).
- The required CI check renders the specimen set across the full matrix. A changed baseline needs the design reviewer's approval and the new images in the PR.
- Specimen pages use **placeholder images**, never game screenshots or icons, so the committed baselines contain no game assets (D-W7). Screenshots of real content pages are CI artifacts only and expire.

*High (Playwright snapshot testing), low (the specimen list).*

## 4. Making screenshots stable

| Problem | Setting |
|---|---|
| Animations and transitions | `animations: 'disabled'` in the screenshot options; `reducedMotion: 'reduce'` |
| Fonts differ between machines | Run in the pinned official Playwright container image; the skin self-hosts its fonts; wait for `document.fonts.ready` |
| Timestamps, "last edited", view counts | `mask` those selectors |
| Page previews and pop-ups | Disabled for screenshot runs |
| Tiny anti-aliasing differences | `maxDiffPixelRatio` of about 0.01, tuned per project |
| Data changes | The review wiki loads a fixed dataset; live checks use inspections only, never pixel comparison |

*High (Playwright options), low (the values).*

## 5. Who does it

| Agent | Model | Job |
|---|---|---|
| `visual-qa` (new) | none (a script) | Runs the Playwright suite on a draft or a PR, collects the inspection and workflow results and the screenshots, writes the report |
| `design-reviewer` (existing) | Sonnet, read-only | Reads the screenshots for template and skin PRs and approves or rejects baseline changes |
| `page-enricher` or the reviewer | Sonnet | The design glance on content screenshots (§ 3.1) |

The visual-QA step becomes **launch gate 9** in [security-design.md](security-design.md): the matrix and the inspections run green on the specimen set, and the workflow checks in § 2 pass, before the wiki opens. *Low (design).*

## 6. What is not tested

- Citizen's actual behaviour at each width, and how its infobox and table handling meets the inspections.
- Run time: 16 renders per page multiplied by a large page batch. The pipeline may need to render the whole matrix only for the first page of each article type in a batch, and two projects (`phone-portrait`, `desktop-wide`) for the rest. The first content campaign measures it.
- How reliably a model's "design glance" catches layout problems that the inspections miss.

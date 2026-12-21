# Changelog

All notable changes to this repository are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this repository adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.6.0] - 2026-12-21

### Added

- The website publishes the privacy policy and the terms of use of MemorySmith, in pt-BR at `/pt/privacy` and `/pt/terms` and in en-US at `/en/privacy` and `/en/terms`, linked from the footer of every page (RN-SITE-002, #38). The policy says, under the LGPD, who the controller is and how to reach them at `privacy@memorysmith.app`, which personal data the product keeps, why, for how long, with whom it is shared and how a person exercises their rights, and commits that MemorySmith keeps no personal data a person cannot see, but for technical operation records holding internal identifiers only, deleted after 30 days. The footer says `Version` on a page in English.

### Changed

- A path with no extension is answered with the `index.html` of its folder, so each page has an address of its own, and an address the website does not hold answers the home page with a `404` instead of a `200` (#38). `ARCHITECTURE.md` records why in ADR-005.
- `SDLC.md` §2.1, §4, §5 and §9, `AGENTS.md` §4 and `ARCHITECTURE.md` §4: a security finding is a draft private Security Advisory, never an issue, a pull request, a commit message or a document, as MemorySmith's own `SDLC.md` §2.1 says (#36). A vulnerability of a dependency that `pnpm audit` reports is one too, one advisory per dependency to bring up. It enters a cycle by the owner's go-ahead written in it and by its GHSA identifier in the description of the version's milestone; its fix lands on that milestone's release branch, under `Security`, citing neither an issue nor the advisory; and it is closed, not published, once the version that carries the fix is released, which delivers it to production.
- `scripts/setup-repo.sh` turns private vulnerability reporting on, and reports it already in place when it is; run here, it turned the reporting on (#36). `README.md`, `ARCHITECTURE.md` §4 and `AGENTS.md` §6 list it among the settings the script applies.

## [0.5.0] - 2026-12-14

### Changed

- The website lives in an AWS account of its own, `063154399596`, in the organization that gives each workload and environment an account, instead of the application's production account (memorysmithapp/memorysmithapp#674). It answers from a zone of its own, `www.memorysmith.app`, created by hand in that account and delegated from `memorysmith.app`, and writes nothing in a zone of the application. `MemorysmithSiteGithubDelivery` declares the account's GitHub OIDC provider with the delivery role, instead of trusting the application's, and the role deploys through the account's own bootstrap. `ARCHITECTURE.md` says which account the website lives in and how it is brought up, in ADR-004 (#34).

## [0.4.0] - 2026-12-04

### Changed

- The website is redesigned from scratch, keeping the MemorySmith symbol and its particle effect (#27). Its sections tell one story: the hero, the problem revealed word by word, how it works in four steps followed by a product window on a desktop and a card per step on a phone, a bento of six capabilities, who it is for, the Visual and Markdown views of a note, the connect guides, the questions and the close (#28).
- The 3D background forms the symbol only at the hero and at the close and scatters it into grain over the whole page between them, on a damped spring driven by the scroll; the grain drifts with the pointer, the symbol turns slightly, its particles are crisp on a phone and on a desktop, and the grain fades behind the text that sits on it (#29).
- Text reads over the background: cards are frosted, the background is a lighter navy, the secondary text is lighter, text on the background carries a soft halo, and the problem paragraph is smaller (#30).
- On a phone the page feels native: hover only where a fine pointer exists, no tap highlight, controls that do not select text, a card per step instead of a sticky window, and calls and tabs that fill the width (#31).
- The Drive tile shows file cards with thumbnails, the text-glyph icons are line icons, and the calls to action say "Em breve" instead of "Assinar" (#32).

### Removed

- The hero's carousel, and the section of models with its carousel and pictures (#28).

## [0.3.2] - 2026-11-24

### Changed

- `SDLC.md` and `AGENTS.md` §4 bring in three rules of `memorysmithapp-template` v0.5.3 and v0.5.4. Each repository stands on its own: a problem found in another repository is registered there, as one issue, with no sub-issues elsewhere, replacing the registration of a gap at its origin (§2). A cycle is planned from every open issue, reviewed with the owner before the work starts; leaving one out, or moving it to a later version, is the owner's decision with a reason (§2). Delivering is the owner's decision: running *Release* by hand on a tag, or a `cdk deploy`, needs the owner's go-ahead in the session, which a go-ahead to implement is not (§8) (#18).
- The website's two carousels have no pause button: the hero gains previous and next arrows beside its dots, the arrow keys and a swipe, the carousel of models carries its arrows over the edges of the image, which follows the finger or the mouse while dragged, and the first manual change stops the automatic rotation for good, which with the pause under the pointer or the focus and under less motion keeps WCAG 2.2.2 without the button (#23).
- The website's hero has no floating card over the product screen: it repeated what the chat beside it shows and, on a phone, took room before the app window (#20).
- On a phone, the 3D background's symbol is dimmer behind the hero's headline, which it competed with; the desktop does not change (#24).
- On a phone, the 3D background's symbol is sharp: it is drawn at the screen's real density, up to 3x, instead of a 2x canvas the browser stretched, and its particles have a crisper edge, with their brightness lowered to match; the desktop does not change (#21).
- On a phone, the 3D background no longer stalls the page after a fast scroll: its canvas follows the large viewport and is resized only when its size really changes, not when the address bar shows or hides, the page's height is kept instead of read on every frame, and a phone draws without MSAA at 30 frames per second, with the easing computed from time so the symbol keeps its pace; the desktop does not change (#25).

### Fixed

- On a desktop, the 3D background no longer stalls the page: a window being resized rebuilt its 2x drawing buffer on every frame, in stalls of 50 to 130 ms, and it is now rebuilt once the resize has settled; the symbol is built and the background starts once the page has loaded and the browser is idle, with its shaders compiled before the first frame, which cut the longest task at a first load from about 500 ms to under 100 ms; and no screen draws it with MSAA, which cost the GPU and changed nothing in the particles' soft edges (#22).

## [0.3.1] - 2026-11-22

### Fixed

- `scripts/setup-repo.sh` creates the branch protection of `main` when it is absent, instead of dying on the 404 that says so: under `pipefail` the pipeline into `grep` took the exit status of `gh` and never saw the 404. It carries the fix of `memorysmithapp-template` v0.5.2 (#1).
- `scripts/setup-repo.sh` gives the organization's team `contributors` write on the repository, as it does `maintainers`, and requires both teams to exist: without it a contributor fell back to the organization's base permission, read, and could not push a branch or create a milestone. It carries the fix of `memorysmithapp-template` v0.5.3 (#15).

## [0.3.0] - 2026-11-21

### Changed

- The website presents the product: the landing page of MemorySmith, in Brazilian Portuguese, replaces the page under construction, with its sections, its carousel of models, its questions and its 3D background, and the version it serves in its footer. It is dark only, and comes without the theme toggle, the accessibility panel, the contact section and the sign-in page of its design; its sign-in and subscription calls lead to `memorysmith.app` (#13).

### Removed

- React, from the website: the page is HTML, CSS and JavaScript bundled by Vite (#13).

## [0.2.0] - 2026-11-20

### Added

- The website answers at `www.memorysmith.app`, with a certificate of its own and its `A` and `AAAA` records in the zone `memorysmith.app`, now that the application lets go of the name (#4).

## [0.1.0] - 2026-11-20

### Added

- `memorysmithapp-site-infra`, the CDK app of the website: a private S3 bucket behind CloudFront with Origin Access Control, the release of the frontend's build and of `/config.json` with the version it serves, and the role GitHub Actions delivers production with, through OIDC (#6).
- `memorysmithapp-site-frontend`, the website, with Vite, React and TypeScript: one page that says it is under construction, points at `memorysmith.app`, and shows the version it serves, read from `/config.json` (#7).
- The workflow *Release* delivers production before it tags: on the merge of a cut version it builds the website and deploys it to AWS through OIDC, and writes the tag and the Release only once production serves it. Run by hand on the tag of a released version, it delivers that version again (#8).
- The cost of the website has its own line in the account's bill, under the tag `app:project` `memorysmith-site`: the log group of every function its stacks create is declared in its stack, tagged and kept 30 days, instead of being left untagged and kept forever (#10).

### Changed

- The workflow *Quality* also type-checks, tests and builds the website and its infrastructure (#8).
- The repository adopts `memorysmithapp-template` v0.5.1: `AGENTS.md`, `README.md` and `package.json` name `memorysmithapp-site`; `docs/PRD.md` and `docs/ARCHITECTURE.md` keep their skeletons and the description of the parts kept; the version restarts at `0.1.0` and the changelog names this repository (#2).

[unreleased]: https://github.com/memorysmithapp/memorysmithapp-site/compare/v0.6.0...HEAD
[0.6.0]: https://github.com/memorysmithapp/memorysmithapp-site/compare/v0.5.0...v0.6.0
[0.5.0]: https://github.com/memorysmithapp/memorysmithapp-site/compare/v0.4.0...v0.5.0
[0.4.0]: https://github.com/memorysmithapp/memorysmithapp-site/compare/v0.3.2...v0.4.0
[0.3.2]: https://github.com/memorysmithapp/memorysmithapp-site/compare/v0.3.1...v0.3.2
[0.3.1]: https://github.com/memorysmithapp/memorysmithapp-site/compare/v0.3.0...v0.3.1
[0.3.0]: https://github.com/memorysmithapp/memorysmithapp-site/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/memorysmithapp/memorysmithapp-site/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/memorysmithapp/memorysmithapp-site/releases/tag/v0.1.0

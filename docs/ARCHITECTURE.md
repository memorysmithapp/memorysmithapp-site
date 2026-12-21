# Architecture

How `memorysmithapp-site` is organised, and why: what it is made of, what enforces each invariant of [`AGENTS.md` §5](../AGENTS.md#5-invariants), what it integrates with, and the decisions behind it.

Claims carry their status when it is not obvious: *observed*, *declared*, *inferred*, and **To confirm** for what was not verified ([`PRD.md`](PRD.md)).

## 1. Overview

*Instruction: what the system is made of, and how the parts relate.*

It is made of:

- **The website**, `memorysmithapp-site-frontend`: a landing page and the four legal pages, the privacy policy and the terms of use in pt-BR and en-US, in HTML, CSS and JavaScript, bundled by Vite ([ADR-003](#adr-003-the-landing-page-is-plain-html-css-and-javascript), [ADR-005](#adr-005-the-legal-pages-are-entry-documents-of-their-own-under-pt-and-en)), with a 3D background drawn by Three.js from cdnjs, that reads at runtime from `/config.json` the version it serves.
- **The infrastructure of the website**, `memorysmithapp-site-infra`: a CDK app in TypeScript that declares where the website is hosted, how a release is published into it, and the role a pipeline delivers with ([ADR-001](#adr-001-the-website-is-hosted-as-the-applications-interface)).

- **Documents:** `.claude/CLAUDE.md` imports `AGENTS.md`; `AGENTS.md` maps the reading and the writing onto `PRD.md`, `ARCHITECTURE.md` and `SDLC.md`, which live in `docs/`, and `README.md`, and states the limits and invariants in one line each; `CHANGELOG.md` records what each version changed. The root holds only what a tool or a convention looks for there.
- **Repository files:** `package.json`, the one home of the version; `.gitignore`, `.editorconfig` and `LICENSE`.
- **A setup script**, `scripts/setup-repo.sh`, which applies to the repository the GitHub configuration a copy of its files does not carry, and puts it back when it drifts.
- **A quality workflow**, `.github/workflows/quality.yml`, which runs `scripts/quality.mjs` and then type-checks, tests and builds both packages on every pull request and push to `main`; the ruleset requires it.
- **A release workflow**, `.github/workflows/release.yml`, which delivers production once a version's bump is merged, then tags and publishes that version and closes its milestone ([ADR-002](#adr-002-production-is-delivered-by-the-release-before-the-tag)).
- **GitHub configuration**: the ruleset `main`, the branch protection of `main`, the write of the teams `maintainers` and `contributors`, and the settings the script applies.

Each fact has one home ([`AGENTS.md` §3](../AGENTS.md#3-writing-map)): an invariant is stated in `AGENTS.md` and its mechanism here; a rule is stated in `PRD.md` and enforced where §3 says.

## 2. Layout

*Instruction: every file and directory, and what it is for.*

| Path | What it is for |
|---|---|
| `.claude/CLAUDE.md` | The single line `@../AGENTS.md`, which Claude Code imports at the start of every session and sub-agent |
| `AGENTS.md` | How an agent works here: identity, reading and writing maps, limits, invariants, verified commands, the checklist before done; at the root, where the agents that read it look for it |
| `docs/PRD.md` | What the product solves and delivers, under which rule |
| `docs/ARCHITECTURE.md` | This document |
| `docs/SDLC.md` | How a change travels from an issue to a release |
| `README.md` | What this is and how to start; at the root, where GitHub renders it |
| `CHANGELOG.md` | What changed in each version, in Keep a Changelog 1.1.0; at the root, by Keep a Changelog's convention and because the scripts read it there |
| `package.json` | The one home of the version (`version`), the package manager pinned (`packageManager`), and the scripts `quality`, `test`, `typecheck` and `test:packages`; private, named `@memorysmithapp/site`, the root of the workspace, with no dependency of its own |
| `pnpm-workspace.yaml` | The packages of the workspace, and the one dependency allowed to run its install script, `esbuild` |
| `memorysmithapp-site-frontend/` | The website, `@memorysmithapp/site-frontend`, private and with no `version` of its own (INV-01); `pnpm build` writes it to `dist/` |
| `memorysmithapp-site-frontend/index.html` | The landing page: its sections, the icons, the fonts of the brand from Google Fonts, Three.js from cdnjs, and the scripts |
| `memorysmithapp-site-frontend/pt/privacy/index.html`, `pt/terms/index.html`, `en/privacy/index.html`, `en/terms/index.html` | The privacy policy and the terms of use, in pt-BR and en-US (RN-SITE-002): text only, with the fonts and the logo of the home page, no 3D background and no script but the version |
| `memorysmithapp-site-frontend/vite.config.ts` | The build and its pages (`PAGES`), each an entry document, and the answer of `vite dev` to `/config.json` from the untracked `config.local.json` |
| `memorysmithapp-site-frontend/config.example.json` | What `config.local.json` holds on a workstation |
| `memorysmithapp-site-frontend/public/` | The MemorySmith symbol and its icons, copied from `memorysmithapp-frontend`, served under their own names |
| `memorysmithapp-site-frontend/src/runtime-config.ts` | Reads and validates `/config.json`, never from the cache |
| `memorysmithapp-site-frontend/src/version.ts` | Writes the version `/config.json` names into the footer, in the language of the page |
| `memorysmithapp-site-frontend/src/main.js` | The interactive moments of the page: the problem revealed word by word, the scroll story of how it works (on a phone, a card per step), the glow of the capabilities under the pointer, the segmented controls, and the connect guides with their copy button |
| `memorysmithapp-site-frontend/src/background.js` | The 3D background: the brand symbol in particles, formed at the hero and at the close and scattered into grain between them, quieter behind the text, drawn still when less motion is asked for |
| `memorysmithapp-site-frontend/src/style.css` | The tokens of the brand, dark only, and the layout of the home page, which the legal pages also load |
| `memorysmithapp-site-frontend/src/legal.css` | The layout of the legal pages: one column of text, its table of contents and its tables |
| `memorysmithapp-site-frontend/src/assets/` | The logo, hashed into `assets/` by the build |
| `memorysmithapp-site-frontend/src/*.test.ts` | Tests of the configuration, of the version in the footer and of the pages of the build and their footers, on `vitest` |
| `memorysmithapp-site-infra/` | The CDK app of the website, `@memorysmithapp/site-infra`, private and with no `version` of its own (INV-01); its scripts are `typecheck`, `synth` and `test`, and a deploy calls the CDK through `pnpm exec`, since `pnpm deploy` is pnpm's own command |
| `memorysmithapp-site-infra/cdk.json` | How the CDK runs the app, its feature flags, the account, region, domain name and zone of `production`, and the repository and OIDC subject that may deliver |
| `memorysmithapp-site-infra/bin/app.ts` | The app: which stacks a synth declares, and their tags |
| `memorysmithapp-site-infra/config/environment.ts` | Reads the environment from `cdk.json`, field by field, and names the stacks |
| `memorysmithapp-site-infra/constructs/deployment.ts` | What a deploy says about itself: the environment, the version of the root `package.json` and the commit, and the tags that carry them |
| `memorysmithapp-site-infra/constructs/log-groups.ts` | The log group of every function the stacks create, declared in its stack, tagged and kept a month |
| `memorysmithapp-site-infra/stacks/site-hosting.stack.ts` | The stack `MemorysmithSiteHosting`: the private bucket, the CloudFront distribution, its certificate and its records |
| `memorysmithapp-site-infra/stacks/site-release.stack.ts` | The stack `MemorysmithSiteRelease`: the build of the frontend and `/config.json`, published into the bucket |
| `memorysmithapp-site-infra/stacks/github-delivery.stack.ts` | The stack `MemorysmithSiteGithubDelivery`: the role GitHub Actions delivers with, deployed by hand |
| `memorysmithapp-site-infra/test/` | Tests of the synthesized templates, on `vitest` and `aws-cdk-lib/assertions` |
| `scripts/setup-repo.sh` | Applies the settings a copy does not carry to the repository; uses only `gh` and `jq`; the mechanism of INV-03 |
| `scripts/quality.mjs` | The checks of the workflow *Quality*, Node only |
| `scripts/quality.test.mjs` | The tests of the checks, one deliberate violation each, on `node:test` |
| `scripts/release.mjs` | Decides what the workflow *Release* does on a push to `main`: release, nothing, or fail |
| `scripts/release.test.mjs` | The tests of that decision |
| `scripts/close-milestone.mjs` | Closes the milestone of a version the workflow *Release* released, or leaves it open and names what it still holds |
| `scripts/close-milestone.test.mjs` | The tests of what it does to a milestone |
| `scripts/lib/changelog.mjs` | Reads `CHANGELOG.md`: its sections, categories, link definitions and the notes of a version |
| `.github/workflows/quality.yml` | The workflow *Quality*, job `Quality` |
| `.github/workflows/release.yml` | The workflow *Release*: the jobs `Decide`, `Deliver production` and `Release`, which deliver a merged version, write its tag and GitHub Release, and close its milestone |
| `pnpm-lock.yaml` | Written by pnpm: the exact version of every dependency of the workspace |
| `.gitignore` | Dependencies, build output, coverage, the CDK's `cdk.out/`, environment files, logs, operating-system and editor files, and Claude Code's personal settings and worktrees under `.claude/` |
| `.editorconfig` | UTF-8, LF, two spaces, final newline |
| `LICENSE` | The MIT licence; at the root, the only place GitHub detects it |

## 3. Invariants and their mechanisms

*Instruction: one subsection per invariant of `AGENTS.md` §5, saying what enforces it, or that nothing does.*

### INV-01 The version has one home

The version lives in the `version` field of the root `package.json` and nowhere else; `CHANGELOG.md` records the versions that were cut.

**Mechanism:** check 1 of [`scripts/quality.mjs`](../scripts/quality.mjs), run by the workflow *Quality*: the root `package.json` has a SemVer `version`, and it is the latest released section of `CHANGELOG.md`; on the branch `release/vX.Y.Z` it may be ahead of it, bumping to it; before the first cut it may be `0.1.0` with no released section. That the version is written in no other file is held by the writing map and the owner's review.

### INV-02 CLAUDE.md is only the import

`.claude/CLAUDE.md` is the line `@../AGENTS.md` and nothing else, and no `CLAUDE.md` sits at the root. Claude Code expands an `@path` line into the contents of the file it names, so the instructions load in every session and sub-agent (*observed* in the session that adopted this repository); a `CLAUDE.md` that only mentioned `AGENTS.md` in prose would leave reading it to the agent's judgement. The path resolves from the file that holds the import: inside `.claude/`, `@AGENTS.md` would import nothing (**To confirm** here). A `CLAUDE.md` at the root would load as well, beside the one in `.claude/`.

**Mechanism:** check 3 of [`scripts/quality.mjs`](../scripts/quality.mjs), run by the workflow *Quality*: `.claude/CLAUDE.md` is byte for byte `@../AGENTS.md` and an optional newline, and no `CLAUDE.md` exists at the root. The check walks no worktree under `.claude/worktrees/`, each a full copy of the repository.

### INV-03 main changes only through a pull request

**Mechanism:** two settings of the repository, the ruleset saying *how* a change reaches `main` and the branch protection saying *who* merges it.

The repository ruleset `main` (*observed* on 2026-11-20, id `27759007`), active on the default branch, with no bypass actors:

- `deletion`: the branch cannot be deleted;
- `non_fast_forward`: no force push;
- `pull_request`: every change through a pull request, with 0 required approvals and no code owner review, merge, squash and rebase allowed;
- `required_status_checks`: the check `Quality` passes before a merge.

Nobody can bypass it, administrators included (`current_user_can_bypass: never`, *observed*).

The branch protection of `main` (*observed* on 2026-11-20) restricts who can push to it to the organization's team `maintainers`, which has write on the repository; GitHub applies that restriction to merging a pull request too, so the merge of anyone outside the team is refused. `enforce_admins` is on, force pushes and deletion are off, and it requires no review and no status check of its own: those are the ruleset's. For a member of the team a merge is a permission, not a bypass, so a maintainer's own pull request merges with a green button (**To confirm** here). The team `contributors` keeps write, which the script gives it, and with it branches, pull requests, milestones and labels, and merges into a `release/vX.Y.Z`; without it a contributor falls back to the organization's base permission, read, and cannot push a branch or create a milestone (*observed* here on 2026-11-21, #15). The restriction of a branch protection is available on GitHub's free plan for a public repository of an organization (*observed* on this one).

Both are settings of the repository, not files, so a copy of the repository's files does not carry them: **`scripts/setup-repo.sh`** creates them, or brings them back to this definition when they drifted. The script defines them in its own source and compares only what it sets: the ruleset rule by rule, so a parameter GitHub fills in by default does not count as drift, and the branch protection in the shape of its request, the users, teams and apps of the restriction by name. Its first run here, on 2026-11-20, created the ruleset and the team's write and then stopped before the branch protection (#1); a copy carrying the fix proposed in `memorysmithapp-template` created the branch protection and found everything else in place (*observed*). This repository's own script carries that fix, and run here on 2026-11-22 it changed nothing (*observed*, #1). The team `contributors` had no access here until it was given write by hand on 2026-11-21 (#15); the script now gives it write as it does `maintainers`.

### INV-04 Only the release workflow writes a tag

A version names one commit: the tag `vX.Y.Z` is written once, on the merged commit, and never moved or deleted ([`SDLC.md` §10](SDLC.md#10-release), [§11](SDLC.md#11-rollback)).

**Mechanism:** the workflow *Release* ([`.github/workflows/release.yml`](../.github/workflows/release.yml)), on every push to `main`. [`scripts/release.mjs`](../scripts/release.mjs) reads the version, releases nothing when the GitHub links at the foot of `CHANGELOG.md` do not all name `GITHUB_REPOSITORY`, releases nothing when its tag names an ancestor of `HEAD` (`git merge-base --is-ancestor`, on the full history the checkout fetches), refuses to go on when the tag names any other commit, creates only the GitHub Release when the tag names `HEAD` and the Release is missing (read with `gh api`, where any answer but found or 404 fails the run), and releases only when `CHANGELOG.md` has a section for it and the tag does not exist yet; the workflow then delivers production and, only once that succeeded, writes the annotated tag on `GITHUB_SHA` and the Release with that section as its notes. Run by hand, it refuses any ref but a tag, so a branch is never released from a run nobody merged. That nobody writes a tag by hand is held by the limit of `AGENTS.md` §4: the ruleset `main` protects the branch, not tags.

The link condition exists because a repository created from `memorysmithapp-template` receives its `CHANGELOG.md`, released sections included, in an initial commit pushed to `main`: without it, *Release* would publish the template's version there on creation. Check 6 of [`scripts/quality.mjs`](../scripts/quality.mjs) holds the other side: the foot links name the repository the check runs in, so a changelog that names another repository fails `Quality` instead of leaving *Release* to skip in silence.

### INV-05 The documents keep their form

`CHANGELOG.md` keeps the format of Keep a Changelog 1.1.0, every relative link and anchor resolves, and no document carries a version footer.

**Mechanism:** checks 2, 4 and 5 of [`scripts/quality.mjs`](../scripts/quality.mjs), run by the workflow *Quality*. Anchors are computed as GitHub computes them (lowercase, punctuation dropped, spaces as hyphens, `-1`, `-2`… for repeated headings), which is what keeps the links of `AGENTS.md` into this document from rotting silently. Code blocks and inline code are skipped, so a link or a footer quoted as code is not read as one. A footer is a line *starting* with "Last revised", "Last updated", "Revision date", "Internal document" and the like; the words inside a sentence are not one.

## 4. Integrations

*Instruction: every external system the project depends on, and what it uses from each.*

**GitHub.**

- *Rulesets, branch protection and settings:* the ruleset `main` and the branch protection of `main` of [INV-03](#inv-03-main-changes-only-through-a-pull-request), the write of the organization's teams `maintainers` and `contributors` on the repository, and the description, topics, merge options, wiki and discussions and private vulnerability reporting, all through the REST API by `scripts/setup-repo.sh` with the `gh` of an administrator.
- *Teams:* the organization's teams `maintainers` (who merges to `main`, today the owner alone) and `contributors` (branches, issues and pull requests), each with write on its repositories (*declared* by the owner). The script requires both teams to exist and gives each write, leaving a higher role as it is; it does not create teams or change their members.
- *Security advisories:* the repository's draft private Security Advisories, where a security finding is registered ([`SDLC.md` §2.1](SDLC.md#21-security-findings)), and its private vulnerability reporting, through which a report from outside opens one, turned on by `scripts/setup-repo.sh` (#36). The team `contributors` holds the organization role *Security manager* (*observed* through the API on 2026-12-16), so it reads every draft.
- *Issues and milestones:* GitHub's blank issue, its default labels and the product label families a repository declares in [`SDLC.md` §2](SDLC.md#2-issues-and-milestones); a milestone per version, closed by the workflow *Release* once the version is released.
- *Actions:* the workflows *Quality* and *Release* on `ubuntu-latest`, with Node 24 from `actions/setup-node` and the pnpm of `packageManager` through Corepack, and `aws-actions/configure-aws-credentials` for the delivery. Nothing they run installs a system package, so the label is left to follow GitHub's images.
- *Environments:* the GitHub environment `production`, which the delivery job runs in and the OIDC subject of the delivery role names, with the variable `AWS_PRODUCTION_ROLE_ARN`, the output `RoleArn` of `MemorysmithSiteGithubDelivery`. It holds no secret, and only a run on the branch `main` or on a tag `v*` may enter it (*observed* on 2026-11-20), so a run on any other branch cannot assume the delivery role even though the role trusts the environment alone. Like the ruleset, it is a setting, not a file, created with `gh api`.

**AWS.** The website lives in an account of its own, `063154399596`, the account of its production in the organization that gives each workload and environment an account (memorysmithapp/memorysmithapp#674), in `us-east-1`, the region of the application. `cdk.json` names both, so the CDK refuses any other, and nothing of the website reaches the application's account (#34):

- *S3 and CloudFront:* a private bucket, encrypted by S3 and reachable only over TLS, that only the distribution reads, through Origin Access Control. The distribution redirects HTTP to HTTPS, serves HTTP/2 and HTTP/3 from price class 100, with the managed security-headers policy, and a CloudFront Function, `PAGE_REWRITE`, answers a path with no extension with the `index.html` of its folder, a final slash or none (`/` with `/index.html`, `/pt/privacy` with `/pt/privacy/index.html`). An address the bucket does not hold, which S3 answers with `403` since the distribution may not list the bucket, is answered with `/index.html` and a `404`, the answer cached a minute ([ADR-005](#adr-005-the-legal-pages-are-entry-documents-of-their-own-under-pt-and-en)). It answers on `www.memorysmith.app`, which the output `SiteUrl` of `MemorysmithSiteHosting` names, and on its own `*.cloudfront.net` host, which the output `DistributionUrl` names (#4).
- *Certificate Manager and Route 53:* the certificate of `www.memorysmith.app`, the website's own, in `us-east-1` as CloudFront requires, validated by DNS in the zone `www.memorysmith.app` (`Z06807423GKK4RUQKRGNW`). The zone is the website's own: created by hand in its account and referenced by id in `cdk.json`, as the application references its zones, it holds the record that validates the certificate and the alias records `A` and `AAAA` at its apex, all records of `MemorysmithSiteHosting`. The application's zone `memorysmith.app`, in the application's account, delegates `www` to it with an `NS` record that the application's repository writes, so the website writes nothing in a zone of the application (#34; *observed* on 2026-12-14, when public resolvers answered the zone's four name servers for `www.memorysmith.app`). The application answers on the apex alone since its v0.21.0 (memorysmithapp/memorysmithapp#508), with a certificate that names the apex alone (memorysmithapp/memorysmithapp#509), and CloudFront refuses one name on two distributions, so the name is the website's only while the application's distribution does not list it.
- *The release:* two `BucketDeployment`s of `aws-s3-deployment`. The hashed files under `assets/` go with `public, max-age=31536000, immutable`; every `index.html`, the home page's and the legal pages' in their folders, the other files of the build and `/config.json` go with `no-cache, must-revalidate`, and invalidate `/*`. Nothing is pruned, so a visitor holding the entry document of the previous release still finds its assets. `/config.json` holds the environment, the version and the commit; a synth with no build publishes it alone.
- *IAM:* the role `memorysmith-site-github`, assumed through the account's GitHub OIDC provider, which `MemorysmithSiteGithubDelivery` declares with the role (an account has one provider per issuer, and this one is the website's alone), by the `sub` of this repository's GitHub environment `production` with GitHub's immutable ids (`repo:memorysmithapp@311768902/memorysmithapp-site@1465855023:environment:production`, *observed* with `gh api`). It may only assume the roles of `cdk bootstrap`, qualifier `hnb659fds`, of the website's account, which can change anything there and nothing in another account.
- *Tags:* every stack carries `app:project` `memorysmith-site` and `app:environment` `production`; the hosting and the release also carry `app:version` and `deploy:sha`, the version and the commit they serve.
- *Cost:* the account is itself the website's line of the bill, since nothing else lives in it, and inside it the stacks are grouped by `app:project` and `app:environment` wherever those are active cost allocation tags. In an organization they are activated, and the bill is read, in its management account, which pays for every member: the website's account is a member, and its own Cost Explorer and Budgets refuse it (*observed* on 2026-12-14). What costs something carries the tag: the bucket, the distribution, its function and the function that publishes a release. So does the log group of every function the stacks create: it is declared in its stack, kept 30 days and removed with the stack, instead of being created by Lambda, untagged and kept forever. The function that empties the bucket on delete is a provider of the CDK, whose template carries no tag; it carries the tags of its stack all the same, which a deploy gives the stack and CloudFormation hands to its resources (*observed* with `aws resourcegroupstaggingapi get-resources` after the delivery of 0.1.0, which lists it with the bucket, the distribution, its function, both functions and both log groups). It takes no log group, so its group is declared under the name Lambda gives it, and the emptying depends on that group, so the group is deleted only after the emptying ran. The bootstrap's asset bucket is the website's account's own. The website has no budget of its own (#10, #34).

**npm.** Any package a repository of the organisation publishes uses the scope `@memorysmithapp`. The npm organisation `memorysmithapp` exists since 2026-10-12, which reserves the scope, and is on the **free plan, which publishes public packages only**; a private package would need the paid Teams plan (*declared* by the owner). No npm token exists (*declared*). Therefore, in the `package.json` of every repository of the organisation:

- **A package published under `@memorysmithapp` declares `"publishConfig": { "access": "public" }`.** npm publishes a scoped package as *restricted* by default, and on the free plan that publish fails with `402 Payment Required`; written in `package.json`, the access does not depend on somebody remembering `--access public`.
- **A package never meant to be published declares `"private": true`**, which stops `npm publish` whatever the plan. The root `package.json` of this repository is one.
- **Publishing from CI goes through npm *trusted publishing* from GitHub Actions (OIDC)**, with no stored token, set up by the repository that first publishes, in an issue of its own.

## 5. Operation

*Instruction: what runs, where, with which permissions and secrets.*

**Quality** (`.github/workflows/quality.yml`) runs on every pull request and every push to `main`, with `contents: read` and no secret; it reads the branch from `GITHUB_HEAD_REF` or `GITHUB_REF_NAME` for check 1.

**Quality** also installs the workspace with `--frozen-lockfile`, type-checks and tests both packages, builds the website and synthesizes the infrastructure, with no AWS credentials.

**Release** (`.github/workflows/release.yml`) runs on every push to `main`, and by hand on a tag; it reads the repository it runs in from `GITHUB_REPOSITORY`, one run at a time (`concurrency: release`), with no stored secret. The job `Decide` runs `scripts/release.mjs` with `contents: read`. When it decides anything but `skip`, the job `Deliver production` runs in the GitHub environment `production` with `id-token: write`: it builds the website, assumes `AWS_PRODUCTION_ROLE_ARN` through OIDC for the run, and runs `cdk deploy` of `MemorysmithSiteHosting` and `MemorysmithSiteRelease` with the merged commit as `-c commit`, writing the version and the address served to the run summary. Only when that succeeded does the job `Release` run, with `contents: write` and `issues: write` for the workflow's own `GITHUB_TOKEN`: it pushes the tag with git, as `github-actions[bot]`, reads whether a Release exists and creates it with `gh`, and closes the milestone through the REST API with `gh` in `scripts/close-milestone.mjs`, which GitHub allows only with `issues: write`. That step runs when the decision is `release` or `tagged`, writes what it did to the run summary, and fails only when GitHub cannot be read or written. A tag pushed with that token starts no other workflow.

**The CDK app** synthesizes with no AWS credentials, since it looks nothing up. Deploying it needs credentials of the website's account, which a person reaches through IAM Identity Center. The account is brought up once, by hand, with the owner supervising each step (#34): the zone `www.memorysmith.app` is created in it and its id written in `cdk.json`, and its four name servers go to the application's repository, which writes the delegation; the account is bootstrapped with the default qualifier (`pnpm -C memorysmithapp-site-infra exec cdk bootstrap aws://063154399596/us-east-1`); `MemorysmithSiteGithubDelivery` is deployed with credentials that may deploy through the bootstrap (`pnpm -C memorysmithapp-site-infra exec cdk deploy MemorysmithSiteGithubDelivery`), creating the provider and the role; and the output `RoleArn` becomes the variable `AWS_PRODUCTION_ROLE_ARN` of the GitHub environment `production`. All of it was done on 2026-12-14: the bootstrap is version 33, the account holds the one provider, and the role trusts the `sub` above (*observed* with `aws ssm get-parameter`, `aws iam list-open-id-connect-providers`, `aws iam get-role` and `gh api`). The hosting and the release are deployed by *Release* with that role, and never from a workstation.

`scripts/setup-repo.sh` runs on a person's machine, once when the repository is created and again whenever its settings drift, with the permissions of the administrator whose `gh` it uses; it needs no token of its own. It refuses a repository not owned by an organization, an organization without the team `maintainers` or `contributors`, and a repository whose default branch has no commit yet, since a branch protection names an existing branch.

## 6. Architecture decision records

*Instruction: the decisions behind the architecture, one record each, in the format below.*

Each record has an identifier, never reused; its context, decision, rationale and consequences; its date, status and **origin**. A decision that changes keeps its old record, marked *Superseded by ADR-NNN*, and a new record states the new decision.

### ADR-001 The website is hosted as the application's interface

- **Context:** the website has to be served, and the organization already serves the application's interface, `memorysmithapp-frontend`, as a static build on AWS, delivered by a CDK app of its own repository.
- **Decision:** the website is a static build on a private S3 bucket behind CloudFront with Origin Access Control, declared by a CDK app in TypeScript, `memorysmithapp-site-infra`, in the application's account and region. As the interface does, the page reads at runtime from `/config.json` what the release publishes there, never from the bundle. It has one environment, production, and no staging.
- **Rationale:** one way of hosting a static site in the organization. The same services, the same constructs and the same bootstrap of the account mean that whoever maintains one knows the other, and nothing is paid for a server. A build that does not know its version can be built once and published anywhere.
- **Consequences:** the website depends on the bootstrap of the application's account and on its GitHub OIDC provider, and a change to either reaches it. It writes its records in the application's zone, which the application owns.
- **Date:** 2026-11-20. **Status:** accepted; its account, its bootstrap, its OIDC provider and its zone *Superseded by ADR-004*. **Origin:** #5, #6.

### ADR-002 Production is delivered by the release, before the tag

- **Context:** the template's workflow *Release* tags a version on the merge of its bump, and the website now has a production to deliver. The application delivers production on every merge that touches what it deploys and tags once production serves it.
- **Decision:** production is delivered by the workflow *Release*, on the merge to `main` that carries a cut version, and on nothing else: a merge of documents, or one that cuts nothing, delivers nothing. The tag and the Release are written only after the delivery succeeded. A run by hand on the tag of a released version delivers that version again.
- **Rationale:** a tag then always names a version that production has served. Since what is delivered reaches `main` only through the pull request of a cycle, which carries its cut ([`SDLC.md` §3](SDLC.md#3-branches)), delivering on the cut loses no change. One workflow keeps one place for the order.
- **Consequences:** a delivery that fails leaves the version untagged, and running the workflow again finishes it. Production returns to an earlier version by running *Release* on its tag ([`SDLC.md` §11](SDLC.md#11-rollback)).
- **Date:** 2026-11-20. **Status:** accepted. **Origin:** #5, #8.

### ADR-003 The landing page is plain HTML, CSS and JavaScript

- **Context:** the landing page was designed and built outside this repository, in `PedroBaliz/MemorySmith-Site`, as static HTML, CSS and JavaScript, while this repository served a React page under construction.
- **Decision:** the page is kept as HTML, CSS and JavaScript, and Vite bundles it: its scripts, styles and pictures are hashed into `assets/`, and `index.html` is its entry document; the legal pages are entry documents beside it ([ADR-005](#adr-005-the-legal-pages-are-entry-documents-of-their-own-under-pt-and-en)). React leaves the frontend. Three.js is loaded from cdnjs, as the page was designed.
- **Rationale:** rewriting the page in React would change nothing a visitor sees and would cost a translation of every section; hashing everything but `index.html` keeps the release's two cache rules true ([`site-release.stack.ts`](../memorysmithapp-site-infra/stacks/site-release.stack.ts)).
- **Consequences:** the website no longer shares the application interface's component stack; the scripts are not type-checked, only `version.ts` and `runtime-config.ts` are. The 3D background depends on cdnjs answering, and the page works without it.
- **Date:** 2026-11-21. **Status:** accepted. **Origin:** #13.

### ADR-004 The website lives in an account of its own

- **Context:** the website lived in the application's production account, which is also the management account of its organization, and wrote its records in the application's zone. memorysmithapp/memorysmithapp#674 gives each workload and environment an account of its own in a new organization, so that the old account keeps only production.
- **Decision:** the website lives in an account of its own in the new organization, `063154399596`, in `us-east-1`. Its `MemorysmithSiteGithubDelivery` declares the account's GitHub OIDC provider and the delivery role, over a bootstrap of its own. It answers from a zone of its own, `www.memorysmith.app`, created by hand in that account and referenced by id, which the application's zone delegates to. The hosting stays as ADR-001 decided: S3 and CloudFront, declared by the CDK, delivered by *Release*.
- **Rationale:** an account is the boundary IAM cannot cross by mistake: the bootstrap roles the delivery assumes change anything in their account, so in the application's account the website's delivery could reach the application. With a zone of its own, the website writes no record where the application's live. Its bill is its account. Creating the zone by hand keeps it, and its name servers in the delegation, unchanged when a stack is destroyed and deployed again.
- **Consequences:** the old stacks were destroyed in the application's account before the new account existed, so the website was offline until it answered from the new one, which the owner accepted. The delegation of `www` lives in the application's repository, which writes it from the zone's name servers. A new account starts with nothing: its zone, its bootstrap and its delivery role are brought up by hand once ([§5](#5-operation)).
- **Date:** 2026-12-14. **Status:** accepted. **Origin:** #34.

### ADR-005 The legal pages are entry documents of their own, under /pt/ and /en/

- **Context:** the product signs people in with Google, which asks for a privacy policy, the terms of service and the home page on a domain its OAuth app authorizes, and the LGPD asks the product to say which personal data it keeps and how a person exercises their rights (#38). The website answered every path with no extension with its one `index.html`, so no other page could have an address.
- **Decision:** the privacy policy and the terms of use are four entry documents of the Vite build beside `index.html`, `pt/privacy/index.html`, `pt/terms/index.html`, `en/privacy/index.html` and `en/terms/index.html`, listed in `PAGES` of `vite.config.ts`. The CloudFront Function answers a path with no extension with the `index.html` of its folder instead of the home page's, and the distribution answers an address the bucket does not hold with the home page and a `404`. The two languages share one name per page under a prefix of their own, `/pt/` and `/en/`; the home page stays at `/`, in pt-BR.
- **Rationale:** an entry document per page keeps the pages static, served from the bucket like the home page and hashed the same way, with no router and no script to show their text, which a reviewer from Google or a crawler reads as it is. Resolving the folder in the function keeps the bucket private and the addresses without `.html`. One name in both languages lets a page link its counterpart by changing the prefix alone.
- **Consequences:** a new page is a folder with its `index.html` and a line of `PAGES`; the release's two cache rules hold unchanged, since its exclusions match `index.html` in every folder. An address the website does not hold, which answered the home page with a `200`, answers it with a `404`. The legal pages load `style.css` with the home page, so a change to the brand's tokens reaches them too.

- **Date:** 2026-12-21. **Status:** accepted. **Origin:** #38.

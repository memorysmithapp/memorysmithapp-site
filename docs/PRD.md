# PRD

What `memorysmithapp-site` solves and delivers, and under which rule: the website of MemorySmith, served at `www.memorysmith.app`, the showcase that presents the product.

Claims carry their status when it is not obvious: *observed* (seen in this repository or in GitHub), *declared* (said by the owner of the organisation), *inferred* (an interpretation to confirm). What was not verified is marked **To confirm**.

## 1. Problem

*Instruction: the pain the product removes, for whom, and how it shows today.*

## 2. Audience

*Instruction: who uses the product, and what each of them needs from it.*

## 3. Goals and scope

*Instruction: what the current version delivers, and what it deliberately does not.*

The website is a home page, in Brazilian Portuguese, that presents the product: the problem it solves, how the guidance and the folders steer the AI, what a notebook does, who it is for, that the notes stay the person's own, how to connect an AI client, and the frequent questions. Its sign-in call and its calls to action, which announce the product as coming soon, lead to the product at `memorysmith.app`, and its footer shows the version it serves. It answers at `www.memorysmith.app`. It is dark only, and it has no theme toggle, no accessibility panel beyond what the browser and the operating system provide, no contact section and no sign-in page of its own.

Beside the home page, the website publishes the product's **privacy policy** and **terms of use**, in Brazilian Portuguese and in American English, each at an address of its own (RN-SITE-002), so that the product's sign-in with Google can name them, and the home page, in the branding of its OAuth app, on a domain that app authorizes (#38). The policy states the owner's commitment that MemorySmith keeps no personal data a person cannot see, all of it being in their notebooks, which they export, with one exception it names: the technical operation records, which hold internal identifiers only and are deleted after 30 days. The facts the pages state are the product's, read from memorysmithapp/memorysmithapp `docs/PRD.md`, `docs/ARCHITECTURE.md` and its infrastructure code at its v0.30.0 and the release of its v0.31.0 (*observed* on 2026-12-21); their wording is the owner's to approve, as a legal commitment.

## 4. Principles

*Instruction: the product principles behind the decisions, each in one sentence.*

## 5. Ubiquitous language

*Instruction: the terms of the product, each with the meaning it has here and nowhere else.*

## 6. Journeys

*Instruction: the paths a member of the audience follows through the product, step by step.*

## 7. Features and rules

*Instruction: what the product provides, as business rules with codes `RN-{AREA}-{NNN}`.*

Codes are append-only: never renumbered, never reused. A rule that stops holding stays on its own line, marked **Removed** with the version and the reason.

- **RN-SITE-001** The page shows the version it serves, as the release that published it names it, never as a build remembers it.
- **RN-SITE-002** The website serves the privacy policy and the terms of use, each at an address of its own, in pt-BR at `/pt/privacy` and `/pt/terms` and in en-US at `/en/privacy` and `/en/terms`; the footer of every page links the two of its language, and each links its counterpart in the other language. The Portuguese text prevails over the translation.

## 8. Quality requirements

*Instruction: the measurable qualities the product holds, each with its threshold.*

## 9. Acceptance criteria

*Instruction: how each rule is checked, by its code.*

- **RN-SITE-001** Served with a `/config.json` that names a version, the footer of the page shows `Versão` followed by it; while that file is read, or when it cannot be, the footer shows no version. Checked by the tests of `memorysmithapp-site-frontend` and by opening the page production serves. A page in English says `Version`.
- **RN-SITE-002** `/pt/privacy`, `/pt/terms`, `/en/privacy` and `/en/terms` answer each its page, with or without a final slash, in its language; the footer of the home page and of each of the four links the policy and the terms of its language; an address the website does not hold answers the home page with a `404`. Checked by the tests of `memorysmithapp-site-frontend` (the pages of the build and their footers) and of `memorysmithapp-site-infra` (the function that resolves an address, and the answer to one not held), and by opening each address production serves.

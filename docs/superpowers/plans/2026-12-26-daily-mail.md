# Daily Mail Implementation Plan

> Executed inline with superpowers:executing-plans.

**Goal:** A local web app where today's mail arrives as characters you can keep, archive, open or unsubscribe.
**Architecture:** Node http server on 127.0.0.1 talks to the Gmail REST API and serves a no-build Three.js front end. Sorting and grouping are pure modules in `shared/`, used by both sides.
**Tech stack:** Node >= 20, three, node:test. No other runtime libraries except a bundled font.
**Spec:** docs/superpowers/specs/2026-12-26-mail-town-design.md

## Global constraints
- Bind 127.0.0.1 only; reject foreign Host headers and cross-site POSTs.
- Never call a Gmail delete or trash endpoint. Archive = remove INBOX; undo = add INBOX.
- Codes masked until clicked. Mail text is rendered with textContent only.
- Tokens, client file and config live in `data/`, which is gitignored.

## Review focus
1. Subject with HTML or script: shown as text.
2. Archive fails midway (network, expired sign-in): characters return, message says so.
3. Promotions from a bank or Uber: hawker, not banker/driver, never urgent.
4. Newsletter whose text says "overdue": not urgent.
5. No mail today, and more than 100 letters: both stated plainly.

## Tasks
- [x] 1. `shared/classify.js`: `classify(mail, config) -> {role, urgent, secret}`, `maskCodes(text)`, `cleanText(text)`; tests in `test/classify.test.js`
- [x] 2. `shared/visitors.js`: `groupVisitors(mails, keptIds) -> Visitor[]` (urgent first, then newest), `sumReceipts(mails)`; tests
- [x] 3. `src/gmail.js`: `toMail(message, account)`, `GmailClient{listDaily, archive, restore, receiptsThisMonth}`; tests with a fake fetch
- [x] 4. `src/oauth.js`: loopback sign-in with PKCE and state, refresh, read-only first then modify; tests
- [x] 5. `src/server.js` + `src/demo.js`: API and static files, demo mode; tests over real HTTP
- [x] 6. `public/`: town, characters, panel, keyboard, undo; checked in a real browser, desktop and phone
- [x] 7. README, full test run, self-review

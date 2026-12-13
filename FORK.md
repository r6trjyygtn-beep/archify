# This fork is private to its owner

This checkout is a personal fork. Runtime behavior is locked down so the original
project is not contacted.

## What this fork does not do

- It does **not** fetch the public skill-update manifest unless you set
  `ARCHIFY_UPDATE_CHECK_ENABLED=1`.
- Generated diagrams **omit** the original project’s GitHub star card, issue
  form, and feedback mailbox unless a candidate sets `"feedback_links": true`.
- The iPhone web app in `apps/studio` has no `fetch` calls, a
  same-origin-only service worker, and a Content-Security-Policy that blocks
  other hosts.

## What you cannot hide

- GitHub will still label the repository as a fork. That is GitHub metadata,
  not this software calling home.
- Apache-2.0 still requires keeping `LICENSE`, `NOTICE`, and existing
  copyright lines in source files. That is attribution in the tree, not a
  network request.

## iPhone app

`apps/studio` is a standalone Home Screen web app. Maps stay in this
device’s IndexedDB. Export writes a file on the phone; nothing is uploaded.

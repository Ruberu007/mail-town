# Mail Town as a website: design

**Asked for:** a browser game with nothing to install, without Claude, several Gmails, hard security.

**Shape:** plain files on any static host. The browser talks to Gmail itself; there is no server of ours that could see mail.

- **Sign-in:** Google's documented flow for browser-only apps (`response_type=token`), in a small window on Google's own
  page. We build the address ourselves, so no Google script runs inside the town. `signin.html` hands the answer to the town
  over a same-origin channel; a one-time `state` proves that it belongs to a sign-in this tab started.
- **Access lasts about an hour** and lives in this tab's memory only. It is never written down. Renewing is one press.
- **Remembered in the browser:** Gmail addresses, building choices, kept letters and undo steps. Never access, never letters.
- **Several Gmails:** each has its own access, town, backlog and undo. Every request names its Gmail, so a late answer or a
  move under way cannot land in another one.
- **Read-only first.** Permission to move letters is asked per Gmail, when first needed. No delete anywhere.
- **Content policy:** scripts only from the site; connections only to Gmail and Google's sign-in host; no frames; no text as
  markup. Sent as headers (`_headers`) and repeated in the page for hosts that cannot send headers.
- **The Google key** here is a public client ID with no secret. It works only from the site's own address.

**Cannot be solved here:** a bad browser extension or a virus can read any web page. Whoever controls the hosting account can
change the site, so that account needs two-step sign-in.

# Open and play: design

> **Removed on 29 December 2026.** Mail Town now uses [Gmail sign-in only](2026-12-29-gmail-only-design.md).

**Asked for:** use the town like normal software, without making a Google key or using a terminal.

- The same town as a private page in the user's Claude account. It calls their own Gmail connector, so there is no
  key, no terminal and no stored password. Claude asks for permission once. It can be installed as an app from
  the Claude desktop app.
- It opens on demo letters with one button, **Open my Gmail**. After that it opens the real mail by itself.
- Tools it may use: search_threads, label_thread, unlabel_thread. It cannot delete or send.
- **Differences from the installed version**, all from what the connector offers: no spam folder, so no detective;
  no unsubscribe links; letters are whole conversations; the backlog is sorted 1,000 at a time, newest first, and
  archived one conversation at a time.
- Rejected: one shared Google sign-in for everybody (needs Google's paid security review for reading mail);
  Gmail app passwords (full access to the mailbox stored on disk).

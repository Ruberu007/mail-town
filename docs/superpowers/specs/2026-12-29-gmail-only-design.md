# Gmail sign-in only: design

**Asked for:** Mail Town must work with only the Gmail sign-in, without Claude.

- **One way to open it:** the program on the reader's own computer, with sign-in on Google's own page. No Claude account,
  page or connection is used.
- **Removed:** the page inside Claude, its Gmail connection, the backlog that stopped every 1,000 letters, the "Install as
  app" button, and `npm run demo`, which only built that page.
- **Unchanged:** the town key and vault, the Google key, several Gmails, the detective, the backlog and all letters' rules.
- **Still needed once:** the reader's own Google key. Google asks this of every program that reads mail.

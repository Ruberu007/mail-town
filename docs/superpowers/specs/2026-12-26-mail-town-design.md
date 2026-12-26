# Mail Town: design (approved 2026-12-26)

**Intent.** Turn a noisy inbox into a small post town where each kind of sender is a
character who brings you their mail. It must do real work: faster than scrolling Gmail.

**First release: daily mail.** Stages 1-3 below. Backlog mode comes after.

1. Playable town with invented emails (no account needed)
2. Real Gmail, read-only
3. Archive and unsubscribe actions
4. Later: backlog mode (crowds by sender)
5. Later: more accounts, spam detective

**Cast -> place.** Newspaper kid -> Newsstand; office courier -> Office; professor owl ->
Campus; banker (red umbrella if overdue) -> Bank; tuk-tuk driver -> Garage; shopkeeper ->
Market; guard with melting key -> Gate; gossip -> Cafe; hawker -> Market edge;
masked stranger -> Dark alley; friend -> Your house.

**Play.** New mail walks in, urgent first. Click a character: short summary, then keep,
archive, open in Gmail, or stop visiting (unsubscribe). Clearing mail grows the town.

**Rules that matter**
- Never permanently delete. Bulk actions confirm first. Archive can be undone.
- Security codes stay hidden until clicked.
- Mail stays on the user's computer; the server listens on localhost only.
- Sender rules sort mail. AI sorting is optional, off, and not in this release.
- No real mail, names of contacts or tokens in the repository. Demo mail is invented.

**Approaches considered**
- Local web app, fixed-angle simple 3D (picked): private, several accounts, clear to click.
- Free-roaming 3D: prettier, slower to use.
- Hosted page using the Claude Gmail connector: no setup, but one account and no spam.

**Left to the builder:** libraries, exact models, colours, file layout.

**Also shown to the user:** the garage totals this month's ride and food receipts.
"Stop visiting" opens the sender's own unsubscribe page: the app never contacts an address
found in an email by itself, and never offers it for spam.

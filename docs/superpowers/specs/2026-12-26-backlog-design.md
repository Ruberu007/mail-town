# Backlog mode: design

**Why.** An old inbox can hold tens of thousands of unread letters. Clearing must work by sender, in hundreds.

- Backlog = inbox, older than 7 days, not starred. Daily mail covers the last 7 days.
- **Sorting.** List all letter ids in four age bands. Pick one unsorted letter at random, read its
  sender, ask Gmail for all letters from that address, repeat. Two calls per sender instead of
  one per letter, and big senders surface first.
- **Checking.** Gmail's `from:` search can match more than one address. Opening a crowd reads letters
  spread across it; any from another address move to their own crowd. A crowd that was not
  opened cannot be archived.
- **Clearing.** Choose an age (week, month, 6 months, year), confirm, archive. For people, work, bank and
  campus the choice starts at one year.
- **Undo.** Steps are saved in `data/` before Gmail is changed, so undo survives a restart.
- **Town.** Up to 11 crowds on the plaza, leader with followers. A heap of envelopes shrinks as
  the backlog does. Clicking a building shows only its senders.

**Rejected:** reading every letter (slow, hits Google's limits); clearing a whole place at once (one badly
sorted sender would take real mail with it).

**Review focus:** connection lost mid-archive; look-alike addresses; stopping and continuing a sort;
two people with the same name; undo after restart.

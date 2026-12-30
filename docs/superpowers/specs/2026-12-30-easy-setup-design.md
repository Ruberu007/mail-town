# Easy setup: design

**Asked for:** automate the town key, the Google key and the sign-in, because readers will appreciate it.

- **Town key:** the town makes a random 256-bit key and gives it to the computer's password store (Keychain, Windows Data
  Protection, or the Linux keyring). It is read back before a vault depends on it. Without a store, the reader types a key as before.
- **Who may use it:** only a browser that the program opened. The address carries a code that works once, for two minutes; the
  page trades it for a ticket that is worth nothing after the program stops. Others who share the computer can reach the
  address too, so without this they could open the town.
- **What is weaker:** whoever uses the reader's computer account can open the town. **Use my own town key** brings the old
  protection back.
- **Google key:** Google's Personal page makes the project and the key in one step, with no test users, no warning page and no
  7-day limit. Such a key works only for the Gmail that made it, so the vault now holds one key per Gmail.
- **Picking up the file:** only while the page waits, only new files named `client_secret*.json` in Downloads.
- **Lost key:** the old vault is renamed, never erased.
- **Cannot be automated:** Google offers no way for a program to make this key or accept its terms, so three presses stay.
- **Rejected:** one shared key for everybody (needs Google's security review for reading mail, or a limit of 100 people and a
  warning page); driving Google's pages with a robot (breaks easily, and would handle the reader's Google password).

The link to Google's page uses settings (`apis`, `clientType`) that Google does not document. If they stop working, the page
still opens, and the town asks to switch on Gmail when it is missing.

# Spam detective: design

**Why.** Good mail sometimes lands in spam, and Gmail deletes spam after 30 days.

- Reads spam from the last 30 days (sender, subject, preview, Google's own sender checks). Never opens a letter,
  link or picture, and never offers to unsubscribe from spam.
- **Looks genuine:** the address is verified AND you wrote to them before or already receive their mail, and nothing is odd.
- **Keep out:** forged, or pretending to be somebody (name and address disagree).
- **Not sure:** everything else. The detective says why each time.
- Genuine letters join the daily queue unmasked, as the character they would be. All others stay in the alley card.
- **Rescue** moves a letter from spam to the inbox; undo puts it back. Rescuing against advice asks first.
- A sender you moved to a building does not vouch for spam that borrows their name.
- No delete, as everywhere in Mail Town.

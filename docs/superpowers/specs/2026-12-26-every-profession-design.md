# Mail for every profession: design

**Found by testing:** 24 of 75 typical emails reached the right building. Unknown automatic mail was called a
newsletter, which can never be urgent, so a court notice could stand unnoticed.

- **Post Office** takes automatic mail nobody recognises, and its letters can be urgent.
- Six more kinds: Chancery (government, tax, courts), Trading Post (orders, enquiries, tickets), Hiring Hall
  (jobs), Bell Tower (invitations, events), Music Hall (films, games, music), Community Hall (charities, faith, clubs).
- Payslips, rosters, shared documents and signatures go to the Guild Hall; home listings to the Market Loggia.
- Security alerts and password resets go to the City Gate.
- **What do you do?** sits in the Buildings list, optional. It only changes senders that mean something else in
  that job: bookings for a host, Uber for a driver, clinics for health staff, YouTube for a creator.
- `test/mail/typical.txt` was used to write the rules. `test/mail/unseen.txt` was written before them and never tuned
  for. Tests hold a floor under both scores.
- Subject rules understand English only. Known senders work in any language.

# Mail Town

Your mail as a small Renaissance town. Each sender is a character who waits outside the right building with
their letters: town criers at the Print House, a Medici banker at the Bank, a plague doctor in the Dark Alley.
It runs on your own computer. Your mail goes from Gmail to your computer and nowhere else.

## Two ways to play

- **Open and play:** the same town as a page in Claude, using your Gmail connection there. Nothing to set up. It has no
  spam detective and no unsubscribe links, because that connection does not offer them. `npm run demo` builds it
  into `dist-demo/`.
- **On your own computer:** everything, including the detective and as many Gmails as you like. Claude is not involved. It
  needs a Google key, made once (below).

## Try it with demo letters

Double-click **Mail Town (Windows)** or **Mail Town (Mac and Linux)** in this folder. Your browser opens the town at
http://127.0.0.1:4310. Keep the small window open while you play.

There is nothing to install first. The first time, it downloads what is missing into this folder, which takes a minute or
two; after that it opens at once.

| What | From | When |
|---|---|---|
| Node.js, the engine (35 to 50 MB) | nodejs.org | Only if your computer has no Node.js 20 or newer |
| The 3D engine and two fonts | registry.npmjs.org | The first time, after an update, or if one is missing |

Every download must match a fingerprint kept in this project (`tools/node.txt` and `package-lock.json`), or it is thrown
away. Nothing is installed on the computer itself, so deleting this folder removes everything.

In a terminal, `npm run play` does the same if you have Node.js.

| Key | Does |
|---|---|
| N / P or arrows | Next, previous visitor |
| K | Keep: the letter waits at that character's place and stays in your inbox |
| A | Archive: leaves the inbox, stays in Gmail under All Mail |
| O | Open in Gmail |
| Z | Undo |

## Backlog

Press **Backlog** to turn inbox mail older than a week into crowds, one per sender, biggest first.
Starred mail is left out. Choose a crowd, look at a few of its letters, choose how old they must be, and
archive them together. Click a building to see only its senders. Undo covers the last 20 clear-outs
and still works after a restart.

Sorting asks Gmail about each sender once, so the time depends on how many senders you have. You can
start clearing while it runs.

## Reading the town

- **A bigger building** means more of that kind of mail arrived.
- **Letters piled outside** are still waiting. The pile shrinks as you clear them.
- **Red banners** mean something there is urgent. That visitor stands on the central piazza.
- **A flower garland** means everything there is done.
- Click a building or a visitor to fly there. Scroll or pinch to zoom, drag to move, **Whole town** to go back.

## Sounds and notices

Press **Sound** for town sounds, a town minstrel, volume and what to be told about. **M** mutes. The town looks for new mail
every 3 minutes while it is open. The sender walks in from the corner and rings a tiny bell with both hands.
Notices name the sender, never the subject, and codes and spam never cause one.
Nothing can arrive while the town is closed. All sounds are made by the app; there are no recordings.

The **minstrel** stands on the piazza once you switch him on. He plays the next line of Greensleeves as you visit people and
handle letters, on an instrument that suits the building, and rests when you stop. Click him for a longer piece.

## The spam detective

He keeps watch at the **Dark alley** and checks spam from the last 30 days: is the address verified, have you written
to them, is somebody pretending to be somebody else? Letters that look genuine join your daily queue. Click the alley for
his full report. **Rescue** moves a letter to your inbox, and **Undo** puts it back. He can be wrong, so look before you trust.
Mail Town never opens links in spam and never unsubscribes from it.

## Connect your Gmails (about ten minutes, once)

Press **Open my Gmail** and follow the steps on screen:

1. **Choose a town key.** It locks the vault that holds your sign-ins. It cannot be recovered. If you forget it, stop
   Mail Town, move `data/vault.json` away and sign in again.
2. **Make your Google key.** The page links to each step in Google Cloud: a project, the Gmail API, the app details
   (**External**, left in **Testing**), your Gmail addresses as test users, and a client of type **Desktop app**. Choose
   the JSON file it gives you. It goes into the vault, so you can delete the download.
3. **Sign in with Google.** Google warns that the app is not verified. That is expected: the app is yours.

Press **Change** beside your address to add another Gmail, switch, or remove one. Each Gmail has its own town.

Mail Town asks for read-only access first, and for permission to make changes the first time you archive in each Gmail. In
Testing mode Google ends a sign-in after 7 days, so you sign in to each Gmail again weekly.

## Make the town yours

- **Buildings appear by themselves** the first time a kind of mail arrives. There are 23 kinds, so your town
  will not look like anyone else's.
- Press **Buildings** to remove one or bring it back. Removing hides that kind of mail in Mail Town only.
  Nothing changes in Gmail, and urgent letters still come to the piazza.
- **What do you do?** in the same list is optional. It helps where one email means different things, such as a
  booking for a hotel owner.
- Automatic mail the town does not recognise goes to the **Post Office**, never into the newsletters.
- **Wrong building?** on a letter moves that sender for good. Moving someone to the Guild Hall tells Mail Town
  where you work, so everyone at that company moves too.

These choices are kept in the vault, or in your browser in the Claude version. If you prefer a file, `config.example.json` shows how to list work
domains in `data/config.json`.

## Safety

- Nothing in the code can delete mail. Archive only removes the Inbox label, rescue only moves
  a letter out of spam, and undo reverses both.
- Codes are hidden until you ask for them.
- You sign in on Google's own page. Mail Town never sees a Gmail password.
- Sign-ins, the Google key, your choices and undo steps are in one encrypted file, `data/vault.json` (scrypt and
  AES-256-GCM). Letters are never written to disk.
- Once the downloads are done, the program can only contact Google's two mail and sign-in hosts, encrypted. The page can only contact the program,
  and other websites cannot use your open town.
- It locks after an hour away (you can change that), and warns you when its own files have changed. That
  warning catches careless tampering; somebody with full control of your computer could remove it too.
- **What no app can stop:** a virus already running on your computer can watch your screen and keyboard. Keep the computer
  updated, and get Mail Town only from your own repository.
- "Stop visiting" opens the sender's own unsubscribe page. It does nothing by itself.

## Tests

`test/mail/` holds invented mail from about 70 kinds of people. The tests fail if sorting gets worse. Subject rules
understand English; well-known senders work in any language.

```bash
npm test
```

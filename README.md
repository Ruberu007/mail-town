# Mail Town

Your mail as a small Renaissance town. Each sender is a character who waits outside the right building with
their letters: town criers at the Print House, a Medici banker at the Bank, a plague doctor in the Dark Alley.
It runs on your own computer. Your mail goes from Gmail to your computer and nowhere else.

## Two ways to play

- **Open and play:** the same town as a page in Claude, using your Gmail connection there. Nothing to set up. It has no
  spam detective and no unsubscribe links, because that connection does not offer them. `npm run demo` builds it
  into `dist-demo/`.
- **On your own computer:** everything, including the detective. It needs a Google key, made once (below).

## Try it with demo letters

You need [Node.js](https://nodejs.org) 20 or newer.

```bash
npm install
npm start
```

Open http://127.0.0.1:4310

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

Press **Sound** for town sounds, lute music, volume and what to be told about. **M** mutes. The town looks for new mail
every 3 minutes while it is open. The sender walks in from the corner and rings a tiny bell with both hands.
Notices name the sender, never the subject, and codes and spam never cause one.
Nothing can arrive while the town is closed. All sounds and the tune are made by the app (`public/js/sound.js`).

## The spam detective

He keeps watch at the **Dark alley** and checks spam from the last 30 days: is the address verified, have you written
to them, is somebody pretending to be somebody else? Letters that look genuine join your daily queue. Click the alley for
his full report. **Rescue** moves a letter to your inbox, and **Undo** puts it back. He can be wrong, so look before you trust.
Mail Town never opens links in spam and never unsubscribes from it.

## Connect your Gmail (once, about ten minutes)

1. In [Google Cloud Console](https://console.cloud.google.com/), create a project and turn on the **Gmail API**.
2. Set up the consent screen (Google Auth Platform): choose **External**, leave it in **Testing**, and add your own Gmail address as a test user.
3. Create a client of type **Desktop app** and download its JSON file.
4. Save that file as `data/google-client.json` in this folder.
5. Reload Mail Town and press **Connect Gmail**. Google warns that the app is not verified. That is expected: the app is yours.

Mail Town asks for read-only access first. The first time you archive, it asks for permission to
make changes. In Testing mode Google ends the sign-in after 7 days, so you reconnect weekly.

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

These choices are kept in your browser. If you prefer a file, `config.example.json` shows how to list work
domains in `data/config.json`.

## Safety

- Nothing in the code can delete mail. Archive only removes the Inbox label, rescue only moves
  a letter out of spam, and undo reverses both.
- Codes are hidden until you ask for them.
- Your sign-in is stored in `data/`, which git ignores. Do not share that folder.
- "Stop visiting" opens the sender's own unsubscribe page. It does nothing by itself.

## Not here yet

More than one Gmail account.

## Tests

`test/mail/` holds invented mail from about 70 kinds of people. The tests fail if sorting gets worse. Subject rules
understand English; well-known senders work in any language.

```bash
npm test
```

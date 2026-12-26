# Mail Town

Your daily mail as a small post town. Each sender is a character who brings you their letters.
It runs on your own computer. Your mail goes from Gmail to your computer and nowhere else.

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

## Connect your Gmail (once, about ten minutes)

1. In [Google Cloud Console](https://console.cloud.google.com/), create a project and turn on the **Gmail API**.
2. Set up the consent screen (Google Auth Platform): choose **External**, leave it in **Testing**, and add your own Gmail address as a test user.
3. Create a client of type **Desktop app** and download its JSON file.
4. Save that file as `data/google-client.json` in this folder.
5. Reload Mail Town and press **Connect Gmail**. Google warns that the app is not verified. That is expected: the app is yours.

Mail Town asks for read-only access first. The first time you archive, it asks for permission to
make changes. In Testing mode Google ends the sign-in after 7 days, so you reconnect weekly.

## Tell it who you work for

Copy `config.example.json` to `data/config.json`, put in your work domain, and restart.

## Safety

- Nothing in the code can delete mail. Archive only removes the Inbox label, and undo puts it back.
- Codes are hidden until you ask for them.
- Your sign-in is stored in `data/`, which git ignores. Do not share that folder.
- "Stop visiting" opens the sender's own unsubscribe page. It does nothing by itself.

## Not here yet

Backlog mode, more than one Gmail account, and the spam detective.

## Tests

```bash
npm test
```

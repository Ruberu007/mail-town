<div align="center">

<img src="public/icon.svg" width="88" alt="">

# Mail Town

**Your Gmail as a small Renaissance town.**<br>
Each sender is a character who waits outside the right building with their letters.<br>
It runs on your own computer. All you sign in to is Google.

[Download](https://github.com/Ruberu007/mail-town/archive/refs/heads/main.zip) ·
[Start it](#start-it-on-your-computer) ·
[Connect Gmail](#connect-your-gmails) ·
[Fix a problem](#if-it-does-not-work) ·
[Join in](#join-in)

Free and open source, under the [MIT licence](LICENSE)

<img src="docs/demos/daily.gif" width="840" alt="Demo: choosing an urgent letter from the bank, keeping it, archiving others with the keyboard, undoing once, and going back to the whole town">

</div>

> Every picture here is the real app with its invented demo letters. No real mail is shown.

## About

An inbox is a list, and long lists are easy to ignore. Mail Town turns yours into a place. Newsletters arrive with a town
crier, the bank sends a banker in red, and a plague doctor waits in the dark alley with your spam. You see who came, what is
urgent and what can go, and every letter you handle is really kept, archived or rescued in Gmail.

It is free, open source and private: it runs on your own computer and talks only to Google.

## Contents

| Use it | Learn it | Look inside |
|---|---|---|
| [What it does](#what-it-does) | [Daily mail](#daily-mail) | [Safety and privacy](#safety-and-privacy) |
| [What you need](#what-you-need) | [Backlog](#backlog) | [Limits](#limits) |
| [Start it on your computer](#start-it-on-your-computer) | [The spam detective](#the-spam-detective) | [For developers](#for-developers) |
| [Connect your Gmails](#connect-your-gmails) | [New mail, sounds and music](#new-mail-sounds-and-music) | [Design notes](#design-notes) |
| [Update or remove it](#update-or-remove-it) | [Make the town yours](#make-the-town-yours) | [Join in](#join-in) |
| [If it does not work](#if-it-does-not-work) | [The 23 buildings](#the-23-buildings) | [Licence](#licence) |

## What it does

| Mail Town | How |
|---|---|
| **Sorts by sender** | 23 kinds of mail, each with its own building and character |
| **Puts urgent letters first** | They wait on the central piazza, marked in red |
| **Clears mail fast** | One key to keep, archive or undo |
| **Empties an old inbox** | Archives hundreds of old letters from one sender at a time |
| **Checks your spam** | A detective looks for real letters that landed there by mistake |
| **Hides sign-in codes** | They stay covered until you ask |
| **Holds many Gmails** | Each one has its own town |
| **Never deletes** | There is no delete anywhere in the code |

## What you need

| You need | Details |
|---|---|
| **A computer** | Mac, Windows or Linux, with any modern browser |
| **A Gmail account** | One or more. You sign in on Google's own page |
| **About two minutes, once** | To make a free Google key for each Gmail. The town shows each step |

You need no other account and no other service. You can look around with demo letters before you connect any mail.

## Start it on your computer

### 1. Download

1. Open the **[direct download](https://github.com/Ruberu007/mail-town/archive/refs/heads/main.zip)**, or press the green
   **Code** button at the top of this page, then **Download ZIP**.
2. Look in **Downloads** for `mail-town-main`. Safari unpacks it for you, so you may see a folder and no zip. If you see a
   zip, double-click it on a Mac, or right-click it and choose **Extract All** on Windows.

### 2. Open

Open the folder and double-click the launcher for your computer:

| Computer | Double-click |
|---|---|
| Mac or Linux | **Mail Town (Mac and Linux)** |
| Windows | **Mail Town (Windows)** |

A small window gets the town ready. Then your browser opens it at <http://127.0.0.1:4310>.

> [!IMPORTANT]
> **Keep the small window open while you play.** The address works only while it is open, and only on the same computer.

### 3. Allow it, the first time only

- **Mac:** if you see **“Mail Town (Mac and Linux).command” Not Opened**, follow [Your Mac does not open it](#your-mac-does-not-open-it).
- **Windows:** if you see a warning, press **More info**, then **Run anyway**.

You see demo letters first. To use your own mail, go to [Connect your Gmails](#connect-your-gmails).

### Your Mac does not open it

The first time, a Mac says **“Mail Town (Mac and Linux).command” Not Opened. Apple could not verify…** It says this about any
downloaded launcher whose maker is not registered with Apple. It has not found anything harmful.

Press **Done**. Do not press Return, because **Move to Trash** is the button already chosen. Then use one of these two ways,
and only for a copy you downloaded from this repository.

**The quick way: one command**

1. Open **Terminal**: press <kbd>Command</kbd> + <kbd>Space</kbd>, type `Terminal` and press Return.
2. Paste this line and press Return:

   ```bash
   sh ~/Downloads/"mail-town-main/Mail Town (Mac and Linux).command"
   ```

3. If your Mac asks to let Terminal use your Downloads folder, press **Allow**.

Terminal then says **Mail Town is open**, and your browser shows the town. Keep the Terminal window open while you play. Use the
same line each time you want to play.

If it says **No such file or directory**, your folder has another name or place. Type `sh` and a space, drag the file **Mail
Town (Mac and Linux)** from Finder into the Terminal window, and press Return.

**The lasting way: open it with a double-click**

1. Double-click the launcher and press **Done**.
2. Straight away, open **System Settings**, then **Privacy & Security**, and scroll to the bottom.
3. Press **Open Anyway** beside the Mail Town message, and confirm with Touch ID or your Mac password.

You do this once for each copy you download.

<details>
<summary><b>What does it download the first time?</b></summary>
<br>

There is nothing to install first. The launcher fetches what is missing into this folder, which takes a minute or two. After
that it opens at once.

| What | From | When |
|---|---|---|
| Node.js, the engine (35 to 50 MB) | nodejs.org | Only if your computer has no Node.js 20 or newer |
| The 3D engine and two fonts | registry.npmjs.org | The first time, after an update, or if one is missing |

Every download must match a fingerprint kept in this project (`tools/node.txt` and `package-lock.json`), or it is thrown away.
Nothing is installed on the computer itself.

</details>

## Connect your Gmails

This takes about two minutes, once for each Gmail. Press **Open my Gmail**.

<img src="docs/images/connect.webp" width="720" alt="The window Connect your Gmail, with three short steps and the text Waiting for the file from Google">

1. Press **Open Google's page** and choose the Gmail you want in the town.
2. Keep **Desktop app**, tick the terms and press **Continue**.
3. Press **Download JSON**, then come back to Mail Town.

Mail Town sees the file arrive, puts it in its vault and takes you to Google's sign-in. Choose the same Gmail there. You can
delete the downloaded file afterwards.

**What happens by itself**

| Before | Now |
|---|---|
| Choose and remember a town key | The town makes its own key, and your computer remembers it |
| Make a project, switch on Gmail, fill in app details, add test users | Google's **Personal** page does this in one step |
| Find the key file and choose it | Mail Town picks it up from Downloads |
| Sign in to each Gmail again every week | Personal keys have [no 7-day limit](https://support.google.com/cloud/answer/15549945) |

**Good to know**

- **One key for each Gmail.** A Personal key works only for the Gmail that made it. For another one, press **Change**, then
  **Add another Gmail**.
- **Read first.** Mail Town asks for permission to make changes the first time you archive in each Gmail.
- **A work or school account** may need its administrator to allow this.

<details>
<summary><b>I already have a Google key from before</b></summary>
<br>

It goes on working, and your vault opens with your own town key as before. If its Google project is in **Testing**, Google
still ends each sign-in after 7 days. To stop that, press **Change**, **Add another Gmail**, and make a Personal key with the
same Gmail. Your buildings and kept letters stay.

</details>

<details>
<summary><b>I want to use my own town key</b></summary>
<br>

Press **Change**, then **Use my own town key**, and choose at least 10 characters. The town then asks for it each time it
opens. This is safer if other people use your computer account. **Stop asking for my key** goes back.

If you forget your own key, press **I forgot my town key**. The town starts with a new vault and you connect your Gmails
again. Your mail is not affected.

</details>

## Daily mail

This is where you start each day. Choose **Today**, **3 days** or **Week**, then visit people one by one.

<img src="docs/images/letter.webp" width="900" alt="An urgent letter from a bank, with the buttons Archive, Keep, Open in Gmail and Wrong building">

| Choice | What happens in the town | What happens in Gmail |
|---|---|---|
| **Archive** | The visitor leaves | The letter leaves the inbox and stays under All Mail |
| **Keep** | The letter waits at that character's building | Nothing. It stays in your inbox |
| **Open in Gmail** | Nothing | The letter opens in a new tab |
| **Stop visiting** | Nothing | Opens the sender's own unsubscribe page. You finish there |
| **Wrong building?** | That sender moves for good | Nothing |
| **Undo** | The visitor comes back | The letter goes back to where it was |

### Keys

| Key | Daily mail | Backlog |
|---|---|---|
| <kbd>N</kbd> <kbd>P</kbd> or arrows | Next, previous visitor | Next, previous sender |
| <kbd>A</kbd> | Archive this letter | Archive the chosen letters (asks first) |
| <kbd>K</kbd> | Keep | |
| <kbd>R</kbd> | Rescue, for a letter from spam | |
| <kbd>O</kbd> | Open in Gmail | See these letters in Gmail |
| <kbd>Z</kbd> | Undo | Undo |
| <kbd>M</kbd> | Mute | Mute |
| <kbd>Esc</kbd> | Close the letter | Close, or show all buildings again |

### Reading the town

| You see | It means |
|---|---|
| **A bigger building** | More of that kind of mail arrived |
| **Letters piled outside** | They are still waiting. The pile shrinks as you clear them |
| **Red banners** | Something there is urgent, and that visitor stands on the piazza |
| **A flower garland** | Everything there is done |
| **A new tree, statue or rose bed** | You handled 5 more letters. There are 12 to collect |

Click a building or a visitor to fly there. Scroll or pinch to zoom, drag to move, and press **Whole town** to go back.

### On a small screen

The town also fits a phone-sized screen, with the visitors in a row at the top.

<img src="docs/images/phone.webp" width="260" alt="The whole town on a narrow screen"> <img src="docs/images/phone-letter.webp" width="260" alt="A letter from a friend on a narrow screen">

### Sign-in codes stay hidden

The Swiss Guard at the City Gate brings security codes. Dots cover the code until you press **Show code**.

<img src="docs/images/code.webp" width="720" alt="A verification code covered by dots, with a Show code button">

### This month's rides and food

Click the **Coach House** to see what you spent this month, added up from your Uber receipts.

<img src="docs/images/coach.webp" width="720" alt="The Coach House showing a total of LKR 3,110.00 this month from 2 Uber receipts">

## Backlog

For an inbox with thousands of old letters. Press **Backlog** and mail older than a week turns into crowds, one per sender,
biggest first.

<img src="docs/demos/backlog.gif" width="840" alt="Demo: choosing the biggest crowd, choosing how old the letters must be, archiving 1,133 letters together, then undoing it">

1. **Choose a crowd.** You see a few of its letters.
2. **Choose how old** they must be: 1 week, 1 month, 6 months or 1 year.
3. **Archive them together.** Mail Town asks before it does anything.
4. **Changed your mind?** Undo covers the last 20 clear-outs and still works after a restart.

- **Starred mail** is always left out.
- For people, work, banks and official mail, the town suggests only the oldest letters first.
- Click a building to see only its senders.
- Sorting asks Gmail about each sender once, so the time depends on how many senders you have. You can start clearing while it
  runs.

## The spam detective

<img src="docs/images/cast/detective.webp" align="right" width="120" alt="The detective with a lantern and a magnifying glass">

Good mail sometimes lands in spam, and Gmail deletes spam after 30 days. The detective keeps watch at the **Dark alley** and
checks it for you.

<img src="docs/demos/detective.gif" width="840" alt="Demo: opening the Dark alley, reading the detective's clues, rescuing a friend's letter, and looking at a scam letter">

| He checks | A bad sign |
|---|---|
| Is the address verified? | It failed Google's own check |
| Is the name honest? | It says "PayPal" or "Bank" but writes from another address |
| Where do answers go? | To a different address |
| What words does it use? | "You have won", "verify your account" and similar |
| Do you know each other? | You never wrote to them or received their mail |

He puts every letter under **Looks genuine**, **Not sure** or **Keep out**. Letters that look genuine join your daily queue.
**Rescue** moves a letter to your inbox, and **Undo** puts it back.

> [!CAUTION]
> The detective can be wrong, so look before you trust. Mail Town never opens links in spam and never unsubscribes from it.

## New mail, sounds and music

The town looks for new mail every 3 minutes while it is open. The sender walks in from the corner and rings a tiny bell.

<img src="docs/demos/arrival.gif" width="840" alt="Demo: Nila walks in from the corner, rings a bell with both hands, and a bubble says New letter from Nila">

Press **Sound** to choose:

| Setting | Choices |
|---|---|
| **Town sounds** | On or off. Each kind of visitor has their own sound |
| **Town minstrel** | He plays *Greensleeves* while the town is open, on an instrument that suits the building you visit. Click him to let him rest or play again. He is quiet while you look at another tab |
| **Volume** | Quiet to loud |
| **Tell me about** | Urgent letters and people, every new letter, or nothing |

- Notices show **who** wrote, never the subject. Codes and spam never cause one.
- Nothing can arrive while the town is closed.
- The app makes every sound itself. There are no recordings.

## Make the town yours

<img src="docs/demos/buildings.gif" width="840" alt="Demo: building a Harbour and a Bell Tower, then moving a sender to the Guild Hall">

- **Buildings appear by themselves** the first time a kind of mail arrives, so your town will not look like anyone else's.
- Press **Buildings** to remove one, bring it back, or build one now. Removing hides that kind of mail in Mail Town only.
  Nothing changes in Gmail, and urgent letters still come to the piazza.
- **Wrong building?** on a letter moves that sender for good. Moving someone to the **Guild Hall** tells Mail Town where you
  work, so everyone at that company moves too.
- **What do you do?** in the Buildings list is optional. It helps when one email means different things in different jobs:

| Your work | What changes |
|---|---|
| I run a hotel or rent out rooms | Booking.com, Airbnb and similar go to the Trading Post, as your customers |
| I drive or deliver | Uber, PickMe and delivery apps go to the Guild Hall, as your work |
| I work in health care | Hospital and clinic mail goes to the Guild Hall |
| I am a creator or musician | YouTube, Instagram, Spotify and similar go to the Trading Post, as your audience |
| I buy and sell for a living | Orders and marketplaces go to the Trading Post, as your business |
| I work in government or law | Government and court mail goes to the Guild Hall |

- **Mail forwarded from another address?** The letter says **Sent to**, and a mailbox list lets you see one address at a time.

Your choices are kept in the vault.

## The 23 buildings

<img src="docs/images/grand.webp" width="900" alt="A large town with all 23 buildings standing">

| | Building | Who comes | What they bring |
|:-:|---|---|---|
| <img src="docs/images/cast/friend.webp" width="64" alt=""> | **Your villa** | Friend | Letters from real people |
| <img src="docs/images/cast/courier.webp" width="64" alt=""> | **Guild Hall** | Work page | Work mail, shared documents, payslips and rosters |
| <img src="docs/images/cast/trade.webp" width="64" alt=""> | **Trading Post** | Trader | New orders, customer enquiries and support tickets |
| <img src="docs/images/cast/chancery.webp" width="64" alt=""> | **Chancery** | Magistrate | Government, tax, courts, permits and pensions |
| <img src="docs/images/cast/owl.webp" width="64" alt=""> | **University** | Scholar | University and course mail |
| <img src="docs/images/cast/learning.webp" width="64" alt=""> | **Academy** | Philosopher | Online courses, languages and lessons |
| <img src="docs/images/cast/banker.webp" width="64" alt=""> | **Bank** | Banker | Statements, reminders and account notices |
| <img src="docs/images/cast/bills.webp" width="64" alt=""> | **Toll House** | Toll clerk | Phone, internet, power and water bills |
| <img src="docs/images/cast/health.webp" width="64" alt=""> | **Apothecary** | Apothecary | Appointments, results and prescriptions |
| <img src="docs/images/cast/bells.webp" width="64" alt=""> | **Bell Tower** | Bell ringer | Invitations, tickets and appointments |
| <img src="docs/images/cast/jobs.webp" width="64" alt=""> | **Hiring Hall** | Herald | Job alerts, applications and interviews |
| <img src="docs/images/cast/travel.webp" width="64" alt=""> | **Harbour** | Navigator | Flights, hotels and bookings |
| <img src="docs/images/cast/guard.webp" width="64" alt=""> | **City Gate** | Swiss Guard | Security alerts and sign-in codes |
| <img src="docs/images/cast/driver.webp" width="64" alt=""> | **Coach House** | Coachman | Rides and food deliveries |
| <img src="docs/images/cast/shopkeeper.webp" width="64" alt=""> | **Market Loggia** | Merchant | Orders, receipts, parcels, subscriptions and home listings |
| <img src="docs/images/cast/tech.webp" width="64" alt=""> | **Workshop** | Inventor | Software, developer tools and gadgets |
| <img src="docs/images/cast/post.webp" width="64" alt=""> | **Post Office** | Postmaster | Automatic mail that fits nowhere else yet |
| <img src="docs/images/cast/community.webp" width="64" alt=""> | **Community Hall** | Friar | Charities, faith groups, clubs and volunteering |
| <img src="docs/images/cast/newspaper.webp" width="64" alt=""> | **Print House** | Town crier | Newsletters and articles you chose to read |
| <img src="docs/images/cast/music.webp" width="64" alt=""> | **Music Hall** | Lute player | Films, games, music and books |
| <img src="docs/images/cast/gossip.webp" width="64" alt=""> | **Theatre** | Venetian lady | Facebook, LinkedIn, Reddit and friends |
| <img src="docs/images/cast/hawker.webp" width="64" alt=""> | **Fairground** | Jester | Promotions and offers |
| <img src="docs/images/cast/stranger.webp" width="64" alt=""> | **Dark alley** | Plague doctor | Spam from the last 30 days, checked by the detective |

**How a letter finds its building**

```mermaid
flowchart LR
  A[New letter] --> S{In spam?}
  S -- Yes --> D[Dark alley]
  S -- No --> B{Did you move<br>this sender?}
  B -- Yes --> C[The building<br>you chose]
  B -- No --> E{Does your job<br>change it?}
  E -- Yes --> F[The building<br>for your job]
  E -- No --> G[The town's rules:<br>sender, subject and<br>Gmail category]
```

The rules run inside the app. No AI reads your mail to sort it.

## Safety and privacy

Your mail goes from Gmail to your computer and nowhere else:

```mermaid
flowchart LR
  G[Gmail and<br>Google sign-in] <-- encrypted --> P[Mail Town<br>on your computer]
  P <-- this computer only --> B[Your browser]
  P <--> V[(Encrypted vault<br>data/vault.json)]
```

| Question | Answer |
|---|---|
| **Can it delete mail?** | No. Archive only removes the Inbox label. Rescue only moves a letter out of spam. Undo reverses both |
| **Does it see my Gmail password?** | No. You sign in on Google's own page |
| **Where are my letters stored?** | Nowhere. Letters are never written to disk |
| **What is in the vault?** | Sign-ins, the Google keys, your choices and undo steps, encrypted with scrypt and AES-256-GCM |
| **Who does it talk to?** | Once the downloads are done, only `gmail.googleapis.com` and `oauth2.googleapis.com` |
| **Can other websites use my open town?** | No. Requests from other pages are refused |
| **Where is the key to the vault?** | In your computer's own password store: Keychain on a Mac, Data Protection on Windows, the keyring on Linux. It is never in the Mail Town folder |
| **Who can open my town?** | Anyone who can use your computer account. Lock your screen when you leave, or use your own town key |
| **Can other people who share the computer open it?** | Not from their own accounts. The town opens by itself only in a browser that Mail Town started |
| **Does it read my Downloads folder?** | Only while it waits for Google's key, and only files named `client_secret….json` that are new |
| **Does it lock by itself?** | With your own town key, after 1 hour. You can choose 15 minutes, 4 hours, or only when Mail Town stops |
| **What if somebody guesses my own key?** | After 5 wrong tries, each new try must wait longer |
| **What if somebody changes the app's files?** | The town stops and warns you. This catches careless tampering, but somebody with full control of your computer could remove the warning too |

> [!NOTE]
> **What no app can stop:** a virus already running on your computer can watch your screen and keyboard. Keep the computer
> updated, and get Mail Town only from [this repository](https://github.com/Ruberu007/mail-town).

## Limits

- Daily mail shows the newest **100 letters**. Clear some, then reload for more.
- The detective looks at up to **100 spam letters** from the last 30 days.
- Subject rules understand **English**. Well-known senders work in any language.
- The Coach House adds up **Uber** receipts only.
- Sorting is good but not perfect. **Wrong building?** fixes a sender for good.

## Update or remove it

**Update**

1. Close the small window.
2. Download Mail Town again and unpack it.
3. Move the `data` folder from the old folder into the new one. It holds your vault.
4. Start the new copy and press **Open my Gmail** if it does not open by itself. It says that its files have changed. Press **I updated it myself**.

**Remove**

1. Press **Change**, then **Remove** beside each Gmail. This also takes back Mail Town's permission at Google.
2. Delete the Mail Town folder. On a Mac or Linux, an entry called **Mail Town** stays in the password store. It opens nothing
   once the folder is gone, and you can delete it there.

## If it does not work

| What you see | What to do |
|---|---|
| No zip in Downloads | Look for a folder called `mail-town-main`: Safari already unpacked it |
| A plain page saying Mail Town cannot start from this file | You opened `index.html`. Use the launcher in the main folder instead |
| "This site can't be reached" or "Safari can't connect to the server" | The small window is closed. Double-click the launcher again |
| **“Mail Town (Mac and Linux).command” Not Opened** on a Mac | Press **Done**, then follow [Your Mac does not open it](#your-mac-does-not-open-it) |
| The Mac says you do not have permission to run it | Open **Terminal**, type `sh` and a space, drag the launcher into that window and press Return |
| The small window says something already uses the address | Mail Town is probably already running. Open <http://127.0.0.1:4310> |
| "could not be downloaded" | Check your internet connection, then double-click the launcher again |
| "Switch on Gmail for your key" | Press **Open Google's page**, then **Enable**. Wait a minute and press **Sign in again** |
| Mail Town keeps waiting for the file | Open **The file does not arrive?** and choose the file yourself. On a Mac, also allow access to Downloads if it asks |
| Google says `client_user_mismatch` | You chose another Gmail than the one that made the key. Go back and choose the same one, or make a key for this one |
| "Open Mail Town from its launcher" | This browser was not opened by Mail Town. Close the small window and start Mail Town again |
| "This computer has no key for your town" | Press **Try again**. If the folder came from another computer, press **Start with a new vault** |
| "Gmail access was not ticked" | Sign in again and tick the Gmail box on Google's page |
| "Google ended this sign-in" | Press **Sign in again**. If it happens every week, [your key is an older one](#connect-your-gmails) |
| "The town's files have changed" | Normal after an update. If you did not update, keep it locked and download a fresh copy |
| You forgot your own town key | Press **I forgot my town key** |

## Join in

Everyone is welcome in the town, whatever your job and whatever mail you get.

| You want to | Do this |
|---|---|
| **Report a problem** | [Open an issue](https://github.com/Ruberu007/mail-town/issues). Say what you did, what you saw, and which computer and browser you use |
| **Move a sender to a better building** | Open an issue with the sender's domain, such as `shop.example`, and the building where it belongs |
| **Change the code** | Fork the repository, make your change, run `npm test` and open a pull request |

> [!WARNING]
> **Issues and pull requests are public.** Never post real letters, addresses, sign-in codes, your `client_secret….json` file or
> anything from your `data` folder. Cover private details in screenshots.

A few rules keep the town safe and calm:

- It never deletes mail, and asks before it changes many letters.
- It talks to Google only, and sends no statistics to anyone.
- Demo letters and tests use invented mail only.
- New buildings and characters keep the Renaissance style. The words stay short and in plain English.

## For developers

You need Node.js 20 or newer.

```bash
npm run play    # get what is missing, start the town and open the browser
npm ci          # or get the parts yourself
npm start       # start without opening the browser
npm test        # run all tests
```

`PORT=5000 npm start` uses another port. The town has no build step: the browser loads the files in `public/` as they are.

| Folder | What is inside |
|---|---|
| `public/` | The page: 3D town, characters, sounds and dialogs |
| `src/` | The local server: Gmail, sign-in, vault, backlog and demo letters |
| `shared/` | Rules used by both: sorting, detective, jobs and senders |
| `tools/` | First-time downloads for the launchers |
| `test/` | Tests. `test/mail/` holds invented mail from about 70 kinds of people |
| `docs/` | Pictures, demos and design notes |
| `data/` | Made on your computer and never uploaded: the vault and your settings |

- **Built with** plain JavaScript, [three.js](https://threejs.org) and two fonts, Bricolage Grotesque and EB Garamond. The server
  uses only what comes with Node.js.
- **Sorting has a score.** The tests fail if sorting gets worse.
- **Work and news senders in a file:** copy `config.example.json` to `data/config.json`, list your own domains and start the
  town again.
- **A newer Node.js for the launchers:** replace the lines in `tools/node.txt` with the new file names and fingerprints.

### Design notes

| Topic | Note |
|---|---|
| The first idea | [Mail Town](docs/superpowers/specs/2026-12-26-mail-town-design.md) |
| Look and characters | [Renaissance town](docs/superpowers/specs/2026-12-26-renaissance-design.md) |
| Old mail | [Backlog mode](docs/superpowers/specs/2026-12-26-backlog-design.md) |
| Spam | [Spam detective](docs/superpowers/specs/2026-12-26-spam-detective-design.md) |
| Sorting for every job | [Mail for every profession](docs/superpowers/specs/2026-12-26-every-profession-design.md) |
| Your own buildings | [A town built from your own mail](docs/superpowers/specs/2026-12-26-your-buildings-design.md) |
| Several addresses | [Several mailboxes in one town](docs/superpowers/specs/2026-12-26-mailboxes-design.md) |
| Security | [Several Gmails, hard security](docs/superpowers/specs/2026-12-26-secure-accounts-design.md) |
| Gmail sign-in only | [Gmail sign-in only](docs/superpowers/specs/2026-12-29-gmail-only-design.md) |
| Setup in two minutes | [Easy setup](docs/superpowers/specs/2026-12-30-easy-setup-design.md) |
| Sounds and notices | [Sounds and notices](docs/superpowers/specs/2026-12-26-sounds-and-notices-design.md) |
| Music | [The town minstrel](docs/superpowers/specs/2026-12-27-minstrel-design.md) |

## Licence

Mail Town is open source under the [MIT licence](LICENSE). You may use, change and share it, also in your own products, as long
as you keep the licence text with it. It comes without any warranty.

The parts it downloads have their own licences: [three.js](https://github.com/mrdoob/three.js/blob/dev/LICENSE) and
[Node.js](https://github.com/nodejs/node/blob/main/LICENSE) are free to use under their own terms, and the two fonts are under
the [SIL Open Font License](https://openfontlicense.org).

Mail Town is an independent project. It is not made, checked or supported by Google. Gmail is a trademark of Google LLC.

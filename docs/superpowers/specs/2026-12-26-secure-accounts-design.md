# Several Gmails, no Claude, hard security: design

**Asked for:** sign in to different Gmails inside the game, save several, switch freely, without Claude, and safe
against somebody planting a sniffer.

**Shape:** the version on the reader's own computer. Sign-in is on Google's page (OAuth with PKCE); the app never sees a password.

| Threat | Answer |
|---|---|
| Listening on the network | Only HTTPS to two Google hosts, certificates checked by Node, redirects refused. The page itself is served to this computer only |
| Stolen disk, backup or `data` folder | Vault: scrypt (N=2^17) + AES-256-GCM, new nonce per save. Sign-ins, Google key, undo steps and preferences are all inside |
| A bad website while the town is open | Host and Origin checks; every call needs a 256-bit pass kept for one tab. No cookies, because those are shared between ports |
| Hostile text in an email | Text is never markup; the content policy allows no foreign script and no connection except to the town |
| Guessing the town key | Slow key derivation, and growing waits after 5 wrong tries |
| An unattended screen | Lock button, automatic lock |
| Changed program files | Fingerprints of every file are kept in the vault; a change stops the town until the reader confirms an update |
| Too much power | Read-only first; archive permission per account on request; no delete anywhere; removing an account also revokes it at Google |

**Cannot be solved by any app:** malware already running as the reader or administrator can watch the screen, keyboard and memory.
**Rejected:** app passwords (full mailbox access, no scope); one shared public sign-in (needs Google's security review).

## Opening it on any computer

The launchers fetch what is missing, so nobody has to install Node.js. A pinned Node.js goes into `runtime/` and the npm
packages into `node_modules/`, both inside the folder. Each file is checked against a SHA-256 kept in the repository before
it is used. `tools/node.txt` was taken from the checksum list signed by a Node.js release key. To move to a newer Node.js,
replace the lines in that file. Install scripts never run.

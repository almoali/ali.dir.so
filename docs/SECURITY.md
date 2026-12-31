# Security and privacy

## Do this first

The public GitHub repository contained a file, `server/.env`, with a Gemini API key and a sign-in secret. It also contained `server/database.sqlite` with two user accounts: email addresses and scrambled (bcrypt) passwords. Both files are removed from the current code, but **they remain in the repository's history, where anyone can read them**.

Neither file can be downloaded from the live website any more (checked on 31 December 2026).

1. **Revoke the Gemini key** at [aistudio.google.com/apikey](https://aistudio.google.com/apikey). This is the step that ends the risk. Then check past usage and billing.
2. **Do not reuse the old sign-in secret.** The new server refuses to run accounts without a new one.
3. **Tell the two account holders**, unless both accounts are yours, that their email address and scrambled password were public, and to change that password anywhere else they used it.
4. **Decide about the history.** Removing the files from history means rewriting it, which changes every commit and breaks existing copies and forks. It does not undo the exposure, so step 1 matters more. It has not been done, because it needs your decision.

## What was wrong, and what changed

| Before | Now |
|---|---|
| Secrets and user data in a public repository | Removed and ignored by Git. A test fails if a key or database is committed |
| The server published its whole folder, including its own code | Only the website's own files are served |
| A fallback sign-in secret written in the code | No fallback. Accounts stay off without a strong secret |
| AI output placed in the page as raw HTML, so a crafted answer could run code | Output is escaped, and a strict content policy blocks inline scripts |
| Any website could use the API from a visitor's browser | Only ali.dir.so |
| No limits on use | Limits per minute, per visitor per day, and per day overall |
| Internal error messages shown to visitors | Plain messages. Details stay in the server log, without the question text |
| Weak sign-in | A six-digit code by email, which works for ten minutes and allows five tries. A password is optional, stored only in scrambled form (scrypt), and guessing is slowed down and then blocked for a while |
| Anyone who found the address could try administration pages | Four roles, checked on the server for every request. Opening them always needs a fresh emailed code. Every change is logged |
| 96 MB of Windows programs in the repository | Removed |
| Outdated Google library | Current one. `npm audit` reported 0 known problems on 30 December 2026 |

## Personal information

- No adverts, analytics or tracking cookies.
- Prayer logs, bookmarks and progress stay in the visitor's browser unless they open an account. Location always does. All of it can be exported or deleted at `/journey`.
- Guide questions pass through our server to Google. We neither save nor log their text.
- Private questions are emailed after two clear steps of consent, with a list of exactly what will be sent. The Guide conversation is included only if the visitor ticks a box.
- Accounts are optional and hold an email address and the synced progress. Members choose whether fasting, prayers, goals and the Life Map are included. Deleting the account deletes everything at once.
- Administrators cannot see anyone's worship record. The server has no route that returns it.
- A recitation recorded in Memorisation never leaves the page.

## Things to know

- The sign-in token is kept in the browser's storage, because the server is on another domain, where browsers block cookies more and more. The strict content policy is what protects it: no inline scripts and none from other websites. Tokens expire, and `/account` can sign out every other device.
- Usage limits are kept in the server's memory. They reset when the server restarts, and apply per server if you ever run more than one.
- GitHub Pages cannot send security headers, so the website's content policy is in each page. It cannot stop other websites from showing the pages in a frame. A proxy such as Cloudflare could add that.
- Religious belief is sensitive personal information under UK and EU law. The privacy policy and terms are written in plain language and match what the code does, but **they have not been checked by a lawyer**. Please have that done before a wide launch.
- Set a rule for how long private questions stay in the mailbox, and who can read them.

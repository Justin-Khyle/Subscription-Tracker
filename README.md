# Subscription tracker

Justin's personal subscription tracker. It grew out of **Subscriptions = Opps**, the CSC 642 (Human-Computer Interaction, SFSU, Fall 2026) group project by Justin Pailano, Nandha Sankar, Bryan Bernardo and Maaruf Shaikh: https://github.com/Justin-Khyle/csc642-subscriptions-opps. The design and the core rules come from there.

## What changed from the class version

- Starts empty: no sample data, and no made-up prices or dates filled in
- Saved in a private synced database on claude.ai instead of one browser
- Renewal reminders through Google Calendar (popup and email)
- Weekly, 3-month and 6-month billing, more services and categories
- A monthly budget, and a Spending page with real charges for the next 12 months
- Delete, backup, restore and CSV export
- Trials about to charge show under upcoming renewals, and survive a pause

## Working on it

Needs Node.js 22.12 or newer.

| Command | What it does |
|---|---|
| `npm install`, `npm run dev` | Runs it locally, saving to that browser only |
| `npm test` | Checks money, date, calendar and backup rules |
| `npm run build:web` | Builds the website version into `dist-web` |
| `npm run build` | Produces one self-contained `dist/index.html`, which is the file that gets published |

`src/domain` holds the rules, `src/state/platform.ts` the storage, `src/state/calendarSync.ts` the Google Calendar calls.

The published page needs these capabilities: `db` (read and write limited to the owner), `mcp` for Google Calendar's `create_event` and `delete_event`, and `downloads`.

## The website version

`.github/workflows/website.yml` tests, builds and publishes to GitHub Pages on every push to `main`. People sign in with Google and share one list, stored in Firestore (`src/state/firebase.ts`).

One-time setup:

1. In the Firebase console create a project, a Firestore database in production mode, and a web app. Put the web app's config in `src/state/firebaseConfig.ts`. It is not a secret.
2. Under Authentication, enable Google sign-in and add the GitHub Pages domain to the authorized domains.
3. Publish `firestore.rules` in the console with the real addresses filled in. Keep them out of this repo. Only those people can read or change anything.
4. In this repo's Settings > Pages, set the source to GitHub Actions.

Google Calendar reminders only work in the claude.ai version. The website uses email instead:

### Email reminders

`reminders/` is a Google Apps Script that reads the list each morning and emails what is due. It has to belong to the Google account that owns the Firebase project.

1. At script.google.com create a project. In Project Settings, turn on "Show appsscript.json manifest file in editor".
2. Paste in `Code.gs` and `appsscript.json`. Add anyone else to email to `ALSO_EMAIL`, only in that copy.
3. Choose `setup` in the toolbar, click Run and approve access. A test email arrives.

Changes here do not reach the script by themselves: paste the new version and run `setup` again.

Service logos: Simple Icons (CC0), SVG Logos (CC0), Devicon (MIT). Marks belong to their owners.

# Colourbud
Children Creative Art Showcase & Parent Community Portal

## Local setup
Install Node 24 or newer and open this folder in VS Code. In Terminal → New Terminal run each line separately.

```
npm.cmd ci
npm.cmd run setup
npm.cmd test
npm.cmd run dev
```

Open http://127.0.0.1:8787. Register with a private email and a new password of at least 12 characters. Use invented artist nicknames and practice art only. No child logins. Test a second account in a private browser window.

## Moderator setup
Use a dedicated parent account that you just created yourself. Emails are self-declared. Never grant access solely because you recognize an email. Stop the local server with Ctrl+C. List local account IDs and promote only the ID you control, replacing 123 below.

```
npx.cmd wrangler d1 execute colourbud --local --command "SELECT id,email FROM users"
npx.cmd wrangler d1 execute colourbud --local --command "UPDATE users SET admin=1 WHERE id=123"
```

Restart with npm.cmd run dev and refresh. Admin appears in the navigation. Review all text and images. Reject faces, signatures, school details, contact information and unsuitable content. Use a second parent account to test the approved gallery, comments and reports. A report hides the item pending another review. The author can still see its status in Dashboard.

## Free deployment
Use a Cloudflare Workers Free account. Keep credentials out of source control. Sign in locally and initialise an empty database.

```
npx.cmd wrangler login
npx.cmd wrangler d1 create colourbud
```

Copy the returned database ID over "local" in wrangler.jsonc. Do not duplicate the binding. Run the following once, then repeat deploy after code changes.

```
npx.cmd wrangler d1 execute colourbud --remote --file schema.sql
npx.cmd wrangler deploy
```

Use the HTTPS workers.dev address printed by the last command. Register a separate moderator account there and repeat the moderator steps with --remote instead of --local. Do not upload your local database. Check both / and /api/state in a fresh browser, then check access to a pending image from a second account.

## Implementation
HTML, CSS and JavaScript in site, a Cloudflare Worker in worker.js and SQL in schema.sql. Browser requests use same-origin JSON and a one-day HttpOnly session cookie. Passwords use salted PBKDF2. The database stores hashes of random session tokens. Server checks govern ownership, moderation and access to image bytes. The normal upload form redraws JPEG or PNG files onto a canvas and compresses them to JPEG before sending them. Images are stored as base64 inside D1. The four gallery examples and test thumbnail use original AI-generated art.

The local test runs the actual API handlers against an in-memory SQLite adapter. It does not change the deployed database. The local preview uses Wrangler's D1 emulator.

## Limits
For supervised evaluation with practice content. Guardian status is self-declared. No email verification or password recovery. No identity verification, continuous moderation staffing or legal compliance assessment. Before accepting personal data, add verified parental consent, retention and deletion policies, independent upload decoding, stronger abuse controls and a privacy review. For larger galleries paginate queries and move images into private object storage. Never publish the .wrangler directory.

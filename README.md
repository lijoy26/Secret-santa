# Secret Santa — free Cloudflare hosting

This project uses Cloudflare Pages (free static hosting + Pages Functions) and Cloudflare D1 (free database tier). Each participant receives a long, random private URL. The matching is created once and stored in D1; each recipient appears exactly once and nobody is assigned themselves.

## 1. Create the free database
1. Create a free account at https://dash.cloudflare.com/
2. Open **Workers & Pages → D1 SQL Database → Create database**.
3. Name it `secret-santa-db`.
4. Copy the database ID shown by Cloudflare.
5. Open `wrangler.toml` and replace `REPLACE_WITH_YOUR_D1_DATABASE_ID` with that ID.

## 2. Apply the database schema
In the D1 database, open **Console** and paste/run the full contents of `migrations/0001_init.sql`.

## 3. Set your admin password
In Cloudflare, open **Workers & Pages → secret-santa (after first deployment) → Settings → Variables and Secrets**.
Add a secret named `ADMIN_PASSWORD` with a strong password. Use the same value whenever you create a draw. Do not share it with participants.

## 4. Deploy
Install Node.js, then from this project folder run:

```bash
npx wrangler login
npx wrangler pages project create secret-santa
npx wrangler pages deploy public --project-name secret-santa
```

For Pages Functions, deploy from the project root so Wrangler can include the `functions/` directory:

```bash
npx wrangler pages deploy public --project-name secret-santa
```

If your Wrangler version does not detect the functions folder from this command, use the Cloudflare Pages Git integration: push this folder to a GitHub repository, create a Pages project from that repository, set build command to blank and output directory to `public`. Keep `functions/`, `wrangler.toml`, and `migrations/` at repository root. Bind the D1 database in the Pages project settings under **Functions → D1 database bindings** with variable name `DB` and database `secret-santa-db`. Add `ADMIN_PASSWORD` under **Settings → Variables and Secrets** and redeploy.

## 5. Use it
Open the Cloudflare Pages URL (for example `https://secret-santa.pages.dev`), enter the admin password and names (one per line), and create the draw. Send each person only their own link using WhatsApp. Participants do not need accounts or passwords.

## Important
- A draw requires at least 2 unique names; up to 100 are supported.
- Assignments are generated once and stored. Creating another draw makes a new set of assignments; it does not overwrite old links.
- Anyone possessing a participant's private link can view that assignment. Send links privately.
- This is a starter project, not a high-assurance identity system. Keep the admin password private and do not put participant links in public chats.
- Free-plan quotas and provider terms can change. Check Cloudflare's current plan limits.

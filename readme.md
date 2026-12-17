I can't attach files in this chat, so the whole project is inline below. Copy each block into the file named in its heading.

It's a multi-page Express 5 app with EJS templates (shared layout), SQLite storage, and Discord webhook delivery. Node 22+ is required.

Folder structure
boost-site/
├── package.json
├── .env.example
├── .gitignore
├── server.js
├── config/
│   ├── env.js            # validated environment (app refuses to start if misconfigured)
│   └── games.js          # games, ranks, prices, modes, extras (single source of truth)
├── db/
│   ├── index.js
│   └── schema.sql
├── lib/
│   ├── validate.js       # input validation and sanitizing
│   ├── pricing.js        # server-side price calculation
│   ├── turnstile.js      # captcha verification
│   └── discord.js        # embed builder, sender, retry job
├── middleware/
│   ├── csrf.js
│   └── rateLimits.js
├── routes/
│   ├── pages.js          # /, /faq, /terms
│   └── orders.js         # /order, /thanks/:id
├── views/
│   ├── partials/head.ejs
│   ├── partials/footer.ejs
│   ├── index.ejs  order.ejs  thanks.ejs  faq.ejs  terms.ejs  404.ejs  error.ejs
└── public/
    ├── css/style.css
    └── js/order.js


Security design
Threat	Defense
Bot spam, order flooding	Cloudflare Turnstile, honeypot field, per-IP rate limits, per-IP and per-Discord-user caps in the DB
Price tampering	The form never sends a price. The server recomputes it from config/games.js
Discord @everyone or role-ping injection	allowed_mentions is locked down, and user text goes inside code formatting
Markdown, link, or RTL-character tricks in Discord	Control, zero-width, and bidi characters stripped, and backticks neutralized
SQL injection	Prepared statements only
XSS	EJS escapes all output, strict CSP, no inline scripts or styles
Cross-site form posting	CSRF token (double-submit cookie, SameSite=Strict)
Mass assignment, prototype pollution	Zod schema strips unknown fields, Object.hasOwn on lookups, extended: false body parsing
Webhook leak	Webhook URL lives only in env vars and is never logged
Lost orders if Discord is down	Orders are saved first, and a retry job re-sends unsent ones
Customer credential leaks	The site collects no game credentials. Details are exchanged only in the private Discord ticket
IP privacy	IPs are stored only as HMAC hashes




Run it
bash
mkdir boost-site && cd boost-site
# create the files above, then:
npm install express ejs helmet express-rate-limit cookie-parser better-sqlite3 zod
cp .env.example .env     # fill IP_HASH_SECRET and your real webhook URL
npm run dev              # http://localhost:3000



What lands in your Discord channel
@Boosters new order
┌─────────────────────────────────────────────
│ 🆕 New order • ORD-7K3M9QXA
│ 🎮 Game: Valorant     🌍 Region: EU     🕹️ Mode: Piloted
│ 📈 Boost: Gold 2 (45 pts)  →  Diamond 1
│ ⚡ Extras: Express (priority), Live stream
│ 💰 Price: $66.15      👤 Customer: `johndoe`
│ 📝 Notes: ```EU evenings only```
│ Status: NEW · awaiting payment in ticket
└─────────────────────────────────────────────

The order ID is the link between the website, the database, and the customer's ticket. Current points are informational, so adjust the final price in the ticket if needed.

Before going live
Persistent storage: SQLite is a file. On hosts with ephemeral disks (Render free tier, Heroku) it is wiped on every deploy. Mount a persistent volume and point DATA_DIR at it (Fly volumes, Railway volumes, Render disks), and back it up regularly. Otherwise switch to hosted Postgres.
TRUST_PROXY: if it's wrong, all visitors share one IP, or attackers can spoof theirs and bypass rate limits. Log req.ip once after deploying to verify it.
Real Turnstile keys: create a widget in the Cloudflare dashboard and replace the dev test keys. The test keys pass every check.
Put Cloudflare in front (free plan) for DDoS protection and to hide your origin IP.
Harden the Discord side: since payment happens there, impersonation is your biggest risk. Use a ticket bot, 2FA for all staff, restricted permissions on the order channel, and a policy that staff never take payment outside tickets. Verify in the ticket that the person matches the Discord handle on the order, since usernames alone prove nothing. If the webhook URL ever leaks, delete it and create a new one.
Pricing and Terms: all prices are placeholders. Your Terms should honestly disclose that boosting violates most publishers' rules and can get accounts banned.
Good next steps
A small Discord bot (discord.js) with Claim / Mark paid / Complete buttons that update status in the DB.
Admin-side order lookup by ID.
A form-timing check (reject submissions under about 3 seconds) as extra bot defense.

Want me to write the Discord bot with the claim and status buttons next, or the Postgres version of the database layer?
# Strike Mart — with real Steam login

This version has an actual Node/Express backend: real Steam login (OpenID
2.0) and real CS2 inventory fetching. Everything else (bidding, chat,
slot machine) is still front-end mock data, same as before.

**I could not install dependencies or run this myself** — this sandbox has
no network access, so `npm install` fails here. The code follows the
standard, well-established pattern for Steam login (`passport-steam`) and
inventory fetching (Steam's public inventory JSON endpoint), and it passed
a syntax check, but you'll need to actually run it to confirm it works
end-to-end. If something doesn't work, send me the error and I'll fix it.

## Setup

1. **Get a Steam Web API key** — go to
   https://steamcommunity.com/dev/apikey while logged into Steam. It'll
   ask for a domain name; for local testing just enter `localhost`.

2. **Install dependencies**
   ```
   cd strikemart-server
   npm install
   ```

3. **Configure environment**
   ```
   cp .env.example .env
   ```
   Open `.env` and paste your API key into `STEAM_API_KEY`. Leave
   `DOMAIN=http://localhost:3000` as-is for local testing — Steam allows
   `http://localhost` as a valid OpenID realm.

4. **Run it**
   ```
   npm start
   ```
   Then open **http://localhost:3000** in your browser (not `index.html`
   directly — it has to be served by the Node server for login/session
   cookies and the API routes to work).

5. **Try logging in** — click "Sign in with Steam" in the nav. It's a real
   redirect to steamcommunity.com; approve it, and Steam sends you back
   to `/profile.html` with a session cookie set.

6. **Inventory** — go to the Sell page while logged in. It calls
   `/api/inventory`, which fetches your real CS2 inventory from Steam.
   This only works if your Steam inventory privacy is set to **Public**
   (Steam Settings → Privacy Settings). If it's private, the page tells
   you that directly and links you to the setting.

7. **Publish a listing** — pick an item, set a price, hit Publish. It's
   saved (in memory, see note below) and will show up on the Marketplace
   and your Profile's Active tab.

## What's real now vs. still mocked

**Real:**
- Steam login (OpenID 2.0, via `passport-steam`) — you get an actual
  session tied to your actual SteamID64.
- Inventory fetching — pulls your actual CS2 items, images and all, from
  Steam's inventory endpoint.
- Publishing a listing — goes through a real API call and is stored
  server-side (not just a toast message like before).

**Still mocked / needs more work before this is production-ready:**
- **Listings storage is in-memory** (a plain JS array in `server.js`) —
  it resets every time the server restarts, and there's no database. Swap
  in Postgres/Mongo/etc. and this becomes durable.
- **No ownership/trade verification** — right now anything posted to
  `/api/listings` gets accepted as long as you're logged in; a real
  version needs to verify the asset actually belongs to that user's
  current inventory, and needs to create a real Steam trade offer when
  an item sells (not just record a price).
- **Bidding and chat are still purely client-side mock data** — a real
  version needs server-authoritative bids and persisted, delivered chat
  messages (a database + WebSockets), same as noted before.
- **Wallet balance is a hardcoded `$0.00`/`$128.40` placeholder** — no
  real payments/payouts are wired up.

## A note on hosting this for real (not just localhost)

If you deploy this somewhere, `DOMAIN` in `.env` must be the real public
HTTPS URL of your site (Steam OpenID works over plain HTTP only for
`localhost`; anywhere else needs HTTPS), and you'll want a proper session
store (e.g. Redis) instead of the default in-memory one, since the
default doesn't scale past a single server process.

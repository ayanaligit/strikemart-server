/**
 * Strike Mart — server
 *
 * Real Steam login (OpenID 2.0 via passport-steam) + real CS2 inventory
 * fetching from Steam's public inventory endpoint, plus a minimal
 * in-memory listings store so items picked from your inventory can
 * actually be published and show up on the site.
 *
 * Requires Node 18+ (uses the built-in global fetch).
 */

require('dotenv').config();
const express = require('express');
const session = require('express-session');
const passport = require('passport');
const SteamStrategy = require('passport-steam').Strategy;
const path = require('path');

const PORT = process.env.PORT || 3000;
const DOMAIN = process.env.DOMAIN || `http://localhost:${PORT}`;
const STEAM_API_KEY = process.env.STEAM_API_KEY;
const CS2_APP_ID = 730;
const CS2_CONTEXT_ID = 2;

if (!STEAM_API_KEY) {
  console.warn(
    '\n[strike-mart] Warning: STEAM_API_KEY is not set.\n' +
    '  Steam login will fail without it. Get a free key at\n' +
    '  https://steamcommunity.com/dev/apikey and put it in a .env file\n' +
    '  (copy .env.example to .env first).\n'
  );
}

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.use(session({
  secret: process.env.SESSION_SECRET || 'dev-secret-change-me',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 1000 * 60 * 60 * 24 * 7 }, // 7 days
}));

passport.serializeUser((user, done) => done(null, user));
passport.deserializeUser((obj, done) => done(null, obj));

passport.use(new SteamStrategy(
  {
    returnURL: `${DOMAIN}/auth/steam/return`,
    realm: DOMAIN,
    apiKey: STEAM_API_KEY,
  },
  (identifier, profile, done) => {
    // `profile` is the user's public Steam profile (SteamID64, display
    // name, avatar, etc). We don't need a database for this prototype —
    // the whole profile is just kept in the session.
    process.nextTick(() => done(null, profile));
  }
));

app.use(passport.initialize());
app.use(passport.session());

function requireAuth(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'not_logged_in' });
  next();
}

/* --------------------------------------------------------------------- */
/* Auth routes                                                            */
/* --------------------------------------------------------------------- */

// Kicks off the real Steam OpenID flow — this redirects the browser to
// steamcommunity.com. It cannot happen inside a modal or fetch() call;
// Steam requires a full top-level page redirect.
app.get('/auth/steam', passport.authenticate('steam'));

// Steam redirects back here after the user approves the login.
app.get(
  '/auth/steam/return',
  passport.authenticate('steam', { failureRedirect: '/' }),
  (req, res) => res.redirect('/profile.html')
);

app.post('/auth/logout', (req, res) => {
  req.logout(() => res.redirect('/'));
});

// Frontend polls this on page load to know whether someone is logged in.
app.get('/api/me', (req, res) => {
  if (!req.user) return res.json({ loggedIn: false });
  const p = req.user._json || {};
  res.json({
    loggedIn: true,
    steamId: req.user.id,
    name: req.user.displayName,
    avatar: p.avatarfull || req.user.photos?.[2]?.value,
    profileUrl: p.profileurl,
  });
});

/* --------------------------------------------------------------------- */
/* Inventory                                                              */
/* --------------------------------------------------------------------- */

// Steam's inventory endpoint is public JSON (no API key needed) as long
// as the item owner's inventory privacy is set to Public. This is the
// same endpoint every skin marketplace uses to read a CS2 inventory.
app.get('/api/inventory', requireAuth, async (req, res) => {
  const steamId = req.user.id;
  const url = `https://steamcommunity.com/inventory/${steamId}/${CS2_APP_ID}/${CS2_CONTEXT_ID}?l=english&count=2000`;

  let response;
  try {
    response = await fetch(url, { headers: { 'User-Agent': 'StrikeMart/1.0' } });
  } catch (err) {
    console.error('Inventory fetch failed:', err);
    return res.status(502).json({ error: 'steam_unreachable' });
  }

  if (response.status === 403) {
    return res.status(403).json({ error: 'inventory_private' });
  }
  if (response.status === 429) {
    return res.status(429).json({ error: 'rate_limited' });
  }
  if (!response.ok) {
    return res.status(502).json({ error: 'steam_error', status: response.status });
  }

  const data = await response.json();
  if (!data || !Array.isArray(data.assets)) {
    // Steam returns 200 with no `assets` key for an empty inventory too.
    return res.json({ items: [] });
  }

  res.json({ items: mergeInventory(data) });
});

function mergeInventory(data) {
  const descriptions = {};
  (data.descriptions || []).forEach((d) => {
    descriptions[`${d.classid}_${d.instanceid}`] = d;
  });

  return (data.assets || []).map((asset) => {
    const desc = descriptions[`${asset.classid}_${asset.instanceid}`] || {};
    const tags = desc.tags || [];
    const find = (cat) => tags.find((t) => t.category === cat)?.localized_tag_name || null;

    return {
      assetId: asset.assetid,
      classId: asset.classid,
      name: desc.market_name || desc.name || 'Unknown item',
      marketHashName: desc.market_hash_name || null,
      iconUrl: desc.icon_url
        ? `https://community.cloudflare.steamstatic.com/economy/image/${desc.icon_url}`
        : null,
      tradable: !!desc.tradable,
      marketable: !!desc.marketable,
      weapon: find('Weapon'),
      exterior: find('Exterior'),
      rarity: find('Rarity'),
      type: find('Type'),
      stattrak: /StatTrak/i.test(desc.market_name || ''),
    };
  });
}

/* --------------------------------------------------------------------- */
/* Listings — in-memory only. Swap this for a real database (Postgres /
   Mongo / etc.) before this goes anywhere near production; everything
   here is wiped when the server restarts, and there's no protection
   against a user listing an item they don't actually own.             */
/* --------------------------------------------------------------------- */

const listings = [];
let nextListingId = 1;

app.get('/api/listings', (req, res) => {
  res.json({ listings });
});

app.post('/api/listings', requireAuth, (req, res) => {
  const { assetId, name, iconUrl, weapon, exterior, stattrak, mode, price, auctionHours, startingBid } = req.body || {};

  if (!assetId || !name || !price || isNaN(parseFloat(price))) {
    return res.status(400).json({ error: 'invalid_listing' });
  }

  const listing = {
    id: nextListingId++,
    sellerSteamId: req.user.id,
    sellerName: req.user.displayName,
    assetId,
    name,
    iconUrl: iconUrl || null,
    weapon: weapon || null,
    exterior: exterior || null,
    stattrak: !!stattrak,
    mode: mode === 'auction' ? 'auction' : 'instant',
    price: parseFloat(price),
    auctionHours: auctionHours ? parseInt(auctionHours, 10) : null,
    startingBid: startingBid ? parseFloat(startingBid) : null,
    createdAt: new Date().toISOString(),
    status: 'active',
  };
  listings.unshift(listing);
  res.status(201).json({ listing });
});

app.get('/api/listings/mine', requireAuth, (req, res) => {
  res.json({ listings: listings.filter((l) => l.sellerSteamId === req.user.id) });
});

app.listen(PORT, () => {
  console.log(`Strike Mart listening at ${DOMAIN}`);
});

# Sharing zones — how links work

A shared link carries the **whole zone** (name, address, position, radius, note or
list, trigger, reminder type) plus the sender's name, version and signature.
No server is needed: the link goes through the phone's normal share menu.

## Size

Token (format 2) = base64url of `[2][64-byte Ed25519 signature][deflate(JSON)]`.

| Zone | Link length |
|------|-------------|
| short note | ~500 characters |
| list of 10 items | ~620 |
| list of 30 items | ~900 |
| note of 1000 characters | ~700–1,100 |

About 400 characters are fixed (signature, public key, ids). Compression halves
the rest. Limits per zone (`features/zones/zoneLimits.ts`): name 60, note 1000,
50 list items of up to 100 characters — the longest possible link stays well
under ~4,000 characters.

## Where links work

| Channel | Works? |
|---------|--------|
| Viber, WhatsApp, Telegram, Messenger, e-mail | text always arrives; `geonotice://` is often **not clickable** → receiver copies the message and uses More → "Add a shared zone" |
| Same, with a web link (`https://…/z#…`) | clickable everywhere; opens the app directly when installed, else the page in `docs/share-web/z.html` |
| SMS | works, but a long link becomes several SMS / an MMS |
| QR code | practical up to ~1,000 characters (short zones only) |

## Turning on web links

1. Pick an address on a site you own, e.g. `https://fluxiosystem.com/geonotice/z`.
2. Upload `docs/share-web/z.html` to that address and
   `docs/share-web/.well-known/assetlinks.json` to `https://<host>/.well-known/assetlinks.json`
   (paste the SHA-256 from Play Console → App integrity → App signing).
3. Set `SHARE_CONFIG.webPrefix = 'https://<host><path>#'` and
   `SHARE_WEB = { host, path }` in `app.config.ts`, then build again.

The zone is after `#`, so it never reaches the web server.

## Later: short links (needs a server)

Store the zone on the server under `shareId` and send `https://…/z/<shareId>`
(~40 characters). Updates are then automatic (the receiver checks for a newer
version), but zones leave the phone — the privacy policy must say so.

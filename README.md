# GeoNotice — location reminders (version 1.0)

React Native app (Expo SDK 58, Expo Router, TypeScript) by Fluxio System.
Draw a **zone** around a place, add a note or a task list, and get a notification
(or an alarm) the moment you enter it, leave it, or both — also when the app is closed (APK).
The app also watches itself: if the phone puts it to sleep to save battery, it tells you
(Settings → Location & notifications → "Is GeoNotice working?", see `src/features/health/`).

- **Sharing** (`src/features/share/`): share a zone as a signed link. When you change it and
  tap “Send update”, the receiver's copy is **updated, never doubled**. Only the owner can update it.
- **Plans** (`src/features/plan/planConfig.ts`): 15-day promo (6 zones, 2 shares a day, alarms),
  then Free (3 zones, 1 share a day). **GeoNotice Plus** (25 zones, 10 shares a day) and
  **GeoNotice Pro** (no limits + alarm reminders), monthly or yearly. On every plan except Pro a
  **rewarded ad the user chooses to watch** adds +1 zone or +1 share. Received zones are free,
  existing zones always keep working.
- **Developer tools** (activity log, battery measurements, test buttons) are on in the preview APK
  and off in the production build — `src/config/devTools.ts`.
- **Look:** champagne-on-graphite, Fraunces (titles) + Inter (text); light and dark follow the phone.
- **Map:** OpenStreetMap via Leaflet — no Google key. Optional free CARTO key (`EXPO_PUBLIC_CARTO_KEY` in `.env`).
- **Languages:** English (main) and Serbian.
- **Code guide (Serbian):** [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

## Commands

| Command | What it does |
|---|---|
| `npm install` | Install dependencies (once) |
| `npm start` | Run in **Expo Go** on your phone (scan the QR code) |
| `npm run start:tunnel` | Same, if phone and PC are not on the same Wi-Fi |
| `npm run start:dev` | Run with a development build instead of Expo Go |
| `npm run android:local` | Build on your PC — **only with Android Studio + USB phone** (otherwise: “adb ENOENT”) |
| `npm run generate:licenses` | Rebuild the open-source licenses list (after adding packages) |
| `npm run generate:map` | Rebuild the bundled Leaflet + marker icons (after updating `leaflet`) |
| `npm run docs` | Generate code documentation into `docs/api/` (open `docs/api/index.html`) |
| `npm run typecheck` | Check types (`tsc --noEmit`) |
| `npm run lint` | Check code style |

### First time: link the new app to EAS

GeoNotice has a new package name (`com.fluxiosystem.geonotice`), so it is a new EAS project:

```powershell
npx eas-cli@latest login            # once
npx eas-cli@latest init             # creates the project and prints its id
```

Paste the printed id into `app.config.ts → EAS_PROJECT_ID`.

### Build an APK to test on the phone (Windows, EAS)

```powershell
$env:EAS_NO_VCS=1                   # only if the folder is not a git repository
npx eas-cli@latest build --profile preview --platform android
```

## Plans & ads — test mode and going live

Until keys are set, everything runs in **test mode**: purchases are simulated and the
"ad" is a 5-second test screen. The Plan screen has **Test tools** (end the promo, remove the subscription).
All numbers are in `src/features/plan/planConfig.ts`.

To go live:

1. **Google Play Console** → Monetize → Subscriptions → create `plus` and `pro`, each with a monthly and a yearly base plan.
2. **RevenueCat** (free up to a revenue limit) → new project → Android app (link the Play service account)
   → entitlements `plus` and `pro` (attach the Pro products to both)
   → default offering with packages `plus_monthly`, `plus_yearly`, `pro_monthly`, `pro_yearly`
   → copy the public Android SDK key to `planConfig.ts → revenueCat.androidApiKey`.
3. **AdMob** → add the app → create a **Rewarded** ad unit
   → app id into `app.config.ts → ADMOB_APP_ID.android`, unit id into `planConfig.ts → admob.rewardedAndroid`
   → Privacy & messaging → create the GDPR message (the app shows it before the first ad).
4. New EAS build. Real ads and purchases do not work in Expo Go — use the APK.

## Before publishing

Edit `src/features/about/appInfo.ts`: support e-mail, website, store link, and set `legalIsDraft: false`
after the Terms of use and Privacy policy (`legalTexts.ts`) were checked by a lawyer.
Play Console → Data safety: declare location (on device only), advertising ID (AdMob), purchase history (RevenueCat).

## Logo

The GeoNotice mark (a ring with a point — a zone) and the serif wordmark are drawn in `src/components/Logo.tsx`. To use an image instead, save it as
`assets/images/logo.png` and set `USE_IMAGE_LOGO = true` in that file.
The phone home-screen icon is `assets/images/icon.png` (1024 × 1024) plus the `android-icon-*.png` files — needs a new build.

## Expo Go vs real build

| | Expo Go (`npm start`) | Real build (APK) |
|---|---|---|
| Location tracking | while the app is open | also when the app is closed |
| "All the time" location permission | not needed | needed |
| Settings → Testing → *Live distance* | ✓ | – |
| Subscriptions and ads | test mode | real (once keys are set) |
| Opening shared links by tap | – (use More → “Add a shared zone”) | ✓ (`geonotice://` only where the chat app makes it clickable; web links everywhere — `src/features/share/README.md`) |

The app detects this automatically (`src/utils/runtime.ts → IS_EXPO_GO`).

## Testing

1. Settings → **Location & notifications → Ask for all permissions** (in the APK choose location **"Allow all the time"**).
2. Add a zone (choose Notification or Alarm, and On entering / On leaving / Both).
3. Settings → Testing → **Arrive at …** fires the reminder immediately.
4. Real test: close the app and walk to the place.
5. On Xiaomi / Samsung / Huawei: Settings → Apps → GeoNotice → Battery → **Unrestricted**.
6. The card **Is GeoNotice working?** shows what may block reminders, with a **Fix** button for each.
7. Sharing: Zone → **Share zone** → send it to yourself (e.g. Viber "My notes") → on a second phone tap the
   link (or copy the message → More → **Add a shared zone**). Edit the zone, tap **Send update**,
   import again — the zone is updated, not doubled.
8. Plans: More → Your plan → Test tools → **End promo now**; create a 4th zone → “Choose your plan” opens with the
   “Or, for free” ad button.

## Django model (for phase 2)

Matches `src/data/types.ts → Zone` and `src/data/api/mappers.ts → ZoneDTO`:

```python
class Zone(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    name = models.CharField(max_length=120)
    address = models.CharField(max_length=255, null=True, blank=True)
    latitude = models.FloatField()
    longitude = models.FloatField()
    radius = models.PositiveIntegerField(default=200)
    kind = models.CharField(max_length=10, choices=[("personal", "Personal"), ("shopping", "Shopping"), ("task", "Errand")])
    content_mode = models.CharField(max_length=4, choices=[("note", "Note"), ("list", "List")])
    note = models.TextField(blank=True)
    checklist = models.JSONField(default=list)   # [{id, text, done}]
    trigger = models.CharField(max_length=5, choices=[("enter", "Enter"), ("exit", "Exit"), ("both", "Both")])
    repeat = models.CharField(max_length=6, choices=[("always", "Always"), ("once", "Once")])
    alert_style = models.CharField(max_length=12, choices=[("notification", "Notification"), ("alarm", "Alarm")])
    active = models.BooleanField(default=True)
    reset_checklist_on_trigger = models.BooleanField(default=False)
    last_triggered_at = models.DateTimeField(null=True, blank=True)
    last_trigger_event = models.CharField(max_length=5, null=True, blank=True)  # "enter" / "exit"
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
```

Ids are UUIDs created on the phone. Keep the local copy as the source for reminders (the
background task must work without internet) and add a sync step — see `docs/ARCHITECTURE.md`.

Shared zones add one optional field (`share`, see `src/data/types.ts → ZoneShare`):

```python
    share_id = models.CharField(max_length=40, null=True, blank=True)   # same id on every phone
    share_role = models.CharField(max_length=8, null=True, blank=True)  # "owner" / "received"
    share_version = models.PositiveIntegerField(default=0)
    share_owner_key = models.CharField(max_length=64, null=True, blank=True)  # Ed25519 public key
    share_owner_name = models.CharField(max_length=60, blank=True)
```

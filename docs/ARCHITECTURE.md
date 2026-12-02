---
title: Arhitektura (vodič kroz kod)
---

# Arhitektura — vodič kroz kod (GeoNotice 1.0)

Ovaj dokument objašnjava **kako je aplikacija složena** i **gde šta menjaš**.
Komentari u kodu su na engleskom (glavni jezik aplikacije), a vodič je na srpskom.

HTML dokumentacija iz komentara: `npm run docs` → otvori `docs/api/index.html`.

---

## 1. Princip

- **Bez apstraktnih slojeva.** `createZone()` u `data/zones.ts` pročita listu, doda zonu, sačuva listu. To je sve.
- **Jedna celina = jedan folder** u `src/features/`. Kad unapređuješ npr. deljenje zona, radiš u `src/features/share/`; planove i reklame u `src/features/plan/`.
- **Fajlovi u `src/app/` su jedan red** — samo kažu koji ekran se otvara na kojoj adresi.
- **Svi tekstovi su u `i18n/en.ts` i `i18n/sr.ts`** (TypeScript proverava da prevod postoji).

---

## 2. Glavni pojam: Zona

Zona = krug na mapi + šta da zapamtiš (beleška ili lista) + kako da te podseti.

| Polje | Značenje |
|---|---|
| `name`, `address`, `latitude`, `longitude`, `radius` | gde je zona |
| `kind` | tip: Lično / Kupovina / Obaveza (ikonica i boja) |
| `contentMode`, `note`, `checklist` | beleška ili lista zadataka |
| `trigger` | pri ulasku, pri izlasku ili **oba** (`enter` / `exit` / `both`) |
| `repeat` | svaki put / samo jednom |
| `alertStyle` | obaveštenje ili alarm (vidi odeljak 5a) |
| `address` | adresa (posebno polje u uređivaču; lupa je traži i pomera pin) |
| `active` | „Podseti me pri ulasku“ |
| `resetChecklistOnTrigger` | lista se odštiklira pri svakoj poseti |
| `lastTriggerEvent` | šta je poslednje iskočilo (ulazak/izlazak) — za okidač „oba“ |
| `share` | `null` = obična zona; inače podaci o deljenju (vidi 4d) |

Podaci iz verzije 1.x (posebna „mesta“ i „podsetnici“) automatski se pretvaraju u zone
pri prvom pokretanju (`data/zones.ts → migrateFromV1`). Stari podaci ostaju netaknuti.

---

## 3. Struktura foldera

```
src/
├── app/                        ← RUTE (1 red po fajlu)
│   ├── _layout.tsx             ← start, alarm, tap na obaveštenje, banner
│   ├── (tabs)/_layout.tsx      ← donji meni: Mapa · Moje zone · Više
│   ├── (tabs)/index.tsx        → features/map/MapScreen
│   ├── (tabs)/zones/           → lista zona + detalj zone (/zones/<id>)
│   ├── (tabs)/plan.tsx, settings.tsx → otvaraju se iz „Više“ (bez dugmeta u meniju)
│   ├── (tabs)/more.tsx         → Više
│   ├── share.tsx               → uvoz podeljene zone (link ili Više → „Dodaj podeljenu zonu“)
│   ├── z.tsx                   → prima web link https://…/z#… (kad uključiš web linkove)
│   ├── pro.tsx                 → Izaberi plan: Plus / Pro (/pro?reason=zones|shares|alarm)
│   ├── edit-zone/[id].tsx      → nova zona (/edit-zone/new) / izmena
│   ├── alarm/[id].tsx          → alarm preko celog ekrana
│   ├── permissions.tsx         → Lokacija i obaveštenja
│   └── welcome.tsx
│
├── features/                   ← ★ CELINE
│   ├── map/                    ← početni ekran sa mapom
│   ├── zones/                  ← lista, detalj, uređivač, zoneActions (uredi/obriši), zoneVisuals
│   ├── share/                  ← ★ deljenje zona (potpisani link, ažuriranje bez dupliranja)
│   ├── plan/                   ← ★ promo, besplatno, Plus i Pro pretplata, reklame po izboru
│   ├── settings/               ← podešavanja (tema, jezik, ime), lokacija i obaveštenja
│   ├── alarm/                  ← ★ alarm: alarmConfig, alarmSound, AlarmScreen
│   ├── health/                 ← ★ čuvar: da li aplikacija stvarno radi u pozadini
│   ├── battery/                ← potrošnja baterije + pouzdan režim
│   ├── about/                  ← ★ O aplikaciji, Uslovi, Privatnost, Pomoć, Licence, Podaci
│   ├── more/, welcome/
│
├── components/                 ← zajedničko
│   ├── map/WebMap.tsx          ← ★ mapa (Leaflet + OpenStreetMap, bez ključa)
│   ├── map/mapHtml.ts          ← stranica mape; ovde se menja stil/izvor pločica
│   ├── SheetScreen.tsx         ← „mapa gore + list ispod“ (detalj i uređivač zone)
│   ├── TabPage.tsx             ← ★ miran ekran bez mape (liste, podešavanja, plan, više)
│   ├── InAppBanner.tsx         ← „Kalenić pijaca je blizu 👋“ dok je app otvorena
│   ├── Logo.tsx                ← ★ logo
│   └── ui/                     ← AppText, Button, ListGroup/ListItem, Card…
├── data/                       ← zones, settings, activityLog
├── geo/                        ← lokacija i okidanje
├── config/devTools.ts          ← ★ alati za razvoj uklj./isklj. (dnevnik, testovi)
├── notifications/              ← obaveštenja (kanali, tekst, odlaganje)
├── i18n/                       ← ★ prevodi
├── store/useAppStore.ts        ← stanje + akcije
└── theme/                      ← ★ boje (jedna paleta: šampanj), tipografija
```

---

## 4. Kako radi okidanje (i zašto ponekad ne iskoči)

Tri izvora rade zajedno:

| | Kad radi | Brzina |
|---|---|---|
| `geo/foregroundWatcher.ts` | **dok je aplikacija otvorena** (Expo Go i APK) | par sekundi |
| `geo/backgroundTracker.ts` — **pouzdan režim** | kad je zatvorena (Android APK, podrazumevano uključen) | 15–30 s |
| sistemski geofencing (`geofenceManager.ts` + `geofenceTask.ts`) | kad je zatvorena (APK) — rezerva | Android: 1–3 min, ili kasnije |

Oba GPS izvora koriste isto poređenje sa zonama: `geo/zoneChecker.ts`.

**Zašto pouzdan režim?** Sistemski geofencing predaje događaje aplikaciji preko Androidovog
planera poslova. Kad GeoNotice danima nije otvaran, Android ga svrsta u „retko korišćene“ i te
poslove zadržava — podsetnici kasne ili iskoče svi odjednom kad otvoriš aplikaciju.
Pouzdan režim pokreće malu uslugu sa stalnim obaveštenjem („GeoNotice prati tvoje zone“); dok ona
radi, Android aplikaciju smatra aktivnom i svaka GPS pozicija se odmah proverava.
Isključuje se u Lokacija i obaveštenja → Baterija → Pouzdan režim.

Krugovi se kod sistema registruju ponovo **samo kad se promene** (`geoState → writeRegionsSignature`),
jer svaka registracija briše stanje i podsetnici oko tog trenutka bi se izgubili.

Oba šalju događaj u `geo/reminderEngine.ts → handleGeofenceEvent()`, koji:
1. proverava da li je to pravi ulazak/izlazak (ne „početno stanje“ posle pokretanja),
2. proverava zonu (aktivna, pravi okidač, nije iskočila za **isti** događaj u poslednjih 10 min),
3. proverava dozvolu za obaveštenja,
4. prikazuje obaveštenje ili alarm i ažurira zonu.

**Svaka odluka se upisuje u dnevnik** (`data/activityLog.ts`) — vidi se u
Podešavanja → Lokacija i obaveštenja → Aktivnost. Tu piše npr.
„Kalenić pijaca: arrived, but the zone is paused“.

**Okidač „oba“:** iskoči i kad uđeš i kad izađeš. Naslov se pravi po stvarnom događaju
(„… je blizu 👋“ / „Napuštaš …“). Zona „samo jednom“ sa okidačem „oba“ se gasi tek posle izlaska.

**Zona sačuvana dok stojiš u njoj** odmah iskoči (`store → fireIfAlreadyInside`).
Otvaranje aplikacije dok si u zoni **ne** pravi zvuk.

Xiaomi / Samsung / Huawei gase aplikacije u pozadini — ekran dozvola to prepozna i objasni šta da uključiš.

---

## 4d. Deljenje zona (`src/features/share/`)

**Bez servera:** ceo sadržaj zone putuje u linku `geonotice://share?z=<podaci>`.

```
share/
├── shareConfig.ts       ← prefiks linka (kasnije i web adresa), verzija formata
├── codec.ts             ← zona ⇄ link (kratki ključevi, base64url, Ed25519 potpis)
├── keys.ts              ← tvoj par ključeva (pravi se jednom, čuva na telefonu)
├── shareActions.ts      ← shareZone · checkImport · applyImport · makeOwnCopy
├── ImportScreen.tsx     ← pregled pre dodavanja: Nova / Izmena v2 → v3 / Već imaš…
└── components/ShareButton.tsx  ← „Podeli zonu“ / „Pošalji izmenu“ (+ pita za ime prvi put)
```

**Kako se izbegava dupliranje:** pri prvom deljenju zona dobija `share = { shareId, version: 1,
ownerKey }`. Svaka izmena kod vlasnika povećava `version` (`useAppStore.saveZone`). Primalac traži
zonu po `shareId`: ako postoji → **ažurira je na istom mestu**, ako ne → dodaje novu.

**Samo vlasnik menja:** link je potpisan privatnim ključem vlasnika. Izmena se prihvata samo ako je
javni ključ isti kao pri prvom prijemu i verzija je novija. Primalac zadržava svoje: pauzu,
obaveštenje/alarm i štiklirane stavke liste. Primljena zona se ne računa u limit plana.

**Web link (kasnije):** kad budeš imao sajt, upiši `webPrefix` u `shareConfig.ts` (npr.
`https://geonotice.app/z?z=`) i podesi Android App Links — link će biti klikabilan svuda.

---

## 4e. Plan, pretplata i reklame (`src/features/plan/`)

```
plan/
├── planConfig.ts        ← ★ SVE BROJKE: promo 15 dana, limiti po planu, reklame, ključevi, cene
├── planState.ts         ← brojači na telefonu (početak promo perioda, deljenja i reklame po danu)
├── planStore.ts         ← status (trial / free / pro), canCreateZone, canShare, watchAdFor…
├── billing.ts           ← RevenueCat (pretplata preko Google Play-a)
├── ads.ts               ← AdMob nagradna reklama — SAMO kad korisnik izabere
├── PlanScreen.tsx       ← „Plan“: status, potrošnja, +1 zona / +1 deljenje uz reklamu
├── PaywallScreen.tsx    ← Izaberi plan: Plus i Pro (mesečno / godišnje) + „Ili, besplatno“
└── components/          ← UsageMeter, RewardedButton, TestAdHost (lažna reklama u test režimu)
```

| Stanje | Kada | Svoje zone | Deljenja/dan | Alarm |
|---|---|---|---|---|
| promo | prvih 15 dana | 6 | 2 | da |
| besplatno | posle promo perioda | 3 | 1 | – |
| Plus | pretplata | 25 | 10 | – |
| Pro | pretplata | ∞ | ∞ | da |

- Na promo, besplatnom i Plus planu svaka reklama koju korisnik **sam izabere** daje +1 zonu
  (trajno, najviše `maxExtraZones`) ili +1 deljenje danas, najviše `adsPerDay` dnevno.
- **Postojeće zone se nikad ne gase** — limit važi samo za pravljenje novih (i alarm ostaje
  na zonama koje su ga već imale).
- **Test režim:** dok su ključevi prazni (ili u Expo Go), kupovina je simulirana a reklama je
  5-sekundni ekran. „Alati za testiranje“ na ekranu Plan (samo kad su uključeni alati za razvoj).

**Uključivanje pravih plaćanja i reklama:**
1. Play Console: napravi pretplate `plus` i `pro`, svaku sa osnovnim planom mesečno i godišnje.
2. RevenueCat: projekat + Android app, entitlements `plus` i `pro` (Pro proizvodi daju oba),
   offering „default“ sa paketima `plus_monthly`, `plus_yearly`, `pro_monthly`, `pro_yearly` →
   `planConfig.ts → revenueCat.androidApiKey`.
3. AdMob: app + „Rewarded“ jedinica → app id u `app.config.ts → ADMOB_APP_ID`,
   id jedinice u `planConfig.ts → admob.rewardedAndroid`. U AdMob-u uključi GDPR poruku (Privacy & messaging).

---

## 4c. Osnovne stranice (`src/features/about/`)

| Stranica | Ruta | Sadržaj |
|---|---|---|
| O aplikaciji | `/about` | logo, verzija, linkovi |
| Uslovi korišćenja / Politika privatnosti | `/legal/terms`, `/legal/privacy` | tekst u `legalTexts.ts` (sr + en) |
| Pomoć i česta pitanja | `/help` | pitanja u `help.items` (`i18n/en.ts`, `sr.ts`) |
| Podaci i privatnost | `/data` | izvoz zona (JSON), brisanje svih podataka |
| Licence otvorenog koda | `/licenses` | pravi `npm run generate:licenses` |

★ **Pre objave** promeni `features/about/appInfo.ts`: e-pošta za podršku, sajt, link ka prodavnici,
i `legalIsDraft: false` kad pravnik pregleda tekstove. Ulazi: Podešavanja (redovi), Više (dno), dobrodošlica
(„Nastavkom prihvataš Uslove i Politiku privatnosti“).

---

## 4b. Baterija (`src/features/battery/`)

Android ne dozvoljava aplikaciji da pročita tačan udeo svoje potrošnje. GeoNotice zato meri ono što može:
nivo baterije telefona kroz vreme (najviše na 15 min), broj GPS provera na sat, i iz GPS režima
procenjuje svoju potrošnju (Niska — samo sistem / Srednja — Wi-Fi lokacija / Veća — precizan GPS
zbog zone manje od 100 m). Kartica „Baterija“ ima i dugme ka tačnoj potrošnji u podešavanjima telefona.

---

## 4a. Čuvar — „Da li GeoNotice radi?“ (`src/features/health/`)

Telefoni (Xiaomi, Samsung, Huawei…) mogu da uspavaju aplikaciju zbog baterije — tada podsetnici
**tiho** ne iskaču. Android uz to spušta „prioritet“ aplikacijama koje se dugo ne otvaraju. Čuvar
to sprečava i otkriva ovako:

| Način | Šta radi |
|---|---|
| **Provera** (`healthCheck.ts → runHealthCheck`) | dozvole, lokacija uključena, da li telefon još prati zone (ako ne — sam ih ponovo pokrene), optimizacija baterije, štednja baterije |
| **Provera u pozadini** (`healthTask.ts`) | ista provera otprilike na 30 min (expo-background-task / WorkManager; telefon je može odložiti) |
| **Podsetnici za buđenje** | svaki „znak života“ (provera, GPS pozicija, događaj zone, otvaranje) pomera zakazana obaveštenja unapred. Dok aplikacija radi, nikad se ne pojave. Ako je uspavana (≥ 4 h tišine), **telefon sam prikaže** „Dodirni da tvoje zone ostanu praćene“ u 9, 13 i 18 h, do 3 dana. Dodir otvara aplikaciju = ponovo budna. Podešavanje: Kad zatreba / Svaki dan (+ jutarnje obaveštenje) / Isključeno |
| **Koraci koje Android ne javlja** | „Ne pauziraj kad se ne koristi“ (Android 11+) i „Automatsko pokretanje“ (Xiaomi, Huawei, Samsung…) — „Popravi“ otvara podešavanje, „Gotovo“ potvrđuje |
| **Rupa i zakašnjenje** | pri otvaranju: „GeoNotice je bio uspavan od … do …“; a ako GPS odmah po otvaranju nađe da si u zoni koju sistem nije javio → „Podsetnik je zakasnio“ |

Ozbiljni problemi pronađeni u pozadini javljaju se tihim obaveštenjem (kanal `app-status`,
najviše jednom dnevno po problemu). Sve se vidi u kartici **„Da li GeoNotice radi?“** na ekranu
Lokacija i obaveštenja (dugme „Popravi“ otvara pravo podešavanje), a traka na dnu mape
upozori kad nešto nije u redu („2 stvari traže pažnju…“). Vremena i granice: `healthConfig.ts`.

---

## 5a. Alarm (nezavisan modul)

Sve o alarmu je u `src/features/alarm/`:

| Fajl | Šta |
|---|---|
| `alarmConfig.ts` | ★ podešavanja: boja, trajanje (3 min), vibracija, jačina, odlaganje (5 min) |
| `alarmSound.ts` | pušta zvuk u petlji + vibracija dok je aplikacija otvorena |
| `AlarmScreen.tsx` | ceo ekran: **Isključi alarm** · **Odloži 5 min** · Otvori zonu |

Kad je aplikacija zatvorena, zvoni zvuk samog obaveštenja (kanal `geo-alarms-v1` u
`notifications/notifications.ts`). Ideje za kasnije (biranje zvuka, postepeno pojačavanje,
gašenje mućkanjem…) dodaješ ovde, bez diranja lokacije i obaveštenja.

---

## 5. Mapa

### Pomerljivi list (sheet)
`components/DraggableSheet.tsx` — list ispod mape staje na 3 visine (malo · srednje · visoko).
- **List se pomera povlačenjem vrha** (ručica + zaglavlje); brz potez pomera za jedan korak,
  dodir na ručicu ide na sledeću visinu.
- **Sadržaj se uvek skroluje sam**, na svakoj visini. Dva pokreta na istom prstu se više ne
  „bore“, pa skrolovanje ne može da se zaglavi (ranije je i sadržaj pomerao list).

Koriste ga `SheetScreen` (detalj i uređivač zone) i `MapScreen`. Visine se menjaju u `snapPoints`.

### Pločice mape
- **Sa CARTO ključem** (`EXPO_PUBLIC_CARTO_KEY` u `.env`) — svetli/tamni izgled iz dizajna.
  Ključ je besplatan: https://carto.com/basemaps/apikey/ (od avgusta 2026. CARTO bez ključa prikazuje „API key required“).
- **Bez ključa** — obične OpenStreetMap pločice (u tamnom režimu potamnjene filterom). Dobro za testiranje.

- `components/map/WebMap.tsx` prikazuje stranicu (`mapHtml.ts`) sa Leaflet bibliotekom u WebView-u.
- Leaflet je ugrađen u aplikaciju (`components/map/generated/`, pravi ga `npm run generate:map`).
- Izbor pločica je u `mapHtml.ts → getTileLayer()`.
- Nova ikonica za marker: dodaj ime u `scripts/generate-map-assets.js` i pokreni `npm run generate:map`.

---

## 6. Navigacija

- Donji meni je stalan: **Mapa · Moje zone · Više** (`app/(tabs)/_layout.tsx`).
- Plan i Podešavanja se otvaraju iz „Više“ i žive u tabovima bez dugmeta (meni ostaje vidljiv).
- „Moje zone“ je mali stack (lista + detalj), zato je meni vidljiv i na detalju.
- Mapa je samo tamo gde ima smisla (Mapa, detalj i uređivač zone); ostali ekrani su mirni
  `TabPage` ekrani sa velikim naslovom.

**Dugme nazad.** `SheetScreen` crta belo „← Naziv“ dugme kad ima `backLabel`. Ekran otvoren sa
`?from=<ruta>` (npr. detalj zone sa mape: `from: '/'`) uvek dobija „← Nazad“ koje vraća tačno tamo.
Napuštanjem taba njegov mali stack se vraća na listu (`popToTopOnBlur`).

**Biranje mesta zone:** u uređivaču se mesto bira na **velikoj mapi iza lista** (dodir ili
prevlačenje pina, dugme „moja lokacija“). Radijus i ostali podaci ostaju u listu ispod.

**Uredi / obriši zonu:** `features/zones/zoneActions.ts` — koristi ga detalj zone („Uredi“ gore
desno, „Obriši zonu“ dole), dugi pritisak na red liste, i uređivač.

**Alati za razvoj:** `config/devTools.ts → DEV_TOOLS` — uključeni u razvoju i u `preview` APK-u
(`eas.json → preview → env`), isključeni u `production` buildu. Kriju dnevnik aktivnosti,
merenje baterije, testna obaveštenja/alarm, „Stigni u …“ i test alate plana.

---

## 7. Česte izmene

| Šta | Gde |
|---|---|
| Logo | `components/Logo.tsx` (ili `assets/images/logo.png` + `USE_IMAGE_LOGO = true`) |
| Boje | `theme/index.ts` (`lightColors`, `darkColors`) |
| Ikonica i boja tipa zone | `features/zones/zoneVisuals.ts → ZONE_KINDS` |
| Opseg radijusa | `geo/constants.ts → MIN_RADIUS`, `features/zones/components/RadiusSlider.tsx → MAX_RADIUS` |
| Tekstovi | `i18n/en.ts`, `i18n/sr.ts` |
| Promo dani, limiti, reklame, cene za test | `features/plan/planConfig.ts` |
| RevenueCat / AdMob ključevi | `features/plan/planConfig.ts`, `app.config.ts → ADMOB_APP_ID` |
| Tekst poruke uz podeljeni link | `i18n/*.ts → share.message` |
| Koliko zona može da sadrži (beleška, lista) | `features/zones/zoneLimits.ts` |
| Web linkovi za deljenje | `features/share/shareConfig.ts → webPrefix`, `app.config.ts → SHARE_WEB` |
| Ponašanje alarma | `features/alarm/alarmConfig.ts` |
| Zvuk alarma | `assets/sounds/alarm.wav` + promeni `ALARM_CHANNEL_ID` u `notifications/notifications.ts` |

---

## 8. Django (faza 2)

- `data/api/mappers.ts → ZoneDTO` je tačan opis serializera.
- Deljenje može da pređe na server (kraći linkovi, automatsko slanje izmena): `shareId` i `version`
  već postoje, pa server samo čuva poslednju verziju po `shareId`; menja se `shareActions.ts`.
- Plus/Pro status se već proverava preko RevenueCat-a (ne treba ti sopstveni server za pretplate).
- Lokalna kopija zona ostaje izvor za okidanje (pozadina mora da radi bez interneta) + sinhronizacija.

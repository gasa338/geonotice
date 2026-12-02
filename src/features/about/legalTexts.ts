/**
 * Texts of the **Terms of use** and **Privacy policy** (English and Serbian).
 *
 * Kept outside `i18n/` because they are long documents, not UI labels.
 * Company name, e-mail and date come from `appInfo.ts`.
 *
 * ⚠️ Draft — have it checked by a lawyer before publishing (see `APP_INFO.legalIsDraft`).
 *
 * @module features/about/legalTexts
 * @category Feature: About
 */
import type { Language } from '@/data/types';

import { APP_INFO } from './appInfo';

/** One titled part of a document. */
export interface LegalSection {
  title: string;
  paragraphs: string[];
}

export type LegalDocId = 'terms' | 'privacy';

const { name, publisher, supportEmail } = APP_INFO;

const EN: Record<LegalDocId, LegalSection[]> = {
  terms: [
    {
      title: '1. About these terms',
      paragraphs: [
        `These terms apply to the ${name} mobile app, published by ${publisher}. By using the app you accept them. If you do not agree, please do not use the app.`,
      ],
    },
    {
      title: '2. What the app does',
      paragraphs: [
        `${name} lets you draw zones on a map and get a notification or an alarm when you enter or leave them. You can share a zone with other ${name} users as a link, and send them updates later.`,
      ],
    },
    {
      title: '3. Reminders are a help, not a guarantee',
      paragraphs: [
        'Reminders depend on your phone: location accuracy, GPS and network signal, battery saving, permissions and the operating system. The phone may delay a reminder or not show it at all.',
        `Do not rely on ${name} for anything where a missed reminder could cause harm — for example taking medicine, safety of people, or legal and work deadlines.`,
      ],
    },
    {
      title: '4. Sharing zones',
      paragraphs: [
        'A shared link contains the whole zone (name, address, position, radius, note or list) and the name you chose for sharing. Anyone who gets the link can read it, so share only with people you trust.',
        'A zone you received is managed by the person who shared it: their updates replace its place and content. You can pause it, choose how it reminds you, delete it, or make your own copy.',
        'Do not share content that breaks the law or other people’s rights.',
      ],
    },
    {
      title: '5. Promo period, free plan and subscriptions',
      paragraphs: [
        'After installation a promo period starts, with all features and higher limits. After it, the free plan has limits on the number of your own zones and on shares per day. Zones you created earlier keep working.',
        'You can raise a limit for free by choosing to watch a short ad, or with a subscription: GeoNotice Plus (higher limits) or GeoNotice Pro (no limits and all features), monthly or yearly. The current limits and what each plan includes are always shown in the app before you choose.',
        'Subscriptions are bought and paid through Google Play (or the App Store). They renew automatically until you cancel them in the store’s subscription settings; cancelling stops the next renewal. Prices are shown in the app before you buy. Refunds follow the store’s rules.',
        'We may change limits, plans and prices for the future. A change never deletes your zones, and a subscription you already paid keeps its conditions until the end of the paid period.',
      ],
    },
    {
      title: '6. Your responsibilities',
      paragraphs: [
        'Use the app lawfully and safely. Do not look at the phone while driving. Respect private property and local rules when you visit places.',
        'Content you add (zones, notes, lists) is yours. You are responsible for it and for not breaking anyone else’s rights with it.',
      ],
    },
    {
      title: '7. Maps',
      paragraphs: [
        'Map data © OpenStreetMap contributors (ODbL). Map images may come from OpenStreetMap or CARTO. Map data can be outdated or wrong — check the real situation on the spot.',
      ],
    },
    {
      title: '8. Availability and changes',
      paragraphs: [
        `${publisher} may change, pause or end the app or parts of it, including plan limits and prices for new purchases, and may update these terms. Important changes will be shown in the app. Using the app after a change means you accept the new terms.`,
      ],
    },
    {
      title: '9. Limitation of liability',
      paragraphs: [
        `The app is provided “as is”. To the extent the law allows, ${publisher} is not liable for damage caused by a missed, late or wrong reminder, by wrong map data, by content of zones shared by others, or by losing data stored on your phone. Nothing in these terms limits rights you have as a consumer under the law.`,
      ],
    },
    {
      title: '10. Law and contact',
      paragraphs: ['These terms are governed by the laws of the Republic of Serbia.', `Questions: ${supportEmail}`],
    },
  ],
  privacy: [
    {
      title: '1. Short version',
      paragraphs: [
        `${name} works without an account. Your zones, notes, lists and settings are stored only on your phone. Your location is used on the phone to check your zones and is never sent to ${publisher}. Ads appear only when you choose to watch one.`,
      ],
    },
    {
      title: '2. Who is responsible',
      paragraphs: [`The data controller is ${publisher}. Contact: ${supportEmail}.`],
    },
    {
      title: '3. Data on your phone',
      paragraphs: [
        'Zones (name, address, position, radius), notes and lists, settings (including your name for sharing), the activity log, the app health and battery log, and plan counters (promo start, shares and ads per day).',
        'This data stays on your phone. You can export it or delete it at any time: Settings → Data & privacy.',
      ],
    },
    {
      title: '4. Location',
      paragraphs: [
        '“While using the app” — to show you on the map and check zones while the app is open.',
        '“All the time” — so reminders also work when the app is closed. In reliable mode (Android) a permanent notification shows that the app is watching your zones.',
        `Positions are compared with your zones on the phone. They are not stored on a server and not sent to ${publisher} or to advertisers.`,
      ],
    },
    {
      title: '5. Sharing',
      paragraphs: [
        'When you share a zone, the app puts the zone and your sharing name into a link and opens your phone’s share menu. The link goes only where you send it (a messaging app, e-mail…); it does not pass through a server of ours. Those apps handle it under their own privacy rules.',
        'The link is signed with a key created on your phone, so only you can send updates to a zone you shared.',
      ],
    },
    {
      title: '6. Ads (only when you choose)',
      paragraphs: [
        'If you choose to watch a short ad to get an extra zone or share, the ad is provided by Google AdMob. Google may use your device’s advertising ID, IP address and app usage to show and measure ads.',
        'In the EEA, UK and Switzerland the app first asks for your consent using Google’s consent form; you can choose non-personalised ads. You can reset or limit the advertising ID in your phone’s settings.',
        'If you never watch an ad, the ad service is not contacted.',
      ],
    },
    {
      title: '7. Subscriptions',
      paragraphs: [
        'Purchases are processed by Google Play (or the App Store); we do not receive your card data. RevenueCat, our subscription service, receives an anonymous app user ID and purchase receipts to check whether GeoNotice Pro is active.',
      ],
    },
    {
      title: '8. Other services the app contacts',
      paragraphs: [
        'Map images: the app downloads map tiles from OpenStreetMap or CARTO. Like any website, they receive your IP address and the map area being shown.',
        'Address search: turning an address into a position (and back) uses your phone’s built-in location service (Google on Android, Apple on iPhone).',
        'Notifications are created on the phone; no notification server is used.',
      ],
    },
    {
      title: '9. What we do not do',
      paragraphs: ['No selling of data, no location tracking for advertising, no analytics of your zones.'],
    },
    {
      title: '10. Your rights',
      paragraphs: [
        'Under the Serbian Law on Personal Data Protection (and the GDPR where it applies) you have the right to access, correct, delete and move your data, to withdraw consent for ads, and to complain to the Commissioner for Information of Public Importance and Personal Data Protection. Since most data is only on your phone, you can do most of this yourself in the app.',
      ],
    },
    {
      title: '11. Changes',
      paragraphs: ['If the app starts sending any other data off your phone, this policy will be updated first and the app will tell you.'],
    },
  ],
};

const SR: Record<LegalDocId, LegalSection[]> = {
  terms: [
    {
      title: '1. O ovim uslovima',
      paragraphs: [
        `Ovi uslovi važe za mobilnu aplikaciju ${name}, koju objavljuje ${publisher}. Korišćenjem aplikacije prihvataš ih. Ako se ne slažeš, nemoj koristiti aplikaciju.`,
      ],
    },
    {
      title: '2. Šta aplikacija radi',
      paragraphs: [
        `${name} ti omogućava da na mapi nacrtaš zone i dobiješ obaveštenje ili alarm kad uđeš u njih ili izađeš. Zonu možeš da podeliš sa drugim korisnicima aplikacije ${name} kao link i da im kasnije šalješ izmene.`,
      ],
    },
    {
      title: '3. Podsetnici su pomoć, a ne garancija',
      paragraphs: [
        'Podsetnici zavise od telefona: tačnosti lokacije, GPS i mrežnog signala, štednje baterije, dozvola i operativnog sistema. Telefon može da odloži podsetnik ili da ga uopšte ne prikaže.',
        `Ne oslanjaj se na ${name} za stvari gde propušten podsetnik može da napravi štetu — na primer uzimanje lekova, bezbednost ljudi ili pravni i poslovni rokovi.`,
      ],
    },
    {
      title: '4. Deljenje zona',
      paragraphs: [
        'Podeljeni link sadrži celu zonu (naziv, adresu, položaj, radijus, belešku ili listu) i ime koje si izabrao za deljenje. Svako ko dobije link može da ga pročita, zato deli samo sa ljudima kojima veruješ.',
        'Zonom koju si primio upravlja osoba koja ju je podelila: njene izmene menjaju mesto i sadržaj zone. Ti možeš da je pauziraš, izabereš način podsetnika, obrišeš je ili napraviš svoju kopiju.',
        'Ne deli sadržaj koji krši zakon ili tuđa prava.',
      ],
    },
    {
      title: '5. Promo period, besplatan plan i pretplate',
      paragraphs: [
        'Posle instalacije počinje promo period, sa svim funkcijama i većim ograničenjima. Posle toga besplatan plan ima ograničenje broja tvojih zona i deljenja dnevno. Zone koje si ranije napravio nastavljaju da rade.',
        'Ograničenje možeš besplatno da povećaš tako što izabereš da pogledaš kratku reklamu, ili pretplatom: GeoNotice Plus (veća ograničenja) ili GeoNotice Pro (bez ograničenja i sve funkcije), mesečno ili godišnje. Trenutna ograničenja i šta svaki plan uključuje uvek su prikazani u aplikaciji pre nego što izabereš.',
        'Pretplate se kupuju i plaćaju preko Google Play-a (ili App Store-a). Automatski se obnavljaju dok ih ne otkažeš u podešavanjima pretplata u prodavnici; otkazivanje zaustavlja sledeće obnavljanje. Cene su prikazane u aplikaciji pre kupovine. Povraćaj novca ide po pravilima prodavnice.',
        'Ograničenja, planove i cene možemo menjati za ubuduće. Izmena nikad ne briše tvoje zone, a već plaćena pretplata zadržava svoje uslove do kraja plaćenog perioda.',
      ],
    },
    {
      title: '6. Tvoje obaveze',
      paragraphs: [
        'Koristi aplikaciju zakonito i bezbedno. Ne gledaj u telefon dok voziš. Poštuj privatni posed i lokalna pravila kad posećuješ mesta.',
        'Sadržaj koji dodaš (zone, beleške, liste) je tvoj. Ti si odgovoran za njega i za to da njime ne kršiš tuđa prava.',
      ],
    },
    {
      title: '7. Mape',
      paragraphs: [
        'Podaci mape © OpenStreetMap saradnici (ODbL). Slike mape mogu dolaziti od OpenStreetMap-a ili CARTO-a. Podaci mape mogu biti zastareli ili netačni — proveri stvarno stanje na licu mesta.',
      ],
    },
    {
      title: '8. Dostupnost i izmene',
      paragraphs: [
        `${publisher} može da menja, pauzira ili ukine aplikaciju ili njene delove, uključujući ograničenja planova i cene za nove kupovine, i da menja ove uslove. Važne izmene biće prikazane u aplikaciji. Korišćenje aplikacije posle izmene znači da prihvataš nove uslove.`,
      ],
    },
    {
      title: '9. Ograničenje odgovornosti',
      paragraphs: [
        `Aplikacija se pruža „takva kakva jeste“. U meri u kojoj zakon dozvoljava, ${publisher} ne odgovara za štetu nastalu zbog propuštenog, zakasnelog ili pogrešnog podsetnika, netačnih podataka mape, sadržaja zona koje su podelili drugi ili gubitka podataka sačuvanih na telefonu. Ništa u ovim uslovima ne ograničava prava koja imaš kao potrošač po zakonu.`,
      ],
    },
    {
      title: '10. Merodavno pravo i kontakt',
      paragraphs: ['Na ove uslove primenjuje se pravo Republike Srbije.', `Pitanja: ${supportEmail}`],
    },
  ],
  privacy: [
    {
      title: '1. Ukratko',
      paragraphs: [
        `${name} radi bez naloga. Tvoje zone, beleške, liste i podešavanja čuvaju se samo na tvom telefonu. Lokacija se koristi na telefonu za proveru zona i nikad se ne šalje kompaniji ${publisher}. Reklame se pojavljuju samo kad sam izabereš da pogledaš jednu.`,
      ],
    },
    {
      title: '2. Ko je odgovoran',
      paragraphs: [`Rukovalac podacima je ${publisher}. Kontakt: ${supportEmail}.`],
    },
    {
      title: '3. Podaci na telefonu',
      paragraphs: [
        'Zone (naziv, adresa, položaj, radijus), beleške i liste, podešavanja (uključujući ime za deljenje), dnevnik aktivnosti, dnevnik stanja aplikacije i baterije i brojači plana (početak promo perioda, deljenja i reklame po danu).',
        'Ti podaci ostaju na telefonu. Možeš ih izvesti ili obrisati bilo kada: Podešavanja → Podaci i privatnost.',
      ],
    },
    {
      title: '4. Lokacija',
      paragraphs: [
        '„Dok se aplikacija koristi“ — da te prikaže na mapi i proverava zone dok je aplikacija otvorena.',
        '„Uvek“ — da podsetnici rade i kad je aplikacija zatvorena. U pouzdanom režimu (Android) stalno obaveštenje pokazuje da aplikacija prati tvoje zone.',
        `Pozicije se porede sa zonama na telefonu. Ne čuvaju se na serveru i ne šalju se kompaniji ${publisher} ni oglašivačima.`,
      ],
    },
    {
      title: '5. Deljenje',
      paragraphs: [
        'Kad podeliš zonu, aplikacija stavlja zonu i tvoje ime za deljenje u link i otvara meni za deljenje na telefonu. Link ide samo tamo gde ga pošalješ (aplikacija za poruke, e-pošta…); ne prolazi kroz naš server. Te aplikacije ga obrađuju po svojim pravilima privatnosti.',
        'Link je potpisan ključem napravljenim na tvom telefonu, pa samo ti možeš da šalješ izmene zone koju si podelio.',
      ],
    },
    {
      title: '6. Reklame (samo kad ti izabereš)',
      paragraphs: [
        'Ako izabereš da pogledaš kratku reklamu za dodatnu zonu ili deljenje, reklamu pruža Google AdMob. Google može da koristi reklamni ID uređaja, IP adresu i podatke o korišćenju aplikacije da prikaže i izmeri reklame.',
        'U EEA, Velikoj Britaniji i Švajcarskoj aplikacija prvo traži saglasnost Google-ovim obrascem; možeš izabrati nepersonalizovane reklame. Reklamni ID možeš resetovati ili ograničiti u podešavanjima telefona.',
        'Ako nikad ne pogledaš reklamu, servis za reklame se ne kontaktira.',
      ],
    },
    {
      title: '7. Pretplate',
      paragraphs: [
        'Kupovine obrađuje Google Play (ili App Store); mi ne dobijamo podatke o kartici. RevenueCat, servis za pretplate, dobija anonimni ID korisnika aplikacije i potvrde kupovine da proveri da li je GeoNotice Pro aktivan.',
      ],
    },
    {
      title: '8. Drugi servisi kojima se aplikacija obraća',
      paragraphs: [
        'Slike mape: aplikacija preuzima delove mape sa OpenStreetMap-a ili CARTO-a. Kao i svaki sajt, oni vide tvoju IP adresu i deo mape koji se prikazuje.',
        'Pretraga adrese: pretvaranje adrese u položaj (i nazad) koristi ugrađeni servis lokacije telefona (Google na Androidu, Apple na iPhone-u).',
        'Obaveštenja se prave na telefonu; ne koristi se server za obaveštenja.',
      ],
    },
    {
      title: '9. Šta ne radimo',
      paragraphs: ['Ne prodajemo podatke, ne koristimo lokaciju za reklame, ne analiziramo tvoje zone.'],
    },
    {
      title: '10. Tvoja prava',
      paragraphs: [
        'Po Zakonu o zaštiti podataka o ličnosti (i GDPR-u gde se primenjuje) imaš pravo na pristup, ispravku, brisanje i prenos podataka, na povlačenje saglasnosti za reklame, i pravo na pritužbu Povereniku za informacije od javnog značaja i zaštitu podataka o ličnosti. Pošto je većina podataka samo na tvom telefonu, većinu toga možeš sam u aplikaciji.',
      ],
    },
    {
      title: '11. Izmene',
      paragraphs: ['Ako aplikacija počne da šalje bilo koje druge podatke van telefona, ova politika biće prvo izmenjena i aplikacija će te o tome obavestiti.'],
    },
  ],
};

/** The sections of one document in the given language. */
export function getLegalDoc(doc: LegalDocId, language: Language): LegalSection[] {
  return (language === 'sr' ? SR : EN)[doc];
}

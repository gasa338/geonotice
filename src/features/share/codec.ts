/**
 * **Turning a zone into a link and back** — with a signature.
 *
 * A link carries the whole zone (no server needed), plus:
 * - `sid` — the share id, the same on every copy, so a newer link **updates**
 *   the receiver's copy instead of adding a second one;
 * - `ver` — the version, raised by the owner on every change;
 * - `key` + `sig` — the owner's public key and an Ed25519 signature
 *   (tweetnacl). The receiver remembers the key from the first link and
 *   accepts updates only when they are signed by the same key — so only the
 *   person who shared the zone can change it.
 *
 * Plain functions, no React.
 *
 * @module features/share/codec
 * @category Feature: Share
 */
import { deflateSync, inflateSync } from 'fflate';
import nacl from 'tweetnacl';

import type { Zone } from '@/data/types';

import { SHARE_CONFIG } from './shareConfig';

/** The zone part of a link (short keys keep links short). */
export interface SharedZoneContent {
  n: string; // name
  a: string | null; // address
  la: number; // latitude
  lo: number; // longitude
  r: number; // radius
  k: Zone['kind'];
  cm: Zone['contentMode'];
  no: string; // note
  cl: [string, string][]; // checklist: [id, text]
  t: Zone['trigger'];
  rp: Zone['repeat'];
  as: Zone['alertStyle'];
  rs: boolean; // reset checklist on trigger
}

/** Everything in a link. */
export interface SharePayload {
  v: number; // format version
  sid: string; // share id
  ver: number; // zone version
  own: string; // owner name
  key: string; // owner public key (base64)
  at: number; // when the link was made (unix seconds)
  z: SharedZoneContent;
}

/** A checked link. */
export type ParsedShare = { ok: true; payload: SharePayload } | { ok: false; reason: 'not-found' | 'invalid' | 'bad-signature' };

// ---------------------------------------------------------------------------
// Zone ↔ content
// ---------------------------------------------------------------------------

export function zoneToContent(zone: Zone): SharedZoneContent {
  return {
    n: zone.name,
    a: zone.address,
    la: Math.round(zone.latitude * 1e6) / 1e6,
    lo: Math.round(zone.longitude * 1e6) / 1e6,
    r: zone.radius,
    k: zone.kind,
    cm: zone.contentMode,
    no: zone.note,
    // Item ids are shortened to 8 characters (enough to tell items of one zone apart).
    cl: zone.checklist.map((item) => [item.id.slice(0, 8), item.text]),
    t: zone.trigger,
    rp: zone.repeat,
    as: zone.alertStyle,
    rs: zone.resetChecklistOnTrigger,
  };
}

// ---------------------------------------------------------------------------
// Link ↔ payload
// ---------------------------------------------------------------------------

/** First byte of a format-2 token. */
const FORMAT_2 = 2;

/**
 * Builds the link: prefix + token.
 *
 * **Token (format 2)** = base64url of `[2][64-byte signature][deflate(JSON)]`.
 * Compression roughly halves a zone with a note or a list; the signature
 * (Ed25519, 64 bytes ≈ 86 characters) proves who made the link.
 */
export function encodeShareLink(payload: SharePayload, secretKey: Uint8Array): string {
  const body = utf8Encode(JSON.stringify(payload));
  const signature = nacl.sign.detached(body, secretKey);
  const packed = deflateSync(body, { level: 9 });
  const bytes = new Uint8Array(1 + signature.length + packed.length);
  bytes[0] = FORMAT_2;
  bytes.set(signature, 1);
  bytes.set(packed, 1 + signature.length);
  return `${shareLinkPrefix()}${toBase64Url(bytes)}`;
}

/** The start of every link: the web address when set (clickable everywhere), else the app link. */
export function shareLinkPrefix(): string {
  return SHARE_CONFIG.webPrefix ?? SHARE_CONFIG.linkPrefix;
}

/** Finds a GeoNotice link in any text (a pasted message, a deep link) and checks it. */
export function parseShareText(text: string): ParsedShare {
  const match =
    /share\?z=([A-Za-z0-9_-]{40,})/.exec(text) ?? // geonotice://share?z=…
    /#([A-Za-z0-9_-]{40,})/.exec(text) ?? // https://…/z#…
    /[?&]z=([A-Za-z0-9_-]{40,})/.exec(text);
  if (!match) return { ok: false, reason: 'not-found' };
  return parseShareToken(match[1]);
}

/** Checks one token (the part after `z=` or `#`). Reads format 2 and the first format. */
export function parseShareToken(token: string): ParsedShare {
  let body: Uint8Array;
  let signature: Uint8Array;
  let payload: SharePayload;
  try {
    const bytes = fromBase64Url(token);
    if (bytes[0] === FORMAT_2) {
      signature = bytes.slice(1, 65);
      body = inflateSync(bytes.slice(65));
    } else {
      // Format 1 (first test builds): base64url of {"p": json, "s": base64 signature}.
      const wrapper = JSON.parse(utf8Decode(bytes)) as { p: string; s: string };
      body = utf8Encode(wrapper.p);
      signature = fromBase64(wrapper.s);
    }
    payload = JSON.parse(utf8Decode(body));
  } catch {
    return { ok: false, reason: 'invalid' };
  }
  if (!isValidPayload(payload)) return { ok: false, reason: 'invalid' };
  try {
    const valid = nacl.sign.detached.verify(body, signature, fromBase64(payload.key));
    return valid ? { ok: true, payload } : { ok: false, reason: 'bad-signature' };
  } catch {
    return { ok: false, reason: 'bad-signature' };
  }
}

function isValidPayload(payload: SharePayload): boolean {
  const z = payload?.z;
  return (
    !!payload &&
    typeof payload.sid === 'string' &&
    typeof payload.ver === 'number' &&
    typeof payload.key === 'string' &&
    !!z &&
    typeof z.n === 'string' &&
    typeof z.la === 'number' &&
    typeof z.lo === 'number' &&
    Math.abs(z.la) <= 90 &&
    Math.abs(z.lo) <= 180 &&
    typeof z.r === 'number' &&
    Array.isArray(z.cl)
  );
}

// ---------------------------------------------------------------------------
// Bytes, UTF-8 and base64 (small, dependency-free helpers)
// ---------------------------------------------------------------------------

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

export function toBase64(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const [a, b = 0, c = 0] = [bytes[i], bytes[i + 1], bytes[i + 2]];
    const triple = (a << 16) | (b << 8) | c;
    out += ALPHABET[(triple >> 18) & 63] + ALPHABET[(triple >> 12) & 63];
    out += i + 1 < bytes.length ? ALPHABET[(triple >> 6) & 63] : '=';
    out += i + 2 < bytes.length ? ALPHABET[triple & 63] : '=';
  }
  return out;
}

export function fromBase64(text: string): Uint8Array {
  const clean = text.replace(/[^A-Za-z0-9+/]/g, '');
  const bytes: number[] = [];
  for (let i = 0; i < clean.length; i += 4) {
    const values = [0, 1, 2, 3].map((offset) => (i + offset < clean.length ? ALPHABET.indexOf(clean[i + offset]) : -1));
    const triple = (values[0] << 18) | (values[1] << 12) | (Math.max(values[2], 0) << 6) | Math.max(values[3], 0);
    bytes.push((triple >> 16) & 255);
    if (values[2] >= 0) bytes.push((triple >> 8) & 255);
    if (values[3] >= 0) bytes.push(triple & 255);
  }
  return new Uint8Array(bytes);
}

function toBase64Url(bytes: Uint8Array): string {
  return toBase64(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(text: string): Uint8Array {
  return fromBase64(text.replace(/-/g, '+').replace(/_/g, '/'));
}

export function utf8Encode(text: string): Uint8Array {
  const bytes: number[] = [];
  for (const char of text) {
    let code = char.codePointAt(0) as number;
    if (code < 0x80) bytes.push(code);
    else if (code < 0x800) bytes.push(0xc0 | (code >> 6), 0x80 | (code & 63));
    else if (code < 0x10000) bytes.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 63), 0x80 | (code & 63));
    else {
      code = Math.min(code, 0x10ffff);
      bytes.push(0xf0 | (code >> 18), 0x80 | ((code >> 12) & 63), 0x80 | ((code >> 6) & 63), 0x80 | (code & 63));
    }
  }
  return new Uint8Array(bytes);
}

export function utf8Decode(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; ) {
    const byte = bytes[i];
    let code: number;
    if (byte < 0x80) {
      code = byte;
      i += 1;
    } else if (byte < 0xe0) {
      code = ((byte & 31) << 6) | (bytes[i + 1] & 63);
      i += 2;
    } else if (byte < 0xf0) {
      code = ((byte & 15) << 12) | ((bytes[i + 1] & 63) << 6) | (bytes[i + 2] & 63);
      i += 3;
    } else {
      code = ((byte & 7) << 18) | ((bytes[i + 1] & 63) << 12) | ((bytes[i + 2] & 63) << 6) | (bytes[i + 3] & 63);
      i += 4;
    }
    out += String.fromCodePoint(code);
  }
  return out;
}

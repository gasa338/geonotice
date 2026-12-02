/**
 * **Your sharing key** — created once on this phone.
 *
 * The secret part never leaves the phone; links carry only the public part.
 * Receivers use it to check that an update really comes from you.
 *
 * Note: deleting the app (or "Delete all data") creates a new key, and
 * zones shared before can then no longer be updated — share them again.
 *
 * @module features/share/keys
 * @category Feature: Share
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import nacl from 'tweetnacl';

import { fromBase64, toBase64 } from './codec';

const STORAGE_KEY = 'geonote:share-key:v1';

/** Your key pair (public key also as base64). */
export async function getMyKeys(): Promise<{ publicKey: string; secretKey: Uint8Array }> {
  let seedText = await AsyncStorage.getItem(STORAGE_KEY);
  if (!seedText) {
    seedText = toBase64(await Crypto.getRandomBytesAsync(32));
    await AsyncStorage.setItem(STORAGE_KEY, seedText);
  }
  const pair = nacl.sign.keyPair.fromSeed(fromBase64(seedText));
  return { publicKey: toBase64(pair.publicKey), secretKey: pair.secretKey };
}

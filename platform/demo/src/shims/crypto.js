// Browser stand-in for the parts of node:crypto the platform uses.
import { Buffer as B } from 'buffer';
import { scrypt } from '@noble/hashes/scrypt.js';

class Buf extends B {}
function wrap(u8) {
  const b = B.from(u8);
  const ts = b.toString.bind(b);
  b.toString = (enc, ...rest) => enc === 'base64url' ? ts('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') : ts(enc, ...rest);
  return b;
}
export function randomBytes(n) { const u = new Uint8Array(n); globalThis.crypto.getRandomValues(u); return wrap(u); }
export function scryptSync(pw, salt, len) { return wrap(scrypt(typeof pw === 'string' ? new TextEncoder().encode(pw) : pw, salt, { N: 16384, r: 8, p: 1, dkLen: len })); }
export function timingSafeEqual(a, b) { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a[i] ^ b[i]; return d === 0; }
export const randomUUID = () => globalThis.crypto.randomUUID();
export default { randomBytes, scryptSync, timingSafeEqual, randomUUID };
void Buf;

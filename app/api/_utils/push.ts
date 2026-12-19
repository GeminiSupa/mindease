// Web Push without a paid service: RFC 8291 (message encryption) and RFC 8292 (sender identity).
import { createCipheriv, createECDH, createPrivateKey, hkdfSync, randomBytes, sign } from "node:crypto";

export type PushDevice = { endpoint: string; p256dh: string; auth: string };

const b64 = (data: Uint8Array | string) => Buffer.from(data).toString("base64url");
const hkdf = (key: Buffer, salt: Buffer, info: Buffer | string, length: number) => Buffer.from(hkdfSync("sha256", key, salt, info, length));

/** The browser makers' own push services. The server never sends to any other address. */
const PUSH_HOSTS = /^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)$/;

export function isPushDevice(device: PushDevice) {
  let url: URL;
  try { url = new URL(device.endpoint); } catch { return false; }
  const local = process.env.NODE_ENV !== "production" && url.hostname === "127.0.0.1";
  if (!local && (url.protocol !== "https:" || url.port || !PUSH_HOSTS.test(url.hostname))) return false;
  const key = Buffer.from(device.p256dh, "base64url");
  return key.length === 65 && key[0] === 4 && Buffer.from(device.auth, "base64url").length === 16;
}

/**
 * The site's push identity, worked out from a server secret so there is nothing extra to set up.
 * If that secret is replaced, each device signs up again the next time its admin page is opened.
 */
function identity(secret: string) {
  const ecdh = createECDH("prime256v1");
  ecdh.setPrivateKey(hkdf(Buffer.from(secret), Buffer.from("mindease"), "web-push-identity-v1", 32));
  return ecdh;
}

export function pushPublicKey(secret: string) {
  return b64(identity(secret).getPublicKey());
}

function authorization(endpoint: string, secret: string, contact: string) {
  const ecdh = identity(secret);
  const point = ecdh.getPublicKey();
  // Built from the raw scalar because getPrivateKey() drops leading zeros.
  const d = Buffer.concat([Buffer.alloc(32), ecdh.getPrivateKey()]).subarray(-32);
  const key = createPrivateKey({ format: "jwk", key: { kty: "EC", crv: "P-256", d: b64(d), x: b64(point.subarray(1, 33)), y: b64(point.subarray(33)) } });
  const claims = { aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: contact };
  const unsigned = `${b64(JSON.stringify({ typ: "JWT", alg: "ES256" }))}.${b64(JSON.stringify(claims))}`;
  return `vapid t=${unsigned}.${b64(sign("sha256", Buffer.from(unsigned), { key, dsaEncoding: "ieee-p1363" }))}, k=${b64(point)}`;
}

/** Only the browser that signed up can read the result. */
function encrypt(text: string, device: PushDevice) {
  const receiver = Buffer.from(device.p256dh, "base64url");
  const sender = createECDH("prime256v1");
  const senderKey = sender.generateKeys();
  const shared = hkdf(sender.computeSecret(receiver), Buffer.from(device.auth, "base64url"), Buffer.concat([Buffer.from("WebPush: info\0"), receiver, senderKey]), 32);
  const salt = randomBytes(16);
  const cipher = createCipheriv("aes-128-gcm", hkdf(shared, salt, "Content-Encoding: aes128gcm\0", 16), hkdf(shared, salt, "Content-Encoding: nonce\0", 12));
  const body = Buffer.concat([cipher.update(text), cipher.update(Buffer.from([2])), cipher.final(), cipher.getAuthTag()]);
  const size = Buffer.alloc(4);
  size.writeUInt32BE(4096);
  return Buffer.concat([salt, size, Buffer.from([senderKey.length]), senderKey, body]);
}

/** Returns the push service's HTTP status, or 0 when it could not be reached. 404 and 410 mean the device is gone. */
export async function sendPush(device: PushDevice, message: object, secret: string, contact: string) {
  try {
    const response = await fetch(device.endpoint, {
      method: "POST",
      headers: {
        authorization: authorization(device.endpoint, secret, contact),
        "content-encoding": "aes128gcm", "content-type": "application/octet-stream", ttl: "86400", urgency: "high",
      },
      body: new Uint8Array(encrypt(JSON.stringify(message), device)),
      redirect: "error",
      signal: AbortSignal.timeout(8000),
    });
    return response.status;
  } catch {
    return 0;
  }
}

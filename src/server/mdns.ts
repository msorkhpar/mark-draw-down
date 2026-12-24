// An optional multicast DNS announcer (RFC 6762): <name>.local answers with this machine's IPv4 addresses, so the
// app is reachable by name from any device on the home network. It shares port 5353 with avahi or Bonjour.
import dgram from "node:dgram";
import os from "node:os";
import { MDNS } from "../core/config";

const TYPE_A = 1, TYPE_ANY = 255, CLASS_IN = 1, CACHE_FLUSH = 0x8000, QU = 0x8000;
export interface Question { name: string; type: number; unicast: boolean }
export interface Query { id: number; response: boolean; questions: Question[] }

/** A single DNS label: lowercase letters, digits, dashes. */
export const validName = (name: string) => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(name);

/** A name at `at`, following compression pointers; null when malformed. */
function readName(buf: Buffer, at: number): { name: string; end: number } | null {
  const labels: string[] = [];
  let end = -1;
  for (let jumps = 0; jumps < 20; jumps++) {
    if (at >= buf.length) return null;
    const len = buf[at];
    if (len === 0) return { name: labels.join("."), end: end < 0 ? at + 1 : end };
    if ((len & 0xc0) === 0xc0) {
      if (at + 1 >= buf.length) return null;
      if (end < 0) end = at + 2;
      at = ((len & 0x3f) << 8) | buf[at + 1];
      continue;
    }
    if (len > 63 || at + 1 + len > buf.length) return null;
    labels.push(buf.toString("utf8", at + 1, at + 1 + len));
    at += 1 + len;
  }
  return null;
}
/** The questions of a DNS packet, or null when it is not one. */
export function decodeQuery(buf: Buffer): Query | null {
  if (buf.length < 12) return null;
  const id = buf.readUInt16BE(0), flags = buf.readUInt16BE(2), count = buf.readUInt16BE(4);
  const questions: Question[] = [];
  let at = 12;
  for (let i = 0; i < count; i++) {
    const n = readName(buf, at);
    if (!n || n.end + 4 > buf.length) return null;
    const type = buf.readUInt16BE(n.end), klass = buf.readUInt16BE(n.end + 2);
    questions.push({ name: n.name, type, unicast: (klass & QU) !== 0 });
    at = n.end + 4;
  }
  return { id, response: (flags & 0x8000) !== 0, questions };
}
function encodeName(name: string): Buffer {
  return Buffer.concat([...name.split(".").map(l => Buffer.concat([Buffer.from([Buffer.byteLength(l)]), Buffer.from(l)])), Buffer.from([0])]);
}
/** A response with an A record per address; `question` echoes the query for a legacy unicast one (RFC 6762 §6.7). */
export function encodeAnswer(host: string, addresses: string[], ttl: number, o: { id?: number; question?: Question } = {}): Buffer {
  const head = Buffer.alloc(12);
  head.writeUInt16BE(o.id || 0, 0);
  head.writeUInt16BE(0x8400, 2);                     // a response, authoritative
  head.writeUInt16BE(o.question ? 1 : 0, 4);
  head.writeUInt16BE(addresses.length, 6);
  const name = encodeName(host);
  const parts: Buffer[] = [head];
  if (o.question) parts.push(name, Buffer.from([0, o.question.type, 0, CLASS_IN]));
  for (const a of addresses) {
    const rr = Buffer.alloc(10);
    rr.writeUInt16BE(TYPE_A, 0);
    rr.writeUInt16BE(CLASS_IN | (o.question ? 0 : CACHE_FLUSH), 2);
    rr.writeUInt32BE(ttl, 4);
    rr.writeUInt16BE(4, 8);
    parts.push(name, rr, Buffer.from(a.split(".").map(Number)));
  }
  return Buffer.concat(parts);
}
/** The questions in `q` this host answers. */
export const asked = (q: Query, host: string) =>
  q.response ? [] : q.questions.filter(x => x.name.toLowerCase() === host && (x.type === TYPE_A || x.type === TYPE_ANY));

/** This machine's IPv4 addresses on the network: the one on the interface `from` is on, when there is one. */
export function addressesFor(from?: string): string[] {
  const all = Object.values(os.networkInterfaces()).flat().filter(i => i && i.family === "IPv4" && !i.internal) as os.NetworkInterfaceInfoIPv4[];
  const num = (ip: string) => ip.split(".").reduce((n, x) => (n << 8) + Number(x), 0) >>> 0;
  const same = from ? all.filter(i => ((num(i.address) ^ num(from)) & num(i.netmask)) === 0) : [];
  return (same.length ? same : all).map(i => i.address);
}

export interface AnnouncerOptions {
  name: string; port?: number; group?: string; ttl?: number;
  addresses?: (from?: string) => string[];
  log?: (...a: unknown[]) => void;
}
export function announcer(o: AnnouncerOptions) {
  const host = o.name + ".local", port = o.port ?? MDNS.port, group = o.group ?? MDNS.group, ttl = o.ttl ?? MDNS.ttl;
  const addresses = o.addresses || addressesFor, log = o.log || (() => {});
  const socket = dgram.createSocket({ type: "udp4", reuseAddr: true });
  const timers: NodeJS.Timeout[] = [];
  let open = false;
  const multicast = (packet: Buffer) => { if (open) socket.send(packet, port, group, () => {}); };

  socket.on("message", (msg, from) => {
    try {
      const q = decodeQuery(msg);
      const mine = q ? asked(q, host) : [];
      if (!q || !mine.length) return;
      const list = addresses(from.address);
      if (!list.length) return;
      const legacy = from.port !== port;               // a plain resolver, not an mDNS one: answer it directly
      if (legacy) socket.send(encodeAnswer(host, list, Math.min(ttl, 10), { id: q.id, question: mine[0] }), from.port, from.address, () => {});
      else if (mine.some(x => x.unicast)) socket.send(encodeAnswer(host, list, ttl), from.port, from.address, () => {});
      else multicast(encodeAnswer(host, list, ttl));
    } catch (e) { log("mDNS: ignored a packet:", (e as Error).message); }
  });

  return {
    host,
    start: () => new Promise<boolean>(resolve => {
      socket.once("error", e => { log("mDNS: could not use port " + port + " (" + e.message + "); " + host + " is not announced."); resolve(false); });
      socket.bind(port, () => {
        open = true;
        socket.on("error", e => log("mDNS:", e.message));
        for (const a of [undefined, ...addresses()]) { try { socket.addMembership(group, a); } catch { /* not on that interface */ } }
        try { socket.setMulticastTTL(255); } catch { /* keep the default */ }
        // Unsolicited announcements, one second apart, then doubling (RFC 6762 §8.3).
        for (let i = 0; i < MDNS.announcements; i++) {
          timers.push(setTimeout(() => multicast(encodeAnswer(host, addresses(), ttl)), i ? 1000 * 2 ** (i - 1) : 0));
        }
        resolve(true);
      });
    }),
    /** A goodbye (TTL 0), then the socket closes. */
    close: () => new Promise<void>(resolve => {
      timers.forEach(clearTimeout);
      if (!open) { try { socket.close(); } catch { /* never bound */ } return resolve(); }
      const list = addresses();
      const done = () => { open = false; socket.close(() => resolve()); };
      if (list.length) socket.send(encodeAnswer(host, list, 0), port, group, done); else done();
    }),
  };
}

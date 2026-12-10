/**
 * Mirrors the server's `parseTicketScanCode`.
 *
 * A Vera QR carries JSON, not a bare code:
 *   {"provider":"vera","ticketCode":"VRA-…","eventId":"…"}
 *
 * The roster hashes the extracted `ticketCode`, so the door has to extract it
 * the same way before hashing. Hashing the raw payload instead makes every
 * camera scan miss the roster while typed references still work, which reads
 * as "the scanner is broken" rather than as a mismatch.
 */
export interface ParsedScan {
  /** Exactly what was scanned. Sent to the server, which re-parses it. */
  raw: string;
  /** What the roster hash is computed over. */
  ticketCode: string;
  /** Present when the QR names its event, so a foreign ticket is caught. */
  eventId: string | null;
}

const OBJECT_ID = /^[a-fA-F0-9]{24}$/;

/* A v2 barcode is "<payload>.<signature>" in base64url. The payload is a
   format byte (1), the ticket id (16 bytes), the date id (16 bytes) and the
   barcode version (4 bytes, big-endian). */
const V2_BARCODE = /^([A-Za-z0-9_-]{20,})\.([A-Za-z0-9_-]{20,})$/;

const uuidOf = (bytes: Uint8Array) => {
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
};

/**
 * The roster key a v2 barcode matches: its ticket and version (see
 * lib/api/v2/door.ts). The signature isn't checked here; the server checks it
 * when the scan syncs, and a made-up barcode has to name a real ticket id to
 * match the roster at all.
 */
const readV2Barcode = (raw: string): string | null => {
  const match = V2_BARCODE.exec(raw);
  if (!match) {
    return null;
  }
  try {
    const base64 = match[1].replace(/-/g, "+").replace(/_/g, "/");
    const bytes = Uint8Array.from(atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, "=")), (ch) => ch.charCodeAt(0));
    if (bytes.length !== 37 || bytes[0] !== 1) {
      return null;
    }
    const version = new DataView(bytes.buffer, 33, 4).getUint32(0);
    return `ID:${uuidOf(bytes.slice(1, 17))}:${version}`;
  } catch {
    return null;
  }
};

export const parseScan = (input: string): ParsedScan => {
  const raw = String(input || "").trim();

  const barcodeKey = readV2Barcode(raw);
  if (barcodeKey) {
    return { raw, ticketCode: barcodeKey, eventId: null };
  }

  let ticketCode = raw;
  let eventId: string | null = null;

  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;

    if (parsed && typeof parsed === "object") {
      const maybeCode = String(parsed.ticketCode ?? "").trim();
      const maybeEvent = String(parsed.eventId ?? "").trim();

      if (maybeCode) {
        ticketCode = maybeCode;
      }

      if (OBJECT_ID.test(maybeEvent)) {
        eventId = maybeEvent;
      }
    }
  } catch {
    // Not JSON. A typed reference. Treat the whole string as the code.
  }

  return { raw, ticketCode, eventId };
};

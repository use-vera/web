import { createHash, createHmac } from "node:crypto";
import type { RosterEntry, RosterResponse } from "@/lib/checkin/types";

/*
 * The web's offline door keeps a roster of hashed ticket codes, so a lost
 * phone doesn't carry a list of working codes. v2's roster lists codes, ticket
 * ids and barcode versions; this hashes them the way lib/checkin/hash.ts does.
 *
 * Each ticket is listed twice: by its code (typed at the door) and by its id
 * and barcode version (what a scanned v2 barcode carries; see
 * lib/checkin/parse-scan.ts). The second points at the first, so a ticket is
 * one admission whichever way it comes in. A barcode from before a ticket was
 * sent on has an old version and doesn't match.
 */

export interface RosterV2 {
  eventId: string;
  eventName: string;
  dateId: string;
  startsAt: string;
  endsAt: string;
  doorOpens: string;
  doorShuts: string;
  verificationKey: string;
  tickets: { id: string; code: string; version: number; status: string; usedAt: string | null; name: string; tierName: string }[];
  since: string;
  full: boolean;
  ticketCount: number;
  checkedIn: number;
}

/** Same for every phone at a date, different between dates. Not a secret:
    it only keeps plain codes off the phone. */
export const rosterKeyOf = (roster: Pick<RosterV2, "verificationKey" | "dateId">) =>
  createHash("sha256").update(`${roster.verificationKey}:${roster.dateId}`).digest("hex");

const hashOf = (rosterKey: string, value: string) =>
  createHmac("sha256", Buffer.from(rosterKey, "hex")).update(value.trim().toUpperCase()).digest("hex").slice(0, 32);

/** What a scanned barcode reduces to; matches parseScan's barcode branch. */
export const barcodeKey = (ticketId: string, version: number) => `ID:${ticketId}:${version}`;

/* A delta re-sends changes since a little before the last download, so a
   change landing during that download isn't missed. Merging twice is harmless. */
const OVERLAP_MS = 2 * 60 * 1000;
export const sinceFor = (serverTime: string | null) =>
  serverTime ? new Date(Date.parse(serverTime) - OVERLAP_MS).toISOString() : undefined;

export const toRoster = (roster: RosterV2, isDelta: boolean): RosterResponse => {
  const rosterKey = rosterKeyOf(roster);
  const tickets: RosterEntry[] = [];
  const revoked: string[] = [];

  for (const ticket of roster.tickets) {
    const h = hashOf(rosterKey, ticket.code);
    if (ticket.status === "valid" || ticket.status === "used") {
      const base = { name: ticket.name, tier: ticket.tierName, seats: 1, usedAt: ticket.usedAt };
      tickets.push({ h, ...base });
      tickets.push({ h: hashOf(rosterKey, barcodeKey(ticket.id, ticket.version)), ...base, alias: h });
    } else {
      revoked.push(h);
    }
    /* Barcodes this ticket had before it was sent on. */
    for (let version = 1; version < ticket.version; version += 1) {
      revoked.push(hashOf(rosterKey, barcodeKey(ticket.id, version)));
    }
  }

  return {
    serverTime: new Date().toISOString(),
    isDelta,
    rosterKey,
    event: { _id: roster.eventId, name: roster.eventName, startsAt: roster.startsAt, endsAt: roster.endsAt },
    window: { opensAt: roster.doorOpens, closesAt: roster.doorShuts },
    tickets,
    revoked,
    totalTickets: roster.ticketCount,
  };
};

/** A v2 barcode: "<payload>.<signature>", both base64url. */
const BARCODE = /^[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}$/;
export const isBarcode = (value: string) => BARCODE.test(value.trim());

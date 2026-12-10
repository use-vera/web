import { backend } from "@/lib/api/backend";
import type { EventExportApi, EventExportPreviewApi, EventExportSummaryApi } from "@/lib/types/organizer";

/*
 * v2's exports are two files built live: attendees.csv and sales.csv. They
 * stand in as the event's two exports, by those names. There's no saved
 * history, date range or JSON. The files are limited to 60 an hour, so one
 * read serves the list, the detail and its preview for a minute.
 */

export type ExportFile = "attendees" | "sales";
export const EXPORT_FILES: ExportFile[] = ["attendees", "sales"];
export const toExportFile = (id: string): ExportFile => (id === "sales" || id === "finance" ? "sales" : "attendees");

const CACHE_MS = 60_000;
const PREVIEW_ROWS = 20;
const cache = new Map<string, { at: number; text: string }>();

/** The CSV as v2 built it. Cached per person and event, since files are per organizer. */
export const fetchExportCsv = async (eventId: string, file: ExportFile, cacheKey: string, fresh = false) => {
  const key = `${cacheKey}:${eventId}:${file}`;
  const cached = cache.get(key);
  if (!fresh && cached && Date.now() - cached.at < CACHE_MS) {
    return cached.text;
  }
  const text = await backend<string>("get", `/events/${encodeURIComponent(eventId)}/exports/${file}.csv`, {
    responseType: "text",
  });
  cache.set(key, { at: Date.now(), text });
  return text;
};

/* RFC 4180: quoted cells may hold commas, quotes and line breaks. */
const parseCsv = (text: string): string[][] => {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        cell += '"';
        i += 1;
      } else if (ch === '"') {
        quoted = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      quoted = true;
    } else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i += 1;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += ch;
    }
  }
  if (cell || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
};

const toNumber = (value: string | undefined) => Number(value ?? 0) || 0;

export const readExport = (eventId: string, file: ExportFile, text: string) => {
  const [columns = [], ...body] = parseCsv(text);
  const records = body
    .filter((cells) => cells.some((cell) => cell !== ""))
    .map((cells) => Object.fromEntries(columns.map((column, i) => [column, cells[i] ?? ""])) as Record<string, string>);
  const generatedAt = new Date().toISOString();
  const fileName = `vera-${file}-${eventId.slice(0, 8)}.csv`;

  const tierCounts = new Map<string, number>();
  for (const record of records) {
    const tier = record["Tier"];
    if (tier) tierCounts.set(tier, (tierCounts.get(tier) ?? 0) + (file === "sales" ? toNumber(record["Quantity"]) : 1));
  }
  const topTicketType = [...tierCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "—";

  let summary: EventExportSummaryApi;
  if (file === "attendees") {
    const checkedIn = records.filter((record) => record["Checked in (Lagos)"]).length;
    summary = {
      totalTicketsSold: records.length,
      totalAttendeesCheckedIn: checkedIn,
      freeTickets: 0,
      paidTickets: 0,
      grossRevenueNaira: 0,
      checkInRate: records.length ? (checkedIn / records.length) * 100 : 0,
      topTicketType,
    };
  } else {
    const sold = records.filter((record) => record["Kind"] !== "refund");
    const quantity = (rows: Record<string, string>[]) => rows.reduce((sum, record) => sum + toNumber(record["Quantity"]), 0);
    summary = {
      totalTicketsSold: quantity(sold),
      totalAttendeesCheckedIn: 0,
      freeTickets: quantity(sold.filter((record) => toNumber(record["Paid (NGN)"]) === 0)),
      paidTickets: quantity(sold.filter((record) => toNumber(record["Paid (NGN)"]) > 0)),
      grossRevenueNaira: sold.reduce((sum, record) => sum + toNumber(record["Paid (NGN)"]), 0),
      checkInRate: 0,
      topTicketType,
    };
  }

  const preview: EventExportPreviewApi = {
    _id: file,
    fileName,
    format: "csv",
    mimeType: "text/csv",
    rowCount: records.length,
    generatedAt,
    columns,
    previewRows: records.slice(0, PREVIEW_ROWS),
    summary,
  };
  const row: EventExportApi = {
    ...preview,
    eventId,
    kind: file === "sales" ? "finance" : "attendees",
    status: "ready",
    createdAt: generatedAt,
    updatedAt: generatedAt,
  };
  return { row, preview, fileName };
};

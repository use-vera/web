/* Ads run on whole Lagos days, written "2026-12-26" wherever they're opened. */

const DAY_MS = 86_400_000;

export const addDays = (day: string, count: number) =>
  new Date(Date.parse(`${day}T00:00:00Z`) + count * DAY_MS).toISOString().slice(0, 10);

export const lagosToday = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos" }).format(new Date());

/** The Lagos day a moment falls on. */
export const lagosDay = (iso: string) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos" }).format(new Date(iso));

/** The first day a run of this length fits, with a place free every day of it; else the first free day. */
export const firstOpenStart = (
  options: { format: string; days: { day: string; placesLeft: number; yoursLeft: number; booked?: boolean }[] }[],
  formats: string[],
  days: number,
  earliest: string,
  latest?: string,
) => {
  const taken = new Set(
    options
      .filter((option) => formats.includes(option.format))
      .flatMap((option) => option.days.filter((day) => day.booked || day.placesLeft <= 0 || day.yoursLeft <= 0).map((day) => day.day)),
  );
  const known = options[0]?.days.map((day) => day.day) ?? [];
  const fits = (start: string) => {
    const last = addDays(start, days - 1);
    if (latest && last > latest) return false;
    for (let day = start; day <= last; day = addDays(day, 1)) if (taken.has(day)) return false;
    return true;
  };
  const free = (day: string) => day >= earliest && (!latest || day <= latest) && !taken.has(day);
  return known.find((day) => day >= earliest && fits(day)) ?? known.find(free) ?? earliest;
};

/** "Sat 26 Dec" */
export const adDayLabel = (day: string) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });

/** "Sat 26 Dec to Mon 28 Dec", or the one day. */
export const adRunLabel = (first: string, last: string) =>
  first === last ? adDayLabel(first) : `${adDayLabel(first)} to ${adDayLabel(last)}`;

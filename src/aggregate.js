import { byMeter } from './validate.js';

/** Units used per meter between its first and last reading. */
export function usageByMeter(readings) {
  return [...byMeter(readings)]
    .map(([meter, list]) => {
      const first = list[0];
      const last = list.at(-1);
      return {
        meter,
        site: last.site,
        from: first.date,
        to: last.date,
        used: round(last.reading - first.reading),
      };
    })
    .sort((a, b) => a.meter.localeCompare(b.meter));
}

export function round(value) {
  return Math.round(value * 100) / 100;
}

/** Units used per site: the sum of its meters' usage, biggest first. */
export function usageBySite(readings) {
  const sites = new Map();
  for (const u of usageByMeter(readings)) {
    sites.set(u.site, (sites.get(u.site) ?? 0) + u.used);
  }
  return [...sites]
    .map(([site, used]) => ({ site, used: round(used) }))
    .sort((a, b) => b.used - a.used || a.site.localeCompare(b.site));
}

/**
 * Units used per meter per calendar month: the month's last reading minus the
 * last reading before the month, or minus the month's first reading when there
 * is nothing earlier. Months without a reading are left out.
 */
export function usageByMonth(readings) {
  const months = [];
  for (const [meter, list] of [...byMeter(readings)].sort(([a], [b]) => a.localeCompare(b))) {
    let before = null; // last reading of the previous month that had one
    for (const [month, inMonth] of groupByMonth(list)) {
      const last = inMonth.at(-1);
      const start = before ?? inMonth[0];
      months.push({ meter, site: last.site, month, used: round(last.reading - start.reading) });
      before = last;
    }
  }
  return months;
}

/** A date-ordered list split into [month, readings] pairs, in order. */
function groupByMonth(list) {
  const months = new Map();
  for (const r of list) {
    const month = r.date.slice(0, 7);
    if (!months.has(month)) months.set(month, []);
    months.get(month).push(r);
  }
  return months;
}

/** The latest calendar month (YYYY-MM) any of these readings falls in. */
export function latestMonth(readings) {
  let latest = '';
  for (const r of readings) if (r.date > latest) latest = r.date;
  return latest.slice(0, 7) || null;
}

/** Meters with no reading in `month`, and the date each was last read. */
export function missingIn(readings, month = latestMonth(readings)) {
  return [...byMeter(readings)]
    .map(([meter, list]) => ({ meter, last: list.at(-1) }))
    .filter(({ last }) => last.date.slice(0, 7) < month)
    .map(({ meter, last }) => ({ meter, site: last.site, lastRead: last.date }))
    .sort((a, b) => a.meter.localeCompare(b.meter));
}

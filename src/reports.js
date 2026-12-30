import { missingIn, spikes, usageByMeter, usageByMonth, usageBySite } from './aggregate.js';

export function table(headings, rows) {
  const all = [headings, ...rows].map((row) => row.map(String));
  const widths = headings.map((_, i) => Math.max(...all.map((row) => row[i].length)));
  return all.map((row) => row.map((cell, i) => cell.padEnd(widths[i])).join('  ').trimEnd()).join('\n');
}

export function csv(headings, rows) {
  const cell = (value) => {
    const text = String(value);
    return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
  };
  return [headings, ...rows].map((row) => row.map(cell).join(',')).join('\n');
}

export const FORMATS = { table, csv };

// Report name -> function taking the trusted readings and options, returning
// text. Options: `format` (a FORMATS name, table by default) and `latestMonth`
// (YYYY-MM, for the missing report; defaults to the latest in the readings).
export const REPORTS = {
  usage: report(['Meter', 'Site', 'From', 'To', 'kWh'], (readings) =>
    usageByMeter(readings).map((u) => [u.meter, u.site, u.from, u.to, u.used]),
  ),

  sites: report(['Site', 'kWh'], (readings) => usageBySite(readings).map((s) => [s.site, s.used])),

  monthly: report(['Meter', 'Site', 'Month', 'kWh'], (readings) =>
    usageByMonth(readings).map((m) => [m.meter, m.site, m.month, m.used]),
  ),

  missing: report(['Meter', 'Site', 'Last read'], (readings, { latestMonth }) =>
    missingIn(readings, latestMonth).map((m) => [m.meter, m.site, m.lastRead]),
  ),

  spikes: report(['Meter', 'Site', 'Latest kWh/day', 'Earlier kWh/day'], (readings) =>
    spikes(readings).map((m) => [m.meter, m.site, m.latest, m.earlier]),
  ),
};

function report(headings, toRows) {
  return (readings, options = {}) => FORMATS[options.format ?? 'table'](headings, toRows(readings, options));
}

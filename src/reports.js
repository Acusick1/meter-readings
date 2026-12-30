import { missingIn, spikes, usageByMeter, usageByMonth, usageBySite } from './aggregate.js';

export function table(headings, rows) {
  const all = [headings, ...rows].map((row) => row.map(String));
  const widths = headings.map((_, i) => Math.max(...all.map((row) => row[i].length)));
  return all.map((row) => row.map((cell, i) => cell.padEnd(widths[i])).join('  ').trimEnd()).join('\n');
}

// Report name -> function taking the trusted readings and returning text.
export const REPORTS = {
  usage(readings) {
    return table(
      ['Meter', 'Site', 'From', 'To', 'kWh'],
      usageByMeter(readings).map((u) => [u.meter, u.site, u.from, u.to, u.used]),
    );
  },

  sites(readings) {
    return table(['Site', 'kWh'], usageBySite(readings).map((s) => [s.site, s.used]));
  },

  monthly(readings) {
    return table(
      ['Meter', 'Site', 'Month', 'kWh'],
      usageByMonth(readings).map((m) => [m.meter, m.site, m.month, m.used]),
    );
  },

  missing(readings, { latestMonth } = {}) {
    return table(
      ['Meter', 'Site', 'Last read'],
      missingIn(readings, latestMonth).map((m) => [m.meter, m.site, m.lastRead]),
    );
  },

  spikes(readings) {
    return table(
      ['Meter', 'Site', 'Latest kWh/day', 'Earlier kWh/day'],
      spikes(readings).map((m) => [m.meter, m.site, m.latest, m.earlier]),
    );
  },
};

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { REPORTS } from '../src/reports.js';

const r = (meter, date, reading) => ({ meter, site: 'Depot', date, reading });

const rows = (readings) => REPORTS.spikes(readings).split('\n').slice(1);

test('flags a latest interval using more than double the earlier daily average', () => {
  const text = REPORTS.spikes([
    r('M1', '2026-11-01', 0),
    r('M1', '2026-11-11', 10),
    r('M1', '2026-11-21', 20),
    r('M1', '2026-11-23', 25),
  ]);
  assert.deepEqual(text.split('\n'), [
    'Meter  Site   Latest kWh/day  Earlier kWh/day',
    'M1     Depot  2.5             1',
  ]);
});

test('exactly double is not a spike', () => {
  assert.deepEqual(
    rows([r('M2', '2026-11-01', 0), r('M2', '2026-11-11', 10), r('M2', '2026-11-21', 20), r('M2', '2026-11-22', 22)]),
    [],
  );
});

test('meters with fewer than three readings are skipped', () => {
  assert.deepEqual(rows([r('M3', '2026-11-01', 0), r('M3', '2026-11-02', 1000)]), []);
});

test('the earlier average is total use over total days, not a mean of interval averages', () => {
  // Earlier: 10 kWh over 29 days (0.34/day), though the two intervals average 5/day.
  assert.deepEqual(
    rows([r('M4', '2026-11-01', 0), r('M4', '2026-11-02', 10), r('M4', '2026-11-30', 10), r('M4', '2026-12-10', 30)]),
    ['M4     Depot  2               0.34'],
  );
});

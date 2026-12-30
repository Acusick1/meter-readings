import { test } from 'node:test';
import assert from 'node:assert/strict';
import { REPORTS } from '../src/reports.js';

const r = (meter, site, date, reading) => ({ meter, site, date, reading });

test('sites report totals each site over its meters, biggest first', () => {
  const text = REPORTS.sites([
    r('M1', 'Depot', '2026-11-01', 100),
    r('M1', 'Depot', '2026-12-01', 130),
    r('M2', 'Depot', '2026-11-01', 0),
    r('M2', 'Depot', '2026-12-01', 20),
    r('M3', 'Office', '2026-11-01', 10),
    r('M3', 'Office', '2026-12-01', 110),
  ]);
  assert.deepEqual(text.split('\n'), [
    'Site    kWh',
    'Office  100',
    'Depot   50',
  ]);
});

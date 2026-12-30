import { test } from 'node:test';
import assert from 'node:assert/strict';
import { REPORTS } from '../src/reports.js';

const r = (meter, date, reading) => ({ meter, site: 'Depot', date, reading });

test('a month is its last reading minus the last reading before it', () => {
  const text = REPORTS.monthly([
    r('M1', '2026-12-10', 135),
    r('M1', '2026-10-20', 100),
    r('M1', '2026-11-05', 110),
    r('M1', '2026-11-28', 130),
  ]);
  assert.deepEqual(text.split('\n'), [
    'Meter  Site   Month    kWh',
    'M1     Depot  2026-10  0',
    'M1     Depot  2026-11  30',
    'M1     Depot  2026-12  5',
  ]);
});

test('with nothing earlier, a month starts from its first reading', () => {
  const text = REPORTS.monthly([r('M2', '2026-11-02', 50), r('M2', '2026-11-30', 80.25)]);
  assert.equal(text.split('\n')[1], 'M2     Depot  2026-11  30.25');
});

test('a month with no readings is left out and the next month covers the gap', () => {
  const text = REPORTS.monthly([r('M3', '2026-09-30', 10), r('M3', '2026-11-30', 40)]);
  assert.deepEqual(text.split('\n').slice(1), [
    'M3     Depot  2026-09  0',
    'M3     Depot  2026-11  30',
  ]);
});

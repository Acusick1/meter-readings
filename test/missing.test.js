import { test } from 'node:test';
import assert from 'node:assert/strict';
import { REPORTS } from '../src/reports.js';

const r = (meter, date, reading) => ({ meter, site: 'Depot', date, reading });

test('lists meters with no reading in the latest month, with when they were last read', () => {
  const text = REPORTS.missing([
    r('M1', '2026-11-01', 1),
    r('M1', '2026-12-03', 2),
    r('M2', '2026-10-01', 1),
    r('M2', '2026-11-20', 2),
    r('M3', '2026-12-31', 5),
  ]);
  assert.deepEqual(text.split('\n'), [
    'Meter  Site   Last read',
    'M2     Depot  2026-11-20',
  ]);
});

test('the latest month can come from the whole file rather than these readings', () => {
  const text = REPORTS.missing([r('M1', '2026-11-30', 1)], { latestMonth: '2026-12' });
  assert.equal(text.split('\n')[1], 'M1     Depot  2026-11-30');
});

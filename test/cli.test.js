import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const CLI = fileURLToPath(new URL('../src/cli.js', import.meta.url));

function run(rows, ...args) {
  const file = join(mkdtempSync(join(tmpdir(), 'meter-')), 'readings.csv');
  writeFileSync(file, ['meter,site,date,reading', ...rows].join('\n'));
  const { status, stdout, stderr } = spawnSync(process.execPath, [CLI, file, ...args], { encoding: 'utf8' });
  return { status, lines: stdout.trimEnd().split('\n'), stderr };
}

const FILE = [
  'M1,Depot,2026-11-01,100',
  'M1,Depot,2026-12-01,130',
  'M2,Office,2026-11-01,10',
  'M2,Office,2026-11-30,110',
];

test('--report picks the report', () => {
  assert.deepEqual(run(FILE, '--report', 'sites').lines, ['Site    kWh', 'Office  100', 'Depot   30']);
});

test('--site keeps only that site', () => {
  assert.deepEqual(run(FILE, '--site', 'Depot').lines, [
    'Meter  Site   From        To          kWh',
    'M1     Depot  2026-11-01  2026-12-01  30',
  ]);
});

test('--site does not move the latest month the missing report checks', () => {
  assert.deepEqual(run(FILE, '--report', 'missing', '--site', 'Office').lines, [
    'Meter  Site    Last read',
    'M2     Office  2026-11-30',
  ]);
});

test('a held-back reading does not move the latest month the missing report checks', () => {
  const rows = [...FILE, 'M2,Office,2027-01-05,5'];
  assert.deepEqual(run(rows, '--report', 'missing').lines, [
    'Meter  Site    Last read',
    'M2     Office  2026-11-30',
  ]);
});

test('--site with no name is a usage error', () => {
  const { status, stderr } = run(FILE, '--site');
  assert.equal(status, 2);
  assert.match(stderr, /'--site <value>' argument missing[\s\S]*^usage:/m);
});

test('--format csv prints CSV instead of the table', () => {
  assert.deepEqual(run(FILE, '--report', 'sites', '--format', 'csv').lines, ['Site,kWh', 'Office,100', 'Depot,30']);
});

test('csv quotes cells that need it', () => {
  assert.deepEqual(run(['M1,"Depot",2026-11-01,1'], '--format', 'csv').lines.slice(1), [
    'M1,"""Depot""",2026-11-01,2026-11-01,0',
  ]);
});

test('an unknown format is a usage error', () => {
  const { status, stderr } = run(FILE, '--format', 'xml');
  assert.equal(status, 2);
  assert.match(stderr, /--format table\|csv/);
});

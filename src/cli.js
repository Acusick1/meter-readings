import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { parseCsv } from './parse.js';
import { checkSequence, dropDuplicates } from './validate.js';
import { latestMonth } from './aggregate.js';
import { FORMATS, REPORTS } from './reports.js';

const { values, positionals } = parseArgs({
  options: {
    report: { type: 'string', default: 'usage' },
    site: { type: 'string' },
    format: { type: 'string', default: 'table' },
  },
  allowPositionals: true,
});

const [file] = positionals;
const report = REPORTS[values.report];

if (!file || !report || !FORMATS[values.format]) {
  console.error(
    `usage: node src/cli.js <file.csv> [--report ${Object.keys(REPORTS).join('|')}]` +
      ` [--site <name>] [--format ${Object.keys(FORMATS).join('|')}]`,
  );
  process.exit(2);
}

const parsed = parseCsv(readFileSync(file, 'utf8'));
const { errors } = parsed;
// The latest month in the whole file, so --site can't hide a month other sites were read in.
const month = latestMonth(parsed.readings);
const readings = values.site === undefined ? parsed.readings : parsed.readings.filter((r) => r.site === values.site);
const { unique, conflicts } = dropDuplicates(readings);
const { good, flagged } = checkSequence(unique);

for (const e of errors) console.error(`line ${e.row}: ${e.problem}`);
for (const f of flagged) {
  console.error(`${f.meter} ${f.date}: ${f.reading} is lower than ${f.previous}`);
}

for (const c of conflicts) {
  console.error(`${c.meter} ${c.date}: conflicting reading ${c.reading}`);
}

console.log(report(good, { format: values.format, latestMonth: month }));
console.error(`${good.length} readings used, ${errors.length + flagged.length + conflicts.length} held back`);

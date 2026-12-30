import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { parseCsv } from './parse.js';
import { checkSequence, dropDuplicates } from './validate.js';
import { latestMonth } from './aggregate.js';
import { FORMATS, REPORTS } from './reports.js';

const USAGE =
  `usage: node src/cli.js <file.csv> [--report ${Object.keys(REPORTS).join('|')}]` +
  ` [--site <name>] [--format ${Object.keys(FORMATS).join('|')}]`;

let values, positionals;
try {
  ({ values, positionals } = parseArgs({
    options: {
      report: { type: 'string', default: 'usage' },
      site: { type: 'string' },
      format: { type: 'string', default: 'table' },
    },
    allowPositionals: true,
  }));
} catch (e) {
  console.error(`${e.message}\n${USAGE}`);
  process.exit(2);
}

const [file] = positionals;
const report = REPORTS[values.report];

if (!file || !report || !FORMATS[values.format]) {
  console.error(USAGE);
  process.exit(2);
}

const { readings, errors } = parseCsv(readFileSync(file, 'utf8'));
const { unique, conflicts } = dropDuplicates(readings);
const { good, flagged } = checkSequence(unique);

// Taken from every site's trusted readings, so neither --site nor a held-back
// reading can move the month the missing report checks.
const fileLatestMonth = latestMonth(good);
const inSite = (r) => values.site === undefined || r.site === values.site;

for (const e of errors) console.error(`line ${e.row}: ${e.problem}`);
for (const f of flagged.filter(inSite)) {
  console.error(`${f.meter} ${f.date}: ${f.reading} is lower than ${f.previous}`);
}

for (const c of conflicts.filter(inSite)) {
  console.error(`${c.meter} ${c.date}: conflicting reading ${c.reading}`);
}

const used = good.filter(inSite);
const heldBack = errors.length + flagged.filter(inSite).length + conflicts.filter(inSite).length;
console.log(report(used, { format: values.format, latestMonth: fileLatestMonth }));
console.error(`${used.length} readings used, ${heldBack} held back`);

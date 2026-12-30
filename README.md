# meter-readings

Checks the monthly meter readings before they go to billing, and works out how
much each meter used.

## Usage

    node src/cli.js readings.csv
    node src/cli.js readings.csv --report usage
    node src/cli.js readings.csv --report sites --site Depot --format csv

The file is CSV with a header: `meter,site,date,reading`. Dates are
`YYYY-MM-DD`, readings are the cumulative figure on the dial (kWh).

Rows that don't parse are reported on stderr and skipped. A reading lower than
the one before it for the same meter is flagged and left out of the totals.

Two different readings for one meter on the same day are both held back.

## Reports

Pick one with `--report <name>`. `usage` is the default.

- `usage`: kWh per meter between its first and last reading.
- `sites`: total kWh per site (the sum of its meters' usage), biggest first.
- `monthly`: kWh per meter per calendar month. A month's usage is its last
  reading minus the last reading before the month, or minus the month's first
  reading when there is nothing earlier. Months with no reading are left out,
  so the next month covers the gap.
- `missing`: meters with no reading in the latest month that appears in the
  file, with the date each was last read. The latest month is taken from the
  readings that weren't held back, across all sites, even with `--site`.
- `spikes`: meters whose latest interval's average daily use is more than
  double their average daily use before it (the units used from the first
  reading to the one before last, over the days between them). Meters with
  fewer than three readings are skipped.

## Options

These work with any report:

- `--site <name>`: only include readings from that site.
- `--format csv`: print CSV instead of the aligned table. `--format table` is
  the default.

## Tests

    npm test

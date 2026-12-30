/** Items in a Map keyed by `keyOf(item)`, each list in the order given. */
export function groupBy(items, keyOf) {
  const groups = new Map();
  for (const item of items) {
    const key = keyOf(item);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(item);
  }
  return groups;
}

/** Readings for each meter in date order. */
export function byMeter(readings) {
  const meters = groupBy(readings, (r) => r.meter);
  for (const list of meters.values()) {
    list.sort((a, b) => a.date.localeCompare(b.date));
  }
  return meters;
}

/**
 * Two readings for one meter on one day: identical ones are collapsed, ones
 * that disagree are both held back.
 */
export function dropDuplicates(readings) {
  const days = groupBy(readings, (r) => `${r.meter}|${r.date}`);

  const unique = [];
  const conflicts = [];
  for (const same of days.values()) {
    if (same.every((r) => r.reading === same[0].reading)) unique.push(same[0]);
    else conflicts.push(...same);
  }
  return { unique, conflicts };
}

/**
 * Split each meter's readings into ones we trust and ones that went backwards.
 * A backwards reading is usually a typo or a swapped meter, so a person has to
 * look at it.
 */
export function checkSequence(readings) {
  const good = [];
  const flagged = [];

  for (const list of byMeter(readings).values()) {
    let last = null;
    for (const r of list) {
      if (last && r.reading < last.reading) {
        flagged.push({ ...r, previous: last.reading });
      } else {
        good.push(r);
        last = r;
      }
    }
  }

  return { good, flagged };
}

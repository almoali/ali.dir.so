// One-off: builds assets/data/cities.json for the prayer-times page: cities of 100,000+ people, every capital,
// and towns of 40,000+ in the Arabic-speaking countries (20,000+ in Palestine).
// Usage: node scripts/data/import-cities.mjs <node_modules with all-the-cities and tz-lookup>
// Data: GeoNames (CC BY 4.0) via all-the-cities; time zones from tz-lookup (CC0).
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
const require = createRequire(resolve(process.argv[2], 'x.js'));
const tz = require('tz-lookup');
const ARAB = new Set('EG SA AE KW QA BH OM YE IQ SY LB JO PS LY TN DZ MA SD MR SO DJ KM'.split(' '));
const zones = [];
const rows = require('all-the-cities').filter((c) => (c.population >= (c.country === 'PS' ? 20000 : ARAB.has(c.country) ? 40000 : 100000) || c.featureCode === 'PPLC') && /^PPL/.test(c.featureCode) && c.featureCode !== 'PPLX')
  .sort((a, b) => b.population - a.population)
  .map((c) => {
    const [lng, lat] = c.loc.coordinates;
    const zone = tz(lat, lng);
    if (!zones.includes(zone)) zones.push(zone);
    return [c.name, c.country, Number(lat.toFixed(3)), Number(lng.toFixed(3)), zones.indexOf(zone)];
  });
writeFileSync('assets/data/cities.json', JSON.stringify({ zones, rows }));
console.log(rows.length, 'cities', rows.slice(0, 2), rows.find((r) => r[0] === 'London'));

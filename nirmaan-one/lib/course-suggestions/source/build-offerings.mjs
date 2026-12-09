// Regenerates ../offerings.json from ./nirmaan_courses.csv.
// Usage (from nirmaan-one/): node lib/course-suggestions/source/build-offerings.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { COURSES } from '../ruleset.js';

const here = (file) => fileURLToPath(new URL(file, import.meta.url));

function parseCsv(text) {
  const rows = [];
  let row = [], field = '', inQuotes = false;
  const src = text.replace(/^﻿/, '');
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (inQuotes) {
      if (ch === '"' && src[i + 1] === '"') { field += '"'; i++; }
      else if (ch === '"') inQuotes = false;
      else field += ch;
    } else if (ch === '"') inQuotes = true;
    else if (ch === ',') { row.push(field); field = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && src[i + 1] === '\n') i++;
      row.push(field); field = '';
      if (row.length > 1 || row[0] !== '') rows.push(row);
      row = [];
    } else field += ch;
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row); }
  return rows;
}

const [header, ...body] = parseCsv(readFileSync(here('./nirmaan_courses.csv'), 'utf8'));
const idx = Object.fromEntries(header.map((h, i) => [h, i]));
const clean = (s) => String(s || '').replace(/\\+r\\+n|\\+n/g, ' ').replace(/\s+/g, ' ').trim();

const offerings = [];
const unmapped = [];
for (const r of body) {
  const name = r[idx.course_name];
  const course = COURSES.find((c) => c.match.test(name));
  if (!course) { unmapped.push(name); continue; }
  const eligibility = clean(r[idx.eligibility]);
  const lower = eligibility.toLowerCase();
  offerings.push({
    courseId: course.id,
    courseCode: r[idx.course_code],
    courseName: clean(name),
    city: clean(r[idx.city]),
    location: clean(r[idx.location]),
    centerCode: r[idx.center_code],
    eligibilityText: eligibility.slice(0, 200),
    femaleOnly: /female/.test(lower) && !/male and female|male & female/.test(lower),
  });
}
writeFileSync(here('../offerings.json'), JSON.stringify(offerings, null, 1) + '\n');
const per = {};
offerings.forEach((o) => { per[o.courseId] = (per[o.courseId] || 0) + 1; });
console.log('offerings mapped:', offerings.length, 'unmapped:', unmapped.length, unmapped);
console.log(per);

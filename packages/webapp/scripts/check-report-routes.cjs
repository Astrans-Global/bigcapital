#!/usr/bin/env node
/* Read-only. Asserts the report links in homepageOptions.tsx and sidebarMenu.tsx
 * equal the table in reportRoutes.ts (per topic and in total).
 * Run from the fork root: node packages/webapp/scripts/check-report-routes.cjs
 * Exit 0 = in sync, 1 = drift. */
'use strict';
const fs = require('fs');
const path = require('path');

const SRC = path.join(__dirname, '..', 'src');
const read = (rel) => fs.readFileSync(path.join(SRC, rel), 'utf8').replace(/\r\n/g, '\n');
const REPORT = '\\/(?:financial-reports|reports)\\/[a-z0-9-]+';
const problems = [];

function parseTable(text) {
  const m = /export const REPORT_TOPIC_HREFS[^=]*=\s*\{([\s\S]*?)\n\};/.exec(text);
  if (!m) throw new Error('REPORT_TOPIC_HREFS not found in reportRoutes.ts');
  const table = {};
  const re = /(\w+):\s*\[([^\]]*)\]/g;
  let t;
  while ((t = re.exec(m[1]))) {
    table[t[1]] = [...t[2].matchAll(/'([^']+)'/g)].map((x) => x[1]);
  }
  return table;
}

function parseHomepage(text) {
  const start = text.indexOf('export const reportTopics');
  if (start < 0) throw new Error('reportTopics not found in homepageOptions.tsx');
  const parts = text.slice(start).split(/^ {4}id: '([a-z]+)',$/m);
  const table = {};
  for (let i = 1; i < parts.length; i += 2) {
    table[parts[i]] = [...parts[i + 1].matchAll(/link: '([^']+)'/g)].map((x) => x[1]);
  }
  return table;
}

function diff(label, a, b) {
  const A = new Set(a);
  const B = new Set(b);
  a.filter((x) => !B.has(x)).forEach((x) => problems.push(`${label}: only in first: ${x}`));
  b.filter((x) => !A.has(x)).forEach((x) => problems.push(`${label}: only in second: ${x}`));
  if (A.size !== a.length) problems.push(`${label}: duplicate hrefs in first list`);
  if (B.size !== b.length) problems.push(`${label}: duplicate hrefs in second list`);
}

const table = parseTable(read('constants/reportRoutes.ts'));
const home = parseHomepage(read('constants/homepageOptions.tsx'));
const sidebar = [
  ...read('constants/sidebarMenu.tsx').matchAll(new RegExp(`href: '(${REPORT})'`, 'g')),
].map((x) => x[1]);

const ids = new Set([...Object.keys(table), ...Object.keys(home)]);
ids.forEach((id) => {
  diff(`topic "${id}" (reportRoutes vs homepageOptions)`, table[id] || [], home[id] || []);
});
const allTable = Object.values(table).flat();
diff('all hrefs (reportRoutes vs sidebarMenu)', allTable, sidebar);

if (problems.length) {
  console.error('OUT OF SYNC:\n- ' + problems.join('\n- '));
  process.exit(1);
}
console.log(`OK: ${allTable.length} report hrefs in sync across ${Object.keys(table).length} topics.`);

import { readFileSync } from 'node:fs';

const reportPath = process.argv[2];
if (!reportPath) {
  console.error('Usage: node scripts/report-npm-audit.mjs <audit-json-path>');
  process.exit(2);
}

let audit;
try {
  audit = JSON.parse(readFileSync(reportPath, 'utf8'));
} catch (error) {
  console.error(`Unable to read npm audit JSON: ${error.message}`);
  process.exit(2);
}

const vulnerabilities = Object.entries(audit.vulnerabilities ?? {});
const totals = audit.metadata?.vulnerabilities ?? {};
console.log('::group::Dependency security audit');
console.log(
  `npm audit: ${totals.total ?? vulnerabilities.length} vulnerabilities ` +
  `(critical ${totals.critical ?? 0}, high ${totals.high ?? 0}, ` +
  `moderate ${totals.moderate ?? 0}, low ${totals.low ?? 0})`
);

if (vulnerabilities.length === 0) {
  console.log('No dependency vulnerabilities reported.');
}

for (const [name, item] of vulnerabilities) {
  const via = (item.via ?? []).map((entry) => {
    if (typeof entry === 'string') return entry;
    return [entry.title, entry.range, entry.url].filter(Boolean).join(' — ');
  }).join('; ');
  const fix = item.fixAvailable === true
    ? 'a compatible fix is available'
    : item.fixAvailable
      ? `fix available: ${JSON.stringify(item.fixAvailable)}`
      : 'no automatic fix reported';
  const message = `${name}: ${item.severity}; direct=${item.isDirect}; range=${item.range}; ${fix}; ${via}`;
  const escaped = message.replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A');
  console.log(`::warning title=npm audit [${item.severity}]::${escaped}`);
  console.log(message);
}
console.log('::endgroup::');

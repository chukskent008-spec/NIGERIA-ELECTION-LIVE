const fs = require('fs');
const statesSource = fs.readFileSync('src/data/states.js', 'utf8');
const electionSource = fs.readFileSync('src/data/election.js', 'utf8');

const stateCount = (statesSource.match(/\{name:/g) || []).length;
const expectedZones = ['North Central', 'North East', 'North West', 'South East', 'South South', 'South West'];
const missingZones = expectedZones.filter(zone => !statesSource.includes(zone));
const checks = [
  [stateCount === 37, 'State directory contains exactly 37 locations (36 states + FCT)'],
  [missingZones.length === 0, 'All six geopolitical zones are represented'],
  [electionSource.includes('2027-01-16'), 'Presidential and National Assembly date is present'],
  [electionSource.includes('2027-02-06'), 'Governorship and State Assembly date is present'],
  [electionSource.includes('https://www.inecnigeria.org/elections/calendar'), 'Official INEC calendar source is present']
];

let failed = false;
for (const [passed, label] of checks) {
  process.stdout.write((passed ? 'PASS ' : 'FAIL ') + label + '\n');
  if (!passed) failed = true;
}
if (failed) process.exit(1);

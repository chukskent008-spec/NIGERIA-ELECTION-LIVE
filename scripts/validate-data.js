const fs = require('fs');
const statesSource = fs.readFileSync('src/data/states.js', 'utf8');
const electionSource = fs.readFileSync('src/data/election.js', 'utf8');
const schema = fs.readFileSync('supabase/migrations/0001_initial_schema.sql', 'utf8');
const backendGuide = fs.readFileSync('docs/BACKEND_SETUP.md', 'utf8');
const appSource = fs.readFileSync('App.js', 'utf8');
const citizenSchema = fs.readFileSync('supabase/migrations/0002_citizen_report_intake.sql', 'utf8');
const supabaseClient = fs.readFileSync('src/lib/supabase.js', 'utf8');
const packageJson = JSON.parse(fs.readFileSync('package.json', 'utf8'));
const adminSchema = fs.readFileSync('supabase/migrations/0003_admin_moderation.sql', 'utf8');
const publicationSchema = fs.readFileSync('supabase/migrations/0008_citizen_report_publication.sql', 'utf8');

const stateCount = (statesSource.match(/\{name:/g) || []).length;
const expectedZones = ['North Central', 'North East', 'North West', 'South East', 'South South', 'South West'];
const missingZones = expectedZones.filter(zone => !statesSource.includes(zone));
const checks = [
  [stateCount === 37, 'State directory contains exactly 37 locations (36 states + FCT)'],
  [appSource.includes('function NationalMap') && appSource.includes('Schematic state explorer'), 'Interactive national state explorer is present'],
  [['North West','North East','North Central','South West','South East','South South'].every(zone => appSource.includes(zone)), 'State explorer includes all six geopolitical zones'],
  [missingZones.length === 0, 'All six geopolitical zones are represented'],
  [electionSource.includes('2027-01-16'), 'Presidential and National Assembly date is present'],
  [electionSource.includes('2027-02-06'), 'Governorship and State Assembly date is present'],
  [electionSource.includes('https://www.inecnigeria.org/elections/calendar'), 'Official INEC calendar source is present'],
  [schema.includes("default 'pending_review'"), 'New updates require moderation by default'],
  [schema.includes('enable row level security'), 'Row Level Security is enabled on backend tables'],
  [schema.includes("status = 'published'"), 'Public update reads are restricted to published records'],
  [/no anon\/authenticated insert, update or delete policies/i.test(schema), 'Public clients are not granted direct write access'],
  [backendGuide.includes('service-role key'), 'Backend guide documents server-only privileged credentials'],
  [citizenSchema.includes('references auth.users(id)') && citizenSchema.includes('reporter_id = auth.uid()'), 'Citizen submissions are tied to authenticated users'],
  [citizenSchema.includes("default 'pending_review'") && citizenSchema.includes("status = 'pending_review'"), 'Citizen submissions enter moderation by default'],
  [citizenSchema.includes('enable row level security') && citizenSchema.includes('for select to authenticated'), 'Citizen submissions have private row-level access controls'],
  [/no public\/anonymous insert/i.test(citizenSchema), 'Anonymous citizen report submissions are disabled'],
  [citizenSchema.includes('length(trim(description)) between 30 and 2000'), 'Citizen report descriptions have length limits'],
  [packageJson.dependencies['expo-secure-store'] && supabaseClient.includes('SecureStore.getItemAsync') && supabaseClient.includes('persistSession: true'), 'Authentication sessions use secure device storage'],
  [appSource.includes('function ReportCenter') && appSource.includes('submit private report'.toUpperCase()), 'Citizen report interface and submission action are present'],
  [appSource.includes('signInWithPassword') && appSource.includes('auth.signUp'), 'Reporter sign-in and account creation are implemented'],
  [appSource.includes('citizen_report_submissions') && appSource.includes("status:'pending_review'"), 'App submits reports to the private review queue'],
  [appSource.includes('MY SUBMISSIONS') && appSource.includes(".eq('reporter_id',user.id)"), 'Users can view only their own report history'],
  [adminSchema.includes('create table public.election_admins') && adminSchema.includes('public.is_election_admin()'), 'Administrator access is explicitly role-gated'],
  [/no client-side insert\/update\/delete policies/i.test(adminSchema), 'Users cannot grant themselves administrator access'],
  [adminSchema.includes('Admins can review all citizen reports') && adminSchema.includes('Admins can update citizen report review fields'), 'Only authorised administrators can review submissions'],
  [adminSchema.includes('citizen_report_review_audit') && adminSchema.includes('citizen_report_review_audit_trigger'), 'Moderation decisions are audit-logged'],
  [adminSchema.includes('Report content and reporter details are immutable'), 'Moderators cannot alter original submitted report content'],
  [appSource.includes('function AdminControlRoom') && appSource.includes('Restricted control room'), 'Protected administrator control room is present'],
  [publicationSchema.includes('Admins can publish verified citizen reports') && publicationSchema.includes('Public can read curated citizen report publications'), 'Only admins can publish verified, redacted reports to the public feed'],
  [appSource.includes('PUBLISH REPORT TO EVERYONE') && appSource.includes('citizen_report_publications'), 'Android admin can publish and unpublish curated citizen reports'],
  [publicationSchema.includes('published_by uuid not null') && !publicationSchema.includes('reporter_id'), 'Public publication records do not expose reporter identity']
];

let failed = false;
for (const [passed, label] of checks) {
  process.stdout.write((passed ? 'PASS ' : 'FAIL ') + label + '\n');
  if (!passed) failed = true;
}
if (failed) process.exit(1);

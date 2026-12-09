This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Program areas and fictional examples

Run these scripts against each existing database before starting this version of
the app. They add program areas and beneficiary types while retaining existing
records, then add fictional example people and organizations. The seed can be
rerun; records with the same example email are left untouched.

```powershell
Get-Content -Raw .\scripts\program-areas.sql | docker exec -i nirmaan-postgres psql -v ON_ERROR_STOP=1 -U nirmaan -d nirmaan_db
Get-Content -Raw .\scripts\beneficiary-location-id.sql | docker exec -i nirmaan-postgres psql -v ON_ERROR_STOP=1 -U nirmaan -d nirmaan_db
Get-Content -Raw .\scripts\seed-program-examples.sql | docker exec -i nirmaan-postgres psql -v ON_ERROR_STOP=1 -U nirmaan -d nirmaan_db
```

Holistic Education includes School Adoption and Skill Development. Health &
Well-being includes hospital infrastructure support and Community Health.
Organizations are tracked as beneficiaries in their own right; the example data
does not imply a count of individuals served by each organization. Eligibility
recommendations currently apply only to people and the skilling example rule.

Apply the program-city migration and optional fictional city seed after creating
the program and enrollment tables:

```powershell
Get-Content -Raw .\scripts\program-cities.sql | docker exec -i nirmaan-postgres psql -v ON_ERROR_STOP=1 -U nirmaan -d nirmaan_db
Get-Content -Raw .\scripts\seed-program-cities.sql | docker exec -i nirmaan-postgres psql -v ON_ERROR_STOP=1 -U nirmaan -d nirmaan_db
```

The migration refuses to create its unique index if duplicate active enrollments
already exist; resolve those duplicates before applying it. Program-city examples
are fictional and must not be treated as confirmed Nirmaan locations. Staff can
add offered cities and enroll beneficiaries on the Programs page. City matching
ignores case and surrounding spaces, and requires a recorded beneficiary city.
An active enrollment cannot be duplicated; a later enrollment after completion is
allowed. Existing enrollments are not altered when cities are configured. The
skilling recommendation also requires the target program to be offered in the
beneficiary's city. City input is not verified against an official registry.

For beneficiary IDs and registration, apply these migrations in order after
creating the beneficiary table:

```powershell
Get-Content -Raw .\scripts\beneficiary-public-id.sql | docker exec -i nirmaan-postgres psql -v ON_ERROR_STOP=1 -U nirmaan -d nirmaan_db
Get-Content -Raw .\scripts\beneficiary-creation-ids.sql | docker exec -i nirmaan-postgres psql -v ON_ERROR_STOP=1 -U nirmaan -d nirmaan_db
```

PostgreSQL generates a unique ID such as `N-2026042` using the creation year in
India and a random three-digit suffix (including leading zeroes). If all 1,000
suffixes for a year are taken, the suffix expands to four or more digits.
New creation timestamps come from the database system clock. Existing records did
not have creation dates: the migration assigns fictional dates in 2022–2024 and
marks them with `created_at_is_demo`; their ID years are fictional too. Existing
public IDs change, but numeric links and relationships remain unchanged. Previously
exported IDs will no longer match. Signed-in staff can add people or organizations from
the beneficiary list. Check for duplicates first; registration does not merge or
automatically detect them. New profiles are not automatically enrolled in a program.

The location and government-ID migration can also be applied independently to an
existing database:

```powershell
Get-Content -Raw .\scripts\beneficiary-location-id.sql | docker exec -i nirmaan-postgres psql -v ON_ERROR_STOP=1 -U nirmaan -d nirmaan_db
```

The migration fills known sample records with fictional Indian cities and clearly
labelled fictional 10-digit IDs; it does not invent data for other existing records.
Historical records with missing values remain visible as "Not recorded"; new and
updated records must satisfy the location and ID constraint. Registration requires
a city and 10-digit government ID for both people and organizations; country is
India. The city is entered by staff and is not checked against an official registry.
Search can filter by city; the CSV download exports the current filters. Government
IDs and phone numbers are masked in the UI and CSV, not encrypted in the database.
Use fictional data only; this demo lacks the safeguards required for real IDs.

## Impact dashboard and placements

Apply the placement schema and, optionally, fictional placement examples:

```powershell
Get-Content -Raw .\scripts\placement-outcomes.sql | docker exec -i nirmaan-postgres psql -v ON_ERROR_STOP=1 -U nirmaan -d nirmaan_db
Get-Content -Raw .\scripts\seed-placement-examples.sql | docker exec -i nirmaan-postgres psql -v ON_ERROR_STOP=1 -U nirmaan -d nirmaan_db
```

Staff can record one placement outcome per person and enrollment on the beneficiary
profile. The dashboard counts distinct people with recorded placements, not current
employment, and counts active School Adoption and Skill Development enrollments as
learning. Without a program filter, beneficiary totals include all registered
people and organizations; with one, they include those enrolled in that program.
City filters use the beneficiary's current city, not a historical location.
Program funding is recorded spending from the shared pool, not donor attribution.
The count of donors who have donated is organization-wide and does not change with
filters. The donor chart shows each donor's share of recorded donations, not a
donor's share of program spending. Column charts compare outcomes and program
totals; the city chart shows the distribution of beneficiary records. Placement
examples are explicitly marked fictional. Do not use real data.

## Funding dashboard

Apply the funding schema once per database:

```powershell
Get-Content -Raw .\scripts\donor-funding.sql | docker exec -i nirmaan-postgres psql -v ON_ERROR_STOP=1 -U nirmaan -d nirmaan_db
```

For a fictional demo with donors and spending in all four programs, first apply
the program and beneficiary example seeds, then run:

```powershell
Get-Content -Raw .\scripts\seed-demo-funding.sql | docker exec -i nirmaan-postgres psql -v ON_ERROR_STOP=1 -U nirmaan -d nirmaan_db
```

The script adds a sample Skill Development enrollment for Meera and labels its
donors and spending descriptions `[DEMO]`. Donation amounts enter the common
pool; the script does not attribute spending to individual donors. Do not mix
fictional records with real financial data.

Donations are unrestricted and pooled in INR. The Funding dashboard records donors,
their association dates, donations, and spending against a beneficiary's program
enrollment. Donors are not attributed specific expenses or beneficiaries. Recorded
spending cannot exceed the current pool when entered through the application; direct
database writes bypass this check. Counts represent distinct beneficiary records, not
people served by an organization. This is a demo, not an accounting system; it lacks
financial audit trails, reconciliation, reversals, and production authorization.
Staff pages show an in-app warning when remaining funds are at or below 20% of
donations, and a red alert with the deficit if spending exceeds donations. With no
donations or spending there is no alert. These are page-load alerts, not emails or
push notifications. The app still rejects expenses that would overspend the pool.

## Referral demo

The beneficiary profile allows staff to create a pending Skill Development referral
for an eligible person and update its status to pending, contacted, accepted, or
dismissed. The example eligibility rule is not Nirmaan policy and must be reviewed.
Pending, contacted, and accepted referrals count as active; only one active referral
per beneficiary and program is allowed. A dismissed referral can be followed by a new one.
The staff-only Opportunities page lists people who currently match the example rule,
with their active referral status or, if none is active, their latest referral.
Previously referred people who no longer match the rule are not shown on this page.

After creating the existing PostgreSQL tables, apply the referral index once to each
database. In PowerShell, from the project root:

```powershell
Get-Content -Raw .\scripts\referral-index.sql | docker exec -i nirmaan-postgres psql -v ON_ERROR_STOP=1 -U nirmaan -d nirmaan_db
```

The command fails if the database already contains duplicate active referrals; resolve
them before applying the index.

## Course suggestions (Opportunities)

Apply this migration after `program-areas.sql` and `program-cities.sql`. It adds the 22
Nirmaan Skills courses as programs (area "Nirmaan Skills courses") with the cities that
have a published centre, and optional beneficiary fields for gender, education level and
STEM background. It does not change existing rows and can be rerun:

```powershell
Get-Content -Raw .\scripts\course-suggestions.sql | docker exec -i nirmaan-postgres psql -v ON_ERROR_STOP=1 -U nirmaan -d nirmaan_db
```

The Opportunities page lists people with a completed enrollment and the courses they may
qualify for next; the wand button at the bottom right searches anyone by name or ID.
Staff mark an enrollment completed on the beneficiary profile. Suggestions come from the
rule-based engine in `lib/course-suggestions/` (rules in `ruleset.js`, centres in
`offerings.json`, a snapshot of nirmaanskills.org from December 2026; regenerate it with
`node lib/course-suggestions/source/build-offerings.mjs`). Missing details make a course
"conditional", never excluded. Rules for GDA, MLT and Food & Beverage are assumed and need
confirmation by the program team. No published course accepts people over 45; they get a
counselling note. Suggestions are not referrals: staff review each one.

## Staff accounts

Sign in as an admin and choose **Create staff account** on the beneficiary list. New
accounts receive Better Auth's `user` role, which this demo treats as program staff.
Only admins can create accounts; Better Auth also checks this on its admin endpoint.
Staff and admins can sign out from the beneficiary list. Share credentials securely.
This demo does not yet have invitation, password reset, program-scoped access, or
production security controls; use fictional data only.

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

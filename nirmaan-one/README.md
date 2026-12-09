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

For beneficiary IDs and registration, apply this migration after creating the
beneficiary table:

```powershell
Get-Content -Raw .\scripts\beneficiary-public-id.sql | docker exec -i nirmaan-postgres psql -v ON_ERROR_STOP=1 -U nirmaan -d nirmaan_db
```

PostgreSQL generates each unique `N-` ID from its existing numeric ID, preserving
existing links and records. Signed-in staff can add people or organizations from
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

## Funding dashboard

Apply the funding schema once per database:

```powershell
Get-Content -Raw .\scripts\donor-funding.sql | docker exec -i nirmaan-postgres psql -v ON_ERROR_STOP=1 -U nirmaan -d nirmaan_db
```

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

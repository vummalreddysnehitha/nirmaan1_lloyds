import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { pool } from "../../../lib/db";
import { getSkillingRecommendations } from "../../../lib/eligibility";
import { isValidId } from "../../../lib/ids";
import { createReferral, updateReferralStatus } from "./actions";
import { requireStaff } from "../../../lib/require-staff";
import AppHeader from "../../components/app-header";
import BeneficiaryDetails from "../../components/beneficiary-details";
import { getBeneficiary } from "../../../lib/beneficiaries";

type TimelineEvent = {
  event_date: string;
  program_name: string;
  area_name: string | null;
  description: string;
};

type Referral = {
  id: string;
  program_id: string;
  program_name: string;
  status: string;
  reason: string;
};

const messages: Record<string, string> = {
  created: "Referral created with pending status.",
  updated: "Referral status updated.",
  duplicate: "An active referral already exists for this program.",
  "not-eligible": "This beneficiary no longer matches the example eligibility rule.",
};

type ProfileProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ referral?: string; created?: string }>;
};

export default function BeneficiaryProfile(props: ProfileProps) {
  return (
    <Suspense fallback={<main className="p-8">Loading beneficiary profile...</main>}>
      <ProfileContent {...props} />
    </Suspense>
  );
}

async function ProfileContent({
  params,
  searchParams,
}: ProfileProps) {
  // Require the user to be a staff member.
  const session = await requireStaff();
  const isAdmin = (session.user.role ?? "").split(",").map((role) => role.trim()).includes("admin");

  await connection();

  const { id } = await params;

  if (!isValidId(id)) {
    notFound();
  }

  const beneficiary = await getBeneficiary(id);

  if (!beneficiary) {
    notFound();
  }

  const recommendations = await getSkillingRecommendations(pool, id);
  const referralResult = await pool.query<Referral>(
    `SELECT r.id, p.id AS program_id, p.name AS program_name, r.status, r.reason
     FROM referral r JOIN program p ON p.id = r.target_program_id
     WHERE r.beneficiary_id = $1 ORDER BY r.id DESC`,
    [id]
  );
  const referrals = referralResult.rows;
  const search = await searchParams;
  const messageKey = search.referral;
  const message = messageKey && Object.hasOwn(messages, messageKey) ? messages[messageKey] : null;

  const timelineResult = await pool.query<TimelineEvent>(
    `
      SELECT
        TO_CHAR(event_date, 'YYYY-MM-DD') AS event_date,
        program_name,
        area_name,
        description
      FROM (
        SELECT
          e.start_date AS event_date,
          p.name AS program_name,
          a.name AS area_name,
          'Enrolled in program' AS description
        FROM enrollment e
        JOIN program p ON p.id = e.program_id
        LEFT JOIN program_area a ON a.id = p.area_id
        WHERE e.beneficiary_id = $1

        UNION ALL

        SELECT
          e.exit_date AS event_date,
          p.name AS program_name,
          a.name AS area_name,
          'Exited program; current status: ' || e.status AS description
        FROM enrollment e
        JOIN program p ON p.id = e.program_id
        LEFT JOIN program_area a ON a.id = p.area_id
        WHERE e.beneficiary_id = $1
          AND e.exit_date IS NOT NULL

        UNION ALL

        SELECT
          m.milestone_date AS event_date,
          p.name AS program_name,
          a.name AS area_name,
          m.description AS description
        FROM milestone m
        JOIN enrollment e ON e.id = m.enrollment_id
        JOIN program p ON p.id = e.program_id
        LEFT JOIN program_area a ON a.id = p.area_id
        WHERE e.beneficiary_id = $1
      ) AS events
      ORDER BY event_date DESC, program_name, description
    `,
    [id]
  );

  return (
    <>
    <AppHeader name={session.user.name} isAdmin={isAdmin} current="beneficiaries" />
    <main className="page-shell">
      <Link href="/beneficiaries" className="text-link text-sm">
        &larr; Back to beneficiaries
      </Link>

      <div className="mt-8"><span className="pill">{beneficiary.beneficiary_kind === "person" ? "Person" : beneficiary.organization_type ?? "Organization"}</span></div>
      <h1 className="page-title">{beneficiary.name}</h1>
      <section className="panel panel-body mt-5">
        <h2 className="text-xl font-semibold">Beneficiary details</h2>
        <BeneficiaryDetails beneficiary={beneficiary} />
      </section>
      {search.created === "1" && <p role="status" className="mt-4 rounded border p-3">Beneficiary created successfully.</p>}
      {message && <p role="status" className="mt-4 rounded border p-3">{message}</p>}

      <section className="mt-8">
        <h2 className="text-2xl font-semibold">Potential next step</h2>
        {recommendations.length > 0 ? (
          <div className="mt-4 rounded border border-green-300 bg-green-50 p-4 text-green-950">
            <p className="font-semibold">Skill Development</p>
            <p className="mt-1">
              This person is at least 18, completed School Adoption, and has
              no recorded enrollment in Skill Development.
            </p>
            <p className="mt-2 text-sm">
              Example rule only. A staff member must review eligibility before
              any referral or enrollment.
            </p>
            {referrals.some((referral) =>
              referral.program_id === recommendations[0].program_id &&
              ["pending", "contacted", "accepted"].includes(referral.status.trim().toLowerCase())
            ) ? (
              <p className="mt-3 font-medium">An active referral already exists.</p>
            ) : (
              <form action={createReferral.bind(null, id)} className="mt-3">
                <button className="button button-primary">
                  Create referral
                </button>
              </form>
            )}
          </div>
        ) : (
          <p className="mt-4 text-gray-600">
            No recommendation from the example skilling rule at this time.
          </p>
        )}
      </section>

      <section className="mt-8">
        <h2 className="text-2xl font-semibold">Referrals</h2>
        {referrals.length === 0 ? (
          <p className="mt-4 text-gray-600">No referrals recorded yet.</p>
        ) : (
          <ul className="mt-4 space-y-4">
            {referrals.map((referral) => (
              <li key={referral.id} className="panel panel-body">
                <p className="font-semibold">{referral.program_name}</p>
                <p className="mt-1 text-sm">{referral.reason}</p>
                <p className="mt-2">Status: {referral.status}</p>
                <form action={updateReferralStatus.bind(null, id, referral.id)} className="mt-3 flex flex-wrap items-end gap-3">
                  <label className="text-sm">
                    Update status
                    <select name="status" defaultValue={referral.status} className="ml-2 rounded border p-2">
                      {["pending", "contacted", "accepted", "dismissed"].map((status) => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>
                  </label>
                  <button className="button button-primary">
                    Save status
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>

      <h2 className="mt-8 text-2xl font-semibold">Program timeline</h2>

      {timelineResult.rows.length === 0 ? (
        <p className="mt-4 text-gray-600">
          No enrollments or milestones recorded yet.
        </p>
      ) : (
        <ol className="mt-4 space-y-4">
          {timelineResult.rows.map((event, index) => (
            <li
              key={`${event.event_date}-${event.program_name}-${index}`}
              className="panel panel-body"
            >
              <p className="text-sm text-gray-600">{event.event_date}</p>
              <p className="mt-1 font-semibold">{event.program_name}</p>
              {event.area_name && <p className="text-sm text-gray-600">{event.area_name}</p>}
              <p>{event.description}</p>
            </li>
          ))}
        </ol>
      )}
    </main>
    </>
  );
}
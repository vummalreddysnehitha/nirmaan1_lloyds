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
import { recordPlacement } from "./placement-actions";
import { completeEnrollment } from "./enrollment-actions";

type TimelineEvent = {
  event_date: string;
  program_name: string;
  area_name: string | null;
  description: string;
  event_kind: "enrolled" | "exited" | "milestone";
  status: string | null;
};

function formatDate(value: string) {
  const [year, month, day] = value.split("-");
  return year && month && day ? `${day}/${month}/${year}` : value;
}

function titleCase(value: string) {
  return value.trim().replace(/[_-]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function timelineBadge(event: TimelineEvent): { label: string; tone: string } {
  if (event.event_kind === "enrolled") return { label: "Enrolled", tone: "badge-blue" };
  if (event.event_kind === "milestone") return { label: "Milestone", tone: "badge-violet" };
  const status = (event.status ?? "").trim().toLowerCase();
  if (status === "completed") return { label: "Completed", tone: "badge-green" };
  if (["dropped", "dropped out", "withdrawn", "failed"].includes(status)) return { label: titleCase(status), tone: "badge-red" };
  return { label: status ? titleCase(status) : "Exited", tone: "badge-gray" };
}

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
  searchParams: Promise<{ referral?: string; created?: string; placement?: string; enrollment?: string }>;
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
  const placements = await pool.query<{ id: string; enrollment_id: string; employer: string; job_title: string; placement_date: string; program: string; is_demo: boolean }>(
    `SELECT po.id, po.enrollment_id, po.employer, po.job_title, to_char(po.placement_date, 'YYYY-MM-DD') AS placement_date, p.name AS program, po.is_demo
     FROM placement_outcome po JOIN enrollment e ON e.id = po.enrollment_id JOIN program p ON p.id = e.program_id
     WHERE e.beneficiary_id = $1 ORDER BY po.placement_date DESC, po.id DESC`, [id]
  );
  const enrollments = await pool.query<{ id: string; program: string; start_date: string }>(
    `SELECT e.id, p.name AS program, to_char(e.start_date, 'YYYY-MM-DD') AS start_date
     FROM enrollment e JOIN program p ON p.id = e.program_id WHERE e.beneficiary_id = $1
     AND NOT EXISTS (SELECT 1 FROM placement_outcome po WHERE po.enrollment_id = e.id)
     ORDER BY e.id DESC`, [id]
  );
  const activeEnrollments = await pool.query<{ id: string; program: string; start_date: string }>(
    `SELECT e.id, p.name AS program, to_char(e.start_date, 'YYYY-MM-DD') AS start_date
     FROM enrollment e JOIN program p ON p.id = e.program_id
     WHERE e.beneficiary_id = $1 AND lower(trim(e.status)) = 'active'
     ORDER BY e.start_date DESC, e.id DESC`, [id]
  );
  const today = new Date().toISOString().slice(0, 10);
  const search = await searchParams;
  const messageKey = search.referral;
  const message = messageKey && Object.hasOwn(messages, messageKey) ? messages[messageKey] : null;

  const timelineResult = await pool.query<TimelineEvent>(
    `
      SELECT
        TO_CHAR(event_date, 'YYYY-MM-DD') AS event_date,
        program_name,
        area_name,
        description,
        event_kind,
        status
      FROM (
        SELECT
          e.start_date AS event_date,
          p.name AS program_name,
          a.name AS area_name,
          'Enrolled in program' AS description,
          'enrolled' AS event_kind,
          e.status AS status
        FROM enrollment e
        JOIN program p ON p.id = e.program_id
        LEFT JOIN program_area a ON a.id = p.area_id
        WHERE e.beneficiary_id = $1

        UNION ALL

        SELECT
          e.exit_date AS event_date,
          p.name AS program_name,
          a.name AS area_name,
          'Exited program; current status: ' || e.status AS description,
          'exited' AS event_kind,
          e.status AS status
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
          m.description AS description,
          'milestone' AS event_kind,
          NULL AS status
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
      {search.placement === "created" && <p role="status" className="mt-4 rounded border p-3">Placement recorded.</p>}
      {search.enrollment === "completed" && <p role="status" className="mt-4 rounded border p-3">Enrollment marked as completed.</p>}
      {search.enrollment === "invalid" && <p role="alert" className="mt-4 rounded border border-red-300 p-3">Enter a valid completion date that is not in the future.</p>}
      {search.enrollment === "not-completed" && <p role="alert" className="mt-4 rounded border border-red-300 p-3">The enrollment could not be completed: it may already be closed, or the date is before its start date.</p>}
      {search.placement === "invalid" && <p role="alert" className="mt-4 rounded border border-red-300 p-3">Enter a valid placement date, employer, job title and enrollment.</p>}
      {search.placement === "not-created" && <p role="alert" className="mt-4 rounded border border-red-300 p-3">Placement could not be recorded: check the enrollment and date, or whether a placement already exists.</p>}

      {beneficiary.beneficiary_kind === "person" && (
        <section className="mt-8">
          <h2 className="text-2xl font-semibold">Placement outcomes</h2>
          <p className="muted mt-2 text-sm">Recorded placements are historical outcomes, not confirmation of current employment.</p>
          {placements.rows.length ? <ul className="mt-4 space-y-3">{placements.rows.map((item) => (
            <li key={item.id} className="panel panel-body">
              <p className="font-semibold">{item.job_title} · {item.employer}{item.is_demo && " (fictional demo)"}</p>
              <p className="muted mt-1 text-sm">{item.program} · {item.placement_date}</p>
            </li>
          ))}</ul> : <p className="muted mt-4">No placement recorded.</p>}
          {enrollments.rows.length > 0 && (
            <form action={recordPlacement.bind(null, id)} className="panel panel-body mt-4 max-w-xl space-y-3">
              <h3 className="font-semibold">Record a placement</h3>
              <label className="block text-sm">Program enrollment
                <select name="enrollment_id" required defaultValue="" className="field mt-1">
                  <option value="" disabled>Select enrollment</option>
                  {enrollments.rows.map((e) => <option key={e.id} value={e.id}>{e.program} · started {e.start_date}</option>)}
                </select>
              </label>
              <label className="block text-sm">Placement date<input type="date" name="placement_date" required className="field mt-1" /></label>
              <label className="block text-sm">Employer<input name="employer" required maxLength={200} className="field mt-1" /></label>
              <label className="block text-sm">Job title<input name="job_title" required maxLength={200} className="field mt-1" /></label>
              <button className="button button-primary">Record placement</button>
            </form>
          )}
        </section>
      )}

      <section className="mt-8">
        <h2 className="text-2xl font-semibold">Potential next step</h2>
        {recommendations.length > 0 ? (
          <div className="mt-4 rounded border border-green-300 bg-green-50 p-4 text-green-950">
            <p className="font-semibold">Skill Development</p>
            <p className="mt-1">
              This person is at least 18, completed School Adoption, lives in
              an offered city, and has no recorded enrollment in Skill Development.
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

      <section className="mt-8">
        <h2 className="text-2xl font-semibold">Active enrollments</h2>
        <p className="muted mt-2 text-sm">Marking an enrollment completed adds it to the timeline and makes the person appear on the Opportunities page with suggested next courses.</p>
        {activeEnrollments.rows.length === 0 ? (
          <p className="muted mt-4">No active enrollments.</p>
        ) : (
          <ul className="mt-4 space-y-3">
            {activeEnrollments.rows.map((enrollment) => (
              <li key={enrollment.id} className="panel panel-body flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="font-semibold">{enrollment.program}</p>
                  <p className="muted mt-1 text-sm">Started {enrollment.start_date}</p>
                </div>
                <form action={completeEnrollment.bind(null, id)} className="flex flex-wrap items-end gap-3">
                  <input type="hidden" name="enrollment_id" value={enrollment.id} />
                  <label className="text-sm">Completed on
                    <input type="date" name="completed_on" required min={enrollment.start_date} max={today} defaultValue={today} className="field mt-1" />
                  </label>
                  <button className="button button-outline">Mark completed</button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="timeline-card mt-8" aria-labelledby="timeline-title">
        <h2 id="timeline-title" className="timeline-heading">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="m12 3 9 5-9 5-9-5 9-5z" /><path d="m3 13 9 5 9-5" /><path d="m3 17.5 9 5 9-5" />
          </svg>
          Program timeline
        </h2>

        {timelineResult.rows.length === 0 ? (
          <p className="muted mt-4">No enrollments or milestones recorded yet.</p>
        ) : (
          <ol className="timeline">
            {timelineResult.rows.map((event, index) => {
              const badge = timelineBadge(event);
              const title = event.event_kind === "enrolled"
                ? `Enrolled: ${event.program_name}`
                : event.event_kind === "exited"
                  ? `Exited: ${event.program_name}`
                  : event.description;
              const detail = event.event_kind === "milestone"
                ? [event.program_name, event.area_name].filter(Boolean).join(" • ")
                : event.area_name ?? "Program area not recorded";
              return (
                <li key={`${event.event_date}-${event.program_name}-${index}`} className="timeline-item">
                  <span className="timeline-dot" aria-hidden="true" />
                  <div className="timeline-content">
                    <p className="timeline-title">{title}</p>
                    <p className="timeline-detail">{detail}</p>
                    <p className="timeline-date"><time dateTime={event.event_date}>{formatDate(event.event_date)}</time></p>
                  </div>
                  <span className={`timeline-badge ${badge.tone}`}>{badge.label}</span>
                </li>
              );
            })}
          </ol>
        )}
      </section>
    </main>
    </>
  );
}
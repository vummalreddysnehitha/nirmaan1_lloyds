import { auth } from "@/lib/auth";
import { listBeneficiaries } from "@/lib/beneficiaries";

function csvCell(value: string | null): string {
  let text = value ?? "";
  if (/^[\s\x00-\x1f]*[=+\-@]/.test(text)) text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
}

export async function GET(request: Request) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) return new Response("Sign in required", { status: 401 });
  const roles = (session.user.role ?? "").split(",").map((role) => role.trim());
  if (!roles.some((role) => role === "user" || role === "admin")) {
    return new Response("Access denied", { status: 403 });
  }

  const params = new URL(request.url).searchParams;
  const rows = await listBeneficiaries(params.get("q")?.trim() ?? "", params.get("city")?.trim() ?? "");
  const headers = ["Beneficiary ID", "Name", "Type", "Organization type", "Date of birth", "Government ID (masked)", "ID is fictional demo", "Phone (masked)", "Email", "Address", "City", "Country", "Interests / education background"];
  const data = rows.map((row) => [
    row.public_id, row.name, row.beneficiary_kind, row.organization_type, row.date_of_birth,
    row.government_id_masked, row.government_id_is_demo ? "Yes" : "No",
    row.phone_masked, row.email, row.address, row.city, row.country, row.interests_education,
  ]);
  const csv = "\uFEFF" + [headers, ...data].map((row) => row.map(csvCell).join(",")).join("\r\n") + "\r\n";
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="beneficiaries.csv"',
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

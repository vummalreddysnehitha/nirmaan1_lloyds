import type { BeneficiaryDetails as Details } from "@/lib/beneficiaries";
import { educationLabel } from "@/lib/course-suggestions/options";

const genderLabels: Record<string, string> = { female: "Female", male: "Male", other: "Other" };

type Fields = "all" | "summary" | "more";

export default function BeneficiaryDetails({ beneficiary, fields = "all" }: { beneficiary: Details; fields?: Fields }) {
  const summary: [string, string | null][] = [
    ["Beneficiary ID", beneficiary.public_id],
    ["Type", beneficiary.beneficiary_kind === "person" ? "Person" : "Organization"],
    beneficiary.beneficiary_kind === "organization"
      ? ["Organization type", beneficiary.organization_type]
      : ["Date of birth", beneficiary.date_of_birth],
  ];
  const more: [string, string | null][] = [
    ["Government ID", beneficiary.government_id_masked ? `${beneficiary.government_id_masked}${beneficiary.government_id_is_demo ? " (fictional demo ID)" : ""}` : null],
    ["Phone", beneficiary.phone_masked],
    ["Email", beneficiary.email],
    ["Address", beneficiary.address],
    ["City", beneficiary.city],
    ["Country", beneficiary.country],
    ["Interests / education background", beneficiary.interests_education],
    ...(beneficiary.beneficiary_kind === "person" ? [
      ["Gender", beneficiary.gender ? genderLabels[beneficiary.gender] ?? beneficiary.gender : null],
      ["Education level", educationLabel(beneficiary.education_level)],
      ["STEM background", beneficiary.is_stem === null ? null : beneficiary.is_stem ? "Yes" : "No"],
    ] as [string, string | null][] : []),
  ];
  const items = fields === "summary" ? summary : fields === "more" ? more : [...summary, ...more];
  return (
    <dl className="mt-4 grid gap-2 text-sm">
      {items.map(([label, value]) => (
        <div key={label} className="flex flex-wrap gap-x-2">
          <dt className="font-semibold">{label}:</dt><dd className="break-all">{value || "Not recorded"}</dd>
        </div>
      ))}
    </dl>
  );
}

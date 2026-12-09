import type { BeneficiaryDetails as Details } from "@/lib/beneficiaries";

export default function BeneficiaryDetails({ beneficiary }: { beneficiary: Details }) {
  const items = [
    ["Beneficiary ID", beneficiary.public_id],
    ["Type", beneficiary.beneficiary_kind === "person" ? "Person" : "Organization"],
    ...(beneficiary.beneficiary_kind === "organization" ? [["Organization type", beneficiary.organization_type]] : [["Date of birth", beneficiary.date_of_birth]]),
    ["Government ID", beneficiary.government_id_masked ? `${beneficiary.government_id_masked}${beneficiary.government_id_is_demo ? " (fictional demo ID)" : ""}` : null],
    ["Phone", beneficiary.phone_masked],
    ["Email", beneficiary.email],
    ["Address", beneficiary.address],
    ["City", beneficiary.city],
    ["Country", beneficiary.country],
    ["Interests / education background", beneficiary.interests_education],
  ];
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

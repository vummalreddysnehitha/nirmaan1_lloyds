"use client";

import { useActionState, useState } from "react";
import { createBeneficiary } from "./actions";
import { EDUCATION_OPTIONS } from "@/lib/course-suggestions/options";

export default function BeneficiaryForm() {
  const [state, action, pending] = useActionState(createBeneficiary, { error: "" });
  const [kind, setKind] = useState("person");
  const [name, setName] = useState("");
  const [organizationType, setOrganizationType] = useState("");
  const [dob, setDob] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [governmentId, setGovernmentId] = useState("");
  const [interestsEducation, setInterestsEducation] = useState("");
  const [gender, setGender] = useState("");
  const [educationLevel, setEducationLevel] = useState("");
  const [isStem, setIsStem] = useState("");

  return (
    <form action={action} className="panel panel-body mt-6 max-w-xl space-y-4">
      <label className="block text-sm">Beneficiary type
        <select name="beneficiary_kind" value={kind} onChange={(e) => setKind(e.target.value)} className="field mt-1">
          <option value="person">Person</option>
          <option value="organization">Organization</option>
        </select>
      </label>
      <label className="block text-sm">Name <span aria-hidden="true">*</span>
        <input name="name" value={name} onChange={(e) => setName(e.target.value)} required maxLength={200} className="field mt-1" />
      </label>
      {kind === "organization" ? (
        <label className="block text-sm">Organization type <span aria-hidden="true">*</span>
          <input name="organization_type" value={organizationType} onChange={(e) => setOrganizationType(e.target.value)} required maxLength={100} placeholder="e.g. Government hospital" className="field mt-1" />
        </label>
      ) : (
        <label className="block text-sm">Date of birth (optional)
          <input name="date_of_birth" type="date" value={dob} onChange={(e) => setDob(e.target.value)} className="field mt-1" />
        </label>
      )}
      <label className="block text-sm">Government ID (10 digits) <span aria-hidden="true">*</span>
        <input name="government_id" type="password" inputMode="numeric" autoComplete="off" pattern="[0-9]{10}" minLength={10} maxLength={10} value={governmentId} onChange={(e) => setGovernmentId(e.target.value)} required className="field mt-1" />
      </label>
      <label className="block text-sm">City in India <span aria-hidden="true">*</span>
        <input name="city" value={city} onChange={(e) => setCity(e.target.value)} required maxLength={100} className="field mt-1" />
      </label>
      <p className="text-sm">Country: India</p>
      <label className="block text-sm">Phone (optional)
        <input name="phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={30} className="field mt-1" />
      </label>
      <label className="block text-sm">Email (optional)
        <input name="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} maxLength={255} className="field mt-1" />
      </label>
      <label className="block text-sm">Address (optional)
        <textarea name="address" value={address} onChange={(e) => setAddress(e.target.value)} maxLength={1000} rows={3} className="field mt-1" />
      </label>
      <label className="block text-sm">Interests / education background (optional)
        <textarea name="interests_education" value={interestsEducation} onChange={(e) => setInterestsEducation(e.target.value)} maxLength={1000} rows={3} className="field mt-1" />
      </label>
      {kind === "person" && (
        <fieldset className="space-y-4 border-t pt-4">
          <legend className="pt-2 text-sm font-semibold">Course suggestion details (optional)</legend>
          <p className="muted text-sm">Used to suggest next courses. Leave blank if unknown; suggestions will say what is missing.</p>
          <label className="block text-sm">Gender
            <select name="gender" value={gender} onChange={(e) => setGender(e.target.value)} className="field mt-1">
              <option value="">Not recorded</option>
              <option value="female">Female</option>
              <option value="male">Male</option>
              <option value="other">Other</option>
            </select>
          </label>
          <label className="block text-sm">Education level
            <select name="education_level" value={educationLevel} onChange={(e) => setEducationLevel(e.target.value)} className="field mt-1">
              <option value="">Not recorded</option>
              {EDUCATION_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
          </label>
          <label className="block text-sm">STEM background (science, technology, engineering or maths)
            <select name="is_stem" value={isStem} onChange={(e) => setIsStem(e.target.value)} className="field mt-1">
              <option value="">Not recorded</option>
              <option value="yes">Yes</option>
              <option value="no">No</option>
            </select>
          </label>
        </fieldset>
      )}
      {state.error && <p role="alert" className="text-red-700">{state.error}</p>}
      <button disabled={pending} className="button button-primary disabled:opacity-50">
        {pending ? "Saving..." : "Create beneficiary"}
      </button>
    </form>
  );
}

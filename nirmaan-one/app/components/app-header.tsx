import Link from "next/link";
import { Suspense } from "react";
import SignOutButton from "./sign-out-button";
import FundingAlert from "./funding-alert";
import Brand from "./brand";

type Props = {
  name: string;
  isAdmin: boolean;
  current?: "dashboard" | "beneficiaries" | "programs" | "opportunities" | "funding";
};

export default function AppHeader({ name, isAdmin, current }: Props) {
  return (
    <>
    <header className="app-header">
      <div className="app-header-inner">
        <Brand />
        <nav className="app-nav" aria-label="Main navigation">
          <Link href="/beneficiaries" aria-current={current === "beneficiaries" ? "page" : undefined}>Beneficiaries</Link>
          <Link href="/programs" aria-current={current === "programs" ? "page" : undefined}>Programs</Link>
          <Link href="/opportunities" aria-current={current === "opportunities" ? "page" : undefined}>Opportunities</Link>
          <Link href="/funding" aria-current={current === "funding" ? "page" : undefined}>Funding</Link>
          {isAdmin && <Link href="/staff">Staff</Link>}
          <Link href="/dashboard" aria-current={current === "dashboard" ? "page" : undefined}>Dashboard</Link>
        </nav>
        <div className="app-header-actions"><span>{name}</span><SignOutButton /></div>
      </div>
    </header>
    <Suspense fallback={null}><FundingAlert /></Suspense>
    </>
  );
}

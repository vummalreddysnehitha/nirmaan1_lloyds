import Link from "next/link";
import Brand from "./brand";

type Props = { current?: "home" | "sign-in" };

export default function SiteHeader({ current }: Props) {
  return (
    <header className="site-header">
      <Brand />
      <div className="site-header-actions">
        <nav className="site-nav" aria-label="Main navigation">
          <Link href="/" aria-current={current === "home" ? "page" : undefined}>Home</Link>
          <Link href="/dashboard">Dashboard</Link>
          <Link href="/programs">Programs</Link>
          <Link href="/beneficiaries">Beneficiaries</Link>
          <Link href="/opportunities">Opportunities</Link>
        </nav>
        <Link href="/sign-in" className="button button-primary" aria-current={current === "sign-in" ? "page" : undefined}>
          Staff sign in
        </Link>
      </div>
    </header>
  );
}

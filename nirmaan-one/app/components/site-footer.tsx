import Link from "next/link";

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <div>
          <h2>Quick Links</h2>
          <ul>
            <li><Link href="/">Home</Link></li>
            <li><Link href="/programs">Programs</Link></li>
            <li><Link href="/beneficiaries">Beneficiaries</Link></li>
            <li><Link href="/sign-in">Staff sign in</Link></li>
          </ul>
        </div>
        <div>
          <h2>About Nirmaan One</h2>
          <p>Bring people, programs, and possibilities together. Follow every journey and find the next opportunity to make a difference.</p>
        </div>
      </div>
      <div className="site-footer-bottom">NIRMAAN ONE · Built for connected impact.</div>
    </footer>
  );
}

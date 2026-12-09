import Link from "next/link";
import SiteHeader from "./components/site-header";
import SiteFooter from "./components/site-footer";
import HeroIllustration from "./components/hero-illustration";

const Arrow = () => <span aria-hidden="true">→</span>;

const areas = [
  {
    title: "Holistic Education",
    text: "School adoption and skill development programs that support learners at every stage of their journey.",
    href: "/programs",
    cta: "View programs",
    media: "media-pink",
    icon: (
      <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 24 32 12l28 12-28 12z" /><path d="M16 30v14c8 8 24 8 32 0V30" /><path d="M60 24v16" />
      </svg>
    ),
  },
  {
    title: "Health & Well-being",
    text: "Community health programs and infrastructure support for government hospitals, connected in one view.",
    href: "/programs",
    cta: "View programs",
    media: "media-slate",
    icon: (
      <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" aria-hidden="true">
        <path d="M32 54S8 40 8 22a12 12 0 0 1 24-4 12 12 0 0 1 24 4c0 18-24 32-24 32z" /><path d="M18 30h8l4-8 6 14 4-6h6" />
      </svg>
    ),
  },
  {
    title: "Next Opportunities",
    text: "See who may be ready for a next step, like skill development, and follow each journey across interventions.",
    href: "/beneficiaries",
    cta: "Explore journeys",
    media: "media-blue",
    icon: (
      <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="14" cy="46" r="6" /><circle cx="50" cy="18" r="6" /><circle cx="44" cy="48" r="5" />
        <path d="M19 42 45 22M20 47h19" />
      </svg>
    ),
  },
];

export default function Home() {
  return (
    <>
      <main className="flex-1">
        <div className="landing">
        <SiteHeader current="home" />
        <section className="hero">
          <div className="blob blob-blue" style={{ width: 200, height: 200, left: "-3%", top: "8%" }} aria-hidden="true" />
          <div>
            <span className="badge">One platform. Connected impact.</span>
            <h1><span className="text-gradient">Every journey</span><br />matters.</h1>
            <p>Bring people, programs, and possibilities together. Follow every journey and find the next opportunity to make a difference.</p>
            <div className="hero-actions">
              <Link href="/dashboard" className="button button-primary button-lg">Explore the platform <Arrow /></Link>
              <Link href="/programs" className="button button-outline button-lg">View programs</Link>
            </div>
          </div>
          <div className="hero-art">
            <div className="hero-art-card"><HeroIllustration /></div>
            <div className="hero-tag tag-one" aria-hidden="true">
              <span className="hero-tag-icon green">✓</span>Education
            </div>
            <div className="hero-tag tag-two" aria-hidden="true">
              <span className="hero-tag-icon blue">♥</span>Health &amp; well-being
            </div>
            <div className="hero-tag tag-three" aria-hidden="true">
              <span className="hero-tag-icon purple">↗</span>Opportunity
            </div>
          </div>
        </section>
        </div>

        <section className="featured" aria-labelledby="featured-title">
          <div className="blob blob-blue" style={{ width: 190, height: 190, left: "5%", top: "6%" }} aria-hidden="true" />
          <div className="blob blob-pink" style={{ width: 170, height: 170, right: "5%", bottom: "4%" }} aria-hidden="true" />
          <span className="badge">A more complete picture</span>
          <h2 id="featured-title"><span className="text-gradient">Support that grows</span><br />with every journey.</h2>
          <p className="featured-intro">Connect individual and organization profiles across interventions, and give staff a clearer view of where support can go next.</p>
          <ul className="feature-grid">
            {areas.map((area) => (
              <li key={area.title} className="feature-card">
                <div className={`feature-media ${area.media}`}>{area.icon}</div>
                <div className="feature-body">
                  <span className="feature-pill"><span className="text-gradient">{area.title}</span></span>
                  <p>{area.text}</p>
                  <Link href={area.href} className="button button-primary">{area.cta} <Arrow /></Link>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}

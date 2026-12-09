import Link from "next/link";
import Brand from "./components/brand";

export default function Home() {
  return (
    <main className="landing">
      <header className="landing-header">
        <Brand />
        <Link href="/sign-in" className="button button-outline">Staff sign in <span aria-hidden="true">→</span></Link>
      </header>
      <section className="hero">
        <div>
          <span className="eyebrow"><span className="dot" /> ONE PLATFORM. CONNECTED IMPACT.</span>
          <h1>Every journey<br /><em>matters.</em></h1>
          <p>Bring people, programs, and possibilities together. Follow every journey and find the next opportunity to make a difference.</p>
          <div className="hero-actions">
            <Link href="/beneficiaries" className="button button-primary">Explore the platform <span aria-hidden="true">→</span></Link>
            <Link href="/programs" className="button button-outline">View programs</Link>
          </div>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="hero-orbit orbit-one" /><div className="hero-orbit orbit-two" />
          <div className="hero-center"><span>ONE</span><small>connected journey</small></div>
          <div className="hero-tag tag-one">Education <b>↗</b></div>
          <div className="hero-tag tag-two">Health &amp; well-being <b>↗</b></div>
          <div className="hero-tag tag-three">Opportunity <b>↗</b></div>
        </div>
      </section>
      <section className="landing-bottom">
        <div><span className="eyebrow">A MORE COMPLETE PICTURE</span><h2>Support that grows with every journey.</h2></div>
        <p>Connect individual and organization profiles across interventions, and give staff a clearer view of where support can go next.</p>
      </section>
      <footer className="landing-footer">NIRMAAN ONE <span>Built for connected impact.</span></footer>
    </main>
  );
}

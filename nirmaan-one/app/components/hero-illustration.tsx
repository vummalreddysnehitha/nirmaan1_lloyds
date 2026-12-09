export default function HeroIllustration() {
  return (
    <svg viewBox="0 0 440 300" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
      {/* window */}
      <rect x="160" y="16" width="120" height="96" rx="8" fill="#f1f1f6" />
      <path d="M220 16v96M160 64h120" stroke="#e4e4ee" strokeWidth="4" />
      <circle cx="222" cy="44" r="11" fill="#f26b7a" />
      {/* desk */}
      <rect x="40" y="226" width="360" height="8" rx="4" fill="#e2e4ee" />
      {/* monitor */}
      <rect x="150" y="104" width="140" height="102" rx="8" fill="#1f2433" />
      <rect x="157" y="111" width="126" height="88" rx="4" fill="#f7f8fc" />
      <circle cx="262" cy="119" r="2.5" fill="#1f2433" /><circle cx="270" cy="119" r="2.5" fill="#1f2433" /><circle cx="254" cy="119" r="2.5" fill="#1f2433" />
      <g stroke="#5fb8f2" strokeWidth="3" strokeLinecap="round">
        <path d="M168 136h40M214 136h26" /><path d="M176 146h30M212 146h40" /><path d="M176 156h52" />
        <path d="M184 166h24M214 166h22" /><path d="M176 176h44" /><path d="M168 186h28M202 186h20" />
      </g>
      <rect x="212" y="206" width="16" height="20" fill="#2a3042" />
      {/* mug */}
      <path d="M86 196h22v26a4 4 0 0 1-4 4H90a4 4 0 0 1-4-4z" fill="#111827" />
      <path d="M108 202c8 0 8 12 0 12" stroke="#111827" strokeWidth="3" fill="none" />
      <text x="90" y="215" fontSize="9" fill="#fff" fontFamily="monospace">&lt;/&gt;</text>
      {/* person left */}
      <path d="M96 290c0-52 22-84 58-84 26 0 40 22 44 50l4 34z" fill="#5fb8f2" />
      <circle cx="126" cy="160" r="26" fill="#f5c3b8" />
      <path d="M100 160c-4-26 18-42 40-38 18 4 26 18 20 28-10-6-22-4-30 4-6 8-18 14-30 6z" fill="#111827" />
      <path d="M180 236c12-6 22-14 34-26" stroke="#f5c3b8" strokeWidth="10" strokeLinecap="round" />
      {/* person right */}
      <path d="M344 290c0-52-22-84-58-84-26 0-40 22-44 50l-4 34z" fill="#5fb8f2" />
      <circle cx="314" cy="160" r="26" fill="#f5c3b8" />
      <path d="M340 168c8-30-8-48-30-46-18 2-28 16-24 30 8-8 16-10 24-6 8 6 10 18 30 22z" fill="#111827" />
      <circle cx="336" cy="124" r="10" fill="#111827" />
      <path d="M262 232c-10-8-16-18-20-30" stroke="#f5c3b8" strokeWidth="10" strokeLinecap="round" />
      {/* chairs */}
      <path d="M60 262c30 18 100 20 140 4l-6 18c-40 14-100 12-130-4z" fill="#dcdde3" />
      <path d="M380 262c-30 18-100 20-140 4l6 18c40 14 100 12 130-4z" fill="#dcdde3" />
    </svg>
  );
}

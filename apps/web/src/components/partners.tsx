// Partners confirmed by the project owner (Dec 2026). Colour logos on a light plate, shown grey until hover. MoCTI emblem is from mocti.gov.sl; UNICEF is the original repo's mark in UNICEF cyan.
const PARTNERS = [
  {
    name: 'Government of Sierra Leone, Ministry of Communication, Technology and Innovation',
    logo: '/partners/mocti.webp',
    url: 'https://mocti.gov.sl',
  },
  { name: 'UNICEF', logo: '/partners/unicef.webp', url: 'https://www.unicef.org' },
];

export function Partners({ label, size = 56 }: { label: string; size?: number }) {
  return (
    <div className="flex flex-wrap items-center gap-4">
      <p className="text-sm text-muted-foreground">{label}</p>
      <ul className="flex items-center gap-3">
        {PARTNERS.map((p) => (
          <li key={p.name}>
            <a
              href={p.url}
              target="_blank"
              rel="noopener noreferrer"
              className="block rounded-card bg-[#f2f2f2] p-1.5 grayscale transition duration-200 hover:grayscale-0 focus-visible:grayscale-0 motion-safe:hover:scale-110 motion-safe:focus-visible:scale-110"
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- tiny static logos */}
              <img src={p.logo} width={size} height={size} alt={p.name} loading="lazy" decoding="async" />
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

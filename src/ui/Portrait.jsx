// Small SVG head-and-shoulders portrait drawn from an avatar's colours (same look as the 3D people).
const hex = (n) => `#${n.toString(16).padStart(6, '0')}`;

export default function Portrait({ av, size = 34, you = false }) {
  if (you || !av) {
    return (
      <svg className="portrait you" width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
        <circle cx="20" cy="20" r="19" fill="#2a3b55" />
        <circle cx="20" cy="16" r="7" fill="#ffd96a" />
        <path d="M7 36c2-8 7-11 13-11s11 3 13 11" fill="#ffd96a" />
      </svg>
    );
  }
  const skin = hex(av.skin), hair = hex(av.hair), shirt = hex(av.shirt);
  return (
    <svg className="portrait" width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <circle cx="20" cy="20" r="19" fill="#1d2b3a" />
      <path d="M6 40c1-9 6-13 14-13s13 4 14 13" fill={shirt} />
      {av.style === 'long' && <path d="M9 22c0-10 4-14 11-14s11 4 11 14v8h-4v-6H13v6H9z" fill={hair} />}
      <circle cx="20" cy="18" r="9" fill={skin} />
      {av.style === 'cap'
        ? <><path d="M11 16a9 8 0 0 1 18 0z" fill="#c0392b" /><rect x="18" y="14.5" width="13" height="2.5" rx="1.2" fill="#8e2a20" /></>
        : <path d="M11 17c0-6 4-9 9-9s9 3 9 9c-3-3-6-4-9-4s-6 1-9 4z" fill={hair} />}
      <circle cx="16.6" cy="19" r="1.3" fill="#222" /><circle cx="23.4" cy="19" r="1.3" fill="#222" />
      {av.acc === 'glasses' && <g fill="none" stroke="#222" strokeWidth="1"><circle cx="16.6" cy="19" r="2.6" /><circle cx="23.4" cy="19" r="2.6" /><path d="M19.2 19h1.6" /></g>}
      {av.acc === 'headphones' && <g fill="#e74c3c"><rect x="9" y="16" width="3" height="6" rx="1.4" /><rect x="28" y="16" width="3" height="6" rx="1.4" /></g>}
      <path d="M17.5 23q2.5 2 5 0" fill="none" stroke="#7a2e2e" strokeWidth="1.1" strokeLinecap="round" />
    </svg>
  );
}

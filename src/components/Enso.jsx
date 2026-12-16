// The ensō: a single brush circle left slightly open. Drawn as one stroke so it picks up the
// theme's ink colour through currentColor.
export default function Enso({size = 28, className = ''}) {
  return (
    <svg className={`enso ${className}`} width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <path
        d="M19.6 4.6C13 3.2 5.6 7.6 4.6 14.8 3.6 22 9 27.6 15.8 27.6c6.6 0 11.6-5 11.6-11.2 0-3.4-1.4-6.2-3.6-8.2"
        fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round"
      />
    </svg>
  );
}

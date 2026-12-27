/** Hai tấm thẻ chồng nghiêng với vài mảnh ghép. Chỉ để trang trí, dùng biến màu của theme. */
export function PhraseArt({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 96 80" className={className}>
      <rect x="20" y="8" width="60" height="46" rx="10" transform="rotate(9 50 31)" fill="var(--primary-soft)" />
      <rect x="10" y="20" width="66" height="50" rx="10" transform="rotate(-6 43 45)" fill="var(--card)" stroke="var(--border)" strokeWidth="1.5" />
      <g transform="rotate(-6 43 45)">
        <rect x="19" y="32" width="28" height="10" rx="4" fill="var(--primary-soft)" />
        <rect x="51" y="32" width="17" height="10" rx="4" fill="var(--chart-2)" opacity="0.75" />
        <rect x="19" y="48" width="22" height="10" rx="4" fill="none" stroke="var(--border)" strokeWidth="1.5" strokeDasharray="3 3" />
      </g>
    </svg>
  )
}

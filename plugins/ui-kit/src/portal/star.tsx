export function Star({ filled }: { filled: boolean }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinejoin="round"
    >
      <path d="m12 2 3 6.4 7 1-5 5 .98 7L12 18l-6 3.4 1-7-5-5 7-1z" />
    </svg>
  );
}

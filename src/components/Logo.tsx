export function KisanLogo({ size = 32, showWordmark = true }: { size?: number; showWordmark?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5 shrink-0 select-none">
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="40" height="40" rx="10" fill="#14532D" />
        {/* Sprouting leaf with modern tech node */}
        <path
          d="M20 31V18M20 18C20 12.5 24.5 9 30 9C30 14.5 26 18 20 18ZM20 22C20 17.5 16 14 10 14C10 19.5 14 22 20 22Z"
          stroke="#FAFBF8"
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="20" cy="31" r="2.2" fill="#EAB308" />
        <circle cx="30" cy="9" r="2" fill="#EAB308" />
      </svg>
      {showWordmark && (
        <span className="font-display text-xl font-bold tracking-tight text-[#14532D] whitespace-nowrap">
          AgriTechOne
        </span>
      )}
    </span>
  );
}

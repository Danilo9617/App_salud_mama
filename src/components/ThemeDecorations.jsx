export function BotanicalHeaderArt() {
    return (
      <svg
        viewBox="0 0 220 120"
        className="absolute right-0 bottom-0 w-44 h-28 pointer-events-none opacity-25"
        fill="none"
      >
        <path
          d="M195 115 C175 82, 155 55, 130 22"
          stroke="#fef3c7"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <ellipse cx="142" cy="36" rx="11" ry="6" transform="rotate(-35 142 36)" fill="#fde68a" />
        <ellipse cx="160" cy="48" rx="12" ry="6.5" transform="rotate(25 160 48)" fill="#fef3c7" />
        <ellipse cx="152" cy="64" rx="13" ry="7" transform="rotate(-40 152 64)" fill="#fde68a" />
        <ellipse cx="174" cy="74" rx="13" ry="7" transform="rotate(20 174 74)" fill="#fef3c7" />
        <ellipse cx="166" cy="92" rx="12" ry="6.5" transform="rotate(-30 166 92)" fill="#fde68a" />
        <path
          d="M215 118 C215 72, 192 46, 168 48 C172 78, 188 104, 215 118 Z"
          fill="#d9f99d"
          fillOpacity="0.65"
        />
        <path
          d="M214 116 C198 92, 184 72, 170 50"
          stroke="#ecfccb"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
    );
  }
  
  export function LeafCornerBadge() {
    return (
      <svg viewBox="0 0 36 36" className="w-7 h-7 text-emerald-800/75 shrink-0" fill="none">
        <path
          d="M6 28 C6 14, 16 6, 30 6 C30 20, 22 28, 6 28 Z"
          fill="currentColor"
          fillOpacity="0.14"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path
          d="M7 27 C14 20, 20 14, 29 7"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
    );
  }
  
  // Arte geométrico estilo relojería / audio clásico (plata y cobre) para Papá
  export function ModernTechHeaderArt() {
    return (
      <svg
        viewBox="0 0 240 120"
        className="absolute right-0 bottom-0 w-48 h-28 pointer-events-none opacity-25"
        fill="none"
      >
        <circle cx="195" cy="32" r="52" stroke="#f59e0b" strokeWidth="1.5" />
        <circle cx="195" cy="32" r="34" stroke="#e2e8f0" strokeWidth="1.5" strokeDasharray="4 4" />
        <path
          d="M110 82 L142 82 L152 62 L164 98 L176 52 L188 86 L198 76 L235 76"
          stroke="#fbbf24"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
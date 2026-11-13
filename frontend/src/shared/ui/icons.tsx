const base = { viewBox: '0 0 24 24', width: 17, height: 17, fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' as const };

type IconProps = { size?: number; weight?: number };

export const CartIcon = ({ size = 20, weight = 1.8 }: IconProps) => (
  <svg {...base} width={size} height={size} strokeWidth={weight} strokeLinejoin="round">
    <path d="M5 8h14l-1.2 11a1 1 0 0 1-1 .9H7.2a1 1 0 0 1-1-.9L5 8z" />
    <path d="M9 8V7a3 3 0 0 1 6 0v1" />
  </svg>
);

export const ArrowIcon = ({ size = 16, weight = 2.2 }: IconProps) => (
  <svg {...base} width={size} height={size} strokeWidth={weight} strokeLinejoin="round">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

export const TrashIcon = ({ size = 16, weight = 1.8 }: IconProps) => (
  <svg {...base} width={size} height={size} strokeWidth={weight} strokeLinejoin="round">
    <path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a1 1 0 0 0 1 .9h8a1 1 0 0 0 1-.9L18 7M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
  </svg>
);

export const LogoutIcon = ({ size = 16, weight = 1.8 }: IconProps) => (
  <svg {...base} width={size} height={size} strokeWidth={weight} strokeLinejoin="round">
    <path d="M10 5H6a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h4M15 8l4 4-4 4M19 12H9" />
  </svg>
);

export const SearchIcon = () => (
  <svg {...base} width={16} height={16} strokeLinejoin="round">
    <circle cx="11" cy="11" r="6.5" />
    <path d="M20 20l-4.2-4.2" />
  </svg>
);

export const UserIcon = () => (
  <svg {...base} strokeLinejoin="round">
    <circle cx="12" cy="8" r="4" />
    <path d="M4.5 20a7.5 7.5 0 0 1 15 0" />
  </svg>
);

export const SunIcon = () => (
  <svg {...base}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
  </svg>
);

export const MoonIcon = () => (
  <svg {...base} strokeLinejoin="round">
    <path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z" />
  </svg>
);

export const CheckIcon = ({ size = 18, weight = 2.4 }: IconProps) => (
  <svg {...base} width={size} height={size} strokeWidth={weight} strokeLinejoin="round">
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </svg>
);

/** Дүүрэн од (үнэлгээ) */
export const StarIcon = ({ size = 16 }: { size?: number }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden="true">
    <path d="M12 2.8l2.8 5.9 6.4.9-4.7 4.5 1.2 6.4L12 17.4l-5.7 3.1 1.2-6.4L2.8 9.6l6.4-.9z" />
  </svg>
);

export const ImageIcon = ({ size = 16, weight = 1.8 }: IconProps) => (
  <svg {...base} width={size} height={size} strokeWidth={weight} strokeLinejoin="round">
    <rect x="3.5" y="5" width="17" height="14" rx="2.5" />
    <circle cx="9" cy="10" r="1.6" />
    <path d="M4 17l4.5-4.5 3.5 3.5 2.5-2.5L20 18" />
  </svg>
);

/** Үнэлгээний дүрс: хажуугаас харсан сандал (одны оронд — тавилгын сайтад зохицуулан) */
export const ChairIcon = ({ size = 16 }: { size?: number }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden="true">
    <rect x="5" y="2.5" width="3.4" height="12" rx="1.4" />
    <rect x="5" y="12" width="14.5" height="3.6" rx="1.4" />
    <rect x="5.6" y="15" width="2.2" height="6.5" rx="1" />
    <rect x="16.7" y="15" width="2.2" height="6.5" rx="1" />
  </svg>
);

export const ChatIcon = ({ size = 18, weight = 1.8 }: IconProps) => (
  <svg {...base} width={size} height={size} strokeWidth={weight} strokeLinejoin="round">
    <path d="M5 5h14a1.5 1.5 0 0 1 1.5 1.5v8A1.5 1.5 0 0 1 19 16H11l-4.5 3.5V16H5a1.5 1.5 0 0 1-1.5-1.5v-8A1.5 1.5 0 0 1 5 5z" />
  </svg>
);

export const CloseIcon = ({ size = 16, weight = 1.8 }: IconProps) => (
  <svg {...base} width={size} height={size} strokeWidth={weight}>
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
);

export const PlusIcon = ({ size = 20, weight = 2 }: IconProps) => (
  <svg {...base} width={size} height={size} strokeWidth={weight}>
    <path d="M12 5v14M5 12h14" />
  </svg>
);

export const OrdersIcon = ({ size = 20, weight = 1.8 }: IconProps) => (
  <svg {...base} width={size} height={size} strokeWidth={weight} strokeLinejoin="round">
    <path d="M9 4h6a1 1 0 0 1 1 1v1H8V5a1 1 0 0 1 1-1z" />
    <path d="M8 5H6.5A1.5 1.5 0 0 0 5 6.5v12A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5v-12A1.5 1.5 0 0 0 17.5 5H16M9 11h6M9 15h4" />
  </svg>
);

export const EditIcon = ({ size = 16, weight = 1.8 }: IconProps) => (
  <svg {...base} width={size} height={size} strokeWidth={weight} strokeLinejoin="round">
    <path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4zM13.5 6.5l4 4" />
  </svg>
);

export const GridIcon = ({ size = 20, weight = 1.8 }: IconProps) => (
  <svg {...base} width={size} height={size} strokeWidth={weight} strokeLinejoin="round">
    <rect x="4" y="4" width="6.5" height="6.5" rx="1.5" /><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" />
    <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" /><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" />
  </svg>
);

export const MenuIcon = ({ size = 20, weight = 1.8 }: IconProps) => (
  <svg {...base} width={size} height={size} strokeWidth={weight}>
    <path d="M4 7h16M4 12h16M4 17h10" />
  </svg>
);

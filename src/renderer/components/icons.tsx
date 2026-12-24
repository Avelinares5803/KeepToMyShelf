import type { ReactNode } from 'react';

interface IconProps {
  children: ReactNode;
  size?: number;
  filled?: boolean;
}

/** Small line icons drawn in-house. Decorative: buttons always carry an accessible label. */
function Icon({ children, size = 18, filled = false }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

export const ArrowLeftIcon = () => (
  <Icon>
    <path d="M19 12H5M11 6l-6 6 6 6" />
  </Icon>
);

export const ArrowRightIcon = () => (
  <Icon>
    <path d="M5 12h14M13 6l6 6-6 6" />
  </Icon>
);

export const MoreIcon = () => (
  <Icon size={20}>
    <circle cx="5" cy="12" r="1" />
    <circle cx="12" cy="12" r="1" />
    <circle cx="19" cy="12" r="1" />
  </Icon>
);

export const SunIcon = () => (
  <Icon>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
  </Icon>
);

export const MoonIcon = () => (
  <Icon>
    <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />
  </Icon>
);

export const MonitorIcon = () => (
  <Icon>
    <rect x="3" y="4" width="18" height="12" rx="2" />
    <path d="M8 20h8M12 16v4" />
  </Icon>
);

/** Four corners pointing out. */
export const EnterFullScreenIcon = () => (
  <Icon>
    <path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" />
  </Icon>
);

/** Four corners pointing in. */
export const LeaveFullScreenIcon = () => (
  <Icon>
    <path d="M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5" />
  </Icon>
);

/** A cog with eight teeth: rays alone looked like the sun of the light theme. */
export const GearIcon = () => (
  <Icon>
    <circle cx="12" cy="12" r="3" />
    <path d="M10.11 4.64L10.28 2.15L13.72 2.15L13.89 4.64L15.87 5.46L17.75 3.82L20.18 6.25L18.54 8.13L19.36 10.11L21.85 10.28L21.85 13.72L19.36 13.89L18.54 15.87L20.18 17.75L17.75 20.18L15.87 18.54L13.89 19.36L13.72 21.85L10.28 21.85L10.11 19.36L8.13 18.54L6.25 20.18L3.82 17.75L5.46 15.87L4.64 13.89L2.15 13.72L2.15 10.28L4.64 10.11L5.46 8.13L3.82 6.25L6.25 3.82L8.13 5.46Z" />
  </Icon>
);

export const PlusIcon = () => (
  <Icon>
    <path d="M12 5v14M5 12h14" />
  </Icon>
);

export const PencilIcon = () => (
  <Icon>
    <path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4" />
  </Icon>
);

export const ListIcon = () => (
  <Icon>
    <path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01" />
  </Icon>
);

export const ChartIcon = () => (
  <Icon>
    <path d="M4 20h16M7 16v-5M12 16V6M17 16v-8" />
  </Icon>
);

export const TrashIcon = () => (
  <Icon>
    <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5" />
  </Icon>
);

/** A ticked box: the "Select" mode. */
export const CheckSquareIcon = () => (
  <Icon>
    <rect x="3" y="3" width="18" height="18" rx="3" />
    <path d="M8 12l3 3 5-6" />
  </Icon>
);

/** Just the tick, drawn inside the box of a selected card. */
export const CheckIcon = () => (
  <Icon size={14}>
    <path d="M5 12l5 5 9-10" />
  </Icon>
);

export const HeartIcon = ({ filled = false }: { filled?: boolean }) => (
  <Icon filled={filled}>
    <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />
  </Icon>
);

export const StarIcon = ({ filled = false, size = 22 }: { filled?: boolean; size?: number }) => (
  <Icon filled={filled} size={size}>
    <path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" />
  </Icon>
);

export const ImageIcon = () => (
  <Icon size={32}>
    <rect x="3" y="4" width="18" height="16" rx="2" />
    <circle cx="9" cy="10" r="1.5" />
    <path d="M21 16l-5-5-9 9" />
  </Icon>
);

/** Nine small squares: many small covers. */
export const SmallCoversIcon = () => (
  <Icon size={16}>
    <path d="M4 4h3v3H4zM10.5 4h3v3h-3zM17 4h3v3h-3zM4 10.5h3v3H4zM10.5 10.5h3v3h-3zM17 10.5h3v3h-3zM4 17h3v3H4zM10.5 17h3v3h-3zM17 17h3v3h-3z" />
  </Icon>
);

/** Four big squares: fewer, bigger covers. */
export const LargeCoversIcon = () => (
  <Icon size={20}>
    <rect x="3" y="3" width="7.5" height="7.5" rx="1" />
    <rect x="13.5" y="3" width="7.5" height="7.5" rx="1" />
    <rect x="3" y="13.5" width="7.5" height="7.5" rx="1" />
    <rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1" />
  </Icon>
);

export const GamepadIcon = () => (
  <Icon size={40}>
    <rect x="2" y="7" width="20" height="11" rx="5" />
    <path d="M7 11v3M5.5 12.5h3" />
    <circle cx="15.5" cy="11.5" r="0.8" fill="currentColor" />
    <circle cx="17.5" cy="13.5" r="0.8" fill="currentColor" />
  </Icon>
);

export const FilmIcon = () => (
  <Icon size={40}>
    <rect x="3" y="4" width="18" height="16" rx="2" />
    <path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4" />
  </Icon>
);

/** Two stacked frames: several things kept together. */
export const CollectionIcon = ({ size = 40 }: { size?: number }) => (
  <Icon size={size}>
    <rect x="7" y="3" width="14" height="14" rx="2" />
    <path d="M3 7v12a2 2 0 0 0 2 2h12" />
  </Icon>
);

/** A big drawn eye with shines in it, as anime draws them. */
export const AnimeEyeIcon = () => (
  <Icon size={40}>
    <path d="M2 13c2.5-4.5 6-7 10-7s7.5 2.5 10 7" />
    <path d="M5 16.5c2 1.7 4.3 2.5 7 2.5s5-.8 7-2.5" />
    <circle cx="12" cy="13" r="4.5" />
    <circle cx="13.6" cy="11.2" r="1.3" fill="currentColor" />
    <circle cx="10.4" cy="15" r="0.6" fill="currentColor" />
    <path d="M4 9.5L2.5 8M7 7L6 5.2M20 9.5l1.5-1.5" />
  </Icon>
);

export const TvIcon = () => (
  <Icon size={40}>
    <rect x="2" y="6" width="20" height="13" rx="2" />
    <path d="M8 2l4 4 4-4" />
  </Icon>
);

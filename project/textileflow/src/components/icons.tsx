"use client";

import type { SVGProps } from "react";

type IconProps = {
  size?: number;
  className?: string;
  stroke?: number;
};

const base = (
  size: number,
  stroke: number,
  className?: string,
): SVGProps<SVGSVGElement> => ({
  xmlns: "http://www.w3.org/2000/svg",
  width: size,
  height: size,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: stroke,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  className,
});

function Wrap({
  size = 16,
  stroke = 1.75,
  className,
  children,
}: IconProps & { children: React.ReactNode }) {
  return <svg {...base(size, stroke, className)}>{children}</svg>;
}

export function IconLogo({ size = 22, className }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className}>
      <rect x="2.5" y="2.5" width="19" height="19" rx="4" stroke="currentColor" strokeWidth="1.75" />
      <path d="M6 8h12M6 12h12M6 16h7" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
    </svg>
  );
}

export const IconDashboard = (p: IconProps) => (
  <Wrap {...p}>
    <rect x="3" y="3" width="7" height="9" rx="1" />
    <rect x="14" y="3" width="7" height="5" rx="1" />
    <rect x="14" y="12" width="7" height="9" rx="1" />
    <rect x="3" y="16" width="7" height="5" rx="1" />
  </Wrap>
);

export const IconInput = (p: IconProps) => (
  <Wrap {...p}>
    <path d="M4 4h12l4 4v12H4z" />
    <path d="M16 4v4h4" />
    <path d="M8 13h8M8 17h5" />
  </Wrap>
);

export const IconTable = (p: IconProps) => (
  <Wrap {...p}>
    <rect x="3" y="3" width="18" height="18" rx="2" />
    <path d="M3 9h18M3 15h18M9 3v18M15 3v18" />
  </Wrap>
);

export const IconUsers = (p: IconProps) => (
  <Wrap {...p}>
    <circle cx="9" cy="8" r="3.5" />
    <path d="M2.5 20c.5-3.5 3.3-5.5 6.5-5.5s6 2 6.5 5.5" />
    <circle cx="17" cy="9" r="2.5" />
    <path d="M16 14c2.5 0 4.5 1.5 5 4" />
  </Wrap>
);

export const IconLogout = (p: IconProps) => (
  <Wrap {...p}>
    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
    <path d="M16 17l5-5-5-5" />
    <path d="M21 12H9" />
  </Wrap>
);

export const IconDownload = (p: IconProps) => (
  <Wrap {...p}>
    <path d="M12 3v12" />
    <path d="M7 10l5 5 5-5" />
    <path d="M5 21h14" />
  </Wrap>
);

export const IconFilter = (p: IconProps) => (
  <Wrap {...p}>
    <path d="M3 5h18l-7 9v6l-4-2v-4z" />
  </Wrap>
);

export const IconColumns = (p: IconProps) => (
  <Wrap {...p}>
    <rect x="3" y="3" width="18" height="18" rx="2" />
    <path d="M9 3v18M15 3v18" />
  </Wrap>
);

export const IconEdit = (p: IconProps) => (
  <Wrap {...p}>
    <path d="M4 20h4l10-10-4-4L4 16z" />
    <path d="M14 6l4 4" />
  </Wrap>
);

export const IconTrash = (p: IconProps) => (
  <Wrap {...p}>
    <path d="M4 7h16" />
    <path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2" />
    <path d="M6 7l1 13a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-13" />
    <path d="M10 11v6M14 11v6" />
  </Wrap>
);

export const IconCheck = (p: IconProps) => (
  <Wrap {...p}>
    <path d="M5 12l4 4 10-10" />
  </Wrap>
);

export const IconX = (p: IconProps) => (
  <Wrap {...p}>
    <path d="M6 6l12 12M18 6L6 18" />
  </Wrap>
);

export const IconWarn = (p: IconProps) => (
  <Wrap {...p}>
    <path d="M12 3l10 18H2z" />
    <path d="M12 10v5M12 18v.5" />
  </Wrap>
);

export const IconInfo = (p: IconProps) => (
  <Wrap {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 8v.5M12 11v6" />
  </Wrap>
);

export const IconChevDown = (p: IconProps) => (
  <Wrap {...p}>
    <path d="M6 9l6 6 6-6" />
  </Wrap>
);

export const IconChevLeft = (p: IconProps) => (
  <Wrap {...p}>
    <path d="M15 18l-6-6 6-6" />
  </Wrap>
);

export const IconChevRight = (p: IconProps) => (
  <Wrap {...p}>
    <path d="M9 6l6 6-6 6" />
  </Wrap>
);

export const IconArrowUp = (p: IconProps) => (
  <Wrap {...p}>
    <path d="M12 19V5M5 12l7-7 7 7" />
  </Wrap>
);

export const IconArrowDown = (p: IconProps) => (
  <Wrap {...p}>
    <path d="M12 5v14M19 12l-7 7-7-7" />
  </Wrap>
);

export const IconPlus = (p: IconProps) => (
  <Wrap {...p}>
    <path d="M12 5v14M5 12h14" />
  </Wrap>
);

export const IconSearch = (p: IconProps) => (
  <Wrap {...p}>
    <circle cx="11" cy="11" r="7" />
    <path d="M21 21l-4.3-4.3" />
  </Wrap>
);

export const IconCalendar = (p: IconProps) => (
  <Wrap {...p}>
    <rect x="3" y="5" width="18" height="16" rx="2" />
    <path d="M3 10h18M8 3v4M16 3v4" />
  </Wrap>
);

export const IconReset = (p: IconProps) => (
  <Wrap {...p}>
    <path d="M3 12a9 9 0 1 0 3-6.7" />
    <path d="M3 4v5h5" />
  </Wrap>
);

export const IconEye = (p: IconProps) => (
  <Wrap {...p}>
    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
    <circle cx="12" cy="12" r="3" />
  </Wrap>
);

export const IconEyeOff = (p: IconProps) => (
  <Wrap {...p}>
    <path d="M3 3l18 18" />
    <path d="M10.6 6.2A10.9 10.9 0 0 1 12 6c6.5 0 10 6 10 6a18 18 0 0 1-3.2 4" />
    <path d="M6.6 6.6A18 18 0 0 0 2 12s3.5 7 10 7a10.9 10.9 0 0 0 4.4-1" />
    <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
  </Wrap>
);

export const IconGrading = (p: IconProps) => (
  <Wrap {...p}>
    <path d="M3 17l6-6 4 4 8-8" />
    <path d="M14 7h7v7" />
  </Wrap>
);

export const IconBarcode = (p: IconProps) => (
  <Wrap {...p}>
    <path d="M4 5v14M7 5v14M10 5v14M13 5v14M16 5v14M19 5v14" />
  </Wrap>
);

export function IconRing({ size = 16, className }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={className}>
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity=".2" strokeWidth="3" fill="none" />
      <path
        d="M21 12a9 9 0 0 0-9-9"
        stroke="currentColor"
        strokeWidth="3"
        fill="none"
        strokeLinecap="round"
      >
        <animateTransform
          attributeName="transform"
          type="rotate"
          from="0 12 12"
          to="360 12 12"
          dur="0.9s"
          repeatCount="indefinite"
        />
      </path>
    </svg>
  );
}

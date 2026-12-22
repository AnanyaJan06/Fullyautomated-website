'use client';

import type { ReactNode } from 'react';

type IconProps = {
  className?: string;
};

function SvgIcon({
  children,
  className = 'h-4 w-4',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {children}
    </svg>
  );
}

export function IconDashboard({ className }: IconProps) {
  return (
    <SvgIcon className={className}>
      <rect x="3" y="3" width="7.5" height="7.5" rx="1.8" />
      <rect x="13.5" y="3" width="7.5" height="7.5" rx="1.8" />
      <rect x="3" y="13.5" width="7.5" height="7.5" rx="1.8" />
      <rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.8" />
    </SvgIcon>
  );
}

export function IconOrders({ className }: IconProps) {
  return (
    <SvgIcon className={className}>
      <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" />
      <rect x="9" y="3" width="6" height="4" rx="1" />
      <path d="M9 12h6" />
      <path d="M9 16h4" />
    </SvgIcon>
  );
}

export function IconCatalogue({ className }: IconProps) {
  return (
    <SvgIcon className={className}>
      <path d="M12 2.5 3.5 7v10L12 21.5l8.5-4.5V7L12 2.5Z" />
      <path d="M12 12 3.5 7" />
      <path d="M12 12l8.5-5" />
      <path d="M12 12v9.5" />
    </SvgIcon>
  );
}

export function IconAnalytics({ className }: IconProps) {
  return (
    <SvgIcon className={className}>
      <path d="M4 19h16" />
      <path d="m5 15 4.5-4.5 3.5 3 6-7" />
      <path d="M15 6.5h4v4" />
    </SvgIcon>
  );
}

export function IconCustomers({ className }: IconProps) {
  return (
    <SvgIcon className={className}>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M3 19.5c0-3 2.7-5 6-5s6 2 6 5" />
      <path d="M16.5 5.5a3 3 0 0 1 0 5.5" />
      <path d="M21 19.5c0-2.3-1.6-4.1-3.8-4.7" />
    </SvgIcon>
  );
}

export function IconInventory({ className }: IconProps) {
  return (
    <SvgIcon className={className}>
      <path d="M3 7.5 12 3l9 4.5" />
      <path d="M4 10v9h16v-9" />
      <path d="M9 19v-5h6v5" />
    </SvgIcon>
  );
}

export function IconPayments({ className }: IconProps) {
  return (
    <SvgIcon className={className}>
      <rect x="2.5" y="5.5" width="19" height="13" rx="2.5" />
      <path d="M2.5 10h19" />
      <path d="M6.5 14.5h4" />
    </SvgIcon>
  );
}

export function IconReturns({ className }: IconProps) {
  return (
    <SvgIcon className={className}>
      <path d="M9 14 4 9l5-5" />
      <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
    </SvgIcon>
  );
}

export function IconDiscounts({ className }: IconProps) {
  return (
    <SvgIcon className={className}>
      <path d="M19 5 5 19" />
      <circle cx="7.5" cy="7.5" r="2" />
      <circle cx="16.5" cy="16.5" r="2" />
    </SvgIcon>
  );
}

export function IconSettings({ className }: IconProps) {
  return (
    <SvgIcon className={className}>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.08a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.08a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
    </SvgIcon>
  );
}

export function IconMail({ className }: IconProps) {
  return (
    <SvgIcon className={className}>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m4 7 8 6 8-6" />
    </SvgIcon>
  );
}

export function IconShield({ className }: IconProps) {
  return (
    <SvgIcon className={className}>
      <path d="M12 3 4.5 6v5.5c0 4.7 3.2 8.2 7.5 9.5 4.3-1.3 7.5-4.8 7.5-9.5V6L12 3Z" />
      <path d="m9.2 12.2 2 2 3.8-4.2" />
    </SvgIcon>
  );
}

export function IconSearch({ className }: IconProps) {
  return (
    <SvgIcon className={className}>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.8-3.8" />
    </SvgIcon>
  );
}

export function IconPlus({ className }: IconProps) {
  return (
    <SvgIcon className={className}>
      <path d="M12 5v14" />
      <path d="M5 12h14" />
    </SvgIcon>
  );
}

export function IconEdit({ className }: IconProps) {
  return (
    <SvgIcon className={className}>
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
    </SvgIcon>
  );
}

export function IconRefresh({ className }: IconProps) {
  return (
    <SvgIcon className={className}>
      <path d="M20 11a8 8 0 0 0-14.5-4.5L3 9" />
      <path d="M3 4v5h5" />
      <path d="M4 13a8 8 0 0 0 14.5 4.5L21 15" />
      <path d="M21 20v-5h-5" />
    </SvgIcon>
  );
}

export function IconExternalLink({ className }: IconProps) {
  return (
    <SvgIcon className={className}>
      <path d="M14 4h6v6" />
      <path d="M10 14 20 4" />
      <path d="M18 13v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h5" />
    </SvgIcon>
  );
}

export function IconLogOut({ className }: IconProps) {
  return (
    <SvgIcon className={className}>
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <path d="m16 17 5-5-5-5" />
      <path d="M21 12H9" />
    </SvgIcon>
  );
}

export function IconClockAlert({ className }: IconProps) {
  return (
    <SvgIcon className={className}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7.5V12l3 2" />
    </SvgIcon>
  );
}

export function IconCheckCircle({ className }: IconProps) {
  return (
    <SvgIcon className={className}>
      <circle cx="12" cy="12" r="9" />
      <path d="m8.8 12.2 2.2 2.2 4.3-4.6" />
    </SvgIcon>
  );
}

export function IconDollar({ className }: IconProps) {
  return (
    <SvgIcon className={className}>
      <path d="M12 2v20" />
      <path d="M17 6.5c0-1.9-2.2-3.2-5-3.2s-5 1.3-5 3.2 2 2.9 5 3.5 5 1.6 5 3.5-2.2 3.2-5 3.2-5-1.3-5-3.2" />
    </SvgIcon>
  );
}

export function IconChevronLeft({ className }: IconProps) {
  return (
    <SvgIcon className={className}>
      <path d="m15 18-6-6 6-6" />
    </SvgIcon>
  );
}

export function IconChevronRight({ className }: IconProps) {
  return (
    <SvgIcon className={className}>
      <path d="m9 18 6-6-6-6" />
    </SvgIcon>
  );
}

export function IconClose({ className }: IconProps) {
  return (
    <SvgIcon className={className}>
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </SvgIcon>
  );
}

export function IconImage({ className }: IconProps) {
  return (
    <SvgIcon className={className}>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <circle cx="8.5" cy="9.5" r="1.5" />
      <path d="m21 15-4.5-4.5L7 20" />
    </SvgIcon>
  );
}

"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import { Role } from "@prisma/client";
import { cx } from "@/lib/utils";
import { Badge, type BadgeColor } from "@/components/ui/Badge";
import {
  IconDashboard,
  IconGrading,
  IconInput,
  IconLogo,
  IconLogout,
  IconTable,
  IconUsers,
} from "@/components/icons";

export const ROLE_LABEL: Record<Role, string> = {
  ADMIN: "Admin",
  OPERATOR: "Operator",
  VIEWER: "Viewer",
};

export const ROLE_COLOR: Record<Role, BadgeColor> = {
  ADMIN: "brand",
  OPERATOR: "green",
  VIEWER: "slate",
};

type NavChild = { key: string; label: string; path: string; roles: readonly Role[] };
type NavItem = {
  key: string;
  label: string;
  icon: typeof IconDashboard;
  path: string;
  roles: readonly Role[];
  children?: NavChild[];
};

const NAV: readonly NavItem[] = [
  { key: "dashboard", label: "Dashboard", icon: IconDashboard, path: "/", roles: [Role.ADMIN, Role.OPERATOR, Role.VIEWER] },
  { key: "input", label: "Input Data", icon: IconInput, path: "/input", roles: [Role.ADMIN, Role.OPERATOR] },
  {
    key: "grading",
    label: "Detail Grading",
    icon: IconGrading,
    path: "/grading",
    roles: [Role.ADMIN, Role.OPERATOR, Role.VIEWER],
    children: [
      { key: "grading-kode", label: "Grading per Kode", path: "/grading-kode", roles: [Role.ADMIN, Role.OPERATOR, Role.VIEWER] },
      { key: "grading-proses", label: "Grading per Proses", path: "/grading-proses", roles: [Role.ADMIN, Role.OPERATOR, Role.VIEWER] },
    ],
  },
  { key: "preview", label: "Preview Data", icon: IconTable, path: "/preview", roles: [Role.ADMIN, Role.OPERATOR, Role.VIEWER] },
  { key: "users", label: "Manajemen User", icon: IconUsers, path: "/admin/users", roles: [Role.ADMIN] },
];

const TITLES: Record<string, { title: string; subtitle: string }> = {
  "/": { title: "Dashboard Produksi", subtitle: "KPI harian, mingguan, bulanan dari seluruh shift" },
  "/input": { title: "Input Data", subtitle: "Paste dari Excel · parse otomatis · bulk insert" },
  "/grading": {
    title: "Detail Grading",
    subtitle: "Filter data produksi untuk melihat agregasi grading + nama cacat",
  },
  "/grading-kode": {
    title: "Grading per Kode",
    subtitle: "Agregasi seluruh produksi per kode + cacat dominan (top 1)",
  },
  "/grading-proses": {
    title: "Detail Grading Berdasarkan Proses",
    subtitle: "Filter data grading berdasarkan proses finishing (RELAX/HEATSETT/DYEING/RESIN)",
  },
  "/preview": { title: "Preview Data", subtitle: "Filter, sort, edit, dan export data produksi" },
  "/admin/users": { title: "Manajemen User", subtitle: "Kelola akun pengguna sistem" },
};

export function ProtectedShell({
  session,
  children,
}: {
  session: { id: string; name: string; role: Role };
  children: ReactNode;
}) {
  const pathname = usePathname() ?? "/";
  const router = useRouter();
  const meta = TITLES[pathname] ?? TITLES["/"];

  const handleLogout = async () => {
    await signOut({ redirect: false });
    router.replace("/login");
  };

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar session={session} pathname={pathname} onLogout={handleLogout} />
      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="h-14 bg-white border-b border-slate-200 px-6 flex items-center justify-between shrink-0">
          <div>
            <h1 className="text-[15px] font-semibold text-slate-900 leading-tight">
              {meta?.title}
            </h1>
            {meta?.subtitle ? (
              <div className="text-[12px] text-slate-500 mt-0.5">{meta.subtitle}</div>
            ) : null}
          </div>
          <div className="flex items-center gap-2">
            <Badge color="brand">Role: {ROLE_LABEL[session.role]}</Badge>
          </div>
        </header>
        <main className="flex-1 overflow-y-auto bg-slate-50">{children}</main>
      </div>
    </div>
  );
}

function Sidebar({
  session,
  pathname,
  onLogout,
}: {
  session: { id: string; name: string; role: Role };
  pathname: string;
  onLogout: () => void;
}) {
  const isActive = (path: string): boolean => {
    if (path === "/") return pathname === "/";
    return pathname === path || pathname.startsWith(path + "/");
  };

  const items = NAV.filter((n) => n.roles.includes(session.role));
  const initials = session.name
    .split(" ")
    .map((x) => x[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("");

  return (
    <aside className="w-[240px] shrink-0 bg-white ring-1 ring-slate-200 flex flex-col h-full">
      <div className="px-4 py-4 flex items-center gap-2.5 border-b border-slate-100">
        <span className="w-8 h-8 rounded-lg bg-slate-900 text-white grid place-items-center">
          <IconLogo size={18} />
        </span>
        <div className="leading-tight">
          <div className="font-semibold text-slate-900 text-[14px]">TextileFlow</div>
          <div className="text-[10px] text-slate-500">Produksi Tekstil v1.0</div>
        </div>
      </div>

      <nav className="flex-1 p-2 space-y-0.5 overflow-y-auto">
        <div className="text-[10px] uppercase tracking-wide text-slate-400 font-semibold px-3 py-2">
          Menu
        </div>
        {items.map((item) => {
          const children = (item.children ?? []).filter((c) => c.roles.includes(session.role));
          const childActive = children.some((c) => isActive(c.path));
          const active = isActive(item.path);
          const Icon = item.icon;
          return (
            <div key={item.key}>
              <Link
                href={item.path}
                className={cx(
                  "w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-[13px] font-medium transition-colors",
                  active || childActive
                    ? "bg-brand-50 text-brand-700"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900",
                )}
              >
                <Icon
                  size={16}
                  className={cx(active || childActive ? "text-brand-600" : "text-slate-400")}
                />
                <span className="flex-1 text-left">{item.label}</span>
              </Link>
              {children.length > 0 && (active || childActive) ? (
                <div className="ml-[18px] my-0.5 pl-3 border-l border-slate-200 space-y-0.5">
                  {children.map((c) => {
                    const cActive = isActive(c.path);
                    return (
                      <Link
                        key={c.key}
                        href={c.path}
                        className={cx(
                          "block w-full text-left px-2.5 py-1.5 rounded-md text-[12.5px] transition-colors",
                          cActive
                            ? "text-brand-700 font-medium bg-brand-50/60"
                            : "text-slate-500 hover:text-slate-900 hover:bg-slate-50",
                        )}
                      >
                        {c.label}
                      </Link>
                    );
                  })}
                </div>
              ) : null}
            </div>
          );
        })}
      </nav>

      <div className="p-3 border-t border-slate-100">
        <div className="flex items-center gap-2.5 px-2 py-2">
          <div className="w-8 h-8 rounded-full bg-brand-100 text-brand-700 grid place-items-center text-[13px] font-semibold">
            {initials}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-[13px] font-medium text-slate-900 truncate">{session.name}</div>
            <div className="flex items-center gap-1.5 mt-0.5">
              <Badge color={ROLE_COLOR[session.role]} className="!py-0 !text-[10px]">
                {ROLE_LABEL[session.role]}
              </Badge>
            </div>
          </div>
          <button
            onClick={onLogout}
            title="Keluar"
            className="text-slate-400 hover:text-rose-600 p-1.5 rounded-md hover:bg-slate-50"
            aria-label="Keluar"
          >
            <IconLogout size={16} />
          </button>
        </div>
      </div>
    </aside>
  );
}

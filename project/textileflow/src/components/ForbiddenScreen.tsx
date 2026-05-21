"use client";

import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { IconX } from "@/components/icons";

export function ForbiddenScreen({ message }: { message?: string }) {
  return (
    <div className="h-full grid place-items-center p-12">
      <div className="text-center max-w-md">
        <div className="w-14 h-14 rounded-full bg-rose-50 text-rose-600 grid place-items-center mx-auto">
          <IconX size={24} />
        </div>
        <h2 className="mt-4 text-[18px] font-semibold text-slate-900">Akses ditolak</h2>
        <p className="mt-1.5 text-[13px] text-slate-500">
          {message ?? "Peran Anda tidak memiliki akses ke halaman ini."}
        </p>
        <Link href="/">
          <Button className="mt-5">Kembali ke Dashboard</Button>
        </Link>
      </div>
    </div>
  );
}

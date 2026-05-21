"use client";

import { SessionProvider } from "next-auth/react";
import type { ReactNode } from "react";
import { ConfirmHost, ToastHost } from "@/components/ui/Toast";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <SessionProvider>
      <ToastHost>
        <ConfirmHost>{children}</ConfirmHost>
      </ToastHost>
    </SessionProvider>
  );
}

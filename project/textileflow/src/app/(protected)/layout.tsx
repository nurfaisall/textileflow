import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { ProtectedShell } from "@/components/layout/ProtectedShell";
import { Providers } from "@/components/layout/Providers";

export default async function ProtectedLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.user) redirect("/login");

  return (
    <Providers>
      <ProtectedShell
        session={{
          id: session.user.id,
          name: session.user.name ?? session.user.email ?? "User",
          role: session.user.role,
        }}
      >
        {children}
      </ProtectedShell>
    </Providers>
  );
}

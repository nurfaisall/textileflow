import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { LoginForm } from "./LoginForm";
import { Providers } from "@/components/layout/Providers";

type SearchParams = { searchParams: Promise<{ callbackUrl?: string }> };

export default async function LoginPage({ searchParams }: SearchParams) {
  const session = await auth();
  if (session?.user) redirect("/");

  const params = await searchParams;
  return (
    <Providers>
      <LoginForm callbackUrl={params.callbackUrl ?? "/"} />
    </Providers>
  );
}

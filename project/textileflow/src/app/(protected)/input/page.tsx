import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { InputDataClient } from "./InputDataClient";

export default async function InputPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (session.user.role === "VIEWER") redirect("/");
  return <InputDataClient />;
}

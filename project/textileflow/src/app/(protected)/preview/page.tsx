import { PreviewClient } from "./PreviewClient";

type Search = { searchParams: Promise<{ table?: string }> };

export default async function PreviewPage({ searchParams }: Search) {
  const sp = await searchParams;
  const initialTable = sp.table === "zb" ? "zb" : "pd";
  return <PreviewClient initialTable={initialTable} />;
}

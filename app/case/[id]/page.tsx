import { notFound } from "next/navigation";
import { CaseView } from "@/components/case-view";
import { cases } from "@/lib/data/catalog";

export function generateStaticParams() {
  return cases.map((c) => ({ id: c.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const item = cases.find((c) => c.id === id);
  return { title: item ? `${item.name} — SKINOVA demo case` : "Case not found — SKINOVA" };
}

export default async function CasePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!cases.some((c) => c.id === id)) notFound();
  return <CaseView id={id} />;
}

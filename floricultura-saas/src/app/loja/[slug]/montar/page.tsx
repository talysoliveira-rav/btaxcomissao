import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getBuilder } from "@/lib/storefront";
import { parseConfig } from "@/lib/bouquet";
import { siteUrl } from "@/lib/site";
import { Builder } from "./builder";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const data = await getBuilder(slug);
  return { title: { absolute: data ? `Monte seu buquê · ${data.store.name}` : "Monte seu buquê" }, robots: { index: false } };
}

export default async function BuilderPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = await getBuilder(slug);
  if (!data || data.items.length === 0) notFound();
  // valores que vêm do banco passam pelos mesmos limites usados no cadastro
  const cfg = parseConfig({ ...data.config, enabled: true });
  return <Builder data={{ ...data, config: cfg }} baseUrl={await siteUrl()} />;
}

import { db } from "@/lib/db";
import { notFound } from "next/navigation";
import NewActionClient from "./NewActionClient";

export default async function NewActionPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string>>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const city = await db.city.findUnique({ where: { id: Number(id) } });
  if (!city) notFound();

  const prefill = sp.title
    ? {
        title: sp.title,
        sector: sp.sector,
        estimatedReduction: sp.estimatedReduction ? Number(sp.estimatedReduction) : undefined,
        status: sp.status,
        startYear: sp.startYear ? Number(sp.startYear) : undefined,
      }
    : {};

  return (
    <div className="max-w-5xl mx-auto p-6">
      <div className="mb-6">
        <a href={`/admin/cities/${city.id}`} className="text-sm text-gray-500 hover:text-gray-900">← Back to {city.name}</a>
        <h1 className="text-2xl font-bold text-gray-900 mt-2">New Climate Action</h1>
        {sp.title && (
          <p className="text-sm text-green-700 mt-1 bg-green-50 border border-green-200 rounded px-3 py-1.5 inline-block">
            Pre-filled from AI suggestion — review and edit before saving.
          </p>
        )}
      </div>
      <NewActionClient
        cityId={city.id}
        backHref={`/admin/cities/${city.id}`}
        isMockMode={!process.env.ANTHROPIC_API_KEY}
        prefill={prefill}
      />
    </div>
  );
}

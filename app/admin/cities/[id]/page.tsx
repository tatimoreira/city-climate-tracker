import { db } from "@/lib/db";
import Link from "next/link";
import { notFound } from "next/navigation";
import FilteredAdminActions from "@/app/components/FilteredAdminActions";

export default async function AdminCityPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const city = await db.city.findUnique({ where: { id: Number(id) }, include: { actions: true } });
  if (!city) notFound();

  return (
    <div className="max-w-5xl mx-auto p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <a href="/admin" className="text-sm text-gray-500 hover:text-gray-900">← All Cities</a>
          <h1 className="text-2xl font-bold text-gray-900 mt-1">{city.name}</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Baseline: {city.baselineEmissions.toLocaleString()} t CO₂/yr · Target: {city.targetYear}
          </p>
        </div>
        <div className="flex gap-2">
          <Link href={`/admin/cities/${city.id}/settings`} className="text-sm border border-gray-300 rounded px-3 py-2 hover:bg-gray-50">
            Edit City
          </Link>
          <Link href={`/admin/cities/${city.id}/import`} className="text-sm border border-gray-300 rounded px-3 py-2 hover:bg-gray-50">
            Import from Text
          </Link>
          <Link href={`/admin/cities/${city.id}/actions/new`} className="text-sm bg-green-600 text-white rounded px-3 py-2 hover:bg-green-700">
            + Add Action
          </Link>
          <Link href={`/cities/${city.id}`} className="text-sm text-gray-500 px-3 py-2 hover:text-gray-900">
            Public View →
          </Link>
        </div>
      </div>

      {city.actions.length === 0 ? (
        <p className="text-gray-500 text-sm">No actions yet. Add one or import from text.</p>
      ) : (
        <FilteredAdminActions actions={city.actions} cityId={city.id} />
      )}
    </div>
  );
}

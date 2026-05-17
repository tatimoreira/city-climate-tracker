import { db } from "@/lib/db";
import { updateCity } from "@/lib/actions";
import { notFound } from "next/navigation";

export default async function CitySettingsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const city = await db.city.findUnique({ where: { id: Number(id) } });
  if (!city) notFound();

  return (
    <div className="max-w-5xl mx-auto p-6">
      <div className="mb-6">
        <a href={`/admin/cities/${city.id}`} className="text-sm text-gray-500 hover:text-gray-900">← Back to {city.name}</a>
        <h1 className="text-2xl font-bold text-gray-900 mt-2">Edit City</h1>
      </div>

      <form action={updateCity} className="space-y-4 max-w-lg">
        <input type="hidden" name="id" value={city.id} />
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">City Name</label>
          <input
            name="name"
            required
            defaultValue={city.name}
            className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Baseline Annual Emissions (tons CO₂)</label>
          <input
            name="baselineEmissions"
            type="number"
            required
            min={0}
            defaultValue={city.baselineEmissions}
            className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Net Zero Target Year</label>
          <input
            name="targetYear"
            type="number"
            required
            min={2025}
            max={2100}
            defaultValue={city.targetYear}
            className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
          />
        </div>
        <div className="pt-2 flex gap-3">
          <button type="submit" className="bg-green-600 text-white px-4 py-2 rounded text-sm font-medium hover:bg-green-700">
            Save
          </button>
          <a href={`/admin/cities/${city.id}`} className="px-4 py-2 text-sm text-gray-600 hover:text-gray-900">Cancel</a>
        </div>
      </form>
    </div>
  );
}

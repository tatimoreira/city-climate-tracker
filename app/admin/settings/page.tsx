import { db } from "@/lib/db";
import { upsertCity } from "@/lib/actions";

export default async function SettingsPage() {
  const city = await db.city.findFirst();

  return (
    <div className="max-w-5xl mx-auto p-6">
      <div className="mb-6">
        <a href="/admin" className="text-sm text-gray-500 hover:text-gray-900">← Back to Admin</a>
        <h1 className="text-2xl font-bold text-gray-900 mt-2">City Settings</h1>
      </div>

      <form action={upsertCity} className="space-y-4 max-w-lg">
        {city && <input type="hidden" name="id" value={city.id} />}

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">City Name</label>
          <input
            name="name"
            required
            defaultValue={city?.name ?? ""}
            className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Baseline Annual Emissions (tons CO₂)
          </label>
          <input
            name="baselineEmissions"
            type="number"
            required
            min={0}
            defaultValue={city?.baselineEmissions ?? ""}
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
            defaultValue={city?.targetYear ?? 2050}
            className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
          />
        </div>

        <div className="pt-2">
          <button
            type="submit"
            className="bg-green-600 text-white px-4 py-2 rounded text-sm font-medium hover:bg-green-700"
          >
            Save
          </button>
        </div>
      </form>
    </div>
  );
}

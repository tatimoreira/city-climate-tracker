import { db } from "@/lib/db";
import Link from "next/link";
import SignOutButton from "@/app/components/SignOutButton";
import DeleteCityButton from "@/app/components/DeleteCityButton";

const SECTOR_COLORS: Record<string, string> = {
  transport: "bg-blue-500",
  energy: "bg-yellow-500",
  buildings: "bg-orange-500",
  waste: "bg-red-500",
  "land use": "bg-green-500",
};

export default async function AdminPage() {
  const cities = await db.city.findMany({ include: { actions: true } });

  return (
    <div className="max-w-5xl mx-auto p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Admin — Cities</h1>
          <p className="text-sm text-gray-500 mt-1">Manage cities and their climate actions</p>
        </div>
        <div className="flex gap-2 items-center">
          <Link href="/admin/cities/new" className="text-sm bg-green-600 text-white rounded px-3 py-2 hover:bg-green-700">
            + New City
          </Link>
          <Link href="/" className="text-sm text-gray-500 px-3 py-2 hover:text-gray-900">
            Public View →
          </Link>
          <SignOutButton />
        </div>
      </div>

      {cities.length === 0 && (
        <div className="bg-yellow-50 border border-yellow-200 rounded p-4 text-sm text-yellow-800">
          No cities yet. Create one to get started.
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {cities.map((city) => {
          const total = city.actions.reduce((s, a) => s + a.estimatedReduction, 0);
          const pct = Math.min(100, (total / city.baselineEmissions) * 100);
          const yearsLeft = city.targetYear - new Date().getFullYear();
          const onTrack = total >= city.baselineEmissions / Math.max(yearsLeft, 1);
          const sectors = [...new Set(city.actions.map((a) => a.sector))];

          const statusCounts = {
            completed: city.actions.filter((a) => a.status === "completed").length,
            in_progress: city.actions.filter((a) => a.status === "in_progress").length,
            planned: city.actions.filter((a) => a.status === "planned").length,
          };

          return (
            <div
              key={city.id}
              className={`bg-white border border-gray-200 rounded-lg p-5 transition-all hover:shadow-sm group ${onTrack ? "hover:border-green-400" : "hover:border-red-400"}`}
            >
              {/* Header */}
              <div className="flex items-start justify-between mb-3">
                <Link
                  href={`/admin/cities/${city.id}`}
                  className={`text-lg font-bold text-gray-900 hover:underline ${onTrack ? "group-hover:text-green-700" : "group-hover:text-red-700"}`}
                >
                  {city.name}
                </Link>
                <span className={`text-xs font-medium px-2 py-0.5 rounded ${onTrack ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>
                  {onTrack ? "On track" : "Off track"}
                </span>
              </div>

              {/* Meta */}
              <p className="text-xs text-gray-400 mb-3">
                Target: {city.targetYear} · Baseline: {(city.baselineEmissions / 1_000).toLocaleString()}k t CO₂/yr
              </p>

              {/* Progress bar */}
              <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden mb-3">
                <div
                  className={`h-2 rounded-full ${onTrack ? "bg-green-500" : "bg-red-400"}`}
                  style={{ width: `${pct}%` }}
                />
              </div>
              <p className="text-xs text-gray-500 mb-3">
                {(total / 1_000).toLocaleString()}k t/yr planned reduction ({pct.toFixed(1)}%)
              </p>

              {/* Status chips */}
              <div className="flex gap-2 mb-3">
                <span className="flex items-center gap-1 text-xs text-green-700 bg-green-50 border border-green-200 rounded px-2 py-0.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-green-500" />{statusCounts.completed} completed
                </span>
                <span className="flex items-center gap-1 text-xs text-blue-700 bg-blue-50 border border-blue-200 rounded px-2 py-0.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />{statusCounts.in_progress} in progress
                </span>
                <span className="flex items-center gap-1 text-xs text-gray-600 bg-gray-50 border border-gray-200 rounded px-2 py-0.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-gray-400" />{statusCounts.planned} planned
                </span>
              </div>

              {/* Sector summary */}
              <div className="flex flex-wrap gap-x-3 gap-y-1 mb-4">
                {sectors.map((sector) => (
                  <span key={sector} className="flex items-center gap-1">
                    <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${SECTOR_COLORS[sector] ?? "bg-gray-400"}`} />
                    <span className="text-xs text-gray-500 capitalize">{sector}</span>
                  </span>
                ))}
              </div>

              {/* Admin actions */}
              <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                <Link
                  href={`/admin/cities/${city.id}`}
                  className="text-sm font-medium text-blue-600 hover:underline"
                >
                  Manage actions →
                </Link>
                <DeleteCityButton id={city.id} name={city.name} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

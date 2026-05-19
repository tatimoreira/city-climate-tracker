import { db } from "@/lib/db";
import Link from "next/link";

const SECTOR_COLORS: Record<string, string> = {
  transport: "bg-blue-500",
  energy: "bg-yellow-500",
  buildings: "bg-orange-500",
  waste: "bg-red-500",
  "land use": "bg-green-500",
};

export default async function HomePage() {
  const cities = await db.city.findMany({ include: { actions: true } });

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">City Climate Tracker</h1>
          <p className="text-gray-500 mt-1">Track climate actions and net zero progress across cities</p>
        </div>
        <Link href="/admin" className="text-sm text-gray-500 border border-gray-300 rounded px-3 py-2 hover:bg-gray-50">
          Admin →
        </Link>
      </div>

      {cities.length === 0 && (
        <p className="text-gray-400 text-sm">No cities configured yet.</p>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {cities.map((city) => {
          const total = city.actions.reduce((s, a) => s + a.estimatedReduction, 0);
          const pct = Math.min(100, (total / city.baselineEmissions) * 100);
          const yearsLeft = city.targetYear - new Date().getFullYear();
          const onTrack = total >= city.baselineEmissions / Math.max(yearsLeft, 1);

          const sectors = [...new Set(city.actions.map((a) => a.sector))];

          return (
            <Link
              key={city.id}
              href={`/cities/${city.id}`}
              className={`bg-white border border-gray-200 rounded-lg p-5 hover:shadow-sm transition-all group ${onTrack ? "hover:border-green-400" : "hover:border-red-400"}`}
            >
              <div className="flex items-start justify-between mb-3">
                <h2 className={`text-lg font-bold text-gray-900 ${onTrack ? "group-hover:text-green-700" : "group-hover:text-red-700"}`}>{city.name}</h2>
                <span className={`text-xs font-medium px-2 py-0.5 rounded ${onTrack ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>
                  {onTrack ? "On track" : "Off track"}
                </span>
              </div>

              <p className="text-xs text-gray-400 mb-3">
                Target: {city.targetYear} · Baseline: {(city.baselineEmissions / 1_000).toLocaleString()}k t CO₂/yr
              </p>

              <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden mb-3">
                <div
                  className={`h-2 rounded-full ${onTrack ? "bg-green-500" : "bg-red-400"}`}
                  style={{ width: `${pct}%` }}
                />
              </div>

              <p className="text-xs text-gray-500 mb-3">
                {(total / 1_000).toLocaleString()}k t/yr planned reduction ({pct.toFixed(1)}%)
              </p>

              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-xs text-gray-500">{city.actions.length} actions ·</span>
                {sectors.map((sector, i) => (
                  <span key={sector} className="flex items-center gap-1">
                    <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${SECTOR_COLORS[sector] ?? "bg-gray-400"}`} />
                    <span className="text-xs text-gray-500 capitalize">{sector}{i < sectors.length - 1 ? " ·" : ""}</span>
                  </span>
                ))}
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

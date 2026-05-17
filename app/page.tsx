import { db } from "@/lib/db";
import Link from "next/link";

const SECTORS = ["transport", "energy", "buildings", "waste", "land use"] as const;

const SECTOR_COLORS: Record<string, string> = {
  transport: "bg-blue-500",
  energy: "bg-yellow-500",
  buildings: "bg-orange-500",
  waste: "bg-red-500",
  "land use": "bg-green-500",
};

const SECTOR_LABEL_COLORS: Record<string, string> = {
  transport: "bg-blue-100 text-blue-800",
  energy: "bg-yellow-100 text-yellow-800",
  buildings: "bg-orange-100 text-orange-800",
  waste: "bg-red-100 text-red-800",
  "land use": "bg-green-100 text-green-800",
};

const STATUS_COLORS: Record<string, string> = {
  planned: "bg-gray-100 text-gray-700",
  in_progress: "bg-blue-100 text-blue-700",
  completed: "bg-green-100 text-green-700",
};

export default async function PublicPage() {
  const city = await db.city.findFirst({ include: { actions: true } });

  if (!city) {
    return (
      <div className="max-w-4xl mx-auto p-6 text-center mt-20">
        <p className="text-gray-500">No city data available yet.</p>
      </div>
    );
  }

  const totalReduction = city.actions.reduce((s, a) => s + a.estimatedReduction, 0);
  const progressPct = Math.min(100, (totalReduction / city.baselineEmissions) * 100);
  const currentYear = new Date().getFullYear();
  const yearsLeft = city.targetYear - currentYear;
  const requiredReductionPerYear = city.baselineEmissions / Math.max(yearsLeft, 1);
  const onTrack = totalReduction >= requiredReductionPerYear;

  const bySector = SECTORS.map((sector) => {
    const sectorActions = city.actions.filter((a) => a.sector === sector);
    const reduction = sectorActions.reduce((s, a) => s + a.estimatedReduction, 0);
    return { sector, reduction, count: sectorActions.length };
  }).filter((s) => s.count > 0);

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">{city.name}</h1>
          <p className="text-gray-500 mt-1">Climate Action Tracker · Public Dashboard</p>
        </div>
        <Link href="/admin" className="text-sm text-gray-500 border border-gray-300 rounded px-3 py-2 hover:bg-gray-50">
          Admin →
        </Link>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        <div className="bg-white border border-gray-200 rounded-lg p-4">
          <p className="text-xs text-gray-500 uppercase tracking-wide font-medium">Baseline Emissions</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">{(city.baselineEmissions / 1_000).toLocaleString()}k</p>
          <p className="text-xs text-gray-400">tons CO₂/year</p>
        </div>
        <div className="bg-white border border-gray-200 rounded-lg p-4">
          <p className="text-xs text-gray-500 uppercase tracking-wide font-medium">Total Planned Reduction</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">{(totalReduction / 1_000).toLocaleString()}k</p>
          <p className="text-xs text-gray-400">tons CO₂/year · {progressPct.toFixed(1)}% of baseline</p>
        </div>
        <div className={`border rounded-lg p-4 ${onTrack ? "bg-green-50 border-green-200" : "bg-red-50 border-red-200"}`}>
          <p className={`text-xs uppercase tracking-wide font-medium ${onTrack ? "text-green-600" : "text-red-600"}`}>
            Net Zero Target
          </p>
          <p className={`text-2xl font-bold mt-1 ${onTrack ? "text-green-800" : "text-red-800"}`}>
            {city.targetYear}
          </p>
          <p className={`text-xs mt-1 font-medium ${onTrack ? "text-green-700" : "text-red-700"}`}>
            {onTrack ? "On track" : "Needs more action"} · {yearsLeft} years left
          </p>
        </div>
      </div>

      {/* Progress bar */}
      <div className="bg-white border border-gray-200 rounded-lg p-4 mb-8">
        <div className="flex justify-between text-xs text-gray-500 mb-2">
          <span>Progress toward net zero</span>
          <span>{progressPct.toFixed(1)}%</span>
        </div>
        <div className="w-full bg-gray-100 rounded-full h-4 overflow-hidden">
          <div
            className={`h-4 rounded-full transition-all ${onTrack ? "bg-green-500" : "bg-red-400"}`}
            style={{ width: `${progressPct}%` }}
          />
        </div>
        <div className="flex justify-between text-xs text-gray-400 mt-1">
          <span>0</span>
          <span>{(city.baselineEmissions / 1_000).toLocaleString()}k tons (baseline)</span>
        </div>
      </div>

      {/* Sector breakdown */}
      <div className="bg-white border border-gray-200 rounded-lg p-4 mb-8">
        <h2 className="text-sm font-semibold text-gray-700 mb-4 uppercase tracking-wide">Reduction by Sector</h2>
        <div className="space-y-3">
          {bySector.map(({ sector, reduction }) => {
            const pct = totalReduction > 0 ? (reduction / totalReduction) * 100 : 0;
            return (
              <div key={sector}>
                <div className="flex justify-between text-sm mb-1">
                  <span className="capitalize font-medium text-gray-700">{sector}</span>
                  <span className="text-gray-500 tabular-nums">{reduction.toLocaleString()} t ({pct.toFixed(0)}%)</span>
                </div>
                <div className="w-full bg-gray-100 rounded-full h-2.5 overflow-hidden">
                  <div
                    className={`h-2.5 rounded-full ${SECTOR_COLORS[sector] ?? "bg-gray-400"}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Actions list */}
      <div className="bg-white border border-gray-200 rounded-lg p-4">
        <h2 className="text-sm font-semibold text-gray-700 mb-4 uppercase tracking-wide">
          All Actions ({city.actions.length})
        </h2>
        {city.actions.length === 0 ? (
          <p className="text-sm text-gray-400">No actions yet.</p>
        ) : (
          <div className="divide-y divide-gray-100">
            {city.actions.map((a) => (
              <div key={a.id} className="py-3 flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-gray-900">{a.title}</p>
                  <p className="text-xs text-gray-400 mt-0.5">Started {a.startYear}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className={`px-2 py-0.5 rounded text-xs font-medium ${SECTOR_LABEL_COLORS[a.sector] ?? "bg-gray-100 text-gray-700"}`}>
                    {a.sector}
                  </span>
                  <span className={`px-2 py-0.5 rounded text-xs font-medium ${STATUS_COLORS[a.status] ?? "bg-gray-100"}`}>
                    {a.status.replace("_", " ")}
                  </span>
                  <span className="text-xs tabular-nums text-gray-600 font-medium">
                    {a.estimatedReduction.toLocaleString()} t/yr
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

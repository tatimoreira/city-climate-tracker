import { db } from "@/lib/db";
import Link from "next/link";
import { notFound } from "next/navigation";
import EmissionsChart from "@/app/components/EmissionsChart";
import FilteredPublicActions from "@/app/components/FilteredPublicActions";

const SECTORS = ["transport", "energy", "buildings", "waste", "land use"] as const;

const SECTOR_COLORS: Record<string, string> = {
  transport: "bg-blue-500",
  energy: "bg-yellow-500",
  buildings: "bg-orange-500",
  waste: "bg-red-500",
  "land use": "bg-green-500",
};


export default async function CityDashboardPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const city = await db.city.findUnique({ where: { id: Number(id) }, include: { actions: true } });
  if (!city) notFound();

  const totalReduction = city.actions.reduce((s, a) => s + a.estimatedReduction, 0);
  const progressPct = Math.min(100, (totalReduction / city.baselineEmissions) * 100);
  const yearsLeft = city.targetYear - new Date().getFullYear();
  const onTrack = totalReduction >= city.baselineEmissions / Math.max(yearsLeft, 1);

  const bySector = SECTORS.map((sector) => {
    const reduction = city.actions.filter((a) => a.sector === sector).reduce((s, a) => s + a.estimatedReduction, 0);
    const count = city.actions.filter((a) => a.sector === sector).length;
    return { sector, reduction, count };
  }).filter((s) => s.count > 0);

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="flex items-center justify-between mb-8">
        <div>
          <Link href="/" className="text-sm text-gray-400 hover:text-gray-600">← All Cities</Link>
          <h1 className="text-3xl font-bold text-gray-900 mt-1">{city.name}</h1>
          <p className="text-gray-500 mt-1">Climate Action Tracker · Public Dashboard</p>
        </div>
        <Link href="/admin" className="text-sm text-gray-500 border border-gray-300 rounded px-3 py-2 hover:bg-gray-50">
          Admin →
        </Link>
      </div>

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
          <p className={`text-2xl font-bold mt-1 ${onTrack ? "text-green-800" : "text-red-800"}`}>{city.targetYear}</p>
          <p className={`text-xs mt-1 font-medium ${onTrack ? "text-green-700" : "text-red-700"}`}>
            {onTrack ? "On track" : "Needs more action"} · {yearsLeft} years left
          </p>
        </div>
      </div>

      <div className="bg-white border border-gray-200 rounded-lg p-4 mb-8">
        <div className="flex justify-between text-xs text-gray-500 mb-2">
          <span>Progress toward net zero</span>
          <span>{progressPct.toFixed(1)}%</span>
        </div>
        <div className="w-full bg-gray-100 rounded-full h-4 overflow-hidden">
          <div className={`h-4 rounded-full ${onTrack ? "bg-green-500" : "bg-red-400"}`} style={{ width: `${progressPct}%` }} />
        </div>
        <div className="flex justify-between text-xs text-gray-400 mt-1">
          <span>0</span>
          <span>{(city.baselineEmissions / 1_000).toLocaleString()}k tons (baseline)</span>
        </div>
      </div>

      <EmissionsChart
        baselineEmissions={city.baselineEmissions}
        targetYear={city.targetYear}
        actions={city.actions}
      />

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
                  <div className={`h-2.5 rounded-full ${SECTOR_COLORS[sector] ?? "bg-gray-400"}`} style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <FilteredPublicActions actions={city.actions} />
    </div>
  );
}

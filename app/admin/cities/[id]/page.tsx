import { db } from "@/lib/db";
import Link from "next/link";
import { notFound } from "next/navigation";
import FilteredAdminActions from "@/app/components/FilteredAdminActions";
import SuggestActionsButton from "@/app/components/SuggestActionsButton";

export default async function AdminCityPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const city = await db.city.findUnique({ where: { id: Number(id) }, include: { actions: true } });
  if (!city) notFound();

  const totalReduction = city.actions.reduce((s, a) => s + a.estimatedReduction, 0);
  const yearsLeft = city.targetYear - new Date().getFullYear();
  const requiredPerYear = city.baselineEmissions / Math.max(yearsLeft, 1);
  const onTrack = totalReduction >= requiredPerYear;
  const gap = Math.round(requiredPerYear - totalReduction);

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
          <Link href={`/admin/cities/${city.id}/actions/new`} className="text-sm bg-green-600 text-white rounded px-3 py-2 hover:bg-green-700">
            + Add Action
          </Link>
          <Link href={`/cities/${city.id}`} className="text-sm text-gray-500 px-3 py-2 hover:text-gray-900">
            Public View →
          </Link>
        </div>
      </div>

      {/* Off-track AI suggestion banner */}
      {!onTrack && (
        <SuggestActionsButton
          cityId={city.id}
          gap={gap}
          isMockMode={!process.env.ANTHROPIC_API_KEY}
        />
      )}

      {city.actions.length === 0 ? (
        <p className="text-gray-500 text-sm">No actions yet. Add one or import from text.</p>
      ) : (
        <>
          {/* Status summary */}
          <div className="flex gap-3 mb-5">
            {(["completed", "in_progress", "planned"] as const).map((s) => {
              const count = city.actions.filter((a) => a.status === s).length;
              const styles = {
                completed: { bar: "bg-green-500", bg: "bg-green-50", text: "text-green-700", border: "border-green-200" },
                in_progress: { bar: "bg-blue-500", bg: "bg-blue-50", text: "text-blue-700", border: "border-blue-200" },
                planned: { bar: "bg-gray-400", bg: "bg-gray-50", text: "text-gray-600", border: "border-gray-200" },
              }[s];
              return (
                <div key={s} className={`flex items-center gap-2.5 border rounded-lg px-4 py-2.5 ${styles.bg} ${styles.border}`}>
                  <span className={`w-2 h-2 rounded-full flex-shrink-0 ${styles.bar}`} />
                  <span className={`text-sm font-semibold ${styles.text}`}>{count}</span>
                  <span className={`text-xs ${styles.text}`}>{s.replace("_", " ")}</span>
                </div>
              );
            })}
          </div>

          <FilteredAdminActions actions={city.actions} cityId={city.id} />
        </>
      )}
    </div>
  );
}

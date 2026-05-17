import { db } from "@/lib/db";
import { deleteAction } from "@/lib/actions";
import Link from "next/link";

const SECTOR_COLORS: Record<string, string> = {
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

export default async function AdminPage() {
  const city = await db.city.findFirst({ include: { actions: true } });

  return (
    <div className="max-w-5xl mx-auto p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            {city ? city.name : "No City Configured"}
          </h1>
          {city && (
            <p className="text-sm text-gray-500 mt-1">
              Baseline: {city.baselineEmissions.toLocaleString()} t CO₂/yr · Target year: {city.targetYear}
            </p>
          )}
        </div>
        <div className="flex gap-2">
          <Link href="/admin/settings" className="text-sm border border-gray-300 rounded px-3 py-2 hover:bg-gray-50">
            {city ? "Edit City" : "Set Up City"}
          </Link>
          {city && (
            <>
              <Link href="/admin/import" className="text-sm border border-gray-300 rounded px-3 py-2 hover:bg-gray-50">
                Import from Text
              </Link>
              <Link href="/admin/actions/new" className="text-sm bg-green-600 text-white rounded px-3 py-2 hover:bg-green-700">
                + Add Action
              </Link>
            </>
          )}
          <Link href="/" className="text-sm text-gray-500 px-3 py-2 hover:text-gray-900">
            Public View →
          </Link>
        </div>
      </div>

      {!city && (
        <div className="bg-yellow-50 border border-yellow-200 rounded p-4 text-sm text-yellow-800">
          Set up a city first to start adding climate actions.
        </div>
      )}

      {city && city.actions.length === 0 && (
        <p className="text-gray-500 text-sm">No actions yet. Add one or import from text.</p>
      )}

      {city && city.actions.length > 0 && (
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr className="border-b border-gray-200 text-left text-gray-500 text-xs uppercase tracking-wide">
              <th className="pb-2 pr-4 font-medium">Title</th>
              <th className="pb-2 pr-4 font-medium">Sector</th>
              <th className="pb-2 pr-4 font-medium text-right">CO₂ Reduction</th>
              <th className="pb-2 pr-4 font-medium">Status</th>
              <th className="pb-2 pr-4 font-medium">Start</th>
              <th className="pb-2 font-medium"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {city.actions.map((a) => (
              <tr key={a.id} className="hover:bg-gray-50">
                <td className="py-3 pr-4 font-medium text-gray-900">{a.title}</td>
                <td className="py-3 pr-4">
                  <span className={`px-2 py-0.5 rounded text-xs font-medium ${SECTOR_COLORS[a.sector] ?? "bg-gray-100 text-gray-700"}`}>
                    {a.sector}
                  </span>
                </td>
                <td className="py-3 pr-4 text-right tabular-nums">{a.estimatedReduction.toLocaleString()} t</td>
                <td className="py-3 pr-4">
                  <span className={`px-2 py-0.5 rounded text-xs font-medium ${STATUS_COLORS[a.status] ?? "bg-gray-100"}`}>
                    {a.status.replace("_", " ")}
                  </span>
                </td>
                <td className="py-3 pr-4 text-gray-500">{a.startYear}</td>
                <td className="py-3 text-right">
                  <Link href={`/admin/actions/${a.id}/edit`} className="text-blue-600 hover:underline mr-3">
                    Edit
                  </Link>
                  <form action={deleteAction} className="inline">
                    <input type="hidden" name="id" value={a.id} />
                    <button type="submit" className="text-red-500 hover:underline" onClick={(e) => { if (!confirm("Delete this action?")) e.preventDefault(); }}>
                      Delete
                    </button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-gray-200">
              <td colSpan={2} className="pt-3 text-xs text-gray-500 uppercase tracking-wide font-medium">Total</td>
              <td className="pt-3 text-right font-semibold tabular-nums">
                {city.actions.reduce((s, a) => s + a.estimatedReduction, 0).toLocaleString()} t
              </td>
              <td colSpan={3} />
            </tr>
          </tfoot>
        </table>
      )}
    </div>
  );
}

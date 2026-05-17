import { db } from "@/lib/db";
import Link from "next/link";
import SignOutButton from "@/app/components/SignOutButton";
import DeleteCityButton from "@/app/components/DeleteCityButton";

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

      {cities.length > 0 && (
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr className="border-b border-gray-200 text-left text-xs text-gray-500 uppercase tracking-wide">
              <th className="pb-2 pr-4 font-medium">City</th>
              <th className="pb-2 pr-4 font-medium text-right">Baseline</th>
              <th className="pb-2 pr-4 font-medium">Target</th>
              <th className="pb-2 pr-4 font-medium text-right">Actions</th>
              <th className="pb-2 font-medium"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {cities.map((city) => (
              <tr key={city.id} className="hover:bg-gray-50">
                <td className="py-3 pr-4 font-medium text-gray-900">{city.name}</td>
                <td className="py-3 pr-4 text-right tabular-nums text-gray-600">
                  {(city.baselineEmissions / 1_000).toLocaleString()}k t/yr
                </td>
                <td className="py-3 pr-4 text-gray-600">{city.targetYear}</td>
                <td className="py-3 pr-4 text-right text-gray-600">{city.actions.length}</td>
                <td className="py-3 text-right">
                  <Link href={`/admin/cities/${city.id}`} className="text-blue-600 hover:underline mr-3">
                    Manage
                  </Link>
                  <DeleteCityButton id={city.id} name={city.name} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

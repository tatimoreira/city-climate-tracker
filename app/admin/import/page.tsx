import { db } from "@/lib/db";
import { redirect } from "next/navigation";
import ImportClient from "./ImportClient";

export default async function ImportPage() {
  const city = await db.city.findFirst();
  if (!city) redirect("/admin/settings");

  return (
    <div className="max-w-5xl mx-auto p-6">
      <div className="mb-6">
        <a href="/admin" className="text-sm text-gray-500 hover:text-gray-900">← Back to Admin</a>
        <h1 className="text-2xl font-bold text-gray-900 mt-2">Import Action from Text</h1>
        <p className="text-sm text-gray-500 mt-1">
          Paste a paragraph from a policy document or meeting notes. Claude will extract a structured action for you to review.
        </p>
      </div>
      <ImportClient cityId={city.id} />
    </div>
  );
}

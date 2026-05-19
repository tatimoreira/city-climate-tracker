import { db } from "@/lib/db";
import { notFound } from "next/navigation";
import ImportClient from "./ImportClient";

const isMockMode = !process.env.ANTHROPIC_API_KEY;

export default async function ImportPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const city = await db.city.findUnique({ where: { id: Number(id) } });
  if (!city) notFound();

  return (
    <div className="max-w-5xl mx-auto p-6">
      <div className="mb-6">
        <a href={`/admin/cities/${city.id}`} className="text-sm text-gray-500 hover:text-gray-900">← Back to {city.name}</a>
        <h1 className="text-2xl font-bold text-gray-900 mt-2">Import Action from Text</h1>
        <p className="text-sm text-gray-500 mt-1">
          Paste a paragraph from a policy document or meeting notes. Claude will extract a structured action for you to review.
        </p>
        {isMockMode && (
          <div className="mt-3 bg-yellow-50 border border-yellow-200 rounded p-3 text-sm text-yellow-800">
            <strong>Demo mode</strong> — no <code>ANTHROPIC_API_KEY</code> is set. Extraction uses keyword matching to simulate the AI response so the full UI flow can be tested. Set a real API key to enable live Claude extraction.
          </div>
        )}
      </div>
      <ImportClient cityId={city.id} />
    </div>
  );
}

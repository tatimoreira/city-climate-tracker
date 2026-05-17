"use client";

import { useState } from "react";
import { importAction } from "@/lib/actions";

const SECTORS = ["transport", "energy", "buildings", "waste", "land use"] as const;
const STATUSES = ["planned", "in_progress", "completed"] as const;

type Extracted = {
  title: string;
  sector: string;
  estimatedReduction: number;
  status: string;
  startYear: number;
};

export default function ImportClient({ cityId }: { cityId: number }) {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [extracted, setExtracted] = useState<Extracted | null>(null);

  async function handleExtract() {
    setLoading(true);
    setError(null);
    setExtracted(null);
    try {
      const res = await fetch("/api/extract-action", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Extraction failed");
      setExtracted(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6 max-w-lg">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Source Text</label>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={6}
          placeholder="Paste a paragraph describing a climate initiative…"
          className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 resize-y"
        />
      </div>

      <button
        onClick={handleExtract}
        disabled={loading || !text.trim()}
        className="bg-green-600 text-white px-4 py-2 rounded text-sm font-medium hover:bg-green-700 disabled:opacity-50"
      >
        {loading ? "Extracting…" : "Extract with AI"}
      </button>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {extracted && (
        <div className="border border-gray-200 rounded p-4 space-y-4 bg-white">
          <p className="text-sm font-medium text-gray-700">Review and edit before saving:</p>
          <form action={importAction} className="space-y-3">
            <input type="hidden" name="cityId" value={cityId} />

            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Title</label>
              <input
                name="title"
                required
                defaultValue={extracted.title}
                className="w-full border border-gray-300 rounded px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Sector</label>
              <select
                name="sector"
                defaultValue={extracted.sector}
                className="w-full border border-gray-300 rounded px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
              >
                {SECTORS.map((s) => (
                  <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">
                Estimated CO₂ Reduction (tons/year)
              </label>
              <input
                name="estimatedReduction"
                type="number"
                required
                min={0}
                defaultValue={extracted.estimatedReduction}
                className="w-full border border-gray-300 rounded px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Status</label>
              <select
                name="status"
                defaultValue={extracted.status}
                className="w-full border border-gray-300 rounded px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>{s.replace("_", " ").replace(/^\w/, (c) => c.toUpperCase())}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Start Year</label>
              <input
                name="startYear"
                type="number"
                required
                min={2000}
                max={2100}
                defaultValue={extracted.startYear}
                className="w-full border border-gray-300 rounded px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
              />
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="submit"
                className="bg-green-600 text-white px-4 py-2 rounded text-sm font-medium hover:bg-green-700"
              >
                Save Action
              </button>
              <button
                type="button"
                onClick={() => setExtracted(null)}
                className="px-4 py-2 text-sm text-gray-600 hover:text-gray-900"
              >
                Discard
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

"use client";

import { useState } from "react";

type Suggestion = {
  title: string;
  sector: string;
  estimatedReduction: number;
  rationale: string;
  startYear: number;
};

const SECTOR_LABEL_COLORS: Record<string, string> = {
  transport: "bg-blue-100 text-blue-800",
  energy: "bg-yellow-100 text-yellow-800",
  buildings: "bg-orange-100 text-orange-800",
  waste: "bg-red-100 text-red-800",
  "land use": "bg-green-100 text-green-800",
};

export default function SuggestActionsButton({
  cityId,
  gap,
  isMockMode,
}: {
  cityId: number;
  gap: number;
  isMockMode: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<Suggestion[] | null>(null);

  async function handleSuggest() {
    setLoading(true);
    setError(null);
    setSuggestions(null);
    try {
      const res = await fetch("/api/suggest-actions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cityId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to get suggestions");
      setSuggestions(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  }

  function buildAddUrl(s: Suggestion) {
    const params = new URLSearchParams({
      title: s.title,
      sector: s.sector,
      estimatedReduction: String(s.estimatedReduction),
      status: "planned",
      startYear: String(s.startYear),
    });
    return `/admin/cities/${cityId}/actions/new?${params.toString()}`;
  }

  return (
    <div className="mb-5">
      {!open ? (
        <button
          onClick={() => { setOpen(true); handleSuggest(); }}
          className="w-full flex items-center justify-between gap-3 bg-red-50 border border-red-200 rounded-lg px-4 py-3 text-left hover:bg-red-100 transition-colors"
        >
          <div className="flex items-center gap-2">
            <span className="text-red-500 text-lg">⚡</span>
            <div>
              <p className="text-sm font-medium text-red-800">This city is off track</p>
              <p className="text-xs text-red-600">
                {gap.toLocaleString()} t/yr gap — get AI-powered action suggestions to close it
              </p>
            </div>
          </div>
          <span className="text-xs font-medium text-red-700 border border-red-300 rounded px-2 py-1 whitespace-nowrap bg-white">
            Get suggestions →
          </span>
        </button>
      ) : (
        <div className="border border-red-200 rounded-lg overflow-hidden">
          <div className="bg-red-50 px-4 py-3 flex items-center justify-between border-b border-red-200">
            <div className="flex items-center gap-2">
              <span className="text-red-500">⚡</span>
              <p className="text-sm font-medium text-red-800">AI Action Suggestions</p>
              {isMockMode && (
                <span className="text-xs bg-yellow-100 text-yellow-700 border border-yellow-200 px-2 py-0.5 rounded">Demo mode</span>
              )}
            </div>
            <button
              onClick={() => { setOpen(false); setSuggestions(null); }}
              className="text-xs text-red-500 hover:text-red-700"
            >
              Dismiss
            </button>
          </div>

          <div className="p-4">
            {loading && (
              <div className="flex items-center gap-2 py-4 text-sm text-gray-500">
                <span className="animate-spin">⟳</span> Analysing gap and generating suggestions…
              </div>
            )}

            {error && (
              <div className="bg-red-50 border border-red-200 rounded p-3 text-sm text-red-700">{error}</div>
            )}

            {suggestions && (
              <div className="space-y-3">
                <p className="text-xs text-gray-500 mb-3">
                  Review each suggestion and add the ones that fit your city's priorities.
                </p>
                {suggestions.map((s, i) => (
                  <div key={i} className="border border-gray-200 rounded-lg p-4 bg-white">
                    <div className="flex items-start justify-between gap-3 mb-2">
                      <p className="text-sm font-medium text-gray-900">{s.title}</p>
                      <span className={`px-2 py-0.5 rounded text-xs font-medium whitespace-nowrap ${SECTOR_LABEL_COLORS[s.sector] ?? "bg-gray-100 text-gray-700"}`}>
                        {s.sector}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 mb-3">{s.rationale}</p>
                    <div className="flex items-center justify-between">
                      <div className="flex gap-3 text-xs text-gray-500">
                        <span>~{s.estimatedReduction.toLocaleString()} t/yr</span>
                        <span>Start {s.startYear}</span>
                      </div>
                      <a
                        href={buildAddUrl(s)}
                        className="text-xs font-medium text-white bg-green-600 hover:bg-green-700 px-3 py-1.5 rounded"
                      >
                        Add this action →
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

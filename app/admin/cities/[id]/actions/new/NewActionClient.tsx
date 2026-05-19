"use client";

import { useState, useActionState } from "react";
import { createAction } from "@/lib/actions";
import ActionForm from "@/app/components/ActionForm";

type Defaults = {
  title: string;
  sector: string;
  estimatedReduction: number;
  status: string;
  startYear: number;
};

type Tab = "manual" | "import";

export default function NewActionClient({ cityId, backHref, isMockMode, prefill = {} }: {
  cityId: number;
  backHref: string;
  isMockMode: boolean;
  prefill?: Partial<Defaults>;
}) {
  const [tab, setTab] = useState<Tab>("manual");
  const [text, setText] = useState("");
  const [extracting, setExtracting] = useState(false);
  const [extractError, setExtractError] = useState<string | null>(null);
  const [defaults, setDefaults] = useState<Partial<Defaults>>(prefill);
  const [formKey, setFormKey] = useState(0);

  const [actionError, dispatch] = useActionState(createAction, null);

  async function handleExtract() {
    setExtracting(true);
    setExtractError(null);
    try {
      const res = await fetch("/api/extract-action", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Extraction failed");
      setDefaults(data);
      setFormKey((k) => k + 1);
      setTab("manual");
    } catch (e) {
      setExtractError(e instanceof Error ? e.message : "Unknown error");
    } finally {
      setExtracting(false);
    }
  }

  return (
    <div className="max-w-lg">
      {/* Tabs */}
      <div className="flex border-b border-gray-200 mb-6">
        {(["manual", "import"] as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors ${
              tab === t
                ? "border-green-600 text-green-700"
                : "border-transparent text-gray-500 hover:text-gray-700"
            }`}
          >
            {t === "manual" ? "Fill in manually" : "Import from text"}
          </button>
        ))}
      </div>

      {/* Import tab */}
      {tab === "import" && (
        <div className="space-y-4">
          {isMockMode && (
            <div className="bg-yellow-50 border border-yellow-200 rounded p-3 text-sm text-yellow-800">
              <strong>Demo mode</strong> — no API key set. Uses keyword matching to simulate extraction.
            </div>
          )}
          <div>
            <div className="flex justify-between mb-1">
              <label className="text-sm font-medium text-gray-700">Source Text</label>
              <span className={`text-xs tabular-nums ${text.length > 3000 ? "text-red-500 font-medium" : "text-gray-400"}`}>
                {text.length} / 3000
              </span>
            </div>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={6}
              placeholder="Paste a paragraph from a policy document or meeting notes…"
              className={`w-full border rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 resize-y ${
                text.length > 3000
                  ? "border-red-300 focus:ring-red-400"
                  : "border-gray-300 focus:ring-green-500"
              }`}
            />
          </div>

          {extractError && (
            <div className="bg-red-50 border border-red-200 rounded p-3 text-sm text-red-700">{extractError}</div>
          )}

          <div className="flex gap-3">
            <button
              onClick={handleExtract}
              disabled={extracting || !text.trim() || text.length > 3000}
              className="bg-green-600 text-white px-4 py-2 rounded text-sm font-medium hover:bg-green-700 disabled:opacity-50"
            >
              {extracting ? "Extracting…" : "Extract with AI"}
            </button>
            <a href={backHref} className="px-4 py-2 text-sm text-gray-600 hover:text-gray-900">
              Cancel
            </a>
          </div>
        </div>
      )}

      {/* Manual tab — remounts with new defaults after extraction */}
      {tab === "manual" && (
        <>
          {Object.keys(defaults).length > 0 && (
            <div className="mb-4 bg-green-50 border border-green-200 rounded p-3 text-sm text-green-800">
              Form pre-filled from extracted text. Review and edit before saving.
            </div>
          )}
          <ActionForm
            key={formKey}
            action={dispatch}
            error={actionError}
            cityId={cityId}
            backHref={backHref}
            defaults={defaults}
            submitLabel="Create Action"
          />
        </>
      )}
    </div>
  );
}

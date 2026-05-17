"use client";

import { useState, useMemo } from "react";

const SECTORS = ["transport", "energy", "buildings", "waste", "land use"] as const;
const STATUSES = ["planned", "in_progress", "completed"] as const;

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

type Action = {
  id: number;
  title: string;
  sector: string;
  estimatedReduction: number;
  status: string;
  startYear: number;
};

export default function FilteredPublicActions({ actions }: { actions: Action[] }) {
  const [search, setSearch] = useState("");
  const [sector, setSector] = useState("");
  const [status, setStatus] = useState("");

  const filtered = useMemo(() => {
    return actions.filter((a) => {
      const matchSearch = a.title.toLowerCase().includes(search.toLowerCase());
      const matchSector = sector === "" || a.sector === sector;
      const matchStatus = status === "" || a.status === status;
      return matchSearch && matchSector && matchStatus;
    });
  }, [actions, search, sector, status]);

  const hasFilters = search !== "" || sector !== "" || status !== "";

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-4">
      <div className="flex flex-wrap gap-2 mb-4 items-center">
        <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mr-2">
          Actions
        </h2>

        <input
          type="search"
          placeholder="Search…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="border border-gray-200 rounded px-2.5 py-1 text-sm w-40 focus:outline-none focus:ring-2 focus:ring-green-500"
        />

        <select
          value={sector}
          onChange={(e) => setSector(e.target.value)}
          className="border border-gray-200 rounded px-2.5 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
        >
          <option value="">All sectors</option>
          {SECTORS.map((s) => (
            <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
          ))}
        </select>

        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="border border-gray-200 rounded px-2.5 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
        >
          <option value="">All statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>{s.replace("_", " ").replace(/^\w/, (c) => c.toUpperCase())}</option>
          ))}
        </select>

        {hasFilters && (
          <button
            onClick={() => { setSearch(""); setSector(""); setStatus(""); }}
            className="text-xs text-gray-400 hover:text-gray-700 underline"
          >
            Clear
          </button>
        )}

        <span className="ml-auto text-xs text-gray-400">
          {filtered.length} of {actions.length}
        </span>
      </div>

      {filtered.length === 0 ? (
        <p className="text-sm text-gray-400 py-4 text-center">No actions match your filters.</p>
      ) : (
        <div className="divide-y divide-gray-100">
          {filtered.map((a) => (
            <div key={a.id} className="py-3 flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-gray-900">{a.title}</p>
                <p className="text-xs text-gray-400 mt-0.5">Started {a.startYear}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className={`px-2 py-0.5 rounded text-xs font-medium ${SECTOR_LABEL_COLORS[a.sector] ?? "bg-gray-100"}`}>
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
  );
}

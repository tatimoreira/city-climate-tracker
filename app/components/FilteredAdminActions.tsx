"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import DeleteActionButton from "./DeleteActionButton";

const SECTORS = ["transport", "energy", "buildings", "waste", "land use"] as const;
const STATUSES = ["planned", "in_progress", "completed"] as const;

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

type Action = {
  id: number;
  cityId: number;
  title: string;
  sector: string;
  estimatedReduction: number;
  status: string;
  startYear: number;
};

type SortKey = "title" | "sector" | "estimatedReduction" | "status" | "startYear";
type SortDir = "asc" | "desc";

function SortIcon({ active, dir }: { active: boolean; dir: SortDir }) {
  if (!active) return <span className="ml-1 text-gray-300">↕</span>;
  return <span className="ml-1 text-gray-600">{dir === "asc" ? "↑" : "↓"}</span>;
}

export default function FilteredAdminActions({ actions, cityId }: { actions: Action[]; cityId: number }) {
  const [search, setSearch] = useState("");
  const [sector, setSector] = useState("");
  const [status, setStatus] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("startYear");
  const [sortDir, setSortDir] = useState<SortDir>("asc");

  function handleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
  }

  const filtered = useMemo(() => {
    const result = actions.filter((a) => {
      const matchSearch = a.title.toLowerCase().includes(search.toLowerCase());
      const matchSector = sector === "" || a.sector === sector;
      const matchStatus = status === "" || a.status === status;
      return matchSearch && matchSector && matchStatus;
    });

    result.sort((a, b) => {
      const av = a[sortKey];
      const bv = b[sortKey];
      const cmp = typeof av === "number" && typeof bv === "number"
        ? av - bv
        : String(av).localeCompare(String(bv));
      return sortDir === "asc" ? cmp : -cmp;
    });

    return result;
  }, [actions, search, sector, status, sortKey, sortDir]);

  const hasFilters = search !== "" || sector !== "" || status !== "";
  const total = filtered.reduce((s, a) => s + a.estimatedReduction, 0);

  const th = (label: string, key: SortKey, className = "") => (
    <th
      className={`pb-2 pr-4 font-medium cursor-pointer select-none hover:text-gray-800 ${className}`}
      onClick={() => handleSort(key)}
    >
      {label}
      <SortIcon active={sortKey === key} dir={sortDir} />
    </th>
  );

  return (
    <>
      <div className="flex flex-wrap gap-2 mb-4 items-center">
        <input
          type="search"
          placeholder="Search actions…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="border border-gray-200 rounded px-2.5 py-1.5 text-sm w-44 focus:outline-none focus:ring-2 focus:ring-green-500"
        />

        <select
          value={sector}
          onChange={(e) => setSector(e.target.value)}
          className="border border-gray-200 rounded px-2.5 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
        >
          <option value="">All sectors</option>
          {SECTORS.map((s) => (
            <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
          ))}
        </select>

        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="border border-gray-200 rounded px-2.5 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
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
          {filtered.length} of {actions.length} actions
        </span>
      </div>

      {filtered.length === 0 ? (
        <p className="text-sm text-gray-400 py-6 text-center">No actions match your filters.</p>
      ) : (
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr className="border-b border-gray-200 text-left text-xs text-gray-500 uppercase tracking-wide">
              {th("Title", "title")}
              {th("Sector", "sector")}
              <th
                className="pb-2 pr-4 font-medium text-right cursor-pointer select-none hover:text-gray-800"
                onClick={() => handleSort("estimatedReduction")}
              >
                CO₂ Reduction
                <SortIcon active={sortKey === "estimatedReduction"} dir={sortDir} />
              </th>
              {th("Status", "status")}
              {th("Start", "startYear")}
              <th className="pb-2 font-medium"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filtered.map((a) => (
              <tr key={a.id} className="hover:bg-gray-50">
                <td className="py-3 pr-4 font-medium text-gray-900 max-w-xs">
                  <span className="block truncate" title={a.title}>{a.title}</span>
                </td>
                <td className="py-3 pr-4">
                  <span className={`px-2 py-0.5 rounded text-xs font-medium whitespace-nowrap ${SECTOR_COLORS[a.sector] ?? "bg-gray-100 text-gray-700"}`}>
                    {a.sector}
                  </span>
                </td>
                <td className="py-3 pr-4 text-right tabular-nums whitespace-nowrap">{a.estimatedReduction.toLocaleString()} t</td>
                <td className="py-3 pr-4">
                  <span className={`px-2 py-0.5 rounded text-xs font-medium whitespace-nowrap ${STATUS_COLORS[a.status] ?? "bg-gray-100"}`}>
                    {a.status.replace("_", " ")}
                  </span>
                </td>
                <td className="py-3 pr-4 text-gray-500">{a.startYear}</td>
                <td className="py-3 text-right">
                  <Link href={`/admin/cities/${cityId}/actions/${a.id}/edit`} className="text-blue-600 hover:underline mr-3">
                    Edit
                  </Link>
                  <DeleteActionButton id={a.id} cityId={cityId} title={a.title} />
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-gray-200">
              <td colSpan={2} className="pt-3 text-xs text-gray-500 uppercase tracking-wide font-medium">
                {hasFilters ? "Filtered total" : "Total"}
              </td>
              <td className="pt-3 text-right font-semibold tabular-nums">{total.toLocaleString()} t</td>
              <td colSpan={3} />
            </tr>
          </tfoot>
        </table>
      )}
    </>
  );
}

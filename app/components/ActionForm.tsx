"use client";

import { useFormStatus } from "react-dom";

const SECTORS = ["transport", "energy", "buildings", "waste", "land use"] as const;
const STATUSES = ["planned", "in_progress", "completed"] as const;

type Props = {
  action: (formData: FormData) => Promise<void>;
  cityId: number;
  defaults?: {
    id?: number;
    title?: string;
    sector?: string;
    estimatedReduction?: number;
    status?: string;
    startYear?: number;
  };
  submitLabel?: string;
};

function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="bg-green-600 text-white px-4 py-2 rounded text-sm font-medium hover:bg-green-700 disabled:opacity-50"
    >
      {pending ? "Saving…" : label}
    </button>
  );
}

export default function ActionForm({ action, cityId, defaults = {}, submitLabel = "Save" }: Props) {
  return (
    <form action={action} className="space-y-4 max-w-lg">
      {defaults.id && <input type="hidden" name="id" value={defaults.id} />}
      <input type="hidden" name="cityId" value={cityId} />

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Title</label>
        <input
          name="title"
          required
          defaultValue={defaults.title ?? ""}
          className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Sector</label>
        <select
          name="sector"
          required
          defaultValue={defaults.sector ?? ""}
          className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
        >
          <option value="">Select sector</option>
          {SECTORS.map((s) => (
            <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Estimated CO₂ Reduction (tons/year)
        </label>
        <input
          name="estimatedReduction"
          type="number"
          required
          min={0}
          defaultValue={defaults.estimatedReduction ?? ""}
          className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
        <select
          name="status"
          required
          defaultValue={defaults.status ?? "planned"}
          className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
        >
          {STATUSES.map((s) => (
            <option key={s} value={s}>{s.replace("_", " ").replace(/^\w/, (c) => c.toUpperCase())}</option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Start Year</label>
        <input
          name="startYear"
          type="number"
          required
          min={2000}
          max={2100}
          defaultValue={defaults.startYear ?? new Date().getFullYear()}
          className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
        />
      </div>

      <div className="flex gap-3 pt-2">
        <SubmitButton label={submitLabel} />
        <a href="/admin" className="px-4 py-2 text-sm text-gray-600 hover:text-gray-900">
          Cancel
        </a>
      </div>
    </form>
  );
}

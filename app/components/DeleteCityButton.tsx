"use client";

import { useState } from "react";
import { deleteCity } from "@/lib/actions";

export default function DeleteCityButton({ id, name }: { id: number; name: string }) {
  const [confirming, setConfirming] = useState(false);

  if (confirming) {
    return (
      <span className="inline-flex items-center gap-2">
        <span className="text-xs text-gray-500">Delete "{name}"?</span>
        <form action={deleteCity} className="inline" onSubmit={() => setConfirming(false)}>
          <input type="hidden" name="id" value={id} />
          <button type="submit" className="text-xs font-medium text-red-600 hover:text-red-800">
            Yes
          </button>
        </form>
        <button
          type="button"
          onClick={() => setConfirming(false)}
          className="text-xs font-medium text-gray-500 hover:text-gray-700"
        >
          No
        </button>
      </span>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setConfirming(true)}
      className="text-red-500 hover:underline text-sm"
    >
      Delete
    </button>
  );
}

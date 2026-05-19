"use client";

import { useState } from "react";
import { deleteAction } from "@/lib/actions";

export default function DeleteActionButton({ id, cityId }: { id: number; cityId: number }) {
  const [confirming, setConfirming] = useState(false);

  if (confirming) {
    return (
      <span className="inline-flex items-center gap-2">
        <span className="text-xs text-gray-500">Delete?</span>
        <form action={deleteAction} className="inline" onSubmit={() => setConfirming(false)}>
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="cityId" value={cityId} />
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

"use client";

import { deleteCity } from "@/lib/actions";

export default function DeleteCityButton({ id, name }: { id: number; name: string }) {
  return (
    <form
      action={deleteCity}
      onSubmit={(e) => {
        if (!confirm(`Delete "${name}" and all its actions?`)) e.preventDefault();
      }}
      className="inline"
    >
      <input type="hidden" name="id" value={id} />
      <button type="submit" className="text-red-500 hover:underline">
        Delete
      </button>
    </form>
  );
}

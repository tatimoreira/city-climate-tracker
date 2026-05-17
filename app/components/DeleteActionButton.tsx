"use client";

import { deleteAction } from "@/lib/actions";

export default function DeleteActionButton({ id }: { id: number }) {
  return (
    <form
      action={deleteAction}
      onSubmit={(e) => {
        if (!confirm("Delete this action?")) e.preventDefault();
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

import { db } from "@/lib/db";
import { createAction } from "@/lib/actions";
import ActionForm from "@/app/components/ActionForm";
import { redirect } from "next/navigation";

export default async function NewActionPage() {
  const city = await db.city.findFirst();
  if (!city) redirect("/admin/settings");

  return (
    <div className="max-w-5xl mx-auto p-6">
      <div className="mb-6">
        <a href="/admin" className="text-sm text-gray-500 hover:text-gray-900">← Back to Admin</a>
        <h1 className="text-2xl font-bold text-gray-900 mt-2">New Climate Action</h1>
      </div>
      <ActionForm action={createAction} cityId={city.id} submitLabel="Create Action" />
    </div>
  );
}

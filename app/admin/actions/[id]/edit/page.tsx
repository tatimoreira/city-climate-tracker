import { db } from "@/lib/db";
import { updateAction } from "@/lib/actions";
import ActionForm from "@/app/components/ActionForm";
import { notFound } from "next/navigation";

export default async function EditActionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const action = await db.climateAction.findUnique({ where: { id: Number(id) } });
  if (!action) notFound();

  return (
    <div className="max-w-5xl mx-auto p-6">
      <div className="mb-6">
        <a href="/admin" className="text-sm text-gray-500 hover:text-gray-900">← Back to Admin</a>
        <h1 className="text-2xl font-bold text-gray-900 mt-2">Edit Action</h1>
      </div>
      <ActionForm
        action={updateAction}
        cityId={action.cityId}
        defaults={action}
        submitLabel="Save Changes"
      />
    </div>
  );
}

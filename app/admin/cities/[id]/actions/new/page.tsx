import { db } from "@/lib/db";
import { createAction } from "@/lib/actions";
import ActionForm from "@/app/components/ActionForm";
import { notFound } from "next/navigation";

export default async function NewActionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const city = await db.city.findUnique({ where: { id: Number(id) } });
  if (!city) notFound();

  return (
    <div className="max-w-5xl mx-auto p-6">
      <div className="mb-6">
        <a href={`/admin/cities/${city.id}`} className="text-sm text-gray-500 hover:text-gray-900">← Back to {city.name}</a>
        <h1 className="text-2xl font-bold text-gray-900 mt-2">New Climate Action</h1>
      </div>
      <ActionForm action={createAction} cityId={city.id} backHref={`/admin/cities/${city.id}`} submitLabel="Create Action" />
    </div>
  );
}

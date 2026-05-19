"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "./db";

// City
export async function createCity(formData: FormData) {
  const city = await db.city.create({
    data: {
      name: String(formData.get("name")),
      baselineEmissions: Number(formData.get("baselineEmissions")),
      targetYear: Number(formData.get("targetYear")),
    },
  });
  revalidatePath("/admin");
  revalidatePath("/");
  redirect(`/admin/cities/${city.id}`);
}

export async function updateCity(formData: FormData) {
  const id = Number(formData.get("id"));
  await db.city.update({
    where: { id },
    data: {
      name: String(formData.get("name")),
      baselineEmissions: Number(formData.get("baselineEmissions")),
      targetYear: Number(formData.get("targetYear")),
    },
  });
  revalidatePath("/admin");
  revalidatePath("/");
  revalidatePath(`/admin/cities/${id}`);
  revalidatePath(`/cities/${id}`);
  redirect(`/admin/cities/${id}`);
}

export async function deleteCity(formData: FormData) {
  const id = Number(formData.get("id"));
  await db.city.delete({ where: { id } });
  revalidatePath("/admin");
  revalidatePath("/");
  redirect("/admin");
}

async function isDuplicate(cityId: number, title: string, excludeId?: number) {
  const existing = await db.climateAction.findMany({
    where: { cityId },
    select: { id: true, title: true },
  });
  return existing.some(
    (a) => a.title.toLowerCase() === title.toLowerCase() && a.id !== excludeId
  );
}

// Actions
export async function createAction(_prev: string | null, formData: FormData): Promise<string | null> {
  const cityId = Number(formData.get("cityId"));
  const title = String(formData.get("title"));

  if (await isDuplicate(cityId, title)) {
    return `An action titled "${title}" already exists for this city.`;
  }

  await db.climateAction.create({
    data: {
      cityId,
      title,
      sector: String(formData.get("sector")),
      estimatedReduction: Number(formData.get("estimatedReduction")),
      status: String(formData.get("status")),
      startYear: Number(formData.get("startYear")),
    },
  });
  revalidatePath(`/admin/cities/${cityId}`);
  revalidatePath(`/cities/${cityId}`);
  redirect(`/admin/cities/${cityId}`);
}

export async function updateAction(_prev: string | null, formData: FormData): Promise<string | null> {
  const id = Number(formData.get("id"));
  const cityId = Number(formData.get("cityId"));
  const title = String(formData.get("title"));

  if (await isDuplicate(cityId, title, id)) {
    return `An action titled "${title}" already exists for this city.`;
  }

  await db.climateAction.update({
    where: { id },
    data: {
      title: String(formData.get("title")),
      sector: String(formData.get("sector")),
      estimatedReduction: Number(formData.get("estimatedReduction")),
      status: String(formData.get("status")),
      startYear: Number(formData.get("startYear")),
    },
  });
  revalidatePath(`/admin/cities/${cityId}`);
  revalidatePath(`/cities/${cityId}`);
  redirect(`/admin/cities/${cityId}`);
}

export async function deleteAction(formData: FormData) {
  const id = Number(formData.get("id"));
  const cityId = Number(formData.get("cityId"));
  await db.climateAction.delete({ where: { id } });
  revalidatePath(`/admin/cities/${cityId}`);
  revalidatePath(`/cities/${cityId}`);
}

export async function importAction(_prev: string | null, formData: FormData): Promise<string | null> {
  const cityId = Number(formData.get("cityId"));
  const title = String(formData.get("title"));

  if (await isDuplicate(cityId, title)) {
    return `An action titled "${title}" already exists for this city.`;
  }

  await db.climateAction.create({
    data: {
      cityId,
      title: String(formData.get("title")),
      sector: String(formData.get("sector")),
      estimatedReduction: Number(formData.get("estimatedReduction")),
      status: String(formData.get("status")),
      startYear: Number(formData.get("startYear")),
    },
  });
  revalidatePath(`/admin/cities/${cityId}`);
  revalidatePath(`/cities/${cityId}`);
  redirect(`/admin/cities/${cityId}`);
}

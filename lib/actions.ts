"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "./db";

// City
export async function upsertCity(formData: FormData) {
  const id = formData.get("id") ? Number(formData.get("id")) : null;
  const data = {
    name: String(formData.get("name")),
    baselineEmissions: Number(formData.get("baselineEmissions")),
    targetYear: Number(formData.get("targetYear")),
  };
  if (id) {
    await db.city.update({ where: { id }, data });
  } else {
    await db.city.create({ data });
  }
  revalidatePath("/admin/settings");
  revalidatePath("/");
  redirect("/admin");
}

// Actions
export async function createAction(formData: FormData) {
  await db.climateAction.create({
    data: {
      cityId: Number(formData.get("cityId")),
      title: String(formData.get("title")),
      sector: String(formData.get("sector")),
      estimatedReduction: Number(formData.get("estimatedReduction")),
      status: String(formData.get("status")),
      startYear: Number(formData.get("startYear")),
    },
  });
  revalidatePath("/admin");
  revalidatePath("/");
  redirect("/admin");
}

export async function updateAction(formData: FormData) {
  const id = Number(formData.get("id"));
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
  revalidatePath("/admin");
  revalidatePath("/");
  redirect("/admin");
}

export async function deleteAction(formData: FormData) {
  const id = Number(formData.get("id"));
  await db.climateAction.delete({ where: { id } });
  revalidatePath("/admin");
  revalidatePath("/");
}

export async function importAction(formData: FormData) {
  await db.climateAction.create({
    data: {
      cityId: Number(formData.get("cityId")),
      title: String(formData.get("title")),
      sector: String(formData.get("sector")),
      estimatedReduction: Number(formData.get("estimatedReduction")),
      status: String(formData.get("status")),
      startYear: Number(formData.get("startYear")),
    },
  });
  revalidatePath("/admin");
  revalidatePath("/");
  redirect("/admin");
}

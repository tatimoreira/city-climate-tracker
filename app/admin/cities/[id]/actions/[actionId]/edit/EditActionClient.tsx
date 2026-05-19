"use client";

import { useActionState } from "react";
import { updateAction } from "@/lib/actions";
import ActionForm from "@/app/components/ActionForm";

type Action = {
  id: number;
  cityId: number;
  title: string;
  sector: string;
  estimatedReduction: number;
  status: string;
  startYear: number;
};

export default function EditActionClient({ action, backHref }: { action: Action; backHref: string }) {
  const [error, dispatch] = useActionState(updateAction, null);

  return (
    <ActionForm
      action={dispatch}
      error={error}
      cityId={action.cityId}
      defaults={action}
      backHref={backHref}
      submitLabel="Save Changes"
    />
  );
}

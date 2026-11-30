import { z } from "zod";

export type AdminActionState = {
  success: boolean | null;
  message: string | null;
  fieldErrors: Record<string, string[]>;
  formError: string | null;
};

export type AdminAction = (
  previousState: AdminActionState,
  formData: FormData,
) => Promise<AdminActionState>;

export const initialAdminActionState: AdminActionState = {
  success: null,
  message: null,
  fieldErrors: {},
  formError: null,
};

export function actionSuccess(message: string): AdminActionState {
  return { success: true, message, fieldErrors: {}, formError: null };
}

export function actionFieldError(field: string, message: string): AdminActionState {
  return {
    success: false,
    message: null,
    fieldErrors: { [field]: [message] },
    formError: null,
  };
}

export function actionFailure(message: string): AdminActionState {
  return { success: false, message: null, fieldErrors: {}, formError: message };
}

export function zodActionFailure(error: z.ZodError): AdminActionState {
  const fieldErrors: Record<string, string[]> = {};
  const formErrors: string[] = [];

  for (const issue of error.issues) {
    const field = issue.path.map(String).join(".");
    if (!field) {
      formErrors.push(issue.message);
      continue;
    }
    (fieldErrors[field] ??= []).push(issue.message);
  }

  return {
    success: false,
    message: null,
    fieldErrors,
    formError: formErrors[0] ?? null,
  };
}

type ConstraintField = { field: string; message: string };

const constraintFields: Record<string, ConstraintField> = {
  projects_slug_unique: { field: "slug", message: "This slug is already in use." },
  capabilities_slug_unique: { field: "slug", message: "This slug is already in use." },
  tracks_slug_unique: { field: "slug", message: "This slug is already in use." },
  project_planet_mappings_body_unique: {
    field: "bodyKey",
    message: "This data mark is already assigned to another project.",
  },
};

function databaseConstraint(error: unknown) {
  if (!error || typeof error !== "object") return undefined;
  const value = error as { code?: unknown; constraint_name?: unknown };
  if (value.code !== "23505" || typeof value.constraint_name !== "string") return undefined;
  return constraintFields[value.constraint_name];
}

export async function runAdminAction(
  message: string,
  mutation: () => Promise<void>,
  onFailure?: (error: unknown) => void,
): Promise<AdminActionState> {
  try {
    await mutation();
    return actionSuccess(message);
  } catch (error) {
    if (error instanceof z.ZodError) return zodActionFailure(error);
    const constraint = databaseConstraint(error);
    if (constraint) return actionFieldError(constraint.field, constraint.message);
    onFailure?.(error);
    return actionFailure("Could not complete this action. No changes were applied — try again.");
  }
}

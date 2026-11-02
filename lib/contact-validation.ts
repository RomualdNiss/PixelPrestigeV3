// Validation du formulaire de contact, sans dépendance (remplace zod : ~70 Ko gz
// économisés sur /contact). Le service de formulaire valide aussi côté serveur.
export const PROJECT_TYPES = ["web", "app", "automation", "other"] as const;

export type ProjectType = (typeof PROJECT_TYPES)[number];

export type ContactValues = {
  name: string;
  email: string;
  company?: string;
  projectType: ProjectType;
  message: string;
  hp_field?: string;
};

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function parseContact(values: ContactValues): { ok: true; data: ContactValues } | { ok: false } {
  const data: ContactValues = {
    name: values.name?.trim() ?? "",
    email: values.email?.trim() ?? "",
    company: values.company?.trim() || undefined,
    projectType: values.projectType,
    message: values.message?.trim() ?? "",
    hp_field: values.hp_field ?? "",
  };

  const valid =
    data.name.length >= 2 &&
    EMAIL_PATTERN.test(data.email) &&
    PROJECT_TYPES.includes(data.projectType) &&
    data.message.length >= 12 &&
    !data.hp_field;

  return valid ? { ok: true, data } : { ok: false };
}

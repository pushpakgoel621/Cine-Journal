import { PreferencesSchema, type Preferences } from "@/lib/validations";

/** Reads the stored preferences JSON, dropping anything that doesn't match the schema. */
export function readPreferences(value: unknown): Preferences {
  const result = PreferencesSchema.safeParse(value);
  return result.success ? result.data : {};
}

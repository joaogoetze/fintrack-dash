export function deletedEntityLabel(name: string | null | undefined, deleted?: boolean | null): string {
  const trimmed = name?.trim() ?? "";
  if (!trimmed) return "";
  return deleted ? `${trimmed} (excluída)` : trimmed;
}

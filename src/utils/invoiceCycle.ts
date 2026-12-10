type InvoiceSource = {
  paymentMethodKind?: "immediate" | "invoice" | "investment" | null;
  paymentMethodId?: number | null;
  dueDate?: string | null;
};

export type ListEntry<T> =
  | { type: "item"; item: T }
  | { type: "invoice"; items: T[] };

export function invoiceCycleKey(item: InvoiceSource): string | null {
  if (item.paymentMethodKind !== "invoice") return null;
  if (item.paymentMethodId == null || !item.dueDate) return null;
  return `${item.paymentMethodId}:${item.dueDate.slice(0, 10)}`;
}

export function groupInvoiceRows<T extends InvoiceSource>(
  items: T[],
  matches: (item: T) => boolean,
): ListEntry<T>[] {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const key = invoiceCycleKey(item);
    if (!key) continue;
    const cycle = groups.get(key);
    if (cycle) cycle.push(item);
    else groups.set(key, [item]);
  }

  const emitted = new Set<string>();
  const rows: ListEntry<T>[] = [];
  for (const item of items) {
    const key = invoiceCycleKey(item);
    if (!key) {
      if (matches(item)) rows.push({ type: "item", item });
      continue;
    }
    if (emitted.has(key)) continue;
    emitted.add(key);
    const cycle = groups.get(key) ?? [];
    if (cycle.some(matches)) rows.push({ type: "invoice", items: cycle });
  }
  return rows;
}

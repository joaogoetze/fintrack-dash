export type WalletDeleteImpact = {
  paymentMethods: number;
  incomes: number;
  expenses: number;
  recurring: number;
  transfers: number;
};

export type CategoryDeleteImpact = {
  expenses: number;
  recurring: number;
};

export type DeleteConfirmCopy = {
  message: string;
  items: string[];
  note?: string;
};

function countPhrase(count: number, singular: string, plural: string): string | null {
  if (count <= 0) return null;
  return count === 1 ? `1 ${singular}` : `${count} ${plural}`;
}

export function walletDeleteMessage(name: string, impact: WalletDeleteImpact | null, loading: boolean): DeleteConfirmCopy {
  const message = `Deseja excluir a carteira "${name}"?`;
  if (loading) return { message: `${message} Contando vínculos…`, items: [] };
  if (!impact) return { message, items: [] };

  const items = [
    countPhrase(impact.paymentMethods, "método de pagamento", "métodos de pagamento"),
    countPhrase(impact.incomes, "receita", "receitas"),
    countPhrase(impact.expenses, "despesa", "despesas"),
    countPhrase(impact.recurring, "recorrente", "recorrentes"),
    countPhrase(impact.transfers, "transferência", "transferências"),
  ].filter((item): item is string => Boolean(item));

  if (items.length === 0) return { message, items: [] };

  const notes: string[] = [];
  if (impact.paymentMethods > 0) notes.push("Os métodos também saem.");
  const keepsRecords = impact.incomes + impact.expenses + impact.recurring + impact.transfers > 0;
  if (keepsRecords) notes.push("Os lançamentos permanecem, com a carteira marcada como excluída.");

  return { message, items, note: notes.join(" ") };
}

export function categoryDeleteMessage(name: string, impact: CategoryDeleteImpact | null, loading: boolean): DeleteConfirmCopy {
  const message = `Deseja excluir a categoria "${name}"?`;
  if (loading) return { message: `${message} Contando vínculos…`, items: [] };
  if (!impact) return { message, items: [] };

  const items = [
    countPhrase(impact.expenses, "despesa", "despesas"),
    countPhrase(impact.recurring, "recorrente", "recorrentes"),
  ].filter((item): item is string => Boolean(item));

  if (items.length === 0) return { message, items: [] };
  return {
    message,
    items,
    note: "Os lançamentos permanecem, com a categoria marcada como excluída.",
  };
}

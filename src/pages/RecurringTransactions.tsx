import { useEffect, useState } from "react";

import type { RecurringTransaction } from "../types";

import { getRecurringTransactions } from "../api/recurringTransactions";
import RecurringTransactionForm from "../components/forms/RecurringTransactionForm/RecurringTransactionForm";
import RecurringTransactionItem from "../components/items/RecurringTransactionItem/RecurringTransactionItem";
import DynamicModal from "../components/ui/DynamicModal/DynamicModal";
import ListSkeleton from "../components/ui/ListSkeleton/ListSkeleton";
import PrimaryButton from "../components/ui/PrimaryButton/PrimaryButton";
import TotalCard from "../components/ui/TotalCard/TotalCard";
import { useAuthStore } from "../stores/authStore";
import { useMemberFilterStore } from "../stores/memberFilterStore";
import { toastApiError } from "../utils/toast";

import "./RecurringTransactions.css";

export function RecurringTransactions() {
  const activeWorkspaceId = useAuthStore((state) => state.activeWorkspaceId);
  const memberId = useMemberFilterStore((state) => state.memberId);
  const [items, setItems] = useState<RecurringTransaction[]>([]);
  const [netAmount, setNetAmount] = useState(0);
  const [reloadKey, setReloadKey] = useState(0);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const scopeKey = `${activeWorkspaceId ?? ""}:${memberId}`;
  const requestKey = `${scopeKey}:${reloadKey}`;
  const loading = loadedKey === null || !loadedKey.startsWith(`${scopeKey}:`);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing] = useState<RecurringTransaction | undefined>(undefined);

  const reload = () => setReloadKey((key) => key + 1);

  useEffect(() => {
    let cancelled = false;
    getRecurringTransactions(undefined, memberId)
      .then((res) => {
        if (cancelled) return;
        setItems(res.recurringTransactions);
        setNetAmount(res.netAmount);
        setLoadedKey(requestKey);
      })
      .catch((err) => {
        if (cancelled) return;
        toastApiError(err, "Erro ao carregar transações recorrentes");
        setLoadedKey(requestKey);
      });
    return () => {
      cancelled = true;
    };
  }, [memberId, requestKey]);

  return (
    <div className="page-container">
      <div className="page-header with-total">
        <TotalCard label="Saldo das recorrentes" value={netAmount} loading={loading} />
        <PrimaryButton
          buttonText="+ Recorrente"
          onClick={() => {
            setEditing(undefined);
            setIsModalOpen(true);
          }}
        />
      </div>

      <DynamicModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editing ? "Editar recorrente" : "Adicionar recorrente"}
      >
        <RecurringTransactionForm
          initial={editing}
          onClose={() => setIsModalOpen(false)}
          onSaved={reload}
        />
      </DynamicModal>

      <div className="recurring-list-section">
        {loading ? (
          <ListSkeleton />
        ) : items.length > 0 ? (
          items.map((tx: RecurringTransaction) => (
            <RecurringTransactionItem
              key={tx.id}
              transaction={tx}
              onUpdate={reload}
              onEdit={(item) => {
                setEditing(item);
                setIsModalOpen(true);
              }}
            />
          ))
        ) : (
          <div className="empty-state">
            Nenhuma transação recorrente cadastrada neste espaço.
          </div>
        )}
      </div>
    </div>
  );
}

export default RecurringTransactions;

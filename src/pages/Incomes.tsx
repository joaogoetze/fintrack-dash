import { useEffect, useState } from "react";

import type { Income, Wallet } from "../types";

import { getIncomes } from "../api/incomes";
import { getWallets } from "../api/wallets";
import IncomeForm from "../components/forms/IncomeForm/IncomeForm";
import IncomeItem from "../components/items/IncomeItem/IncomeItem";
import DynamicModal from "../components/ui/DynamicModal/DynamicModal";
import ListSkeleton from "../components/ui/ListSkeleton/ListSkeleton";
import PrimaryButton from "../components/ui/PrimaryButton/PrimaryButton";
import TotalCard from "../components/ui/TotalCard/TotalCard";
import WalletFilter from "../components/ui/WalletFilter/WalletFilter";
import { useAuthStore } from "../stores/authStore";
import { useMemberFilterStore } from "../stores/memberFilterStore";
import { useMonthStore } from "../stores/monthStore";
import { toastApiError } from "../utils/toast";

function Incomes() {
    const activeMonth = useMonthStore((state) => state.activeMonth);
    const activeWorkspaceId = useAuthStore((state) => state.activeWorkspaceId);
    const memberId = useMemberFilterStore((state) => state.memberId);
    const [reloadKey, setReloadKey] = useState(0);
    const [loadedKey, setLoadedKey] = useState<string | null>(null);
    const scopeKey = `${activeWorkspaceId ?? ""}:${activeMonth}:${memberId}`;
    const requestKey = `${scopeKey}:${reloadKey}`;
    const loading = loadedKey === null || !loadedKey.startsWith(`${scopeKey}:`);
    const [incomes, setIncomes] = useState<Income[]>([]);
    const [wallets, setWallets] = useState<Wallet[]>([]);
    const [selectedWalletId, setSelectedWalletId] = useState<number | "">("");
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingIncome, setEditingIncome] = useState<Income | undefined>(undefined);

    const reload = () => setReloadKey((key) => key + 1);

    useEffect(() => {
        let cancelled = false;
        Promise.allSettled([getIncomes(activeMonth, memberId), getWallets()])
            .then((results) => {
                if (cancelled) return;
                const [incomesResult, walletsResult] = results;
                if (incomesResult.status === "fulfilled") {
                    setIncomes(incomesResult.value.incomes);
                } else {
                    toastApiError(incomesResult.reason, "Erro ao carregar receitas");
                }
                if (walletsResult.status === "fulfilled") {
                    setWallets(walletsResult.value.wallets);
                } else {
                    toastApiError(walletsResult.reason, "Erro ao carregar carteiras");
                }
                setLoadedKey(requestKey);
            });
        return () => {
            cancelled = true;
        };
    }, [activeMonth, memberId, requestKey]);

    const effectiveWalletId =
        selectedWalletId === "" || wallets.some((wallet) => wallet.id === selectedWalletId)
            ? selectedWalletId
            : "";

    const filteredIncomes =
        effectiveWalletId === ""
            ? incomes
            : incomes.filter((income) => income.walletId === effectiveWalletId);
    const filteredTotal = filteredIncomes.reduce((sum, income) => sum + income.amount, 0);
    const filteredPaid = filteredIncomes.reduce((sum, income) => sum + (income.paid ? income.amount : 0), 0);

    return (
        <div className="page-container">
      <div className="page-header with-total">
        <TotalCard
          label="Total Previsto"
          value={filteredTotal}
          loading={loading}
          paidValue={filteredPaid}
          paidLabel="Recebido"
          unpaidValue={filteredTotal - filteredPaid}
          unpaidLabel="A Receber"
        />
        <div className="page-header-actions">
          <WalletFilter
            wallets={wallets}
            value={effectiveWalletId}
            onChange={setSelectedWalletId}
          />
          <PrimaryButton buttonText="+ Receita" onClick={() => { setEditingIncome(undefined); setIsModalOpen(true); }} />
        </div>
      </div>
            <DynamicModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                title={editingIncome ? "Editar receita" : "Adicionar receita"}
            >
                <IncomeForm
                    initial={editingIncome}
                    onClose={() => setIsModalOpen(false)}
                    onSaved={reload}
                />
            </DynamicModal>


      {loading ? (
        <ListSkeleton />
      ) : filteredIncomes.length > 0 ? (
        <div className="items-list-container">
          <div className="items-list-header">
            <div className="header-cell header-name-cell">Nome</div>
            <div className="header-cell">Valor</div>
            <div className="header-cell">Pagamento</div>
            <div className="header-cell">Vencimento</div>
            <div className="header-cell">Carteira</div>
            <div className="header-cell header-status-cell">Status</div>
            <div className="header-cell header-actions-cell">Ações</div>
          </div>
          {filteredIncomes.map(income =>
            <IncomeItem
              key={income.id}
              income={income}
              onUpdate={reload}
              onEdit={(i) => { setEditingIncome(i); setIsModalOpen(true); }}
            />
          )}
        </div>
      ) : (
                <div className="empty-state">
                    {incomes.length === 0 ? "Nenhuma receita" : "Nenhuma receita para esta carteira"}
                </div>
            )}

        </div>
    );
}

export default Incomes;
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";

import type { Expense, Wallet, Category } from "../types";

import { getCategories } from "../api/categories";
import { getExpenses } from "../api/expenses";
import { getWallets } from "../api/wallets";
import ExpenseForm from "../components/forms/ExpenseForm/ExpenseForm";
import ExpenseItem from "../components/items/ExpenseItem/ExpenseItem";
import CategoryFilter, { type CategoryFilterValue } from "../components/ui/CategoryFilter/CategoryFilter";
import DynamicModal from "../components/ui/DynamicModal/DynamicModal";
import ListSkeleton from "../components/ui/ListSkeleton/ListSkeleton";
import PrimaryButton from "../components/ui/PrimaryButton/PrimaryButton";
import TotalCard from "../components/ui/TotalCard/TotalCard";
import WalletFilter from "../components/ui/WalletFilter/WalletFilter";
import { useAuthStore } from "../stores/authStore";
import { useMonthStore } from "../stores/monthStore";
import { toastApiError } from "../utils/toast";

function Expenses() {
  const activeMonth = useMonthStore((state) => state.activeMonth);
  const activeWorkspaceId = useAuthStore((state) => state.activeWorkspaceId);
  const [reloadKey, setReloadKey] = useState(0);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const scopeKey = `${activeWorkspaceId ?? ""}:${activeMonth}`;
  const requestKey = `${scopeKey}:${reloadKey}`;
  const loading = loadedKey === null || !loadedKey.startsWith(`${scopeKey}:`);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPaid, setTotalPaid] = useState(0);
  const [totalUnpaid, setTotalUnpaid] = useState(0);
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [searchParams] = useSearchParams();
  const [selectedWalletId, setSelectedWalletId] = useState<number | "">("");
  const [selectedCategoryId, setSelectedCategoryId] = useState<CategoryFilterValue>(() => {
    const raw = searchParams.get("categoria");
    if (raw === "nenhuma") return "nenhuma";
    if (raw && /^\d+$/.test(raw)) return Number(raw);
    return "";
  });
  const [onlyPaid, setOnlyPaid] = useState(() => searchParams.get("pagas") === "1");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | undefined>(undefined);

  const reload = () => setReloadKey((key) => key + 1);

  useEffect(() => {
    let cancelled = false;
    Promise.allSettled([getExpenses(activeMonth), getWallets(), getCategories()])
      .then((results) => {
        if (cancelled) return;
        const [expensesResult, walletsResult, categoriesResult] = results;
        if (expensesResult.status === "fulfilled") {
          setExpenses(expensesResult.value.expenses);
          setTotal(expensesResult.value.total);
          setTotalPaid(expensesResult.value.totalPaid ?? 0);
          setTotalUnpaid(expensesResult.value.totalUnpaid ?? 0);
        } else {
          toastApiError(expensesResult.reason, "Erro ao carregar despesas");
        }
        if (walletsResult.status === "fulfilled") {
          setWallets(walletsResult.value.wallets);
        } else {
          toastApiError(walletsResult.reason, "Erro ao carregar carteiras");
        }
        if (categoriesResult.status === "fulfilled") {
          setCategories(categoriesResult.value.categories);
        } else {
          toastApiError(categoriesResult.reason, "Erro ao carregar categorias");
        }
        setLoadedKey(requestKey);
      });
    return () => {
      cancelled = true;
    };
  }, [activeMonth, requestKey]);

  const effectiveWalletId =
    selectedWalletId === "" || wallets.some((wallet) => wallet.id === selectedWalletId)
      ? selectedWalletId
      : "";

  const effectiveCategoryId: CategoryFilterValue =
    selectedCategoryId === "" || selectedCategoryId === "nenhuma" || categories.length === 0 || categories.some((category) => category.id === selectedCategoryId)
      ? selectedCategoryId
      : "";

  const filteredExpenses = expenses.filter((expense) => {
    if (onlyPaid && !expense.paid) return false;
    if (effectiveWalletId !== "" && expense.walletId !== effectiveWalletId) {
      return false;
    }
    if (effectiveCategoryId === "nenhuma") return expense.categoryId == null;
    if (effectiveCategoryId !== "" && expense.categoryId !== effectiveCategoryId) {
      return false;
    }
    return true;
  });

  return (
    <div className="page-container">
      <div className="page-header with-total">
        <TotalCard
          label="Total Previsto"
          value={total}
          loading={loading}
          paidValue={totalPaid}
          paidLabel="Pago"
          unpaidValue={totalUnpaid}
          unpaidLabel="A Pagar"
        />
        <div className="page-header-actions">
          <WalletFilter
            wallets={wallets}
            value={effectiveWalletId}
            onChange={(walletId) => {
              setOnlyPaid(false);
              setSelectedWalletId(walletId);
            }}
          />
          <CategoryFilter
            categories={categories}
            value={effectiveCategoryId}
            onChange={(categoryId) => {
              setOnlyPaid(false);
              setSelectedCategoryId(categoryId);
            }}
          />
          <PrimaryButton buttonText="+ Despesa" onClick={() => { setEditingExpense(undefined); setIsModalOpen(true); }} />
        </div>
      </div>
      <DynamicModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingExpense ? "Editar despesa" : "Adicionar despesa"}
      >
        <ExpenseForm
          initial={editingExpense}
          onClose={() => setIsModalOpen(false)}
          onSaved={reload}
        />
      </DynamicModal>


      {loading ? (
        <ListSkeleton />
      ) : filteredExpenses.length > 0 ? (
        <div className="items-list-container">
          <div className="items-list-header">
            <div className="header-cell header-name-cell">Nome</div>
            <div className="header-cell">Valor</div>
            <div className="header-cell">Pagamento</div>
            <div className="header-cell">Vencimento</div>
            <div className="header-cell">Forma de Pagamento</div>
            <div className="header-cell">Categoria</div>
            <div className="header-cell header-status-cell">Status</div>
            <div className="header-cell header-actions-cell">Ações</div>
          </div>
          {filteredExpenses.map(expense =>
            <ExpenseItem
              key={expense.id}
              expense={expense}
              onUpdate={reload}
              onEdit={(e) => { setEditingExpense(e); setIsModalOpen(true); }}
            />
          )}
        </div>
      ) : (
        <div className="empty-state">
          {expenses.length === 0 ? "Nenhuma despesa" : "Nenhuma despesa para os filtros selecionados"}
        </div>
      )}

    </div>
  );
}

export default Expenses;
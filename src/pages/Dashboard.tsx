import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import type { Expense, Summary, DueTransaction, Wallet } from "../types";

import { getDashboard } from "../api/dashboard";
import ExpenseForm from "../components/forms/ExpenseForm/ExpenseForm";
import DueTransactionItem from "../components/items/DueTransactionItem/DueTransactionItem";
import InvoiceCycleItem from "../components/items/InvoiceCycleItem/InvoiceCycleItem";
import BalanceHero from "../components/ui/BalanceHero/BalanceHero";
import DynamicModal from "../components/ui/DynamicModal/DynamicModal";
import ListSkeleton from "../components/ui/ListSkeleton/ListSkeleton";
import MonthSummary from "../components/ui/MonthSummary/MonthSummary";
import ShareChart, { type ShareSlice } from "../components/ui/ShareChart/ShareChart";
import { useAuthStore } from "../stores/authStore";
import { useMemberFilterStore } from "../stores/memberFilterStore";
import { useMonthStore } from "../stores/monthStore";
import { deletedEntityLabel } from "../utils/deletedEntityLabel";
import { estimateView } from "../utils/estimateView";
import { formatCurrency } from "../utils/formatters";
import { groupInvoiceRows } from "../utils/invoiceCycle";
import { toastApiError } from "../utils/toast";

function Dashboard() {
    const activeMonth = useMonthStore((state) => state.activeMonth);
    const activeWorkspaceId = useAuthStore((state) => state.activeWorkspaceId);
    const memberId = useMemberFilterStore((state) => state.memberId);
    const [summary, setSummary] = useState<Summary | null>(null);
    const [loadedKey, setLoadedKey] = useState<string | null>(null);
    const [reloadKey, setReloadKey] = useState(0);
    const requestKey = `${activeWorkspaceId ?? ""}:${activeMonth}:${memberId}:${reloadKey}`;
    const summaryState = loadedKey === requestKey
        ? (summary ? "ready" : "error")
        : "loading";
    const [dueTransactions, setDueTransactions] = useState<DueTransaction[]>([]);
    const [expenses, setExpenses] = useState<Expense[]>([]);
    const [wallets, setWallets] = useState<Wallet[]>([]);
    const [categoryView, setCategoryView] = useState<"paid" | "planned">("paid");
    const [editingExpense, setEditingExpense] = useState<Expense | undefined>();
    const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);

    useEffect(() => {
        let cancelled = false;
        getDashboard(activeMonth, memberId)
            .then((data) => {
                if (cancelled) return;
                setSummary(data.summary);
                setDueTransactions(data.dueTransactions);
                setExpenses(data.expenses);
                setWallets(data.wallets);
                setLoadedKey(requestKey);
            })
            .catch((err) => {
                if (cancelled) return;
                setSummary(null);
                setDueTransactions([]);
                setExpenses([]);
                setWallets([]);
                setLoadedKey(requestKey);
                toastApiError(err, "Erro ao carregar o dashboard");
            });
        return () => {
            cancelled = true;
        };
    }, [activeMonth, activeWorkspaceId, memberId, reloadKey, requestKey]);

    const categoryTotals = new Map<string, { label: string; paid: number; unpaid: number }>();
    for (const expense of expenses) {
        const label = deletedEntityLabel(expense.categoryName, expense.categoryDeleted) || "Sem categoria";
        const key = expense.categoryId == null ? "nenhuma" : String(expense.categoryId);
        const current = categoryTotals.get(key) ?? { label, paid: 0, unpaid: 0 };
        const amount = Number(expense.amount);
        if (expense.paid) current.paid += amount;
        else current.unpaid += amount;
        categoryTotals.set(key, current);
    }
    const categorySlices: ShareSlice[] = [...categoryTotals.entries()]
        .map(([key, item]) => ({
            label: item.label,
            value: categoryView === "paid" ? item.paid : item.paid + item.unpaid,
            href: categoryView === "paid"
                ? `/expenses?categoria=${key}&pagas=1`
                : `/expenses?categoria=${key}`,
        }))
        .filter((slice) => slice.value > 0)
        .sort((a, b) => b.value - a.value);

    const dueRows = groupInvoiceRows(dueTransactions, () => true);
    const editableExpenseIds = new Set(expenses.map((expense) => expense.id));

    return (
        <div className="page-container">
            <DynamicModal
                isOpen={isExpenseModalOpen}
                onClose={() => setIsExpenseModalOpen(false)}
                title="Editar despesa"
            >
                <ExpenseForm
                    initial={editingExpense}
                    onClose={() => setIsExpenseModalOpen(false)}
                    onSaved={() => setReloadKey((key) => key + 1)}
                />
            </DynamicModal>
            {summaryState === "loading" && (
                <div className="dashboard-skeleton" aria-hidden="true">
                    <div className="dashboard-skeleton-hero" />
                    <div className="dashboard-skeleton-charts">
                        <div className="dashboard-skeleton-card" />
                        <div className="dashboard-skeleton-card" />
                    </div>
                    <ListSkeleton rows={4} />
                </div>
            )}
            {summaryState === "error" && (
                <div className="dashboard-summary-status">
                    <p>Não foi possível carregar a visão geral.</p>
                    <button type="button" className="btn-cancel" onClick={() => setReloadKey((key) => key + 1)}>
                        Tentar de novo
                    </button>
                </div>
            )}
            {summaryState === "ready" && summary && (
                <BalanceHero wallets={wallets} />
            )}

            {summaryState === "ready" && summary && (
            <div className="dashboard-charts">
                <MonthSummary
                    received={summary.paidIncome}
                    paid={summary.paidExpenses}
                    confirmed={summary.confirmedBalance}
                    plannedIncome={summary.projectedIncome}
                    plannedExpenses={summary.categoryEstimates.reduce((sum, item) => sum + item.cap, 0)}
                    projected={summary.projectedBalance}
                />
                <ShareChart
                    key={categoryView}
                    title="Gastos por categoria"
                    slices={categorySlices}
                    empty={categoryView === "paid"
                        ? "Nenhuma despesa paga neste mês"
                        : "Nenhuma despesa lançada neste mês"}
                    variant="donut"
                    options={[
                        { value: "paid", label: "Pagas" },
                        { value: "planned", label: "Previstas" },
                    ]}
                    option={categoryView}
                    optionLabel="Gastos por categoria"
                    onOptionChange={(value) => setCategoryView(value === "paid" ? "paid" : "planned")}
                />
            </div>
            )}

            {summaryState === "ready" && (dueTransactions.length > 0 || (summary && summary.categoryEstimates.length > 0)) && (
            <div className="dashboard-lists">
                {dueTransactions.length > 0 && (
                <section className="dashboard-dues">
                    <h2 className="dashboard-section-title">Vencimentos do mês</h2>
                    <div className="dashboard-list-scroll">
                        {dueRows.map((row) => row.type === "invoice" ? (
                            <InvoiceCycleItem
                                key={`invoice-${row.items[0].paymentMethodId}-${row.items[0].dueDate}`}
                                variant="due"
                                items={row.items}
                                editableIds={editableExpenseIds}
                                onUpdate={() => setReloadKey((key) => key + 1)}
                                onEdit={(expenseId) => {
                                    const expense = expenses.find((item) => item.id === expenseId);
                                    if (!expense) return;
                                    setEditingExpense(expense);
                                    setIsExpenseModalOpen(true);
                                }}
                            />
                        ) : (
                            <DueTransactionItem
                                key={`${row.item.type}-${row.item.id}`}
                                transaction={row.item}
                                onUpdate={() => setReloadKey((key) => key + 1)}
                            />
                        ))}
                    </div>
                </section>
                )}
                {summary && summary.categoryEstimates.length > 0 && (
                    <section className="dashboard-reserves">
                        <Link to="/categories" className="dashboard-section-title dashboard-section-link">Estimativas do mês</Link>
                        <div className="share-chart">
                        {(() => {
                            const capTotal = summary.categoryEstimates.reduce((sum, item) => sum + item.cap, 0);
                            const spentTotal = summary.categoryEstimates.reduce((sum, item) => sum + item.spent, 0);
                            const total = estimateView(spentTotal, capTotal);
                            const arcRatio = total.barWidth / 100;
                            const statusLabel = total.tone === "over"
                                ? (total.overPercent ? `${total.overPercent}% acima do previsto` : "Acima do previsto")
                                : total.tone === "limit"
                                    ? "No limite"
                                    : total.tone === "none"
                                        ? "Sem previsão"
                                        : `${total.usedPercent ?? 0}%`;
                            return (
                                <div className={`estimate-gauge is-${total.heat}`}>
                                    <div className="estimate-gauge-arc">
                                    <svg viewBox="0 0 240 118" className="estimate-gauge-svg" aria-hidden="true">
                                        <path
                                            className="estimate-gauge-track"
                                            d="M 24 100 A 92 78 0 0 1 216 100"
                                            pathLength={1}
                                        />
                                        {arcRatio > 0 && (
                                        <path
                                            className={`estimate-gauge-fill is-${total.heat}`}
                                            d="M 24 100 A 92 78 0 0 1 216 100"
                                            pathLength={1}
                                            strokeDasharray={arcRatio >= 1 ? undefined : `${arcRatio} 1`}
                                        />
                                        )}
                                    </svg>
                                    <div className="estimate-gauge-center">
                                        <span className={`estimate-gauge-percent is-${total.heat}`}>{statusLabel}</span>
                                        <span className="estimate-gauge-spent">{formatCurrency(spentTotal)}</span>
                                        <span className="estimate-gauge-cap">
                                            {total.tone === "none"
                                                ? "Sem estimativa neste mês"
                                                : `${formatCurrency(capTotal)} em estimativas`}
                                        </span>
                                    </div>
                                    </div>
                                    {total.tone === "over" && (
                                        <p className="estimate-gauge-alert">
                                            Excedente de {formatCurrency(total.surplus)}
                                        </p>
                                    )}
                                    {total.tone === "none" && spentTotal > 0 && (
                                        <p className="estimate-gauge-note">Gasto sem estimativa neste mês</p>
                                    )}
                                </div>
                            );
                        })()}
                        <div className="estimate-list">
                            {[...summary.categoryEstimates]
                                .sort((a, b) => {
                                    const rank = (item: typeof a) => (
                                        item.cap > 0 ? item.spent / item.cap : item.spent > 0 ? Number.POSITIVE_INFINITY : 0
                                    );
                                    return rank(b) - rank(a);
                                })
                                .map((item) => {
                                    const view = estimateView(item.spent, item.cap);
                                    return (
                                        <Link key={item.categoryId} to={`/expenses?categoria=${item.categoryId}`} className={`estimate-row is-${view.tone}`}>
                                            <div className="estimate-row-top">
                                                <span className="estimate-name">{item.name}</span>
                                                <span className={`estimate-meta is-${view.tone}`}>
                                                    {view.tone === "none"
                                                        ? formatCurrency(item.spent)
                                                        : `${formatCurrency(item.spent)} de ${formatCurrency(item.cap)}`}
                                                </span>
                                            </div>
                                            {view.tone === "over" && (
                                                <div className="estimate-over-copy">
                                                    <span className="estimate-badge">
                                                        {view.overPercent ? `+${view.overPercent}% acima` : "Acima do previsto"}
                                                    </span>
                                                    <p className="estimate-overflow">
                                                        {formatCurrency(view.surplus)} além do previsto
                                                    </p>
                                                </div>
                                            )}
                                            {view.tone === "limit" && (
                                                <span className="estimate-badge is-limit">No limite</span>
                                            )}
                                            {view.tone === "none" && (
                                                <p className="estimate-none-copy">Sem previsão</p>
                                            )}
                                            <div className="estimate-bar-line">
                                                <div className="category-estimate-bar">
                                                    <div
                                                        className={`category-estimate-fill is-${view.heat}`}
                                                        style={{ width: `${view.barWidth}%` }}
                                                    />
                                                </div>
                                                {(view.tone === "ok" || view.tone === "limit") && (
                                                    <span className={`estimate-percent is-${view.heat}`}>{view.usedPercent}%</span>
                                                )}
                                            </div>
                                        </Link>
                                    );
                                })}
                        </div>
                        </div>
                    </section>
                )}
            </div>
            )}
        </div>
    );
}

export default Dashboard;
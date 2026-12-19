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
import ShareChart, { type ShareSlice } from "../components/ui/ShareChart/ShareChart";
import { useAuthStore } from "../stores/authStore";
import { useMemberFilterStore } from "../stores/memberFilterStore";
import { useMonthStore } from "../stores/monthStore";
import { deletedEntityLabel } from "../utils/deletedEntityLabel";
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

    const walletSlices: ShareSlice[] = wallets
        .filter((wallet) => Number(wallet.balance) !== 0)
        .map((wallet) => ({ label: wallet.name, value: Number(wallet.balance) }))
        .sort((a, b) => b.value - a.value);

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
                <BalanceHero
                    wallets={wallets}
                    received={summary.paidIncome}
                    paid={summary.paidExpenses}
                    confirmed={summary.confirmedBalance}
                    plannedIncome={summary.projectedIncome}
                    plannedExpenses={summary.categoryEstimates.reduce((sum, item) => sum + item.cap, 0)}
                    projected={summary.projectedBalance}
                />
            )}

            {summaryState === "ready" && <div className="dashboard-charts">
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
                <ShareChart
                    title="Saldo atual das carteiras"
                    slices={walletSlices}
                    empty="Nenhuma carteira com saldo"
                    variant="pie"
                    signed
                    action={{ label: "Ver carteiras", to: "/wallets" }}
                />
            </div>}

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
                            const totalPercent = capTotal > 0 ? Math.round((spentTotal / capTotal) * 100) : 0;
                            const overTotal = totalPercent > 100;
                            const arcRatio = Math.min(1, capTotal > 0 ? spentTotal / capTotal : 0);
                            const arcLength = Math.PI * Math.sqrt((92 ** 2 + 78 ** 2) / 2);
                            return (
                                <div className="estimate-gauge">
                                    <div className="estimate-gauge-arc">
                                    <svg viewBox="0 0 240 118" className="estimate-gauge-svg" aria-hidden="true">
                                        <path
                                            className="estimate-gauge-track"
                                            d="M 24 100 A 92 78 0 0 1 216 100"
                                        />
                                        {arcRatio > 0 && (
                                        <path
                                            className={`estimate-gauge-fill ${totalPercent > 100 ? "over" : ""}`}
                                            d="M 24 100 A 92 78 0 0 1 216 100"
                                            strokeDasharray={`${arcLength * arcRatio} ${arcLength}`}
                                        />
                                        )}
                                    </svg>
                                    <div className="estimate-gauge-center">
                                        <span className={`estimate-gauge-percent ${overTotal ? "over" : ""}`}>{totalPercent}%</span>
                                        <span className="estimate-gauge-spent">{formatCurrency(spentTotal)}</span>
                                        <span className="estimate-gauge-cap">{formatCurrency(capTotal)} em estimativas</span>
                                    </div>
                                    </div>
                                    {overTotal && (
                                        <p className="estimate-gauge-alert">
                                            Estourou o teto · {formatCurrency(spentTotal - capTotal)} acima do teto
                                        </p>
                                    )}
                                </div>
                            );
                        })()}
                        <div className="estimate-list">
                            {[...summary.categoryEstimates]
                                .sort((a, b) => {
                                    const ratioA = a.cap > 0 ? a.spent / a.cap : 0;
                                    const ratioB = b.cap > 0 ? b.spent / b.cap : 0;
                                    return ratioB - ratioA;
                                })
                                .map((item) => {
                                    const ratio = item.cap > 0 ? item.spent / item.cap : 0;
                                    const percent = Math.round(ratio * 100);
                                    const barWidth = Math.min(100, percent);
                                    const tone = percent > 100 ? "over" : percent >= 80 ? "warn" : "";
                                    const over = percent > 100;
                                    return (
                                        <Link key={item.categoryId} to={`/expenses?categoria=${item.categoryId}`} className="estimate-row">
                                            <div className="estimate-row-top">
                                                <span className="estimate-name">{item.name}</span>
                                                <span className={`estimate-meta ${tone}`}>
                                                    {formatCurrency(item.spent)} de {formatCurrency(item.cap)}
                                                </span>
                                            </div>
                                            {over && (
                                                <p className="estimate-overflow">
                                                    Estourou o teto · {formatCurrency(item.spent - item.cap)} acima do teto
                                                </p>
                                            )}
                                            <div className="estimate-bar-line">
                                                <div className="category-estimate-bar">
                                                    <div
                                                        className={`category-estimate-fill ${tone}`}
                                                        style={{ width: `${barWidth}%` }}
                                                    />
                                                </div>
                                                <span className={`estimate-percent ${tone}`}>{percent}%</span>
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
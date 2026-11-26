import { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";

import type { Expense, Summary, DueTransaction, Wallet } from "../types";

import { getSummary, getDueTransactions } from "../api/dashboard";
import { getExpenses } from "../api/expenses";
import { getWallets } from "../api/wallets";
import DueTransactionItem from "../components/items/DueTransactionItem/DueTransactionItem";
import InfoCard from "../components/ui/InfoCard/InfoCard";
import ShareChart, { type ShareSlice } from "../components/ui/ShareChart/ShareChart";
import { useAuthStore } from "../stores/authStore";
import { useMonthStore } from "../stores/monthStore";
import { formatCurrency } from "../utils/formatters";
import { toastApiError } from "../utils/toast";

function Dashboard() {
    const activeMonth = useMonthStore((state) => state.activeMonth);
    const activeWorkspaceId = useAuthStore((state) => state.activeWorkspaceId);
    const [summary, setSummary] = useState<Summary | null>(null);
    const [dueTransactions, setDueTransactions] = useState<DueTransaction[]>([]);
    const [expenses, setExpenses] = useState<Expense[]>([]);
    const [wallets, setWallets] = useState<Wallet[]>([]);

    const loadDashboard = useCallback(async () => {
        try {
            const [dataSummary, dues, expenseData, walletData] = await Promise.all([
                getSummary(activeMonth),
                getDueTransactions(activeMonth),
                getExpenses(activeMonth),
                getWallets(),
            ]);
            setSummary(dataSummary);
            setDueTransactions(dues);
            setExpenses(expenseData.expenses);
            setWallets(walletData.wallets);
        } catch (err) {
            toastApiError(err, "Erro ao carregar o dashboard");
        }
    }, [activeMonth]);

    useEffect(() => {
        loadDashboard();
    }, [activeWorkspaceId, loadDashboard]);

    const categoryTotals = new Map<string, { label: string; value: number; href: string }>();
    for (const expense of expenses) {
        if (!expense.paid) continue;
        const label = expense.categoryName?.trim() || "Sem categoria";
        const key = expense.categoryId == null ? "nenhuma" : String(expense.categoryId);
        const current = categoryTotals.get(key);
        categoryTotals.set(key, {
            label,
            value: (current?.value ?? 0) + Number(expense.amount),
            href: `/expenses?categoria=${key}&pagas=1`,
        });
    }
    const categorySlices: ShareSlice[] = [...categoryTotals.values()]
        .sort((a, b) => b.value - a.value);

    const walletSlices: ShareSlice[] = wallets
        .filter((wallet) => wallet.balance > 0)
        .map((wallet) => ({ label: wallet.name, value: Number(wallet.balance) }))
        .sort((a, b) => b.value - a.value);

    return (
        <div className="page-container">
            {summary ? (
                <div className="dashboard-cards">
                    <InfoCard
                        label="Receitas previstas"
                        value={summary.totalIncome}
                        paidValue={summary.paidIncome}
                        paidLabel="Recebido"
                        unpaidValue={summary.unpaidIncome}
                        unpaidLabel="A receber"
                        type="income"
                        to="/incomes"
                    />
                    <InfoCard
                        label="Despesas previstas"
                        value={summary.totalExpenses + (summary.categoryEstimateRemaining || 0)}
                        paidValue={summary.paidExpenses}
                        paidLabel="Pago"
                        unpaidValue={summary.unpaidExpenses}
                        unpaidLabel="A pagar"
                        estimateValue={summary.categoryEstimates.length > 0 ? summary.categoryEstimateRemaining : undefined}
                        estimateLabel="Estimativas restantes"
                        type="expense"
                        to="/expenses"
                    />
                    <InfoCard
                        label="Saldo previsto"
                        value={summary.projectedBalance}
                        secondaryLabel="Saldo confirmado"
                        secondaryValue={summary.confirmedBalance}
                        type="balance"
                    />
                </div>
            ) : (
                "Sem visão geral"
            )}

            <div className="dashboard-charts">
                <ShareChart
                    title="Gastos por categoria"
                    slices={categorySlices}
                    empty="Nenhum gasto neste mês"
                    variant="donut"
                />
                <ShareChart
                    title="Carteiras"
                    slices={walletSlices}
                    empty="Nenhuma carteira com saldo"
                    variant="pie"
                    action={{ label: "Ver carteiras", to: "/wallets" }}
                />
            </div>

            {(dueTransactions.length > 0 || (summary && summary.categoryEstimates.length > 0)) && (
            <div className="dashboard-lists">
                {dueTransactions.length > 0 && (
                <section className="dashboard-dues">
                    <h2 className="dashboard-section-title">Vencimentos do mês</h2>
                    <div className="dashboard-list-scroll">
                        {dueTransactions.map(transaction =>
                            <DueTransactionItem
                                key={`${transaction.type}-${transaction.id}`}
                                transaction={transaction}
                                onUpdate={loadDashboard}
                            />
                        )}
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
                            const arcRatio = Math.min(1, capTotal > 0 ? spentTotal / capTotal : 0);
                            const arcLength = Math.PI * Math.sqrt((92 ** 2 + 78 ** 2) / 2);
                            return (
                                <div className="estimate-gauge">
                                    <svg viewBox="0 0 240 118" className="estimate-gauge-svg" aria-hidden="true">
                                        <path
                                            className="estimate-gauge-track"
                                            d="M 24 100 A 92 78 0 0 1 216 100"
                                        />
                                        <path
                                            className={`estimate-gauge-fill ${totalPercent > 100 ? "over" : ""}`}
                                            d="M 24 100 A 92 78 0 0 1 216 100"
                                            strokeDasharray={`${arcLength * arcRatio} ${arcLength}`}
                                        />
                                    </svg>
                                    <div className="estimate-gauge-center">
                                        <span className="estimate-gauge-percent">{totalPercent}%</span>
                                        <span className="estimate-gauge-spent">{formatCurrency(spentTotal)}</span>
                                        <span className="estimate-gauge-cap">{formatCurrency(capTotal)} em estimativas</span>
                                    </div>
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
                                    return (
                                        <Link key={item.categoryId} to={`/expenses?categoria=${item.categoryId}`} className="estimate-row">
                                            <div className="estimate-row-top">
                                                <span className="estimate-name">{item.name}</span>
                                                <span className={`estimate-meta ${tone}`}>
                                                    {formatCurrency(item.spent)} de {formatCurrency(item.cap)}
                                                </span>
                                            </div>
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
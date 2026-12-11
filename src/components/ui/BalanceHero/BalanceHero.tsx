import { ArrowDownRight, ArrowUpRight, Scale, Wallet as WalletIcon } from "lucide-react";

import type { Wallet } from "../../../types";

import { formatCurrency } from "../../../utils/formatters";

import "./BalanceHero.css";

const WALLET_COLORS = [
  "#5fba72",
  "#c4a35a",
  "#6a9eb5",
  "#8fd4a3",
  "#d08a6a",
  "#7d9a62",
  "#b7c4a3",
  "#4e8b5a",
  "#8f7d62",
  "#3d6b78",
];

interface BalanceHeroProps {
  wallets: Wallet[];
  received: number;
  paid: number;
  confirmed: number;
  plannedIncome: number;
  plannedExpenses: number;
  projected: number;
}

function tone(amount: number): string {
  if (amount < 0) return "is-out";
  if (amount > 0) return "is-in";
  return "";
}

function confirmedHint(confirmed: number): string {
  if (confirmed < 0) return `Gastou ${formatCurrency(Math.abs(confirmed))} a mais do que recebeu`;
  if (confirmed > 0) return `Recebeu ${formatCurrency(confirmed)} a mais do que pagou`;
  return "Recebido igual ao pago";
}

export default function BalanceHero({
  wallets,
  received,
  paid,
  confirmed,
  plannedIncome,
  plannedExpenses,
  projected,
}: BalanceHeroProps) {
  const stock = wallets.reduce((sum, wallet) => sum + Number(wallet.balance), 0);
  const ranked = wallets
    .filter((wallet) => Number(wallet.balance) !== 0)
    .sort((a, b) => Number(b.balance) - Number(a.balance));
  const parts = ranked.slice(0, 3).map((wallet, index) => ({
    id: wallet.id,
    name: wallet.name,
    balance: Number(wallet.balance),
    color: WALLET_COLORS[index % WALLET_COLORS.length],
  }));
  const positive = parts.filter((part) => part.balance > 0);
  const shownTotal = positive.reduce((sum, part) => sum + part.balance, 0);

  return (
    <section className="balance-hero" aria-label="Saldo das carteiras">
      <div className="balance-hero-card balance-hero-stock">
        <span className="balance-hero-stock-label">
          <WalletIcon size={15} />
          Saldo das carteiras
        </span>
        <span className={`balance-hero-stock-value ${tone(stock)}`}>{formatCurrency(stock)}</span>
        {ranked.length > 3 && (
          <span className="balance-hero-stock-note">Carteiras com mais saldo</span>
        )}
        {shownTotal > 0 && (
          <div className="balance-hero-bar" aria-hidden="true">
            {positive.map((part) => (
              <span
                key={part.id}
                style={{ width: `${(part.balance / shownTotal) * 100}%`, background: part.color }}
              />
            ))}
          </div>
        )}
        {parts.length > 0 && (
          <ul className="balance-hero-wallets">
            {parts.map((part) => (
              <li key={part.id}>
                <span className="balance-hero-dot" style={{ background: part.color }} />
                <span className="balance-hero-wallet-name">{part.name}</span>
                <span className="balance-hero-wallet-amount">{formatCurrency(part.balance)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="balance-hero-side">
        <div className="balance-hero-card balance-hero-metric">
          <span className="balance-hero-icon is-in" aria-hidden="true">
            <ArrowUpRight size={16} />
          </span>
          <div className="balance-hero-metric-copy">
            <span className="balance-hero-stat-label">Recebido</span>
            <span className="balance-hero-stat-value is-in">{formatCurrency(received)}</span>
            <span className="balance-hero-stat-hint">Receitas recebidas no mês</span>
            <span className="balance-hero-stat-extra">Previstas {formatCurrency(plannedIncome)}</span>
          </div>
        </div>
        <div className="balance-hero-card balance-hero-metric">
          <span className="balance-hero-icon is-out" aria-hidden="true">
            <ArrowDownRight size={16} />
          </span>
          <div className="balance-hero-metric-copy">
            <span className="balance-hero-stat-label">Pago</span>
            <span className="balance-hero-stat-value is-out">{formatCurrency(paid)}</span>
            <span className="balance-hero-stat-hint">Despesas pagas no mês</span>
            <span className="balance-hero-stat-extra">Previstas {formatCurrency(plannedExpenses)}</span>
          </div>
        </div>
        <div className="balance-hero-card balance-hero-metric is-wide">
          <span className={`balance-hero-icon ${tone(confirmed) || "is-neutral"}`} aria-hidden="true">
            <Scale size={16} />
          </span>
          <div className="balance-hero-metric-copy">
            <span className="balance-hero-stat-label">Saldo confirmado</span>
            <span className={`balance-hero-stat-value ${tone(confirmed)}`}>{formatCurrency(confirmed)}</span>
            <span className="balance-hero-stat-extra">Previsto {formatCurrency(projected)}</span>
            <span className="balance-hero-stat-hint">{confirmedHint(confirmed)}</span>
          </div>
        </div>
      </div>
    </section>
  );
}

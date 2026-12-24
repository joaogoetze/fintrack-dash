import { Link } from "react-router-dom";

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

const MAX_WALLETS = 5;

interface BalanceHeroProps {
  wallets: Wallet[];
}

function tone(amount: number): string {
  if (amount < 0) return "is-out";
  if (amount > 0) return "is-in";
  return "";
}

export default function BalanceHero({ wallets }: BalanceHeroProps) {
  const stock = wallets.reduce((sum, wallet) => sum + Number(wallet.balance), 0);
  const parts = wallets
    .filter((wallet) => Number(wallet.balance) !== 0)
    .sort((a, b) => Number(b.balance) - Number(a.balance))
    .slice(0, MAX_WALLETS)
    .map((wallet, index) => ({
      id: wallet.id,
      name: wallet.name,
      balance: Number(wallet.balance),
      color: WALLET_COLORS[index % WALLET_COLORS.length],
    }));

  return (
    <section className="balance-hero-section">
      <h2 className="dashboard-section-title">Saldo atual</h2>
      <div className="balance-hero-card balance-hero-stock">
        <div className="balance-hero-stock-head">
          <span className={`balance-hero-stock-value ${tone(stock)}`}>{formatCurrency(stock)}</span>
          <Link to="/wallets" className="share-chart-action">Ver carteiras</Link>
        </div>
        {parts.length > 0 ? (
          <div className="balance-hero-wallets-wrap">
            <span className="balance-hero-stock-note">Carteiras com mais saldo</span>
            <ul className="balance-hero-wallets">
              {parts.map((part) => (
                <li key={part.id}>
                  <span className="balance-hero-dot" style={{ background: part.color }} />
                  <span className="balance-hero-wallet-copy">
                    <span className="balance-hero-wallet-name" title={part.name}>{part.name}</span>
                    <span className={`balance-hero-wallet-amount${part.balance < 0 ? " is-out" : ""}`}>
                      {formatCurrency(part.balance)}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <span className="balance-hero-stat-hint">Nenhuma carteira com saldo</span>
        )}
      </div>
    </section>
  );
}

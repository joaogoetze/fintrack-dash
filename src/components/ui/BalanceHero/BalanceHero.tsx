import { ArrowDownRight, ArrowUpRight, Wallet as WalletIcon } from "lucide-react";
import { Link } from "react-router-dom";

import type { Wallet } from "../../../types";

import { formatCurrency } from "../../../utils/formatters";

import "./BalanceHero.css";

interface BalanceHeroProps {
  wallets: Wallet[];
  onAddExpense: () => void;
  onAddIncome: () => void;
}

function tone(amount: number): string {
  if (amount < 0) return "is-out";
  if (amount > 0) return "is-in";
  return "";
}

export default function BalanceHero({ wallets, onAddExpense, onAddIncome }: BalanceHeroProps) {
  const stock = wallets.reduce((sum, wallet) => sum + Number(wallet.balance), 0);

  return (
    <section className="balance-hero-section">
      <div className="balance-hero-card balance-hero-stock">
        <svg
          className="balance-wave"
          viewBox="0 0 600 250"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="balanceWaveGradient" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#416b43" stopOpacity="0.10" />
              <stop offset="50%" stopColor="#689760" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#315b37" stopOpacity="0.48" />
            </linearGradient>
            <linearGradient id="balanceWaveGradient2" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#456d42" stopOpacity="0.02" />
              <stop offset="100%" stopColor="#81ae70" stopOpacity="0.15" />
            </linearGradient>
          </defs>
          <path
            fill="url(#balanceWaveGradient)"
            d="M 150 250 C 195 222, 225 192, 285 181 C 350 170, 370 145, 405 115 C 450 76, 490 72, 530 94 C 565 111, 580 132, 600 119 L 600 250 Z"
          />
          <path
            fill="url(#balanceWaveGradient2)"
            d="M 240 250 C 290 220, 325 201, 375 195 C 425 187, 455 158, 495 158 C 535 157, 565 177, 600 164 L 600 250 Z"
          />
        </svg>
        <div className="balance-content">
          <h2 className="balance-hero-title">Saldo atual</h2>
          <div className="balance-hero-stock-head">
            <span className={`balance-hero-stock-value ${tone(stock)}`}>{formatCurrency(stock)}</span>
          </div>
          <div className="balance-hero-actions">
            <button type="button" className="balance-hero-action" onClick={onAddExpense}>
              <span className="balance-hero-action-icon" aria-hidden="true">
                <ArrowDownRight size={20} />
              </span>
              <span className="balance-hero-action-label">Despesa</span>
            </button>
            <button type="button" className="balance-hero-action" onClick={onAddIncome}>
              <span className="balance-hero-action-icon" aria-hidden="true">
                <ArrowUpRight size={20} />
              </span>
              <span className="balance-hero-action-label">Receita</span>
            </button>
            <Link to="/wallets" className="balance-hero-action">
              <span className="balance-hero-action-icon is-plain" aria-hidden="true">
                <WalletIcon size={20} />
              </span>
              <span className="balance-hero-action-label">Carteiras</span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

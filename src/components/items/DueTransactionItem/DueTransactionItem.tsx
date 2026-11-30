import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { useState } from "react";

import type { DueTransaction } from "../../../types";

import { updateExpensePaid } from "../../../api/expenses";
import { updateIncomePaid } from "../../../api/incomes";
import { getDueStatus } from "../../../utils/dueStatus";
import { formatDate, formatCurrency } from "../../../utils/formatters";
import { toastApiError } from "../../../utils/toast";
import MemberAvatar from "../../ui/MemberAvatar/MemberAvatar";
import PaymentModal, { type PaymentConfirm } from "../../ui/PaymentModal/PaymentModal";
import StatusChip from "../../ui/StatusChip/StatusChip";

import "./DueTransactionItem.css";

interface DueTransactionItemProps {
  transaction: DueTransaction;
  onUpdate?: () => void;
}

function DueTransactionItem({ transaction, onUpdate }: DueTransactionItemProps) {
  const [loading, setLoading] = useState(false);
  const [isWalletModalOpen, setIsWalletModalOpen] = useState(false);

  const isInvoice = transaction.type === "expense" && transaction.paymentMethodKind === "invoice";

  const updatePaid = (
    newPaid: boolean,
    paymentMethodId?: number,
    date?: string | null,
    settleInvoice?: boolean,
    sourceWalletId?: number,
    destinationWalletId?: number,
    categoryId?: number | null,
  ) =>
    transaction.type === "expense"
      ? updateExpensePaid(
          transaction.id,
          newPaid,
          paymentMethodId,
          Number(transaction.amount),
          date,
          settleInvoice,
          sourceWalletId,
          destinationWalletId,
          categoryId,
        )
      : updateIncomePaid(transaction.id, newPaid, paymentMethodId, Number(transaction.amount), date);

  const handlePaidChange = async (newPaid: boolean) => {
    if (newPaid) {
      setIsWalletModalOpen(true);
      return;
    }

    setLoading(true);
    try {
      if (transaction.type === "income") {
        await updateIncomePaid(transaction.id, false, transaction.walletId, Number(transaction.amount));
      } else {
        await updatePaid(newPaid, transaction.paymentMethodId ?? undefined);
      }
      onUpdate?.();
    } catch (err) {
      toastApiError(err, "Erro ao atualizar pagamento");
    } finally {
      setLoading(false);
    }
  };

  const handleWalletConfirm = async (payload: PaymentConfirm) => {
    setLoading(true);
    try {
      if (transaction.type === "income") {
        await updateIncomePaid(transaction.id, true, payload.walletId, Number(transaction.amount), payload.date);
      } else {
        await updatePaid(
          true,
          payload.paymentMethodId,
          payload.date,
          payload.settleInvoice,
          payload.sourceWalletId,
          payload.destinationWalletId,
          payload.categoryId,
        );
      }
      onUpdate?.();
    } catch (err) {
      toastApiError(err, "Erro ao marcar como pago");
    } finally {
      setLoading(false);
    }
  };

  const status = getDueStatus(transaction);
  const Icon = transaction.type === "expense" ? ArrowDownRight : ArrowUpRight;

  return (
    <>
      <div className={`due-card ${status} due-${transaction.type}`}>
        <div className="due-card-header">
          <div className="due-card-name-wrapper">
            <Icon size={18} className="due-icon" />
            <MemberAvatar memberId={transaction.memberId} />
            <span className="due-card-name">{transaction.name}</span>
            {isInvoice && (
              <span className="invoice-chip">
                {transaction.paymentMethodName
                  ? `Fatura ${transaction.paymentMethodName}`
                  : "Fatura"}
                {formatDate(transaction.dueDate) ? ` · ${formatDate(transaction.dueDate)}` : ""}
              </span>
            )}
          </div>
          <StatusChip
            status={status}
            paid={transaction.paid}
            type={transaction.type}
            onClick={() => handlePaidChange(!transaction.paid)}
            disabled={loading}
          />
        </div>
        <div className="due-card-info">
          <span className="due-card-label">Valor</span>
          <span className="due-card-value">{formatCurrency(transaction.amount)}</span>
        </div>
        {transaction.type === "income" && transaction.walletName && (
          <div className="due-card-info">
            <span className="due-card-label">Carteira</span>
            <span className="due-card-value">{transaction.walletName}</span>
          </div>
        )}
        {transaction.type === "expense" && (transaction.paymentMethodName || transaction.walletName) && (
          <div className="due-card-info">
            <span className="due-card-label">Método</span>
            <span className="due-card-value">
              {transaction.paymentMethodName || transaction.walletName}
              {transaction.destinationWalletName ? ` → ${transaction.destinationWalletName}` : ""}
            </span>
          </div>
        )}
        <div className="due-card-info">
          <span className="due-card-label">Data de vencimento</span>
          <span className="due-card-value">
            {formatDate(transaction.dueDate) || "Nenhuma data"}
          </span>
        </div>
      </div>

      <PaymentModal
        isOpen={isWalletModalOpen}
        onClose={() => setIsWalletModalOpen(false)}
        onConfirm={handleWalletConfirm}
        mode={transaction.type === "income" ? "receive" : "pay"}
        initialPaymentMethodId={transaction.paymentMethodId}
        initialWalletId={transaction.walletId}
        initialDate={transaction.date || transaction.dueDate}
        invoiceExpenseId={isInvoice ? transaction.id : undefined}
        showCategory={transaction.type === "expense"}
        initialCategoryId={transaction.categoryId}
      />
    </>
  );
}

export default DueTransactionItem;

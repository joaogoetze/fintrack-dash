import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { useState } from "react";

import type { DueTransaction } from "../../../types";

import { updateExpensePaid } from "../../../api/expenses";
import { updateIncomePaid } from "../../../api/incomes";
import { getDueStatus } from "../../../utils/dueStatus";
import { formatDate, formatCurrency } from "../../../utils/formatters";
import { invoiceCycleLabel, paymentMethodLabel } from "../../../utils/paymentMethodLabel";
import { toastApiError } from "../../../utils/toast";
import DeletedEntityLabel from "../../ui/DeletedEntityLabel/DeletedEntityLabel";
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
        <div className="due-card-line">
          <div className="due-card-name-wrapper">
            <Icon size={16} className="due-icon" />
            <MemberAvatar memberId={transaction.memberId} />
            <span className="due-card-name" title={transaction.name}>{transaction.name}</span>
            {transaction.type === "income" && transaction.walletName && (
              <span className="due-card-context">
                <DeletedEntityLabel name={transaction.walletName} deleted={transaction.walletDeleted} empty="" />
              </span>
            )}
            {transaction.type === "expense" && (transaction.paymentMethodId || transaction.walletName) && (
              <span className="due-card-context">
                {transaction.paymentMethodId ? (
                  <>
                    {paymentMethodLabel(transaction, "Fatura")}
                    {transaction.destinationWalletName ? (
                      <>
                        {" → "}
                        <DeletedEntityLabel
                          name={transaction.destinationWalletName}
                          deleted={transaction.destinationWalletDeleted}
                          empty=""
                        />
                      </>
                    ) : null}
                  </>
                ) : (
                  <DeletedEntityLabel name={transaction.walletName} deleted={transaction.walletDeleted} empty="" />
                )}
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
        <div className="due-card-line due-card-meta">
          <span className="due-card-value">{formatCurrency(transaction.amount)}</span>
          <span className="due-card-due">{formatDate(transaction.dueDate) || "—"}</span>
          {isInvoice && (
            <span className="invoice-chip" title={invoiceCycleLabel(transaction.paymentMethodWalletName)}>
              {invoiceCycleLabel(transaction.paymentMethodWalletName)}
            </span>
          )}
        </div>
      </div>

      <PaymentModal
        isOpen={isWalletModalOpen}
        onClose={() => setIsWalletModalOpen(false)}
        onConfirm={handleWalletConfirm}
        mode={transaction.type === "income" ? "receive" : "pay"}
        initialPaymentMethodId={transaction.paymentMethodId}
        initialWalletId={transaction.walletId}
        initialSourceWalletId={transaction.walletId}
        initialDestinationWalletId={transaction.destinationWalletId}
        initialDate={transaction.date || transaction.dueDate}
        invoiceExpenseId={isInvoice ? transaction.id : undefined}
        showCategory={transaction.type === "expense"}
        initialCategoryId={transaction.categoryId}
      />
    </>
  );
}

export default DueTransactionItem;

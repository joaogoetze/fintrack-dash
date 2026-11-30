import { ArrowDownRight, Trash2, Pencil } from "lucide-react";
import { useState } from "react";

import type { Expense } from "../../../types";

import { updateExpensePaid, deleteExpense } from "../../../api/expenses";
import { getDueStatus } from "../../../utils/dueStatus";
import { formatDate, formatCurrency } from "../../../utils/formatters";
import { toastApiError } from "../../../utils/toast";
import ConfirmDialog from "../../ui/ConfirmDialog/ConfirmDialog";
import MemberAvatar from "../../ui/MemberAvatar/MemberAvatar";
import PaymentModal, { type PaymentConfirm } from "../../ui/PaymentModal/PaymentModal";
import StatusChip from "../../ui/StatusChip/StatusChip";

import "./ExpenseItem.css";

interface ExpenseItemProps {
  expense: Expense;
  onUpdate?: () => void;
  onEdit?: (expense: Expense) => void;
}

function ExpenseItem({ expense, onUpdate, onEdit }: ExpenseItemProps) {
  
  const [loading, setLoading] = useState(false);
  const [isWalletModalOpen, setIsWalletModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  const isInvoice = expense.paymentMethodKind === "invoice";

  const handlePaidChange = async (newPaid: boolean) => {
    if (newPaid) {
      setIsWalletModalOpen(true);
      return;
    }

    setLoading(true);
    try {
      await updateExpensePaid(
        expense.id,
        newPaid,
        expense.paymentMethodId ?? undefined,
        Number(expense.amount),
        newPaid ? expense.date : undefined
      );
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
      await updateExpensePaid(
        expense.id,
        true,
        payload.paymentMethodId,
        Number(expense.amount),
        payload.date,
        payload.settleInvoice,
        payload.sourceWalletId,
        payload.destinationWalletId,
        payload.categoryId,
      );
      onUpdate?.();
    } catch (err) {
      toastApiError(err, "Erro ao marcar como pago");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (scope?: "later") => {
    setLoading(true);
    try {
      await deleteExpense(expense.id, scope);
      setIsDeleteModalOpen(false);
      onUpdate?.();
    } catch (err) {
      toastApiError(err, "Erro ao excluir despesa");
    } finally {
      setLoading(false);
    }
  };

  const canDeleteLater = Boolean(
    expense.installmentGroupId
    && expense.installmentIndex != null
    && expense.installmentCount != null
    && expense.installmentIndex < expense.installmentCount
  );

  const deleteMessage = canDeleteLater
    ? "Excluir só esta parcela, ou esta e as posteriores (também nos meses seguintes)?"
    : expense.paid
      ? `O valor de ${formatCurrency(expense.amount)} será adicionado de volta à carteira. Deseja excluir esta despesa?`
      : "Deseja excluir esta despesa?";

  const status = getDueStatus(expense);

  return (
    <>
      <div className={`expense-item-row ${!expense.paid ? "" : "unpaid"}`}>
        <div className="item-cell item-name-cell">
          <ArrowDownRight size={18} className="expense-icon" />
          <MemberAvatar memberId={expense.memberId} />
          <span className="item-name">{expense.name}</span>
          {isInvoice && (
            <span className="invoice-chip">
              {expense.paymentMethodName
                ? `Fatura ${expense.paymentMethodName}`
                : "Fatura"}
              {formatDate(expense.dueDate) ? ` · ${formatDate(expense.dueDate)}` : ""}
            </span>
          )}
        </div>
        <div className="item-cell item-value-cell">
          <span className="item-label-mobile">Valor:</span>
          <span className="item-value">{formatCurrency(expense.amount)}</span>
        </div>
        <div className="item-cell item-date-cell">
          <span className="item-label-mobile">Data:</span>
          <span className="item-date">{formatDate(expense.date) || "-"}</span>
        </div>
        <div className="item-cell item-date-cell">
          <span className="item-label-mobile">Vencimento:</span>
          <span className="item-date">{formatDate(expense.dueDate) || "-"}</span>
        </div>
        <div className="item-cell item-wallet-cell">
          <span className="item-label-mobile">Método:</span>
          <span className="item-wallet">
            {expense.paymentMethodName || expense.walletName || "-"}
            {expense.destinationWalletName ? ` → ${expense.destinationWalletName}` : ""}
          </span>
        </div>
        <div className="item-cell item-category-cell">
          <span className="item-label-mobile">Categoria:</span>
          <span className="item-category">{expense.categoryName || "-"}</span>
        </div>
        <div className="item-cell item-status-cell">
          <span className="item-label-mobile">Status:</span>
          <StatusChip
            status={status}
            paid={expense.paid}
            type="expense"
            onClick={() => handlePaidChange(!expense.paid)}
            disabled={loading}
          />
        </div>
        <div className="item-cell item-actions-cell">
          <button
            type="button"
            className="item-action-btn edit-btn"
            onClick={() => onEdit?.(expense)}
            disabled={loading}
            title="Editar"
          >
            <Pencil size={18} />
          </button>
          <button
            type="button"
            className="item-action-btn delete-btn"
            onClick={() => setIsDeleteModalOpen(true)}
            disabled={loading}
            title="Excluir"
          >
            <Trash2 size={18} />
          </button>
        </div>
      </div>

      <PaymentModal
        isOpen={isWalletModalOpen}
        onClose={() => setIsWalletModalOpen(false)}
        onConfirm={handleWalletConfirm}
        initialPaymentMethodId={expense.paymentMethodId}
        initialDate={expense.date || expense.dueDate}
        invoiceExpenseId={isInvoice ? expense.id : undefined}
        showCategory
        initialCategoryId={expense.categoryId}
      />

      <ConfirmDialog
        isOpen={isDeleteModalOpen}
        title="Excluir despesa"
        message={deleteMessage}
        confirmText="Excluir só esta"
        secondaryText={canDeleteLater ? "Excluir esta e as posteriores" : undefined}
        onConfirm={() => handleDelete()}
        onSecondary={canDeleteLater ? () => handleDelete("later") : undefined}
        onClose={() => setIsDeleteModalOpen(false)}
      />
    </>
  );
}

export default ExpenseItem;
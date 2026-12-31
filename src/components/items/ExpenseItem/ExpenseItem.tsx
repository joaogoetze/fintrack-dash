import { ArrowDownRight, Tag, Trash2, Pencil } from "lucide-react";
import { useState } from "react";

import type { Expense } from "../../../types";

import { updateExpensePaid, deleteExpense, restoreExpense } from "../../../api/expenses";
import { getDueStatus } from "../../../utils/dueStatus";
import { formatDate, formatCurrency } from "../../../utils/formatters";
import { invoiceCycleLabel, paymentMethodLabel } from "../../../utils/paymentMethodLabel";
import { deleteWithUndo, toastApiError } from "../../../utils/toast";
import ConfirmDialog from "../../ui/ConfirmDialog/ConfirmDialog";
import DeletedEntityLabel from "../../ui/DeletedEntityLabel/DeletedEntityLabel";
import MemberAvatar from "../../ui/MemberAvatar/MemberAvatar";
import PaymentModal, { type PaymentConfirm } from "../../ui/PaymentModal/PaymentModal";
import StatusChip from "../../ui/StatusChip/StatusChip";

import "./ExpenseItem.css";

interface ExpenseItemProps {
  expense: Expense;
  onUpdate?: () => void;
  onEdit?: (expense: Expense) => void;
  nested?: boolean;
}

function ExpenseItem({ expense, onUpdate, onEdit, nested = false }: ExpenseItemProps) {
  
  const [loading, setLoading] = useState(false);
  const [removed, setRemoved] = useState(false);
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

  const handleDelete = (scope?: "later") => {
    setIsDeleteModalOpen(false);
    setRemoved(true);
    deleteWithUndo(
      "Despesa excluída",
      () => deleteExpense(expense.id, scope),
      () => restoreExpense(expense.id, scope),
      () => setRemoved(false),
      () => onUpdate?.(),
    );
  };

  const canDeleteLater = Boolean(
    expense.installmentGroupId
    && expense.installmentIndex != null
    && expense.installmentCount != null
    && expense.installmentIndex < expense.installmentCount
  );

  const deleteMessage = canDeleteLater
    ? `Deseja excluir a despesa "${expense.name}"? Dá para excluir só esta parcela, ou esta e as posteriores.`
    : expense.paid
      ? `Deseja excluir a despesa "${expense.name}"? O valor de ${formatCurrency(expense.amount)} volta para a carteira.`
      : `Deseja excluir a despesa "${expense.name}"?`;

  const status = getDueStatus(expense);

  if (removed) return null;

  return (
    <>
      <div className={`expense-item-row ${!expense.paid ? "" : "unpaid"}`}>
        <div className="item-cell item-name-cell">
          <ArrowDownRight size={18} className="expense-icon" />
          <MemberAvatar memberId={expense.memberId} />
          <span className="item-name" title={expense.name}>{expense.name}</span>
          {expense.categoryName && (
            <span className="category-chip" title={expense.categoryName}>
              <Tag size={12} />
              <DeletedEntityLabel name={expense.categoryName} deleted={expense.categoryDeleted} empty="" />
            </span>
          )}
          {isInvoice && !nested && (
            <span className="invoice-chip" title={invoiceCycleLabel(expense.paymentMethodWalletName)}>
                {invoiceCycleLabel(expense.paymentMethodWalletName)}
            </span>
          )}
        </div>
        <div className="item-cell item-value-cell">
          <span className="item-label-mobile">Valor:</span>
          <span className="item-value">{formatCurrency(expense.amount)}</span>
        </div>
        <div className="item-cell item-date-cell item-payment-cell">
          <span className="item-label-mobile">Pagamento:</span>
          <span className="item-date">{formatDate(expense.date) || "-"}</span>
        </div>
        <div className="item-cell item-date-cell item-due-cell">
          <span className="item-label-mobile">Vencimento:</span>
          <span className="item-date">{formatDate(expense.dueDate) || "-"}</span>
        </div>
        <div className="item-cell item-wallet-cell">
          <span className="item-label-mobile">Método:</span>
          <span className="item-wallet">
            {expense.paymentMethodId ? (
              <>
                {paymentMethodLabel(expense, "Fatura")}
                {expense.destinationWalletName ? (
                  <>
                    {" → "}
                    <DeletedEntityLabel
                      name={expense.destinationWalletName}
                      deleted={expense.destinationWalletDeleted}
                      empty=""
                    />
                  </>
                ) : null}
              </>
            ) : (
              <DeletedEntityLabel name={expense.walletName} deleted={expense.walletDeleted} />
            )}
          </span>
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
        initialSourceWalletId={expense.walletId}
        initialDestinationWalletId={expense.destinationWalletId}
        initialDate={expense.date || expense.dueDate}
        invoiceExpenseId={isInvoice ? expense.id : undefined}
        showCategory
        initialCategoryId={expense.categoryId}
      />

      <ConfirmDialog
        isOpen={isDeleteModalOpen}
        title="Excluir despesa"
        message={deleteMessage}
        confirmText={canDeleteLater ? "Excluir só esta" : "Excluir"}
        secondaryText={canDeleteLater ? "Excluir esta e as posteriores" : undefined}
        onConfirm={() => handleDelete()}
        onSecondary={canDeleteLater ? () => handleDelete("later") : undefined}
        onClose={() => setIsDeleteModalOpen(false)}
      />
    </>
  );
}

export default ExpenseItem;
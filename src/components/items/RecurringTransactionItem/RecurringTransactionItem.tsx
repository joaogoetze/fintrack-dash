import { ArrowDownRight, ArrowUpRight, Calendar, Pencil, Tag, Trash2, Wallet } from "lucide-react";
import { useState } from "react";

import type { RecurringTransaction } from "../../../types";

import { deleteRecurringTransaction, restoreRecurringTransaction } from "../../../api/recurringTransactions";
import { formatCurrency, formatDate, formatMonth } from "../../../utils/formatters";
import { paymentMethodLabel } from "../../../utils/paymentMethodLabel";
import { deleteWithUndo } from "../../../utils/toast";
import ConfirmDialog from "../../ui/ConfirmDialog/ConfirmDialog";
import DeletedEntityLabel from "../../ui/DeletedEntityLabel/DeletedEntityLabel";
import MemberAvatar from "../../ui/MemberAvatar/MemberAvatar";

import "./RecurringTransactionItem.css";

interface RecurringTransactionItemProps {
  transaction: RecurringTransaction;
  onUpdate?: () => void;
  onEdit?: (transaction: RecurringTransaction) => void;
}

export default function RecurringTransactionItem({
  transaction,
  onUpdate,
  onEdit,
}: RecurringTransactionItemProps) {
  const isIncome = transaction.type === "income";
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [removed, setRemoved] = useState(false);

  const getRecurrenceLabel = () => {
    if (transaction.dueDate) {
      const match = transaction.dueDate.match(/^(\d{4})-(\d{2})-(\d{2})/);
      if (match) {
        const day = parseInt(match[3], 10);
        return isIncome ? `Recebe até o dia ${day}` : `Vence todo dia ${day}`;
      }
      return isIncome
        ? `Recebe até ${formatDate(transaction.dueDate)}`
        : `Vence em ${formatDate(transaction.dueDate)}`;
    }
    if (transaction.startDate) {
      return `A partir de ${formatMonth(transaction.startDate)}`;
    }
    return "Mensal";
  };

  const handleDelete = () => {
    setIsDeleteModalOpen(false);
    setRemoved(true);
    deleteWithUndo(
      "Recorrente excluída",
      () => deleteRecurringTransaction(transaction.id),
      () => restoreRecurringTransaction(transaction.id),
      () => setRemoved(false),
      () => onUpdate?.(),
    );
  };

  if (removed) return null;

  return (
    <>
      <div className={`recurring-item-card ${isIncome ? "recurring-income" : "recurring-expense"}`}>
        <div className="recurring-item-main">
          <div className={`recurring-type-icon ${isIncome ? "income-icon" : "expense-icon"}`}>
            {isIncome ? <ArrowUpRight size={18} /> : <ArrowDownRight size={18} />}
          </div>

          <div className="recurring-item-content">
            <div className="recurring-title-row">
              <MemberAvatar memberId={transaction.memberId} />
              <span className="recurring-item-name" title={transaction.name}>{transaction.name}</span>
              <span className={`recurring-type-badge ${isIncome ? "badge-income" : "badge-expense"}`}>
                {isIncome ? "Receita" : "Despesa"}
              </span>
              {transaction.categoryName && (
                <span className="recurring-category-badge">
                  <Tag size={12} />{" "}
                  <DeletedEntityLabel name={transaction.categoryName} deleted={transaction.categoryDeleted} empty="" />
                </span>
              )}
            </div>

            <div className="recurring-meta-row">
              <span className="recurring-recurrence">
                <Calendar size={13} /> {getRecurrenceLabel()}
              </span>
              {isIncome && transaction.walletName && (
                <span className="recurring-start-date">
                  <Wallet size={13} />
                  <DeletedEntityLabel name={transaction.walletName} deleted={transaction.walletDeleted} empty="" />
                </span>
              )}
              {!isIncome && transaction.paymentMethodId && (
                <span className="recurring-start-date">
                  {paymentMethodLabel(transaction)}
                </span>
              )}
              {transaction.startDate && (
                <span className="recurring-start-date">
                  A partir de {formatMonth(transaction.startDate)}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="recurring-item-amount-wrapper">
          <span className={`recurring-item-amount ${isIncome ? "amount-income" : "amount-expense"}`}>
            {isIncome ? "+ " : "- "}
            {formatCurrency(transaction.amount)}
          </span>
        </div>

        <div className="item-actions">
          <button
            type="button"
            className="item-edit-btn"
            onClick={() => onEdit?.(transaction)}
            title="Editar"
          >
            <Pencil size={18} />
          </button>
          <button
            type="button"
            className="item-delete-btn"
            onClick={() => setIsDeleteModalOpen(true)}
            title="Excluir"
          >
            <Trash2 size={18} />
          </button>
        </div>
      </div>

      <ConfirmDialog
        isOpen={isDeleteModalOpen}
        title="Excluir recorrente"
        message={`Deseja excluir a recorrente "${transaction.name}"? Os lançamentos já gerados nos meses permanecem.`}
        confirmText="Excluir"
        onConfirm={handleDelete}
        onClose={() => setIsDeleteModalOpen(false)}
      />
    </>
  );
}

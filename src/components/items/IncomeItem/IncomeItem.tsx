import { ArrowUpRight, Trash2, Pencil } from "lucide-react";
import { useState } from "react";

import type { Income } from "../../../types";

import { updateIncomePaid, deleteIncome } from "../../../api/incomes";
import { getDueStatus } from "../../../utils/dueStatus";
import { formatCurrency, formatDate } from "../../../utils/formatters";
import { toastApiError, toastWithUndo } from "../../../utils/toast";
import ConfirmDialog from "../../ui/ConfirmDialog/ConfirmDialog";
import DeletedEntityLabel from "../../ui/DeletedEntityLabel/DeletedEntityLabel";
import MemberAvatar from "../../ui/MemberAvatar/MemberAvatar";
import PaymentModal, { type PaymentConfirm } from "../../ui/PaymentModal/PaymentModal";
import StatusChip from "../../ui/StatusChip/StatusChip";

import "./IncomeItem.css";

interface IncomeItemProps {
  income: Income;
  onUpdate?: () => void;
  onEdit?: (income: Income) => void;
}

function IncomeItem({ income, onUpdate, onEdit }: IncomeItemProps) {
  const [loading, setLoading] = useState(false);
  const [removed, setRemoved] = useState(false);
  const [isWalletModalOpen, setIsWalletModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  const handlePaidChange = async (newPaid: boolean) => {
    if (newPaid) {
      setIsWalletModalOpen(true);
      return;
    }

    setLoading(true);
    try {
      await updateIncomePaid(
        income.id,
        newPaid,
        income.walletId,
        Number(income.amount),
        newPaid ? income.date : undefined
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
      await updateIncomePaid(income.id, true, payload.walletId, Number(income.amount), payload.date);
      onUpdate?.();
    } catch (err) {
      toastApiError(err, "Erro ao marcar como pago");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = () => {
    setIsDeleteModalOpen(false);
    setRemoved(true);
    toastWithUndo("Receita excluída", async () => {
      setRemoved(false);
    }, async () => {
      try {
        await deleteIncome(income.id);
        onUpdate?.();
      } catch (err) {
        setRemoved(false);
        throw err;
      }
    });
  };

  const deleteMessage = income.paid
    ? `Deseja excluir a receita "${income.name}"? O valor de ${formatCurrency(income.amount)} será subtraído da carteira.`
    : `Deseja excluir a receita "${income.name}"?`;

  const status = getDueStatus(income);

  if (removed) return null;

  return (
    <>
      <div className={`income-item-row ${!income.paid ? "" : "unpaid"}`}>
        <div className="item-cell item-name-cell">
          <ArrowUpRight size={18} className="income-icon" />
          <MemberAvatar memberId={income.memberId} />
          <span className="item-name" title={income.name}>{income.name}</span>
        </div>
        <div className="item-cell item-value-cell">
          <span className="item-label-mobile">Valor:</span>
          <span className="item-value">{formatCurrency(income.amount)}</span>
        </div>
        <div className="item-cell item-date-cell item-payment-cell">
          <span className="item-label-mobile">Pagamento:</span>
          <span className="item-date">{formatDate(income.date) || "-"}</span>
        </div>
        <div className="item-cell item-date-cell item-due-cell">
          <span className="item-label-mobile">Vencimento:</span>
          <span className="item-date">{formatDate(income.dueDate) || "-"}</span>
        </div>
        <div className="item-cell item-wallet-cell">
          <span className="item-label-mobile">Carteira:</span>
          <span className="item-wallet">
            <DeletedEntityLabel name={income.walletName} deleted={income.walletDeleted} />
          </span>
        </div>
        <div className="item-cell item-status-cell">
          <span className="item-label-mobile">Status:</span>
          <StatusChip
            status={status}
            paid={income.paid}
            type="income"
            onClick={() => handlePaidChange(!income.paid)}
            disabled={loading}
          />
        </div>
        <div className="item-cell item-actions-cell">
          <button
            type="button"
            className="item-action-btn edit-btn"
            onClick={() => onEdit?.(income)}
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
        mode="receive"
        initialWalletId={income.walletId}
        initialDate={income.date || income.dueDate}
      />

      <ConfirmDialog
        isOpen={isDeleteModalOpen}
        title="Excluir receita"
        message={deleteMessage}
        confirmText="Excluir"
        onConfirm={handleDelete}
        onClose={() => setIsDeleteModalOpen(false)}
      />
    </>
  );
}

export default IncomeItem;
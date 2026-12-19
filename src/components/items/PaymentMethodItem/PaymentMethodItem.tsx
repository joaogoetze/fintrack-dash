import { CreditCard, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";

import type { PaymentMethod } from "../../../types";

import { deletePaymentMethod, restorePaymentMethod } from "../../../api/paymentMethods";
import { deleteWithUndo } from "../../../utils/toast";
import ConfirmDialog from "../../ui/ConfirmDialog/ConfirmDialog";
import MemberAvatar from "../../ui/MemberAvatar/MemberAvatar";

import "./PaymentMethodItem.css";

interface PaymentMethodItemProps {
  method: PaymentMethod;
  onUpdate?: () => void;
  onEdit?: (method: PaymentMethod) => void;
}

function PaymentMethodItem({ method, onUpdate, onEdit }: PaymentMethodItemProps) {
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [removed, setRemoved] = useState(false);

  const handleDelete = () => {
    setIsDeleteModalOpen(false);
    setRemoved(true);
    deleteWithUndo(
      "Método de pagamento excluído",
      () => deletePaymentMethod(method.id),
      () => restorePaymentMethod(method.id),
      () => setRemoved(false),
      () => onUpdate?.(),
    );
  };

  if (removed) return null;

  return (
    <>
      <div className="payment-method-card">
        <div className="payment-method-main">
          <div className="payment-method-icon">
            <CreditCard size={20} />
          </div>
          {method.kind !== "investment" && <MemberAvatar memberId={method.walletMemberId} />}
          <div className="payment-method-text">
            <div className="payment-method-name" title={method.name}>
              {method.name}
              {method.kind === "invoice" && <span className="payment-method-wallet"> · Fatura</span>}
              {method.kind === "investment" && <span className="payment-method-wallet"> · Investimento</span>}
            </div>
            {method.kind !== "investment" && (
              <div className="payment-method-wallet">{method.walletName}</div>
            )}
          </div>
        </div>
        <div className="item-actions">
          <button
            type="button"
            className="item-edit-btn"
            onClick={() => onEdit?.(method)}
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
        title="Excluir método de pagamento"
        message={`Deseja excluir o método "${method.name}"? Os lançamentos que já usaram este método permanecem.`}
        confirmText="Excluir"
        onConfirm={handleDelete}
        onClose={() => setIsDeleteModalOpen(false)}
      />
    </>
  );
}

export default PaymentMethodItem;

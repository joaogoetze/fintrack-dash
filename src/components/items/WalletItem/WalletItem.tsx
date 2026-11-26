import { Wallet as WalletIcon, Trash2, Pencil } from "lucide-react";
import { useState } from "react";

import type { Wallet } from "../../../types";

import { deleteWallet } from "../../../api/wallets";
import { formatCurrency } from "../../../utils/formatters";
import { toastApiError } from "../../../utils/toast";
import ConfirmDialog from "../../ui/ConfirmDialog/ConfirmDialog";
import MemberAvatar from "../../ui/MemberAvatar/MemberAvatar";

import "./WalletItem.css";

interface WalletItemProps {
  wallet: Wallet;
  onUpdate?: () => void;
  onEdit?: (wallet: Wallet) => void;
}

function WalletItem({ wallet, onUpdate, onEdit }: WalletItemProps) {
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  //const formatCurrencyLocal = (val: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);

  const handleDelete = async () => {
    try {
      await deleteWallet(wallet.id);
      setIsDeleteModalOpen(false);
      onUpdate?.();
    } catch (err) {
      toastApiError(err, "Erro ao excluir carteira");
    }
  };

  return (
    <>
      <div className="wallet-card">
        <div className="wallet-card-name-wrapper">
          <div className="wallet-icon">
            <WalletIcon size={20} />
          </div>
          <MemberAvatar memberId={wallet.memberId} />
          <span className="wallet-card-name">{wallet.name}</span>
        </div>
        <div className="item-actions">
          <span className="wallet-card-value">{formatCurrency(wallet.balance)}</span>
          <button
            type="button"
            className="item-edit-btn"
            onClick={() => onEdit?.(wallet)}
          >
            <Pencil size={18} />
          </button>
          <button
            type="button"
            className="item-delete-btn"
            onClick={() => setIsDeleteModalOpen(true)}
          >
            <Trash2 size={18} />
          </button>
        </div>
      </div>

      <ConfirmDialog
        isOpen={isDeleteModalOpen}
        title="Excluir carteira"
        message={`Deseja excluir a carteira "${wallet.name}"?`}
        confirmText="Excluir"
        onConfirm={handleDelete}
        onClose={() => setIsDeleteModalOpen(false)}
      />
    </>
  );
}

export default WalletItem;
import { Wallet as WalletIcon, Trash2, Pencil } from "lucide-react";
import { useState } from "react";

import type { Wallet } from "../../../types";
import type { WalletDeleteImpact } from "../../../utils/deleteImpact";

import { deleteWallet, getWalletDeleteImpact } from "../../../api/wallets";
import { walletDeleteMessage } from "../../../utils/deleteImpact";
import { formatCurrency } from "../../../utils/formatters";
import { toastApiError, toastWithUndo } from "../../../utils/toast";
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
  const [removed, setRemoved] = useState(false);
  const [impact, setImpact] = useState<WalletDeleteImpact | null>(null);
  const [impactLoading, setImpactLoading] = useState(false);

  const openDelete = () => {
    setIsDeleteModalOpen(true);
    setImpact(null);
    setImpactLoading(true);
    getWalletDeleteImpact(wallet.id)
      .then(setImpact)
      .catch((err) => {
        toastApiError(err, "Erro ao verificar vínculos da carteira");
        setImpact(null);
      })
      .finally(() => setImpactLoading(false));
  };

  const handleDelete = () => {
    setIsDeleteModalOpen(false);
    setRemoved(true);
    toastWithUndo("Carteira excluída", async () => {
      setRemoved(false);
    }, async () => {
      try {
        await deleteWallet(wallet.id);
        onUpdate?.();
      } catch (err) {
        setRemoved(false);
        throw err;
      }
    });
  };

  if (removed) return null;

  return (
    <>
      <div className="wallet-card">
        <div className="wallet-card-name-wrapper">
          <div className="wallet-icon">
            <WalletIcon size={20} />
          </div>
          <MemberAvatar memberId={wallet.memberId} />
          <span className="wallet-card-name" title={wallet.name}>{wallet.name}</span>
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
            onClick={openDelete}
          >
            <Trash2 size={18} />
          </button>
        </div>
      </div>

      <ConfirmDialog
        isOpen={isDeleteModalOpen}
        title="Excluir carteira"
        {...walletDeleteMessage(wallet.name, impact, impactLoading)}
        confirmText="Excluir"
        confirmDisabled={impactLoading}
        onConfirm={handleDelete}
        onClose={() => setIsDeleteModalOpen(false)}
      />
    </>
  );
}

export default WalletItem;
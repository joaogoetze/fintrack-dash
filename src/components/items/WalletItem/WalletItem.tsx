import { Wallet as WalletIcon, Trash2, Pencil } from "lucide-react";
import { useState } from "react";

import type { Wallet } from "../../../types";
import type { WalletDeleteImpact } from "../../../utils/deleteImpact";

import { deleteWallet, getWalletDeleteImpact, restoreWallet } from "../../../api/wallets";
import { walletDeleteMessage } from "../../../utils/deleteImpact";
import { formatCurrency } from "../../../utils/formatters";
import { paymentMethodKindLabel } from "../../../utils/paymentMethodLabel";
import { deleteWithUndo, toastApiError } from "../../../utils/toast";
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
    deleteWithUndo(
      "Carteira excluída",
      () => deleteWallet(wallet.id),
      () => restoreWallet(wallet.id),
      () => setRemoved(false),
      () => onUpdate?.(),
    );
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
          <div className="wallet-card-text">
            <span className="wallet-card-name" title={wallet.name}>{wallet.name}</span>
            {(wallet.methods?.length ?? 0) > 0 && (
              <span className="wallet-card-methods">
                {(wallet.methods ?? []).map((method) => (
                  paymentMethodKindLabel(method.kind)
                )).join(" · ")}
              </span>
            )}
          </div>
        </div>
        <span className="wallet-card-value">{formatCurrency(wallet.balance)}</span>
        <div className="item-actions">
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
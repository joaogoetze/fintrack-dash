import DynamicModal from "../DynamicModal/DynamicModal";

import "./ConfirmDialog.css";

interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmText?: string;
  secondaryText?: string;
  cancelText?: string;
  danger?: boolean;
  onConfirm: () => void;
  onSecondary?: () => void;
  onClose: () => void;
}

function ConfirmDialog({
  isOpen,
  title,
  message,
  confirmText = "Confirmar",
  secondaryText,
  cancelText = "Cancelar",
  danger = true,
  onConfirm,
  onSecondary,
  onClose,
}: ConfirmDialogProps) {
  return (
    <DynamicModal isOpen={isOpen} onClose={onClose} title={title}>
      <div className="confirm-dialog">
        <p className="confirm-dialog-message">{message}</p>
        <div className="form-actions">
          <button type="button" className="btn-cancel" onClick={onClose}>
            {cancelText}
          </button>
          <button
            type="button"
            className={danger ? "btn-danger" : "btn-save"}
            onClick={onConfirm}
          >
            {confirmText}
          </button>
          {secondaryText && onSecondary && (
            <button type="button" className="btn-danger" onClick={onSecondary}>
              {secondaryText}
            </button>
          )}
        </div>
      </div>
    </DynamicModal>
  );
}

export default ConfirmDialog;
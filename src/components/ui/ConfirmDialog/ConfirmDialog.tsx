import DynamicModal from "../DynamicModal/DynamicModal";

import "./ConfirmDialog.css";

interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  message: string;
  items?: string[];
  note?: string;
  confirmText?: string;
  secondaryText?: string;
  tertiaryText?: string;
  cancelText?: string;
  danger?: boolean;
  confirmDisabled?: boolean;
  onConfirm: () => void;
  onSecondary?: () => void;
  onTertiary?: () => void;
  onClose: () => void;
}

function ConfirmDialog({
  isOpen,
  title,
  message,
  items = [],
  note,
  confirmText = "Confirmar",
  secondaryText,
  tertiaryText,
  cancelText = "Cancelar",
  danger = true,
  confirmDisabled = false,
  onConfirm,
  onSecondary,
  onTertiary,
  onClose,
}: ConfirmDialogProps) {
  const actionClass = danger ? "btn-danger" : "btn-save";

  return (
    <DynamicModal isOpen={isOpen} onClose={onClose} title={title}>
      <div className="confirm-dialog">
        <div className="confirm-dialog-copy">
          <p className="confirm-dialog-message">{message}</p>
          {items.length > 0 && (
            <>
              <p className="confirm-dialog-label">Vínculos</p>
              <ul className="confirm-dialog-list">
                {items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </>
          )}
          {note && <p className="confirm-dialog-message">{note}</p>}
        </div>
        <div className="form-actions">
          <button type="button" className="btn-cancel" onClick={onClose}>
            {cancelText}
          </button>
          <button
            type="button"
            className={actionClass}
            onClick={onConfirm}
            disabled={confirmDisabled}
          >
            {confirmText}
          </button>
          {secondaryText && onSecondary && (
            <button type="button" className={actionClass} onClick={onSecondary}>
              {secondaryText}
            </button>
          )}
          {tertiaryText && onTertiary && (
            <button type="button" className={actionClass} onClick={onTertiary}>
              {tertiaryText}
            </button>
          )}
        </div>
      </div>
    </DynamicModal>
  );
}

export default ConfirmDialog;

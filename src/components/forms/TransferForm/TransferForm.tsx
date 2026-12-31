import { ArrowLeftRight } from "lucide-react";
import { useState } from "react";

import type { Wallet } from "../../../types";

import { createTransfer, deleteTransfer } from "../../../api/transfers";
import { createTransferSchema } from "../../../types";
import { formatCurrency } from "../../../utils/formatters";
import { toastApiError, toastWithUndo } from "../../../utils/toast";
import CurrencyInput from "../../ui/CurrencyInput/CurrencyInput";
import DateInput from "../../ui/DateInput/DateInput";
import SelectField from "../../ui/SelectField/SelectField";

import "./TransferForm.css";

interface TransferFormProps {
  wallets: Wallet[];
  onClose: () => void;
  onSaved: () => void;
}

export const TransferForm: React.FC<TransferFormProps> = ({
  wallets,
  onClose,
  onSaved,
}) => {
  const [sourceWalletId, setSourceWalletId] = useState<number | "">("");
  const [destinationWalletId, setDestinationWalletId] = useState<number | "">("");
  const [amount, setAmount] = useState<number>(0);
  const [date, setDate] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const clearFieldError = (field: string) => {
    setFieldErrors((prev) => {
      if (!(field in prev)) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const handleSwapWallets = () => {
    const temp = sourceWalletId;
    setSourceWalletId(destinationWalletId);
    setDestinationWalletId(temp);
    clearFieldError("destinationWalletId");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrors({});

    const formData = {
      sourceWalletId: sourceWalletId === "" ? 0 : sourceWalletId,
      destinationWalletId: destinationWalletId === "" ? 0 : destinationWalletId,
      amount,
      date,
    };

    const result = createTransferSchema.safeParse(formData);

    if (!result.success) {
      const errors = result.error.flatten().fieldErrors;
      const fieldErrorsMap: Record<string, string> = {};
      Object.entries(errors).forEach(([key, val]) => {
        if (val?.[0]) fieldErrorsMap[key] = val[0];
      });
      setFieldErrors(fieldErrorsMap);
      return;
    }

    // Validação de saldo suficiente na carteira de origem
    const sourceWallet = wallets.find((w) => w.id === sourceWalletId);
    if (sourceWallet && amount > sourceWallet.balance) {
      setFieldErrors({ amount: `Saldo insuficiente. Disponível: ${formatCurrency(sourceWallet.balance)}` });
      return;
    }

    setLoading(true);

    try {
      const saved = await createTransfer(result.data);
      const sourceWallet = wallets.find((w) => w.id === sourceWalletId);
      const destWallet = wallets.find((w) => w.id === destinationWalletId);
      onSaved();
      onClose();
      toastWithUndo(
        `Transferência de ${formatCurrency(amount)} de "${sourceWallet?.name}" para "${destWallet?.name}" realizada!`,
        async () => {
          await deleteTransfer(saved.id);
          onSaved();
        },
      );
    } catch (err) {
      toastApiError(err, "Erro ao realizar transferência");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form className="form" onSubmit={handleSubmit}>
      <div className="transfer-wallets-row">
        <div className="transfer-wallet-col form-field">
          <label htmlFor="source-wallet" className="required">
            De (Origem)
          </label>
          <SelectField
            id="source-wallet"
            value={sourceWalletId}
            onChange={(e) => {
              setSourceWalletId(e.target.value === "" ? "" : Number(e.target.value));
              clearFieldError("sourceWalletId");
              clearFieldError("destinationWalletId");
            }}
            aria-required
            aria-invalid={!!fieldErrors.sourceWalletId}
          >
            <option value="">Selecione...</option>
            {wallets.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name} ({formatCurrency(w.balance)})
              </option>
            ))}
          </SelectField>
          {fieldErrors.sourceWalletId && (
            <span className="field-error">{fieldErrors.sourceWalletId}</span>
          )}
        </div>

        <button
          type="button"
          className="transfer-swap-btn"
          onClick={handleSwapWallets}
          title="Inverter carteiras"
        >
          <ArrowLeftRight size={16} />
        </button>

        <div className="transfer-wallet-col form-field">
          <label htmlFor="destination-wallet" className="required">
            Para (Destino)
          </label>
          <SelectField
            id="destination-wallet"
            value={destinationWalletId}
            onChange={(e) => {
              setDestinationWalletId(e.target.value === "" ? "" : Number(e.target.value));
              clearFieldError("destinationWalletId");
            }}
            aria-required
            aria-invalid={!!fieldErrors.destinationWalletId}
          >
            <option value="">Selecione...</option>
            {wallets.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name} ({formatCurrency(w.balance)})
              </option>
            ))}
          </SelectField>
        </div>
      </div>
      {fieldErrors.destinationWalletId && (
        <span className="field-error">{fieldErrors.destinationWalletId}</span>
      )}

      <div className="form-field">
        <label htmlFor="transfer-amount" className="required">
          Valor
        </label>
        <CurrencyInput
          id="transfer-amount"
          value={amount}
          onChange={(nextValue) => {
            setAmount(nextValue);
            clearFieldError("amount");
          }}
          aria-invalid={!!fieldErrors.amount}
          aria-required={true}
        />
        {fieldErrors.amount && (
          <span className="field-error">{fieldErrors.amount}</span>
        )}
      </div>

      <div className="form-field">
        <label htmlFor="transfer-date" className="required">
          Data
        </label>
        <DateInput
          id="transfer-date"
          value={date}
          onChange={(nextDate) => {
            setDate(nextDate);
            clearFieldError("date");
          }}
          aria-invalid={!!fieldErrors.date}
        />
        {fieldErrors.date && (
          <span className="field-error">{fieldErrors.date}</span>
        )}
      </div>

      <div className="form-actions">
        <button
          type="button"
          className="btn-cancel"
          onClick={onClose}
          disabled={loading}
        >
          Cancelar
        </button>
        <button
          type="submit"
          className="btn-save"
          disabled={loading || amount <= 0}
        >
          {loading ? "Transferindo..." : "Transferir"}
        </button>
      </div>
    </form>
  );
};

export default TransferForm;


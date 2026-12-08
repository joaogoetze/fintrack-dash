import { useState } from "react";

import type { Wallet } from "../../../types";

import { createWallet, deleteWallet, updateWallet } from "../../../api/wallets";
import { createWalletSchema, updateWalletSchema } from "../../../types";
import { toastApiError, toastWithUndo } from "../../../utils/toast";
import CurrencyInput from "../../ui/CurrencyInput/CurrencyInput";
import MemberField from "../MemberField/MemberField";

import "./WalletForm.css";

interface WalletFormProps {
  initial?: Wallet;
  onClose: () => void;
  onSaved: () => void;
}

function WalletForm({ initial, onClose, onSaved }: WalletFormProps) {
  const isEdit = Boolean(initial);

  const [name, setName] = useState(initial?.name || "");
  const [balance, setBalance] = useState(initial?.balance ?? 0);
  const [memberId, setMemberId] = useState<number | "">(initial?.memberId ?? "");
  const [membersReady, setMembersReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const clearFieldError = (field: string) => {
    setFieldErrors(prev => {
      if (!(field in prev)) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!membersReady) return;
    setFieldErrors({});

    const formData = {
      name: name.trim(),
      balance,
      memberId: memberId === "" ? undefined : memberId,
    };

    const schema = isEdit ? updateWalletSchema : createWalletSchema;
    const result = schema.safeParse(formData);

    if (!result.success) {
      const errors = result.error.flatten().fieldErrors;
      const fieldErrorsMap: Record<string, string> = {};
      Object.entries(errors).forEach(([key, val]) => {
        if (val?.[0]) fieldErrorsMap[key] = val[0];
      });
      setFieldErrors(fieldErrorsMap);
      return;
    }

    setLoading(true);

    try {
      const snapshot = initial;
      const saved = snapshot
        ? await updateWallet(snapshot.id, result.data)
        : await createWallet(result.data);

      onSaved();
      onClose();
      toastWithUndo("Carteira salva", async () => {
        if (snapshot) {
          await updateWallet(snapshot.id, {
            name: snapshot.name,
            balance: snapshot.balance,
            memberId: snapshot.memberId ?? result.data.memberId,
          });
        } else {
          await deleteWallet(saved.id);
        }
        onSaved();
      });
    } catch (err) {
      toastApiError(err, "Erro ao salvar carteira");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form className="form" onSubmit={handleSubmit}>
      <div className="form-field">
        <label htmlFor="wallet-name" className="required">Nome</label>
        <input
          id="wallet-name"
          type="text"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            clearFieldError("name");
          }}
          placeholder="Ex: Banco"
          aria-invalid={!!fieldErrors.name}
          aria-required="true"
          autoFocus
        />
        {fieldErrors.name && <span className="field-error">{fieldErrors.name}</span>}
      </div>

      <MemberField
        id="wallet-member"
        value={memberId}
        onChange={(value) => {
          setMemberId(value);
          clearFieldError("memberId");
        }}
        error={fieldErrors.memberId}
        defaultToCurrentUser={!isEdit}
        onReady={setMembersReady}
      />

      <div className="form-field">
        <label htmlFor="wallet-balance">Saldo</label>
        <CurrencyInput
          id="wallet-balance"
          value={balance}
          allowNegative
          onChange={(nextValue) => {
            setBalance(nextValue);
            clearFieldError("balance");
          }}
          aria-invalid={!!fieldErrors.balance}
        />
        {fieldErrors.balance && <span className="field-error">{fieldErrors.balance}</span>}
      </div>

      <div className="form-actions">
        <button type="button" className="btn-cancel" onClick={onClose}>
          Cancelar
        </button>
        <button type="submit" className="btn-save" disabled={loading || !membersReady}>
          {loading ? "Salvando..." : "Salvar"}
        </button>
      </div>
    </form>
  );
}

export default WalletForm;

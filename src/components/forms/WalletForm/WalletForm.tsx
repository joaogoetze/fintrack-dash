import { useState } from "react";

import type { Wallet } from "../../../types";

import { createWallet, deleteWallet, updateWallet } from "../../../api/wallets";
import { useMemberFilterStore } from "../../../stores/memberFilterStore";
import { createWalletSchema, updateWalletSchema } from "../../../types";
import { toastApiError, toastWithUndo } from "../../../utils/toast";
import ConfirmDialog from "../../ui/ConfirmDialog/ConfirmDialog";
import CurrencyInput from "../../ui/CurrencyInput/CurrencyInput";
import MemberField from "../MemberField/MemberField";

interface WalletFormProps {
  initial?: Wallet;
  onClose: () => void;
  onSaved: () => void;
}

function WalletForm({ initial, onClose, onSaved }: WalletFormProps) {
  const isEdit = Boolean(initial);
  const filterMemberId = useMemberFilterStore((state) => state.memberId);
  const initialImmediate = initial?.methods?.some((method) => method.kind === "immediate") ?? false;
  const initialInvoice = initial?.methods?.find((method) => method.kind === "invoice");

  const [name, setName] = useState(initial?.name || "");
  const [balance, setBalance] = useState(initial?.balance ?? 0);
  const [memberId, setMemberId] = useState<number | "">(initial?.memberId ?? "");
  const [membersReady, setMembersReady] = useState(false);
  const [immediate, setImmediate] = useState(initialImmediate);
  const [invoice, setInvoice] = useState(Boolean(initialInvoice));
  const [closingDay, setClosingDay] = useState(
    initialInvoice?.closingDay != null ? String(initialInvoice.closingDay) : "",
  );
  const [dueDay, setDueDay] = useState(
    initialInvoice?.dueDay != null ? String(initialInvoice.dueDay) : "",
  );
  const [pendingUncheck, setPendingUncheck] = useState<"immediate" | "invoice" | null>(null);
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

  const handleImmediateChange = (checked: boolean) => {
    if (!checked && initialImmediate) {
      setPendingUncheck("immediate");
      return;
    }
    setImmediate(checked);
  };

  const handleInvoiceChange = (checked: boolean) => {
    if (!checked && initialInvoice) {
      setPendingUncheck("invoice");
      return;
    }
    setInvoice(checked);
  };

  const confirmUncheck = () => {
    if (pendingUncheck === "immediate") setImmediate(false);
    if (pendingUncheck === "invoice") setInvoice(false);
    setPendingUncheck(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!membersReady) return;
    setFieldErrors({});

    if (invoice && (closingDay === "" || dueDay === "")) {
      setFieldErrors({
        closingDay: closingDay === "" ? "Informe o dia de fechamento" : "",
        dueDay: dueDay === "" ? "Informe o dia de vencimento" : "",
      });
      return;
    }

    const methods = [];
    if (immediate) methods.push({ kind: "immediate" as const });
    if (invoice) {
      methods.push({
        kind: "invoice" as const,
        closingDay: closingDay === "" ? null : Number(closingDay),
        dueDay: dueDay === "" ? null : Number(dueDay),
      });
    }

    const formData = {
      name: name.trim(),
      balance,
      memberId: memberId === "" ? undefined : memberId,
      methods,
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
            methods: (snapshot.methods ?? []).map((method) => ({
              kind: method.kind,
              closingDay: method.closingDay,
              dueDay: method.dueDay,
            })),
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
    <>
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
          defaultMemberId={isEdit ? undefined : filterMemberId}
          onReady={setMembersReady}
        />

        <div className="form-field">
          <label htmlFor="wallet-balance">Saldo (opcional)</label>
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

        <div className="form-field">
          <span>Métodos de pagamento (opcional)</span>
          <div className="form-field-checkbox">
            <label htmlFor="wallet-method-immediate">
              <input
                id="wallet-method-immediate"
                type="checkbox"
                checked={immediate}
                onChange={(e) => handleImmediateChange(e.target.checked)}
              />
              Débito/Pix
            </label>
          </div>
          <div className="form-field-checkbox">
            <label htmlFor="wallet-method-invoice">
              <input
                id="wallet-method-invoice"
                type="checkbox"
                checked={invoice}
                onChange={(e) => handleInvoiceChange(e.target.checked)}
              />
              Crédito
            </label>
          </div>
        </div>
        {invoice && (
          <>
            <div className="form-field">
              <label htmlFor="wallet-closing" className="required">Fecha todo dia</label>
              <input
                id="wallet-closing"
                type="number"
                min={1}
                max={31}
                value={closingDay}
                onChange={(e) => {
                  setClosingDay(e.target.value);
                  clearFieldError("closingDay");
                }}
              />
              {fieldErrors.closingDay && <span className="field-error">{fieldErrors.closingDay}</span>}
            </div>
            <div className="form-field">
              <label htmlFor="wallet-due" className="required">Vence todo dia</label>
              <input
                id="wallet-due"
                type="number"
                min={1}
                max={31}
                value={dueDay}
                onChange={(e) => {
                  setDueDay(e.target.value);
                  clearFieldError("dueDay");
                }}
              />
              {fieldErrors.dueDay && <span className="field-error">{fieldErrors.dueDay}</span>}
            </div>
          </>
        )}

        <div className="form-actions">
          <button type="button" className="btn-cancel" onClick={onClose}>
            Cancelar
          </button>
          <button type="submit" className="btn-save" disabled={loading || !membersReady}>
            {loading ? "Salvando..." : "Salvar"}
          </button>
        </div>
      </form>

      <ConfirmDialog
        isOpen={pendingUncheck !== null}
        title={pendingUncheck === "invoice" ? "Desmarcar Crédito" : "Desmarcar Débito/Pix"}
        message={
          pendingUncheck === "invoice"
            ? "Desmarcar Crédito remove o método desta carteira. Lançamentos que o usam ficam sem método."
            : "Desmarcar Débito/Pix remove o método desta carteira. Lançamentos que o usam ficam sem método."
        }
        confirmText="Desmarcar"
        onConfirm={confirmUncheck}
        onClose={() => setPendingUncheck(null)}
      />
    </>
  );
}

export default WalletForm;

import { useEffect, useState } from "react";

import type { PaymentMethod, Wallet } from "../../../types";

import { createPaymentMethod, deletePaymentMethod, updatePaymentMethod } from "../../../api/paymentMethods";
import { getWallets } from "../../../api/wallets";
import { createPaymentMethodSchema, updatePaymentMethodSchema, type CreatePaymentMethodInput } from "../../../types";
import { toastApiError, toastWithUndo } from "../../../utils/toast";
import SelectField from "../../ui/SelectField/SelectField";

interface PaymentMethodFormProps {
  initial?: PaymentMethod;
  onClose: () => void;
  onSaved: () => void;
}

function PaymentMethodForm({ initial, onClose, onSaved }: PaymentMethodFormProps) {
  const isEdit = Boolean(initial);
  const [name, setName] = useState(initial?.name || "");
  const [walletId, setWalletId] = useState<number | "">(initial?.walletId || "");
  const [kind, setKind] = useState<"immediate" | "invoice" | "investment">(initial?.kind || "immediate");
  const [closingDay, setClosingDay] = useState(initial?.closingDay ? String(initial.closingDay) : "");
  const [dueDay, setDueDay] = useState(initial?.dueDay ? String(initial.dueDay) : "");
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [walletsReady, setWalletsReady] = useState(isEdit);
  const [loading, setLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (isEdit) return;
    const loadWallets = async () => {
      try {
        const { wallets } = await getWallets();
        setWallets(wallets);
        setWalletsReady(true);
      } catch (err) {
        toastApiError(err, "Erro ao carregar carteiras");
      }
    };
    loadWallets();
  }, [isEdit]);

  const clearFieldError = (field: string) => {
    setFieldErrors((prev) => {
      if (!(field in prev)) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const needsWallet = kind !== "investment";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (needsWallet && !walletsReady) return;
    setFieldErrors({});

    const days = kind === "invoice"
      ? {
          closingDay: closingDay === "" ? null : Number(closingDay),
          dueDay: dueDay === "" ? null : Number(dueDay),
        }
      : { closingDay: null, dueDay: null };

    if (kind === "invoice" && (days.closingDay == null || days.dueDay == null)) {
      setFieldErrors({
        closingDay: days.closingDay == null ? "Informe o dia de fechamento" : "",
        dueDay: days.dueDay == null ? "Informe o dia de vencimento" : "",
      });
      return;
    }

    const parsed = isEdit
      ? updatePaymentMethodSchema.safeParse({ name: name.trim(), kind, ...days })
      : createPaymentMethodSchema.safeParse({
          name: name.trim(),
          walletId: kind === "investment" || walletId === "" ? null : walletId,
          kind,
          ...days,
        });

    if (!parsed.success) {
      const errors = parsed.error.flatten().fieldErrors;
      const fieldErrorsMap: Record<string, string> = {};
      Object.entries(errors).forEach(([key, val]) => {
        if (val?.[0]) fieldErrorsMap[key] = val[0];
      });
      if (!isEdit && needsWallet && walletId === "") fieldErrorsMap.walletId = "Selecione uma carteira";
      setFieldErrors(fieldErrorsMap);
      return;
    }

    setLoading(true);
    try {
      const snapshot = initial;
      const saved = snapshot
        ? await updatePaymentMethod(snapshot.id, parsed.data)
        : await createPaymentMethod(parsed.data as CreatePaymentMethodInput);
      onSaved();
      onClose();
      toastWithUndo("Método de pagamento salvo", async () => {
        if (snapshot) {
          await updatePaymentMethod(snapshot.id, {
            name: snapshot.name,
            kind: snapshot.kind,
            closingDay: snapshot.closingDay,
            dueDay: snapshot.dueDay,
          });
        } else {
          await deletePaymentMethod(saved.id);
        }
        onSaved();
      });
    } catch (err) {
      toastApiError(err, "Erro ao salvar método de pagamento");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form className="form" onSubmit={handleSubmit}>
      <div className="form-field">
        <label htmlFor="payment-method-name" className="required">Nome</label>
        <input
          id="payment-method-name"
          type="text"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            clearFieldError("name");
          }}
          placeholder="Ex: PIX conjunta"
          aria-invalid={!!fieldErrors.name}
          aria-required="true"
          autoFocus
        />
        {fieldErrors.name && <span className="field-error">{fieldErrors.name}</span>}
      </div>

      <div className="form-field">
        <label htmlFor="payment-method-kind" className="required">Tipo</label>
        <SelectField
          id="payment-method-kind"
          value={kind}
          onChange={(e) => {
            const value = e.target.value;
            setKind(value === "invoice" || value === "investment" ? value : "immediate");
            clearFieldError("walletId");
          }}
        >
          <option value="immediate">Imediato</option>
          <option value="invoice">Fatura</option>
          <option value="investment">Investimento</option>
        </SelectField>
      </div>

      {kind !== "investment" && (
      <div className="form-field">
        <label htmlFor="payment-method-wallet" className="required">Carteira</label>
        {isEdit ? (
          <input
            id="payment-method-wallet"
            type="text"
            value={initial?.walletName || "Carteira"}
            readOnly
          />
        ) : (
          <SelectField
            id="payment-method-wallet"
            value={walletId}
            disabled={!walletsReady}
            onChange={(e) => {
              setWalletId(e.target.value === "" ? "" : Number(e.target.value));
              clearFieldError("walletId");
            }}
            aria-required
            aria-invalid={!!fieldErrors.walletId}
          >
            <option value="">Selecione uma carteira</option>
            {wallets.map((wallet) => (
              <option key={wallet.id} value={wallet.id}>
                {wallet.name}
              </option>
            ))}
          </SelectField>
        )}
        {fieldErrors.walletId && <span className="field-error">{fieldErrors.walletId}</span>}
      </div>
      )}

      {kind === "invoice" && (
        <>
          <div className="form-field">
            <label htmlFor="payment-method-closing" className="required">Fecha todo dia</label>
            <input
              id="payment-method-closing"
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
            <label htmlFor="payment-method-due" className="required">Vence todo dia</label>
            <input
              id="payment-method-due"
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
        <button type="submit" className="btn-save" disabled={loading || (needsWallet && !walletsReady)}>
          {loading ? "Salvando..." : "Salvar"}
        </button>
      </div>
    </form>
  );
}

export default PaymentMethodForm;

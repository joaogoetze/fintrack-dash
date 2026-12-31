import { useState, useEffect } from "react";

import type { Income, CreateIncomeInput, UpdateIncomeInput } from "../../../types";

import { createIncome, deleteIncome, updateIncome } from "../../../api/incomes";
import { getWallets } from "../../../api/wallets";
import { useMemberFilterStore } from "../../../stores/memberFilterStore";
import { useMonthStore } from "../../../stores/monthStore";
import { createIncomeSchema, updateIncomeSchema } from "../../../types";
import { toDateInputValue, todayLocal } from "../../../utils/formatters";
import { toastApiError, toastWithUndo } from "../../../utils/toast";
import CurrencyInput from "../../ui/CurrencyInput/CurrencyInput";
import DateInput from "../../ui/DateInput/DateInput";
import SelectField from "../../ui/SelectField/SelectField";
import DueDateField from "../DueDateField/DueDateField";
import MemberField from "../MemberField/MemberField";

interface IncomeFormProps {
  initial?: Income;
  onClose: () => void;
  onSaved: () => void;
}

function IncomeForm({ initial, onClose, onSaved }: IncomeFormProps) {
  const isEdit = Boolean(initial);
  const filterMemberId = useMemberFilterStore((state) => state.memberId);
  const activeMonth = useMonthStore((state) => state.activeMonth);

  const [name, setName] = useState(initial?.name || "");
  const [amount, setAmount] = useState(initial?.amount ?? 0);
  const [date, setDate] = useState(initial?.date ? toDateInputValue(initial.date) : "");
  const [dueDate, setDueDate] = useState(initial?.dueDate ? toDateInputValue(initial.dueDate) : "");
  const [paid, setPaid] = useState(initial?.paid ?? false);
  const [projected, setProjected] = useState(initial?.projected ?? Boolean(initial?.dueDate));
  const id = initial?.id || null;
  const [walletId, setWalletId] = useState<number | "">(initial?.walletId || "");
  const [memberId, setMemberId] = useState<number | "">(initial?.memberId ?? "");
  const [wallets, setWallets] = useState<{ id: number; name: string }[]>([]);
  const [membersReady, setMembersReady] = useState(false);
  const [walletsReady, setWalletsReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    const loadMethods = async () => {
      try {
        const { wallets } = await getWallets();
        setWallets(wallets);
        setWalletsReady(true);
      } catch (err) {
        toastApiError(err, "Erro ao carregar carteiras");
      }
    };
    loadMethods();
  }, []);

  const clearFieldError = (field: string) => {
    setFieldErrors(prev => {
      if (!(field in prev)) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const optionsReady = membersReady && walletsReady;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!optionsReady) return;
    setFieldErrors({});

    if (paid && !date) {
      setFieldErrors({ date: "Escolha a data do recebimento" });
      return;
    }
    if (date && !walletId) {
      setFieldErrors({ walletId: "Carteira é obrigatória para receitas recebidas" });
      return;
    }

    const formData = {
      id,
      name: name.trim(),
      amount,
      date: date ? date : null,
      dueDate: dueDate ? dueDate : null,
      walletId: walletId === "" ? null : walletId,
      paymentMethodId: null,
      recurringTransactionId: initial?.recurringTransactionId ?? null,
      paid: Boolean(date),
      projected,
      memberId: memberId === "" ? undefined : memberId,
      month: activeMonth,
    };

    const schema = isEdit ? updateIncomeSchema : createIncomeSchema;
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
        ? await updateIncome(snapshot.id, result.data as UpdateIncomeInput)
        : await createIncome(result.data as CreateIncomeInput);

      onSaved();
      onClose();
      toastWithUndo("Receita salva", async () => {
        if (snapshot) {
          await updateIncome(snapshot.id, {
            id: snapshot.id,
            name: snapshot.name,
            amount: snapshot.amount,
            date: snapshot.date,
            dueDate: snapshot.dueDate,
            walletId: snapshot.walletId,
            paid: snapshot.paid,
            projected: snapshot.projected,
            memberId: snapshot.memberId ?? (result.data as UpdateIncomeInput).memberId,
            recurringTransactionId: snapshot.recurringTransactionId,
            month: activeMonth,
          });
        } else {
          await deleteIncome(saved.id);
        }
        onSaved();
      });
    } catch (err) {
      toastApiError(err, "Erro ao salvar receita");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form className="form" onSubmit={handleSubmit}>
      <div className="form-field">
        <label htmlFor="income-name" className="required">Nome</label>
        <input
          id="income-name"
          type="text"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            clearFieldError("name");
          }}
          placeholder="Ex: Salário"
          aria-invalid={!!fieldErrors.name}
          aria-required="true"
          autoFocus
        />
        {fieldErrors.name && <span className="field-error">{fieldErrors.name}</span>}
      </div>

      <MemberField
        id="income-member"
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
        <label htmlFor="income-value" className="required">Valor</label>
        <CurrencyInput
          id="income-value"
          value={amount}
          onChange={(value) => {
            setAmount(value);
            clearFieldError("amount");
          }}
          aria-invalid={!!fieldErrors.amount}
          aria-required
        />
        {fieldErrors.amount && <span className="field-error">{fieldErrors.amount}</span>}
      </div>

      <div className="form-field">
        <label htmlFor="income-date" className={paid ? "required" : undefined}>
          {paid ? "Data do recebimento" : "Data do recebimento (opcional)"}
        </label>
        <DateInput
          id="income-date"
          value={date}
          onChange={(value) => {
            setDate(value);
            setPaid(Boolean(value));
            clearFieldError("date");
            clearFieldError("walletId");
          }}
          aria-invalid={!!fieldErrors.date}
        />
        {fieldErrors.date && <span className="field-error">{fieldErrors.date}</span>}
      </div>

      <DueDateField
        id="income-due-date"
        value={dueDate}
        onChange={(value) => {
          setDueDate(value);
          if (value) setProjected(true);
          clearFieldError("dueDate");
        }}
        error={fieldErrors.dueDate}
      />

      <div className="form-field">
        <label
          htmlFor="income-wallet"
          className={date || paid ? "required" : undefined}
        >
          {date || paid ? "Carteira" : "Carteira (opcional)"}
        </label>
        <SelectField
          id="income-wallet"
          value={walletId}
          disabled={!walletsReady}
          onChange={(e) => {
            const value = e.target.value === "" ? "" : Number(e.target.value);
            setWalletId(value);
            clearFieldError("walletId");
          }}
          aria-required={Boolean(date || paid)}
        >
          <option value="">Selecione uma carteira</option>
          {wallets.map((wallet) => (
            <option key={wallet.id} value={wallet.id}>{wallet.name}</option>
          ))}
        </SelectField>
        {fieldErrors.walletId && <span className="field-error">{fieldErrors.walletId}</span>}
      </div>

      <div className="form-field form-field-checkbox">
        <label htmlFor="income-paid">
          <input
            id="income-paid"
            type="checkbox"
            checked={Boolean(date) || paid}
            onChange={(e) => {
              const checked = e.target.checked;
              setPaid(checked);
              if (checked) {
                setDate((current) => current || todayLocal());
              } else {
                setDate("");
              }
              clearFieldError("date");
              clearFieldError("walletId");
            }}
          />
          Recebido
        </label>
      </div>

      <div className="form-field form-field-checkbox">
        <label htmlFor="income-projected">
          <input
            id="income-projected"
            type="checkbox"
            checked={projected}
            onChange={(e) => setProjected(e.target.checked)}
          />
          Prevista
        </label>
      </div>

      <div className="form-actions">
        <button type="button" className="btn-cancel" onClick={onClose}>
          Cancelar
        </button>
        <button type="submit" className="btn-save" disabled={loading || !optionsReady}>
          {loading ? "Salvando..." : "Salvar"}
        </button>
      </div>
    </form>
  );
}

export default IncomeForm;

import { useEffect, useState } from "react";

import type { CreateRecurringTransactionInput, RecurringTransaction, UpdateRecurringTransactionInput } from "../../../types";

import { getCategories } from "../../../api/categories";
import { getPaymentMethods } from "../../../api/paymentMethods";
import { createRecurringTransaction, deleteRecurringTransaction, updateRecurringTransaction } from "../../../api/recurringTransactions";
import { getWallets } from "../../../api/wallets";
import { useMemberFilterStore } from "../../../stores/memberFilterStore";
import {
  createRecurringTransactionSchema,
  updateRecurringTransactionSchema,
} from "../../../types";
import { todayLocal } from "../../../utils/formatters";
import { paymentMethodLabel } from "../../../utils/paymentMethodLabel";
import { toastApiError, toastWithUndo } from "../../../utils/toast";
import ConfirmDialog from "../../ui/ConfirmDialog/ConfirmDialog";
import CurrencyInput from "../../ui/CurrencyInput/CurrencyInput";
import MonthField from "../../ui/MonthField/MonthField";
import SelectField from "../../ui/SelectField/SelectField";
import MemberField from "../MemberField/MemberField";

interface RecurringTransactionFormProps {
  initial?: RecurringTransaction;
  onClose: () => void;
  onSaved: () => void;
}

function RecurringTransactionForm({ initial, onClose, onSaved }: RecurringTransactionFormProps) {
  const isEdit = Boolean(initial);
  const filterMemberId = useMemberFilterStore((state) => state.memberId);

  const [type, setType] = useState<"income" | "expense">(initial?.type || "expense");
  const [name, setName] = useState(initial?.name || "");
  const [amount, setAmount] = useState(initial?.amount ?? 0);
  const [startMonth, setStartMonth] = useState(
    initial?.startDate?.slice(0, 7) || todayLocal().slice(0, 7)
  );
  const [dueDay, setDueDay] = useState(() => {
    const match = initial?.dueDate?.match(/^(\d{4})-(\d{2})-(\d{2})/);
    return match ? String(parseInt(match[3], 10)) : "";
  });
  const [categoryId, setCategoryId] = useState<number | "">(initial?.categoryId || "");
  const [paymentMethodId, setPaymentMethodId] = useState<number | "">(initial?.paymentMethodId || "");
  const [walletId, setWalletId] = useState<number | "">(initial?.walletId || "");
  const [memberId, setMemberId] = useState<number | "">(initial?.memberId ?? "");
  const [categories, setCategories] = useState<{ id: number; name: string }[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<{ id: number; name: string; walletName?: string; kind?: "immediate" | "invoice" | "investment" }[]>([]);
  const [wallets, setWallets] = useState<{ id: number; name: string }[]>([]);
  const [membersReady, setMembersReady] = useState(false);
  const [categoriesReady, setCategoriesReady] = useState(false);
  const [methodsReady, setMethodsReady] = useState(false);
  const [walletsReady, setWalletsReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pendingUpdate, setPendingUpdate] = useState<UpdateRecurringTransactionInput | null>(null);

  useEffect(() => {
    const loadCategories = async () => {
      try {
        const { categories } = await getCategories();
        setCategories(categories);
        setCategoriesReady(true);
      } catch (err) {
        toastApiError(err, "Erro ao carregar categorias");
      }
      try {
        const { paymentMethods } = await getPaymentMethods();
        setPaymentMethods(paymentMethods);
        setMethodsReady(true);
      } catch (err) {
        toastApiError(err, "Erro ao carregar métodos de pagamento");
      }
      try {
        const { wallets } = await getWallets();
        setWallets(wallets);
        setWalletsReady(true);
      } catch (err) {
        toastApiError(err, "Erro ao carregar carteiras");
      }
    };
    loadCategories();
  }, []);

  const clearFieldError = (field: string) => {
    setFieldErrors(prev => {
      if (!(field in prev)) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const snapshotChanged = (current: RecurringTransaction) => {
    const match = current.dueDate?.match(/^(\d{4})-(\d{2})-(\d{2})/);
    const initialDay = match ? parseInt(match[3], 10) : null;
    const nextCategory = type === "expense" && categoryId !== "" ? categoryId : null;
    const nextMethod = type === "expense" && paymentMethodId !== "" ? paymentMethodId : null;
    const nextWallet = type === "income" && walletId !== "" ? walletId : null;
    return Number(current.amount) !== Number(amount)
      || initialDay !== Number(dueDay)
      || (type === "expense" && (current.categoryId ?? null) !== nextCategory)
      || (type === "expense" && (current.paymentMethodId ?? null) !== nextMethod)
      || (type === "income" && (current.walletId ?? null) !== nextWallet);
  };

  const save = async (payload: CreateRecurringTransactionInput | UpdateRecurringTransactionInput) => {
    setLoading(true);
    try {
      const snapshot = initial;
      const saved = snapshot
        ? await updateRecurringTransaction(snapshot.id, payload as UpdateRecurringTransactionInput)
        : await createRecurringTransaction(payload as CreateRecurringTransactionInput);
      onSaved();
      onClose();
      toastWithUndo("Recorrente salva", async () => {
        if (snapshot) {
          await updateRecurringTransaction(snapshot.id, {
            name: snapshot.name,
            amount: snapshot.amount,
            startDate: snapshot.startDate ?? undefined,
            dueDate: snapshot.dueDate ?? undefined,
            categoryId: snapshot.categoryId,
            paymentMethodId: snapshot.paymentMethodId,
            walletId: snapshot.walletId,
            memberId: snapshot.memberId ?? (payload as UpdateRecurringTransactionInput).memberId,
          });
        } else {
          await deleteRecurringTransaction(saved.id);
        }
        onSaved();
      });
    } catch (err) {
      toastApiError(err, "Erro ao salvar recorrente");
    } finally {
      setLoading(false);
    }
  };

  const optionsReady = membersReady && categoriesReady && methodsReady && walletsReady;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!optionsReady) return;

    const day = Number(dueDay);
    const dayError = !Number.isInteger(day) || day < 1 || day > 31
      ? "Informe um dia entre 1 e 31"
      : undefined;

    const formData = {
      type,
      name: name.trim(),
      amount,
      startDate: startMonth ? `${startMonth}-01` : null,
      dueDate: dayError ? "" : `2000-01-${String(day).padStart(2, "0")}`,
      categoryId: type === "expense" && categoryId !== "" ? categoryId : null,
      paymentMethodId: type === "expense" && paymentMethodId !== "" ? paymentMethodId : null,
      walletId: type === "income" && walletId !== "" ? walletId : null,
      memberId: memberId === "" ? undefined : memberId,
    };

    const schema = isEdit ? updateRecurringTransactionSchema : createRecurringTransactionSchema;
    const payload = isEdit
      ? {
          name: formData.name,
          amount: formData.amount,
          startDate: formData.startDate,
          dueDate: formData.dueDate,
          categoryId: formData.categoryId,
          paymentMethodId: formData.paymentMethodId,
          walletId: formData.walletId,
          memberId: memberId === "" ? undefined : memberId,
        }
      : formData;

    const result = schema.safeParse(payload);
    const fieldErrorsMap: Record<string, string> = {};
    if (!result.success) {
      const errors = result.error.flatten().fieldErrors;
      Object.entries(errors).forEach(([key, val]) => {
        if (val?.[0]) fieldErrorsMap[key] = val[0];
      });
    }
    if (dayError) fieldErrorsMap.dueDate = dayError;
    if (dayError || !result.success) {
      setFieldErrors(fieldErrorsMap);
      return;
    }

    if (isEdit && initial && snapshotChanged(initial)) {
      setPendingUpdate(result.data as UpdateRecurringTransactionInput);
      setConfirmOpen(true);
      return;
    }
    await save(result.data);
  };

  return (
    <>
    <form className="form" onSubmit={handleSubmit}>
      {!isEdit && (
        <div className="form-field">
          <label htmlFor="recurring-type" className="required">Tipo</label>
          <SelectField
            id="recurring-type"
            value={type}
            onChange={(e) => {
              const next = e.target.value as "income" | "expense";
              setType(next);
              if (next === "income") setCategoryId("");
              clearFieldError("type");
            }}
            aria-required
          >
            <option value="expense">Despesa</option>
            <option value="income">Receita</option>
          </SelectField>
          {fieldErrors.type && <span className="field-error">{fieldErrors.type}</span>}
        </div>
      )}

      <div className="form-field">
        <label htmlFor="recurring-name" className="required">Nome</label>
        <input
          id="recurring-name"
          type="text"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            clearFieldError("name");
          }}
          placeholder={type === "income" ? "Ex: Salário" : "Ex: Aluguel"}
          aria-invalid={!!fieldErrors.name}
          aria-required="true"
          autoFocus
        />
        {fieldErrors.name && <span className="field-error">{fieldErrors.name}</span>}
      </div>

      <MemberField
        id="recurring-member"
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
        <label htmlFor="recurring-amount" className="required">Valor</label>
        <CurrencyInput
          id="recurring-amount"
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
        <label htmlFor="recurring-start-month" className="required">A partir de</label>
        <MonthField
          id="recurring-start"
          value={startMonth}
          onChange={(value) => {
            setStartMonth(value);
            clearFieldError("startDate");
          }}
          aria-invalid={!!fieldErrors.startDate}
        />
        {fieldErrors.startDate && <span className="field-error">{fieldErrors.startDate}</span>}
      </div>

      <div className="form-field">
        <label htmlFor="recurring-due" className="required">
          {type === "income" ? "Recebe até o dia" : "Vence todo dia"}
        </label>
        <input
          id="recurring-due"
          type="number"
          min={1}
          max={31}
          value={dueDay}
          onChange={(e) => {
            setDueDay(e.target.value);
            clearFieldError("dueDate");
          }}
          aria-invalid={!!fieldErrors.dueDate}
          aria-required="true"
        />
        {fieldErrors.dueDate && <span className="field-error">{fieldErrors.dueDate}</span>}
      </div>

      {type === "expense" && (
        <div className="form-field">
          <label htmlFor="recurring-category">Categoria (opcional)</label>
          <SelectField
            id="recurring-category"
            value={categoryId}
            disabled={!categoriesReady}
            onChange={(e) => {
              const value = e.target.value === "" ? "" : Number(e.target.value);
              setCategoryId(value);
              clearFieldError("categoryId");
            }}
          >
            <option value="">Selecione uma categoria</option>
            {categories.map(category => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </SelectField>
          {fieldErrors.categoryId && <span className="field-error">{fieldErrors.categoryId}</span>}
        </div>
      )}

      {type === "income" ? (
        <div className="form-field">
          <label htmlFor="recurring-wallet">Carteira (opcional)</label>
          <SelectField
            id="recurring-wallet"
            value={walletId}
            disabled={!walletsReady}
            onChange={(e) => setWalletId(e.target.value === "" ? "" : Number(e.target.value))}
          >
            <option value="">Selecione uma carteira</option>
            {wallets.map((wallet) => (
              <option key={wallet.id} value={wallet.id}>{wallet.name}</option>
            ))}
          </SelectField>
        </div>
      ) : (
        <div className="form-field">
          <label htmlFor="recurring-method">Método de pagamento (opcional)</label>
          <SelectField
            id="recurring-method"
            value={paymentMethodId}
            disabled={!methodsReady}
            onChange={(e) => {
              setPaymentMethodId(e.target.value === "" ? "" : Number(e.target.value));
              clearFieldError("paymentMethodId");
            }}
          >
            <option value="">Selecione um método</option>
            {paymentMethods.map((method) => (
              <option key={method.id} value={method.id}>
                {paymentMethodLabel(method)}
              </option>
            ))}
          </SelectField>
        </div>
      )}

      <div className="form-actions">
        <button type="button" className="btn-cancel" onClick={onClose}>
          Cancelar
        </button>
        <button type="submit" className="btn-save" disabled={loading || !optionsReady}>
          {loading ? "Salvando..." : "Salvar"}
        </button>
      </div>
    </form>
    <ConfirmDialog
      isOpen={confirmOpen}
      title="Salvar recorrente"
      message={`Deseja salvar a recorrente "${name.trim()}"? Os lançamentos já gerados permanecem. Só os meses ainda não abertos usam o template novo.`}
      danger={false}
      confirmText="Salvar"
      onConfirm={() => {
        if (!pendingUpdate) return;
        setConfirmOpen(false);
        void save(pendingUpdate);
      }}
      onClose={() => setConfirmOpen(false)}
    />
    </>
  );
}

export default RecurringTransactionForm;

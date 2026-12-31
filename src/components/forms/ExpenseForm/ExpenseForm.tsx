import { useState, useEffect } from "react";
import { toast } from "sonner";

import type { Expense, CreateExpenseInput, UpdateExpenseInput, Wallet } from "../../../types";

import { getCategories } from "../../../api/categories";
import { createExpense, deleteExpense, updateExpense } from "../../../api/expenses";
import { getPaymentMethods } from "../../../api/paymentMethods";
import { getWallets } from "../../../api/wallets";
import { useMemberFilterStore } from "../../../stores/memberFilterStore";
import { useMonthStore } from "../../../stores/monthStore";
import { createExpenseSchema, updateExpenseSchema } from "../../../types";
import { toDateInputValue, todayLocal } from "../../../utils/formatters";
import { paymentMethodLabel } from "../../../utils/paymentMethodLabel";
import { toastApiError, toastWithUndo } from "../../../utils/toast";
import ConfirmDialog from "../../ui/ConfirmDialog/ConfirmDialog";
import CurrencyInput from "../../ui/CurrencyInput/CurrencyInput";
import DateInput from "../../ui/DateInput/DateInput";
import SelectField from "../../ui/SelectField/SelectField";
import DueDateField from "../DueDateField/DueDateField";
import MemberField from "../MemberField/MemberField";

interface ExpenseFormProps {
  initial?: Expense;
  onClose: () => void;
  onSaved: () => void;
}

function ExpenseForm({ initial, onClose, onSaved }: ExpenseFormProps) {
  const isEdit = Boolean(initial);
  const filterMemberId = useMemberFilterStore((state) => state.memberId);
  const activeMonth = useMonthStore((state) => state.activeMonth);

  const [name, setName] = useState(initial?.name || "");
  const [amount, setAmount] = useState(initial?.amount ?? 0);
  const [date, setDate] = useState(initial?.date ? toDateInputValue(initial.date) : "");
  const [dueDate, setDueDate] = useState(initial?.dueDate ? toDateInputValue(initial.dueDate) : "");
  const [paid, setPaid] = useState(initial?.paid ?? false);
  const [paymentMethodId, setPaymentMethodId] = useState<number | "">(initial?.paymentMethodId || "");
  const [paymentMethods, setPaymentMethods] = useState<{ id: number; name: string; walletName?: string; kind?: "immediate" | "invoice" | "investment" }[]>([]);
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [sourceWalletId, setSourceWalletId] = useState<number | "">(initial?.walletId || "");
  const [destinationWalletId, setDestinationWalletId] = useState<number | "">(initial?.destinationWalletId || "");
  const [purchasedAt, setPurchasedAt] = useState(initial?.purchasedAt ? toDateInputValue(initial.purchasedAt) : "");
  const [installmentCount, setInstallmentCount] = useState(String(initial?.installmentCount ?? 1));
  const [categoryId, setCategoryId] = useState<number | "">(initial?.categoryId || "");
  const [memberId, setMemberId] = useState<number | "">(initial?.memberId ?? "");
  const [categories, setCategories] = useState<{ id: number; name: string }[]>([]);
  const [membersReady, setMembersReady] = useState(false);
  const [methodsReady, setMethodsReady] = useState(false);
  const [walletsReady, setWalletsReady] = useState(false);
  const [categoriesReady, setCategoriesReady] = useState(false);
  const id = initial?.id || null;
  const [loading, setLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [pendingSave, setPendingSave] = useState<UpdateExpenseInput | null>(null);

  useEffect(() => {
    const loadData = async () => {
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

      try {
        const { categories } = await getCategories();
        setCategories(categories);
        setCategoriesReady(true);
      } catch (err) {
        toastApiError(err, "Erro ao carregar categorias");
      }
    };
    loadData();
  }, []);

  const clearFieldError = (field: string) => {
    setFieldErrors(prev => {
      if (!(field in prev)) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const selectedMethod = paymentMethods.find((method) => method.id === paymentMethodId);
  const isInvoiceMethod = selectedMethod?.kind === "invoice";
  const isInvoiceCreate = isInvoiceMethod && !isEdit;
  const isRecurringInstance = Boolean(initial?.recurringTransactionId);
  const wasInvoice = initial?.paymentMethodKind === "invoice";
  const showPurchaseDate = isInvoiceMethod && !isRecurringInstance;
  const isInvestment = selectedMethod?.kind === "investment";
  const investmentWalletsRequired = isInvestment && Boolean(date || paid);
  const installmentCountValue = Number(installmentCount);
  const optionsReady = membersReady && methodsReady && categoriesReady && walletsReady;
  const canApplyInstallments = Boolean(isEdit && initial?.installmentGroupId);
  const canApplyLater = Boolean(
    canApplyInstallments
    && initial?.installmentIndex != null
    && initial?.installmentCount != null
    && initial.installmentIndex < initial.installmentCount
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!optionsReady) return;
    setFieldErrors({});

    if (!isInvoiceMethod && (paid || date) && !date) {
      setFieldErrors({ date: "Escolha a data do pagamento" });
      return;
    }
    if (!isInvoiceMethod && date && !paymentMethodId) {
      setFieldErrors({ paymentMethodId: "Método de pagamento é obrigatório para despesas pagas" });
      return;
    }
    if (isInvoiceMethod && !paymentMethodId) {
      setFieldErrors({ paymentMethodId: "Selecione o método de pagamento" });
      return;
    }
    if (showPurchaseDate && !purchasedAt) {
      setFieldErrors({ purchasedAt: "Data da compra é obrigatória" });
      return;
    }
    if (isInvoiceCreate && (!Number.isInteger(installmentCountValue) || installmentCountValue < 1 || installmentCountValue > 48)) {
      setFieldErrors({ installmentCount: "Informe um número de parcelas entre 1 e 48" });
      return;
    }
    const missingInvestmentWallet = sourceWalletId === "" || destinationWalletId === "";
    const investmentPartial = isInvestment && (sourceWalletId === "") !== (destinationWalletId === "");
    if ((investmentWalletsRequired && missingInvestmentWallet) || investmentPartial) {
      setFieldErrors({
        ...(sourceWalletId === "" ? { walletId: "Selecione a origem" } : {}),
        ...(destinationWalletId === "" ? { destinationWalletId: "Selecione o destino" } : {}),
      });
      return;
    }
    if (isInvestment && sourceWalletId !== "" && sourceWalletId === destinationWalletId) {
      setFieldErrors({ destinationWalletId: "A carteira de destino deve ser diferente da origem" });
      return;
    }

    const formData = {
      id,
      name: name.trim(),
      amount,
      date: isInvoiceMethod
        ? (wasInvoice ? (initial?.date ?? null) : null)
        : (date ? date : null),
      dueDate: isInvoiceMethod ? undefined : (dueDate ? dueDate : null),
      walletId: isInvestment && sourceWalletId !== "" ? sourceWalletId : null,
      destinationWalletId: isInvestment && destinationWalletId !== "" ? destinationWalletId : null,
      paymentMethodId: paymentMethodId === "" ? null : paymentMethodId,
      purchasedAt: isInvoiceMethod
        ? (purchasedAt || initial?.purchasedAt || null)
        : null,
      installmentCount: isInvoiceCreate ? installmentCountValue : 1,
      categoryId: categoryId === "" ? null : categoryId,
      recurringTransactionId: initial?.recurringTransactionId ?? null,
      paid: isInvoiceMethod
        ? (wasInvoice ? Boolean(initial?.paid) : false)
        : Boolean(date),
      memberId: memberId === "" ? undefined : memberId,
      month: activeMonth,
    };

    const schema = isEdit ? updateExpenseSchema : createExpenseSchema;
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

    if (canApplyInstallments) {
      setPendingSave(result.data as UpdateExpenseInput);
      return;
    }

    await persist(result.data as CreateExpenseInput | UpdateExpenseInput);
  };

  const persist = async (data: CreateExpenseInput | UpdateExpenseInput, scope?: "later" | "all") => {
    setPendingSave(null);
    setLoading(true);
    try {
      const snapshot = initial;
      const saved = snapshot
        ? await updateExpense(snapshot.id, data as UpdateExpenseInput, scope)
        : await createExpense(data as CreateExpenseInput);

      onSaved();
      onClose();
      if (snapshot && scope) {
        toast.success("Despesa salva");
      } else {
        toastWithUndo("Despesa salva", async () => {
          if (snapshot) {
            await updateExpense(snapshot.id, {
              id: snapshot.id,
              name: snapshot.name,
              amount: snapshot.amount,
              date: snapshot.date,
              dueDate: snapshot.dueDate,
              walletId: snapshot.walletId,
              destinationWalletId: snapshot.destinationWalletId,
              paymentMethodId: snapshot.paymentMethodId,
              purchasedAt: snapshot.purchasedAt,
              installmentCount: snapshot.installmentCount,
              categoryId: snapshot.categoryId,
              paid: snapshot.paid,
              memberId: snapshot.memberId ?? (data as UpdateExpenseInput).memberId,
              recurringTransactionId: snapshot.recurringTransactionId,
              month: activeMonth,
            });
          } else {
            await deleteExpense(saved.id);
          }
          onSaved();
        });
      }
    } catch (err) {
      toastApiError(err, "Erro ao salvar despesa");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form className="form" onSubmit={handleSubmit}>
      <div className="form-field">
        <label htmlFor="expense-name" className="required">Nome</label>
        <input
          id="expense-name"
          type="text"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            clearFieldError("name");
          }}
          placeholder="Ex: Aluguel"
          aria-invalid={!!fieldErrors.name}
          aria-required="true"
          autoFocus
        />
        {fieldErrors.name && <span className="field-error">{fieldErrors.name}</span>}
      </div>

      <MemberField
        id="expense-member"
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
        <label
          htmlFor="expense-method"
          className={isInvoiceMethod || date || paid ? "required" : undefined}
        >
          {isInvoiceMethod || date || paid ? "Método de pagamento" : "Método de pagamento (opcional)"}
        </label>
        <SelectField
          id="expense-method"
          value={paymentMethodId}
          disabled={!methodsReady}
          onChange={(e) => {
            const value = e.target.value === "" ? "" : Number(e.target.value);
            const next = paymentMethods.find((method) => method.id === value);
            const nextInvoice = next?.kind === "invoice";
            if (nextInvoice && !isInvoiceMethod) {
              const kept = date || purchasedAt || dueDate;
              setPurchasedAt(kept);
            } else if (!nextInvoice && isInvoiceMethod) {
              const kept = (isEdit && initial?.date ? toDateInputValue(initial.date) : "") || purchasedAt || date;
              setDate(kept);
              setPaid(Boolean(kept));
            }
            setPaymentMethodId(value);
            clearFieldError("paymentMethodId");
          }}
          aria-required={Boolean(date || paid)}
        >
          <option value="">Selecione um método</option>
          {paymentMethods.map((method) => (
            <option key={method.id} value={method.id}>
              {paymentMethodLabel(method)}
            </option>
          ))}
        </SelectField>
        {fieldErrors.paymentMethodId && <span className="field-error">{fieldErrors.paymentMethodId}</span>}
      </div>

      {isInvestment && (
        <>
          <div className="form-field">
            <label htmlFor="expense-source" className={investmentWalletsRequired ? "required" : undefined}>
              {investmentWalletsRequired ? "De (Origem)" : "De (Origem) (opcional)"}
            </label>
            <SelectField
              id="expense-source"
              value={sourceWalletId}
              disabled={!walletsReady}
              onChange={(e) => {
                setSourceWalletId(e.target.value === "" ? "" : Number(e.target.value));
                clearFieldError("walletId");
                clearFieldError("destinationWalletId");
              }}
              aria-required={investmentWalletsRequired}
              aria-invalid={!!fieldErrors.walletId}
            >
              <option value="">Selecione...</option>
              {wallets.map((wallet) => (
                <option key={wallet.id} value={wallet.id}>{wallet.name}</option>
              ))}
            </SelectField>
            {fieldErrors.walletId && <span className="field-error">{fieldErrors.walletId}</span>}
          </div>
          <div className="form-field">
            <label htmlFor="expense-dest" className={investmentWalletsRequired ? "required" : undefined}>
              {investmentWalletsRequired ? "Para (Destino)" : "Para (Destino) (opcional)"}
            </label>
            <SelectField
              id="expense-dest"
              value={destinationWalletId}
              disabled={!walletsReady}
              onChange={(e) => {
                setDestinationWalletId(e.target.value === "" ? "" : Number(e.target.value));
                clearFieldError("destinationWalletId");
              }}
              aria-required={investmentWalletsRequired}
              aria-invalid={!!fieldErrors.destinationWalletId}
            >
              <option value="">Selecione...</option>
              {wallets.map((wallet) => (
                <option key={wallet.id} value={wallet.id}>{wallet.name}</option>
              ))}
            </SelectField>
            {fieldErrors.destinationWalletId && <span className="field-error">{fieldErrors.destinationWalletId}</span>}
          </div>
        </>
      )}

      {isInvoiceCreate && (
        <div className="form-field">
          <label htmlFor="expense-installments">Parcelas</label>
          <input
            id="expense-installments"
            type="number"
            min={1}
            max={48}
            value={installmentCount}
            onChange={(e) => {
              setInstallmentCount(e.target.value);
              clearFieldError("installmentCount");
            }}
            aria-invalid={!!fieldErrors.installmentCount}
          />
          {fieldErrors.installmentCount && <span className="field-error">{fieldErrors.installmentCount}</span>}
        </div>
      )}

      <div className="form-field">
        <label htmlFor="expense-value" className="required">
          {isInvoiceCreate ? "Valor da parcela" : "Valor"}
        </label>
        <CurrencyInput
          id="expense-value"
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

      {showPurchaseDate ? (
        <div className="form-field">
          <label htmlFor="expense-purchased" className="required">Data da compra</label>
          <DateInput
            id="expense-purchased"
            value={purchasedAt}
            onChange={(value) => {
              setPurchasedAt(value);
              clearFieldError("purchasedAt");
            }}
          />
          {fieldErrors.purchasedAt && <span className="field-error">{fieldErrors.purchasedAt}</span>}
        </div>
      ) : (
      <>
      <div className="form-field">
        <label htmlFor="expense-date" className={paid ? "required" : undefined}>
          {paid ? "Data do pagamento" : "Data do pagamento (opcional)"}
        </label>
        <DateInput
          id="expense-date"
          value={date}
          onChange={(value) => {
            setDate(value);
            setPaid(Boolean(value));
            clearFieldError("date");
            clearFieldError("paymentMethodId");
          }}
          aria-invalid={!!fieldErrors.date}
        />
        {fieldErrors.date && <span className="field-error">{fieldErrors.date}</span>}
      </div>
      {!isInvoiceMethod && (
      <DueDateField
        id="expense-due-date"
        value={dueDate}
        onChange={(value) => {
          setDueDate(value);
          clearFieldError("dueDate");
        }}
        error={fieldErrors.dueDate}
      />
      )}
      </>
      )}

      <div className="form-field">
        <label htmlFor="expense-category">Categoria (opcional)</label>
        <SelectField
          id="expense-category"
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

      {!isInvoiceMethod && (
      <div className="form-field form-field-checkbox">
        <label htmlFor="expense-paid">
          <input
            id="expense-paid"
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
              clearFieldError("paymentMethodId");
            }}
          />
          Pago
        </label>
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
      <ConfirmDialog
        isOpen={pendingSave != null}
        title="Aplicar em quais parcelas?"
        message="Aplicar esta alteração em quais parcelas? Data de pagamento e pago ficam só nesta. O vencimento da fatura segue o ciclo do método."
        danger={false}
        confirmText="Só esta"
        secondaryText={canApplyLater ? "Esta e as próximas" : undefined}
        tertiaryText="Todas"
        onConfirm={() => pendingSave && void persist(pendingSave)}
        onSecondary={canApplyLater ? () => pendingSave && void persist(pendingSave, "later") : undefined}
        onTertiary={() => pendingSave && void persist(pendingSave, "all")}
        onClose={() => setPendingSave(null)}
      />
    </form>
  );
}

export default ExpenseForm;

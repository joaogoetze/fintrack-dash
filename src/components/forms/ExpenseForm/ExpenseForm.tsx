import { useState, useEffect } from "react";

import type { Expense, CreateExpenseInput, UpdateExpenseInput } from "../../../types";

import { getCategories } from "../../../api/categories";
import { createExpense, updateExpense } from "../../../api/expenses";
import { getPaymentMethods } from "../../../api/paymentMethods";
import { createExpenseSchema, updateExpenseSchema } from "../../../types";
import { toDateInputValue } from "../../../utils/formatters";
import { toastApiError } from "../../../utils/toast";
import CurrencyInput from "../../ui/CurrencyInput/CurrencyInput";
import DateInput from "../../ui/DateInput/DateInput";
import SelectField from "../../ui/SelectField/SelectField";
import DueDateField from "../DueDateField/DueDateField";
import MemberField from "../MemberField/MemberField";

import "./ExpenseForm.css";

interface ExpenseFormProps {
  initial?: Expense;
  onClose: () => void;
  onSaved: () => void;
}

function ExpenseForm({ initial, onClose, onSaved }: ExpenseFormProps) {
  const isEdit = Boolean(initial);

  const [name, setName] = useState(initial?.name || "");
  const [amount, setAmount] = useState(initial?.amount ?? 0);
  const [date, setDate] = useState(initial?.date ? toDateInputValue(initial.date) : "");
  const [dueDate, setDueDate] = useState(initial?.dueDate ? toDateInputValue(initial.dueDate) : "");
  const [paid, setPaid] = useState(initial?.paid ?? false);
  const [paymentMethodId, setPaymentMethodId] = useState<number | "">(initial?.paymentMethodId || "");
  const [paymentMethods, setPaymentMethods] = useState<{ id: number; name: string; walletName?: string; kind?: "immediate" | "invoice" | "investment" }[]>([]);
  const [purchasedAt, setPurchasedAt] = useState(initial?.purchasedAt ? toDateInputValue(initial.purchasedAt) : "");
  const [installmentCount, setInstallmentCount] = useState(String(initial?.installmentCount ?? 1));
  const [categoryId, setCategoryId] = useState<number | "">(initial?.categoryId || "");
  const [memberId, setMemberId] = useState<number | "">(initial?.memberId ?? "");
  const [categories, setCategories] = useState<{ id: number; name: string }[]>([]);
  const id = initial?.id || null;
  const [loading, setLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    const loadData = async () => {
      try {
        const { paymentMethods } = await getPaymentMethods();
        setPaymentMethods(paymentMethods);
      } catch (err) {
        toastApiError(err, "Erro ao carregar métodos de pagamento");
      }

      try {
        const { categories } = await getCategories();
        setCategories(categories);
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
  const isInvoice = selectedMethod?.kind === "invoice" && !isEdit;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrors({});

    if (!isInvoice && (date || paid) && !paymentMethodId) {
      setFieldErrors({ paymentMethodId: "Método de pagamento é obrigatório para despesas pagas" });
      return;
    }
    if (isInvoice && !paymentMethodId) {
      setFieldErrors({ paymentMethodId: "Selecione o método de pagamento" });
      return;
    }
    if (isInvoice && !purchasedAt) {
      setFieldErrors({ purchasedAt: "Data da compra é obrigatória" });
      return;
    }
    const installmentCountValue = Number(installmentCount);
    if (isInvoice && (!Number.isInteger(installmentCountValue) || installmentCountValue < 1 || installmentCountValue > 48)) {
      setFieldErrors({ installmentCount: "Informe um número de parcelas entre 1 e 48" });
      return;
    }

    const formData = {
      id,
      name: name.trim(),
      amount,
      date: isInvoice ? null : (date ? date : null),
      dueDate: isInvoice ? undefined : (dueDate ? dueDate : null),
      walletId: null,
      paymentMethodId: paymentMethodId === "" ? null : paymentMethodId,
      purchasedAt: isInvoice ? purchasedAt : (initial?.purchasedAt ?? null),
      installmentCount: isInvoice ? installmentCountValue : 1,
      categoryId: categoryId === "" ? null : categoryId,
      recurringTransactionId: initial?.recurringTransactionId ?? null,
      paid: isInvoice ? false : Boolean(date) || paid,
      memberId: memberId === "" ? undefined : memberId,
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

    setLoading(true);
    try {
      if (isEdit && initial) {
        await updateExpense(initial.id, result.data as UpdateExpenseInput);
      } else {
        await createExpense(result.data as CreateExpenseInput);
      }

      onSaved();
      onClose();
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
      />

      <div className="form-field">
        <label htmlFor="expense-value" className="required">Valor</label>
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

      <div className="form-field">
        <label
          htmlFor="expense-method"
          className={isInvoice || date || paid ? "required" : undefined}
        >
          Método de pagamento
        </label>
        <SelectField
          id="expense-method"
          value={paymentMethodId}
          onChange={(e) => {
            const value = e.target.value === "" ? "" : Number(e.target.value);
            const next = paymentMethods.find((method) => method.id === value);
            const nextInvoice = next?.kind === "invoice" && !isEdit;
            if (nextInvoice && !isInvoice) {
              const kept = date || purchasedAt;
              setPurchasedAt(kept);
            } else if (!nextInvoice && isInvoice) {
              const kept = purchasedAt || date;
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
              {method.name}{method.walletName ? ` · ${method.walletName}` : ""}
            </option>
          ))}
        </SelectField>
        {fieldErrors.paymentMethodId && <span className="field-error">{fieldErrors.paymentMethodId}</span>}
      </div>

      {isInvoice ? (
        <>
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
        </>
      ) : (
      <>
      <DueDateField
        id="expense-due-date"
        value={dueDate}
        onChange={(value) => {
          setDueDate(value);
          clearFieldError("dueDate");
        }}
        error={fieldErrors.dueDate}
      />
      <div className="form-field">
        <label htmlFor="expense-date">Data do pagamento</label>
        <DateInput
          id="expense-date"
          value={date}
          onChange={(value) => {
            setDate(value);
            clearFieldError("date");
            clearFieldError("paymentMethodId");
          }}
          aria-invalid={!!fieldErrors.date}
        />
        {fieldErrors.date && <span className="field-error">{fieldErrors.date}</span>}
      </div>
      </>
      )}

      <div className="form-field">
        <label htmlFor="expense-category">Categoria (opcional)</label>
        <SelectField
          id="expense-category"
          value={categoryId}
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

      {!isInvoice && (
      <div className="form-field form-field-checkbox">
        <label htmlFor="expense-paid">
          <input
            id="expense-paid"
            type="checkbox"
            checked={Boolean(date) || paid}
            onChange={(e) => {
              const checked = e.target.checked;
              setPaid(checked);
              if (!checked) setDate("");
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
        <button type="submit" className="btn-save" disabled={loading}>
          {loading ? "Salvando..." : "Salvar"}
        </button>
      </div>
    </form>
  );
}

export default ExpenseForm;

import { useState } from "react";

import type { Category } from "../../../types";

import { createCategory, deleteCategory, setMonthEstimate as saveMonthEstimate, updateCategory } from "../../../api/categories";
import { createCategorySchema, updateCategorySchema } from "../../../types";
import { toastApiError, toastWithUndo } from "../../../utils/toast";
import CurrencyInput from "../../ui/CurrencyInput/CurrencyInput";

import "./CategoryForm.css";

interface CategoryFormProps {
  initial?: Category;
  activeMonth: string;
  hasMonthRow: boolean;
  monthAmount: number | null;
  onClose: () => void;
  onSaved: () => void;
}

function positiveAmount(value: number): number {
  return value > 0 ? value : 0;
}

function CategoryForm({ initial, activeMonth, hasMonthRow, monthAmount, onClose, onSaved }: CategoryFormProps) {
  const isEdit = Boolean(initial);

  const openedMonthAmount = hasMonthRow
    ? (monthAmount ?? 0)
    : (initial?.estimatedAmount ?? 0);

  const [name, setName] = useState(initial?.name || "");
  const [estimatedAmount, setEstimatedAmount] = useState(initial?.estimatedAmount ?? 0);
  const [monthEstimate, setMonthEstimate] = useState(openedMonthAmount);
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
    setFieldErrors({});

    const formData = {
      name: name.trim(),
      estimatedAmount: estimatedAmount > 0 ? estimatedAmount : null,
    };

    const schema = isEdit ? updateCategorySchema : createCategorySchema;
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
      const previousMonth = openedMonthAmount;
      const saved = snapshot
        ? await updateCategory(snapshot.id, result.data)
        : await createCategory(result.data);

      const monthChanged = positiveAmount(monthEstimate) !== positiveAmount(previousMonth);
      if (monthChanged) {
        await saveMonthEstimate(saved.id, {
          month: activeMonth,
          amount: monthEstimate > 0 ? monthEstimate : null,
        });
      }

      onSaved();
      onClose();
      toastWithUndo("Categoria salva", async () => {
        if (snapshot) {
          await updateCategory(snapshot.id, {
            name: snapshot.name,
            estimatedAmount: snapshot.estimatedAmount ?? null,
          });
          if (monthChanged) {
            await saveMonthEstimate(snapshot.id, {
              month: activeMonth,
              amount: previousMonth > 0 ? previousMonth : null,
            });
          }
        } else {
          await deleteCategory(saved.id);
        }
        onSaved();
      });
    } catch (err) {
      if (err instanceof Error && err.message === "Já existe uma categoria com esse nome") {
        setFieldErrors({ name: err.message });
        return;
      }
      toastApiError(err, "Erro ao salvar categoria");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form className="form" onSubmit={handleSubmit}>
      <div className="form-field">
        <label htmlFor="category-name" className="required">Nome</label>
        <input
          id="category-name"
          type="text"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            clearFieldError("name");
          }}
          placeholder="Ex: Alimentação, Transporte, Moradia..."
          aria-invalid={!!fieldErrors.name}
          aria-required="true"
          autoFocus
        />
        {fieldErrors.name && <span className="field-error">{fieldErrors.name}</span>}
      </div>

      <div className="form-field">
        <label htmlFor="category-estimated">Estimativa mensal padrão</label>
        <CurrencyInput
          id="category-estimated"
          value={estimatedAmount}
          onChange={(value) => {
            setEstimatedAmount(value);
            clearFieldError("estimatedAmount");
          }}
          aria-invalid={!!fieldErrors.estimatedAmount}
        />
        <span className="field-hint">
          Padrão dos meses que ainda não têm estimativa. Não altera meses já gravados.
        </span>
        {fieldErrors.estimatedAmount && (
          <span className="field-error">{fieldErrors.estimatedAmount}</span>
        )}
      </div>

      <div className="form-field">
        <label htmlFor="category-month-estimate">Estimativa deste mês</label>
        <CurrencyInput
          id="category-month-estimate"
          value={monthEstimate}
          onChange={setMonthEstimate}
        />
        <span className="field-hint">
          Teto só deste mês. Vazio tira a estimativa deste mês.
        </span>
      </div>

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

export default CategoryForm;

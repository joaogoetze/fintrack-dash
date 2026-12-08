import { Tag, Trash2, Pencil } from "lucide-react";
import { useState } from "react";

import type { Category, CategoryEstimate } from "../../../types";
import type { CategoryDeleteImpact } from "../../../utils/deleteImpact";

import { deleteCategory, getCategoryDeleteImpact } from "../../../api/categories";
import { categoryDeleteMessage } from "../../../utils/deleteImpact";
import { formatCurrency } from "../../../utils/formatters";
import { toastApiError, toastWithUndo } from "../../../utils/toast";
import ConfirmDialog from "../../ui/ConfirmDialog/ConfirmDialog";

import "./CategoryItem.css";

interface CategoryItemProps {
  category: Category;
  estimate?: CategoryEstimate;
  onUpdate?: () => void;
  onEdit?: (category: Category) => void;
}

function CategoryItem({ category, estimate, onUpdate, onEdit }: CategoryItemProps) {
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [removed, setRemoved] = useState(false);
  const [impact, setImpact] = useState<CategoryDeleteImpact | null>(null);
  const [impactLoading, setImpactLoading] = useState(false);

  const openDelete = () => {
    setIsDeleteModalOpen(true);
    setImpact(null);
    setImpactLoading(true);
    getCategoryDeleteImpact(category.id)
      .then(setImpact)
      .catch((err) => {
        toastApiError(err, "Erro ao verificar vínculos da categoria");
        setImpact(null);
      })
      .finally(() => setImpactLoading(false));
  };

  const handleDelete = () => {
    setIsDeleteModalOpen(false);
    setRemoved(true);
    toastWithUndo("Categoria excluída", async () => {
      setRemoved(false);
    }, async () => {
      try {
        await deleteCategory(category.id);
        onUpdate?.();
      } catch (err) {
        setRemoved(false);
        throw err;
      }
    });
  };

  const cap = estimate?.cap ?? 0;
  const spent = estimate?.spent ?? 0;
  const remaining = estimate?.remaining ?? Math.max(0, cap - spent);
  const overspent = spent > cap && cap > 0;
  const progressPercent = cap > 0
    ? Math.min(100, Math.round((spent / cap) * 100))
    : 0;

  if (removed) return null;

  return (
    <>
      <div className="category-card">
        <div className="category-card-main">
          <div className="category-card-name-wrapper">
            <div className="category-icon">
              <Tag size={20} />
            </div>
            <span className="category-card-name" title={category.name}>{category.name}</span>
          </div>
          {estimate && (
            <div className="category-estimate">
              <div className="category-estimate-meta">
                <span>Estimativa {formatCurrency(cap)}</span>
                <span className={overspent ? "category-estimate-over" : ""}>
                  {formatCurrency(spent)} de {formatCurrency(cap)}
                </span>
                <span>Restante {formatCurrency(remaining)}</span>
              </div>
              <div className="category-estimate-bar">
                <div
                  className={`category-estimate-fill ${overspent ? "over" : ""}`}
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>
          )}
        </div>
        <div className="item-actions">
          <button
            type="button"
            className="item-edit-btn"
            onClick={() => onEdit?.(category)}
            title="Editar"
          >
            <Pencil size={18} />
          </button>
          <button
            type="button"
            className="item-delete-btn"
            onClick={openDelete}
            title="Excluir"
          >
            <Trash2 size={18} />
          </button>
        </div>
      </div>

      <ConfirmDialog
        isOpen={isDeleteModalOpen}
        title="Excluir categoria"
        {...categoryDeleteMessage(category.name, impact, impactLoading)}
        confirmText="Excluir"
        confirmDisabled={impactLoading}
        onConfirm={handleDelete}
        onClose={() => setIsDeleteModalOpen(false)}
      />
    </>
  );
}

export default CategoryItem;

import { Tag, Trash2, Pencil } from "lucide-react";
import { useState } from "react";

import type { Category, CategoryEstimate } from "../../../types";
import type { CategoryDeleteImpact } from "../../../utils/deleteImpact";

import { deleteCategory, getCategoryDeleteImpact, restoreCategory } from "../../../api/categories";
import { categoryDeleteMessage } from "../../../utils/deleteImpact";
import { deleteWithUndo, toastApiError } from "../../../utils/toast";
import ConfirmDialog from "../../ui/ConfirmDialog/ConfirmDialog";
import EstimateStatus from "../../ui/EstimateStatus/EstimateStatus";
import MonthMeter from "../../ui/MonthMeter/MonthMeter";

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
    deleteWithUndo(
      "Categoria excluída",
      () => deleteCategory(category.id),
      () => restoreCategory(category.id),
      () => setRemoved(false),
      () => onUpdate?.(),
    );
  };

  if (removed) return null;

  return (
    <>
      <div className="category-card">
        <div className="category-card-header">
          <div className="category-card-name-wrapper">
            <div className="category-icon">
              <Tag size={20} />
            </div>
            <span className="category-card-name" title={category.name}>{category.name}</span>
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
        {estimate && (
          <MonthMeter
            label="Gasto"
            actual={estimate.spent}
            planned={estimate.cap}
            variant="out"
            badge={<EstimateStatus spent={estimate.spent} cap={estimate.cap} />}
          />
        )}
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

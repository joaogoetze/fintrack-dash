import { useEffect, useState, useCallback } from "react";

import type { Category, CategoryEstimate } from "../types";

import { getCategories, getMonthEstimates } from "../api/categories";
import { getSummary } from "../api/dashboard";
import CategoryForm from "../components/forms/CategoryForm/CategoryForm";
import CategoryItem from "../components/items/CategoryItem/CategoryItem";
import DynamicModal from "../components/ui/DynamicModal/DynamicModal";
import PrimaryButton from "../components/ui/PrimaryButton/PrimaryButton";
import TotalCard from "../components/ui/TotalCard/TotalCard";
import { useAuthStore } from "../stores/authStore";
import { useMonthStore } from "../stores/monthStore";
import { toastApiError } from "../utils/toast";

function Categories() {
    const activeWorkspaceId = useAuthStore((state) => state.activeWorkspaceId);
    const activeMonth = useMonthStore((state) => state.activeMonth);
    const [categories, setCategories] = useState<Category[]>([]);
    const [estimatesById, setEstimatesById] = useState<Record<number, CategoryEstimate>>({});
    const [monthAmounts, setMonthAmounts] = useState<Record<number, number | null>>({});
    const [total, setTotal] = useState(0);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingCategory, setEditingCategory] = useState<Category | undefined>(undefined);

    const loadCategories = useCallback(async () => {
        try {
            const [{ categories, total }, summary, monthEstimates] = await Promise.all([
                getCategories(),
                getSummary(activeMonth),
                getMonthEstimates(activeMonth),
            ]);
            setCategories(categories);
            setTotal(total);
            const map: Record<number, CategoryEstimate> = {};
            for (const item of summary.categoryEstimates) {
                map[item.categoryId] = item;
            }
            setEstimatesById(map);
            const amounts: Record<number, number | null> = {};
            for (const row of monthEstimates) {
                amounts[row.categoryId] = row.amount;
            }
            setMonthAmounts(amounts);
        } catch (err) {
            toastApiError(err, "Erro ao carregar categorias");
        }
    }, [activeMonth]);

    useEffect(() => {
        loadCategories();
    }, [loadCategories, activeWorkspaceId]);

    return (
        <div className="page-container">
            <div className="page-header with-total">
                <TotalCard label="Total de Categorias" value={total} isCurrency={false} />
                <PrimaryButton 
                    buttonText="+ Categoria" 
                    onClick={() => { setEditingCategory(undefined); setIsModalOpen(true); }} 
                />
            </div>
            <DynamicModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                title={editingCategory ? "Editar Categoria" : "Adicionar Categoria"}
            >
                <CategoryForm
                    key={`${editingCategory?.id ?? "new"}-${activeMonth}`}
                    initial={editingCategory}
                    activeMonth={activeMonth}
                    hasMonthRow={editingCategory ? editingCategory.id in monthAmounts : false}
                    monthAmount={editingCategory ? monthAmounts[editingCategory.id] ?? null : null}
                    onClose={() => setIsModalOpen(false)}
                    onSaved={loadCategories}
                />
            </DynamicModal>

            {categories.length > 0 ? (
                categories.map(category =>
                    <CategoryItem
                        key={category.id}
                        category={category}
                        estimate={estimatesById[category.id]}
                        onUpdate={loadCategories}
                        onEdit={(c) => { setEditingCategory(c); setIsModalOpen(true); }}
                    />
                )
            ) : (
                <div className="empty-state">Nenhuma categoria cadastrada</div>
            )}
        </div>
    );
}

export default Categories;

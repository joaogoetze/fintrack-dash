import { useEffect, useState } from "react";

import type { Category, CategoryEstimate } from "../types";

import { getCategories, getMonthEstimates } from "../api/categories";
import { getSummary } from "../api/dashboard";
import CategoryForm from "../components/forms/CategoryForm/CategoryForm";
import CategoryItem from "../components/items/CategoryItem/CategoryItem";
import DynamicModal from "../components/ui/DynamicModal/DynamicModal";
import ListSkeleton from "../components/ui/ListSkeleton/ListSkeleton";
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
    const [reloadKey, setReloadKey] = useState(0);
    const [loadedKey, setLoadedKey] = useState<string | null>(null);
    const scopeKey = `${activeWorkspaceId ?? ""}:${activeMonth}`;
    const requestKey = `${scopeKey}:${reloadKey}`;
    const loading = loadedKey === null || !loadedKey.startsWith(`${scopeKey}:`);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingCategory, setEditingCategory] = useState<Category | undefined>(undefined);

    const reload = () => setReloadKey((key) => key + 1);

    useEffect(() => {
        let cancelled = false;
        Promise.all([
            getCategories(),
            getSummary(activeMonth),
            getMonthEstimates(activeMonth),
        ])
            .then(([list, summary, monthEstimates]) => {
                if (cancelled) return;
                setCategories(list.categories);
                setTotal(list.total);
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
                setLoadedKey(requestKey);
            })
            .catch((err) => {
                if (cancelled) return;
                toastApiError(err, "Erro ao carregar categorias");
                setLoadedKey(requestKey);
            });
        return () => {
            cancelled = true;
        };
    }, [activeMonth, requestKey]);

    return (
        <div className="page-container">
            <div className="page-header with-total">
                <TotalCard label="Total de Categorias" value={total} isCurrency={false} loading={loading} />
                <PrimaryButton 
                    buttonText="+ Categoria" 
                    onClick={() => { setEditingCategory(undefined); setIsModalOpen(true); }} 
                />
            </div>
            <DynamicModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                title={editingCategory ? "Editar categoria" : "Adicionar categoria"}
            >
                <CategoryForm
                    key={`${editingCategory?.id ?? "new"}-${activeMonth}`}
                    initial={editingCategory}
                    activeMonth={activeMonth}
                    hasMonthRow={editingCategory ? editingCategory.id in monthAmounts : false}
                    monthAmount={editingCategory ? monthAmounts[editingCategory.id] ?? null : null}
                    onClose={() => setIsModalOpen(false)}
                    onSaved={reload}
                />
            </DynamicModal>

            {loading ? (
                <ListSkeleton />
            ) : categories.length > 0 ? (
                categories.map(category =>
                    <CategoryItem
                        key={category.id}
                        category={category}
                        estimate={estimatesById[category.id]}
                        onUpdate={reload}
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

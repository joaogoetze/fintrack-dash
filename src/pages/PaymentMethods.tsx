import { useEffect, useState } from "react";

import type { PaymentMethod } from "../types";

import { getPaymentMethods } from "../api/paymentMethods";
import PaymentMethodForm from "../components/forms/PaymentMethodForm/PaymentMethodForm";
import PaymentMethodItem from "../components/items/PaymentMethodItem/PaymentMethodItem";
import DynamicModal from "../components/ui/DynamicModal/DynamicModal";
import ListSkeleton from "../components/ui/ListSkeleton/ListSkeleton";
import PrimaryButton from "../components/ui/PrimaryButton/PrimaryButton";
import TotalCard from "../components/ui/TotalCard/TotalCard";
import { useAuthStore } from "../stores/authStore";
import { useMemberFilterStore } from "../stores/memberFilterStore";
import { toastApiError } from "../utils/toast";

function PaymentMethods() {
  const activeWorkspaceId = useAuthStore((state) => state.activeWorkspaceId);
  const memberId = useMemberFilterStore((state) => state.memberId);
  const [reloadKey, setReloadKey] = useState(0);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const scopeKey = `${activeWorkspaceId ?? ""}:${memberId}`;
  const requestKey = `${scopeKey}:${reloadKey}`;
  const loading = loadedKey === null || !loadedKey.startsWith(`${scopeKey}:`);
  const [methods, setMethods] = useState<PaymentMethod[]>([]);
  const [total, setTotal] = useState(0);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing] = useState<PaymentMethod | undefined>(undefined);

  const reload = () => setReloadKey((key) => key + 1);

  useEffect(() => {
    let cancelled = false;
    getPaymentMethods(memberId)
      .then(({ paymentMethods, total }) => {
        if (cancelled) return;
        setMethods(paymentMethods);
        setTotal(total);
        setLoadedKey(requestKey);
      })
      .catch((err) => {
        if (cancelled) return;
        toastApiError(err, "Erro ao carregar métodos de pagamento");
        setLoadedKey(requestKey);
      });
    return () => {
      cancelled = true;
    };
  }, [memberId, requestKey]);

  return (
    <div className="page-container">
      <div className="page-header with-total">
        <TotalCard label="Métodos de pagamento" value={total} isCurrency={false} loading={loading} />
        <PrimaryButton
          buttonText="+ Método de pagamento"
          onClick={() => {
            setEditing(undefined);
            setIsModalOpen(true);
          }}
        />
      </div>
      <DynamicModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editing ? "Editar método de pagamento" : "Adicionar método de pagamento"}
      >
        <PaymentMethodForm
          initial={editing}
          onClose={() => setIsModalOpen(false)}
          onSaved={reload}
        />
      </DynamicModal>

      {loading ? (
        <ListSkeleton />
      ) : methods.length > 0 ? (
        methods.map((method) => (
          <PaymentMethodItem
            key={method.id}
            method={method}
            onUpdate={reload}
            onEdit={(item) => {
              setEditing(item);
              setIsModalOpen(true);
            }}
          />
        ))
      ) : (
        <div className="empty-state">Nenhum método de pagamento</div>
      )}
    </div>
  );
}

export default PaymentMethods;

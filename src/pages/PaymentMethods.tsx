import { useCallback, useEffect, useState } from "react";

import type { PaymentMethod } from "../types";

import { getPaymentMethods } from "../api/paymentMethods";
import PaymentMethodForm from "../components/forms/PaymentMethodForm/PaymentMethodForm";
import PaymentMethodItem from "../components/items/PaymentMethodItem/PaymentMethodItem";
import DynamicModal from "../components/ui/DynamicModal/DynamicModal";
import PrimaryButton from "../components/ui/PrimaryButton/PrimaryButton";
import TotalCard from "../components/ui/TotalCard/TotalCard";
import { useAuthStore } from "../stores/authStore";
import { toastApiError } from "../utils/toast";

function PaymentMethods() {
  const activeWorkspaceId = useAuthStore((state) => state.activeWorkspaceId);
  const [methods, setMethods] = useState<PaymentMethod[]>([]);
  const [total, setTotal] = useState(0);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing] = useState<PaymentMethod | undefined>(undefined);

  const loadMethods = useCallback(async () => {
    try {
      const { paymentMethods, total } = await getPaymentMethods();
      setMethods(paymentMethods);
      setTotal(total);
    } catch (err) {
      toastApiError(err, "Erro ao carregar métodos de pagamento");
    }
  }, []);

  useEffect(() => {
    loadMethods();
  }, [loadMethods, activeWorkspaceId]);

  return (
    <div className="page-container">
      <div className="page-header with-total">
        <TotalCard label="Métodos de pagamento" value={total} isCurrency={false} />
        <PrimaryButton
          buttonText="+ Método"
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
          onSaved={loadMethods}
        />
      </DynamicModal>

      {methods.length > 0 ? (
        methods.map((method) => (
          <PaymentMethodItem
            key={method.id}
            method={method}
            onUpdate={loadMethods}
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

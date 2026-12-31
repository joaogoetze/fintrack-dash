import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import type { PaymentMethod, Wallet } from "../../../types";

import { getCategories } from "../../../api/categories";
import { getInvoiceCycle } from "../../../api/expenses";
import { getPaymentMethods } from "../../../api/paymentMethods";
import { getWallets } from "../../../api/wallets";
import { formatCurrency, toDateInputValue } from "../../../utils/formatters";
import { paymentMethodLabel } from "../../../utils/paymentMethodLabel";
import { toastApiError } from "../../../utils/toast";
import DateInput from "../DateInput/DateInput";
import DynamicModal from "../DynamicModal/DynamicModal";
import SelectField from "../SelectField/SelectField";

export type PaymentConfirm = {
  paymentMethodId?: number;
  walletId?: number;
  date?: string | null;
  settleInvoice?: boolean;
  sourceWalletId?: number;
  destinationWalletId?: number;
  categoryId?: number | null;
};

interface PaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (payload: PaymentConfirm) => void;
  initialPaymentMethodId?: number | null;
  initialWalletId?: number | null;
  initialSourceWalletId?: number | null;
  initialDestinationWalletId?: number | null;
  mode?: "pay" | "receive";
  initialDate?: string | null;
  invoiceExpenseId?: number | null;
  showCategory?: boolean;
  initialCategoryId?: number | null;
  defaultSettleInvoice?: boolean;
  lockSettleInvoice?: boolean;
}

function PaymentModal({
  isOpen,
  onClose,
  onConfirm,
  initialPaymentMethodId,
  initialWalletId,
  initialSourceWalletId,
  initialDestinationWalletId,
  mode = "pay",
  initialDate,
  invoiceExpenseId,
  showCategory = false,
  initialCategoryId,
  defaultSettleInvoice = false,
  lockSettleInvoice = false,
}: PaymentModalProps) {
  const [methods, setMethods] = useState<PaymentMethod[]>([]);
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [paymentMethodId, setPaymentMethodId] = useState<number | "">(initialPaymentMethodId || "");
  const [receiveWalletId, setReceiveWalletId] = useState<number | "">(initialWalletId || "");
  const [paymentDate, setPaymentDate] = useState<string>("");
  const [settleInvoice, setSettleInvoice] = useState(false);
  const [cycle, setCycle] = useState<{ count: number; total: number } | null>(null);
  const [sourceWalletId, setSourceWalletId] = useState<number | "">("");
  const [destinationWalletId, setDestinationWalletId] = useState<number | "">("");
  const [categories, setCategories] = useState<{ id: number; name: string }[]>([]);
  const [categoryId, setCategoryId] = useState<number | "">("");

  useEffect(() => {
    if (!isOpen) return;
    setPaymentMethodId(initialPaymentMethodId || "");
    setReceiveWalletId(initialWalletId || "");
    setPaymentDate(initialDate ? toDateInputValue(initialDate) : "");
    setSettleInvoice(lockSettleInvoice || defaultSettleInvoice);
    setCycle(null);
    setSourceWalletId(initialSourceWalletId || "");
    setDestinationWalletId(initialDestinationWalletId || "");
    setCategoryId(initialCategoryId || "");
    if (mode === "pay") {
      getPaymentMethods()
        .then(({ paymentMethods }) => setMethods(paymentMethods))
        .catch((err) => toastApiError(err, "Erro ao carregar métodos de pagamento"));
    }
    getWallets()
      .then(({ wallets }) => setWallets(wallets))
      .catch((err) => toastApiError(err, "Erro ao carregar carteiras"));
    if (showCategory) {
      getCategories()
        .then(({ categories }) => setCategories(categories))
        .catch((err) => toastApiError(err, "Erro ao carregar categorias"));
    }
    if (invoiceExpenseId) {
      getInvoiceCycle(invoiceExpenseId)
        .then(setCycle)
        .catch((err) => toastApiError(err, "Erro ao carregar a fatura"));
    }
  }, [isOpen, initialPaymentMethodId, initialWalletId, initialSourceWalletId, initialDestinationWalletId, mode, initialDate, invoiceExpenseId, showCategory, initialCategoryId, defaultSettleInvoice, lockSettleInvoice]);

  const selectedMethod = methods.find((method) => method.id === paymentMethodId);
  const isInvestment = selectedMethod?.kind === "investment";
  const canConfirm = mode === "receive"
    ? receiveWalletId !== "" && wallets.length > 0
    : paymentMethodId !== "" && methods.length > 0 && !(isInvestment && (sourceWalletId === "" || destinationWalletId === ""));

  const handleConfirm = () => {
    if (!canConfirm) return;
    if (mode === "receive") {
      onConfirm({
        walletId: Number(receiveWalletId),
        date: paymentDate ? paymentDate : null,
      });
      onClose();
      return;
    }
    onConfirm({
      paymentMethodId: Number(paymentMethodId),
      date: paymentDate ? paymentDate : null,
      settleInvoice: lockSettleInvoice ? true : settleInvoice,
      sourceWalletId: sourceWalletId === "" ? undefined : Number(sourceWalletId),
      destinationWalletId: destinationWalletId === "" ? undefined : Number(destinationWalletId),
      categoryId: settleInvoice || !showCategory ? undefined : (categoryId === "" ? null : Number(categoryId)),
    });
    onClose();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleConfirm();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLFormElement>) => {
    if (e.key !== "Enter") return;
    if (e.target instanceof HTMLButtonElement) return;
    e.preventDefault();
    handleConfirm();
  };

  const showInvoiceOption = Boolean(invoiceExpenseId && cycle && cycle.count > 1);

  return (
    <DynamicModal isOpen={isOpen} onClose={onClose} title={mode === "receive" ? "Confirmar recebimento" : "Confirmar pagamento"}>
      <form className="form" onSubmit={handleSubmit} onKeyDown={handleKeyDown}>
        {mode === "receive" ? (
          <div className="form-field">
            <label htmlFor="receive-wallet" className="required">Carteira</label>
            {wallets.length === 0 ? (
              <p className="field-error">
                Nenhuma carteira. Cadastre em <Link to="/wallets" onClick={onClose}>Carteiras</Link>.
              </p>
            ) : (
              <SelectField
                id="receive-wallet"
                value={receiveWalletId}
                onChange={(e) => setReceiveWalletId(e.target.value === "" ? "" : Number(e.target.value))}
                aria-required
              >
                <option value="">Selecione uma carteira</option>
                {wallets.map((wallet) => (
                  <option key={wallet.id} value={wallet.id}>{wallet.name}</option>
                ))}
              </SelectField>
            )}
          </div>
        ) : (
        <div className="form-field">
          <label htmlFor="payment-method-select" className="required">Método de pagamento</label>
          {methods.length === 0 ? (
            <p className="field-error">
              Nenhum método de pagamento. Cadastre Débito/Pix ou Crédito em <Link to="/wallets" onClick={onClose}>Carteiras</Link>.
            </p>
          ) : (
            <SelectField
              id="payment-method-select"
              value={paymentMethodId}
              onChange={(e) => setPaymentMethodId(e.target.value === "" ? "" : Number(e.target.value))}
              aria-required
            >
              <option value="">Selecione um método</option>
              {methods.map((method) => (
                <option key={method.id} value={method.id}>
                  {paymentMethodLabel(method)}
                </option>
              ))}
            </SelectField>
          )}
        </div>
        )}

        <div className="form-field">
          <label htmlFor="payment-date">
            {mode === "receive" ? "Data do recebimento (opcional)" : "Data do pagamento (opcional)"}
          </label>
          <DateInput
            id="payment-date"
            value={paymentDate}
            onChange={setPaymentDate}
          />
        </div>

        {showCategory && !settleInvoice && (
          <div className="form-field">
            <label htmlFor="payment-category">Categoria (opcional)</label>
            <SelectField
              id="payment-category"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value === "" ? "" : Number(e.target.value))}
            >
              <option value="">Selecione uma categoria</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>{category.name}</option>
              ))}
            </SelectField>
          </div>
        )}

        {isInvestment && (
          <>
            <div className="form-field">
              <label htmlFor="invest-source" className="required">De (Origem)</label>
              <SelectField
                id="invest-source"
                value={sourceWalletId}
                onChange={(e) => setSourceWalletId(e.target.value === "" ? "" : Number(e.target.value))}
              >
                <option value="">Selecione...</option>
                {wallets.map((wallet) => (
                  <option key={wallet.id} value={wallet.id}>{wallet.name}</option>
                ))}
              </SelectField>
            </div>
            <div className="form-field">
              <label htmlFor="invest-dest" className="required">Para (Destino)</label>
              <SelectField
                id="invest-dest"
                value={destinationWalletId}
                onChange={(e) => setDestinationWalletId(e.target.value === "" ? "" : Number(e.target.value))}
              >
                <option value="">Selecione...</option>
                {wallets.map((wallet) => (
                  <option key={wallet.id} value={wallet.id}>{wallet.name}</option>
                ))}
              </SelectField>
            </div>
          </>
        )}

        {lockSettleInvoice ? (
          <p>
            Toda a fatura será paga{cycle ? ` — ${cycle.count} ${cycle.count === 1 ? "item" : "itens"}, ${formatCurrency(cycle.total)}` : ""}. Cada item mantém a própria categoria.
          </p>
        ) : showInvoiceOption && (
          <div className="form-field form-field-checkbox">
            <label htmlFor="settle-invoice">
              <input
                id="settle-invoice"
                type="checkbox"
                checked={settleInvoice}
                onChange={(e) => setSettleInvoice(e.target.checked)}
              />
              Pagar toda a fatura — {cycle!.count} itens, {formatCurrency(cycle!.total)}
            </label>
          </div>
        )}

        <div className="form-actions">
          <button type="button" className="btn-cancel" onClick={onClose}>
            Cancelar
          </button>
          <button
            type="submit"
            className="btn-save"
            disabled={!canConfirm}
          >
            Confirmar
          </button>
        </div>
      </form>
    </DynamicModal>
  );
}

export default PaymentModal;

import { ArrowDownRight, ChevronDown, ChevronRight, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";

import type { DueTransaction, Expense } from "../../../types";

import { deleteExpense, restoreExpense, updateExpensePaid } from "../../../api/expenses";
import { getDueStatus } from "../../../utils/dueStatus";
import { formatCurrency, formatDate } from "../../../utils/formatters";
import { invoiceCycleLabel, paymentMethodLabel } from "../../../utils/paymentMethodLabel";
import { deleteWithUndo, toastApiError } from "../../../utils/toast";
import ConfirmDialog from "../../ui/ConfirmDialog/ConfirmDialog";
import DeletedEntityLabel from "../../ui/DeletedEntityLabel/DeletedEntityLabel";
import MemberAvatar from "../../ui/MemberAvatar/MemberAvatar";
import PaymentModal, { type PaymentConfirm } from "../../ui/PaymentModal/PaymentModal";
import StatusChip from "../../ui/StatusChip/StatusChip";
import ExpenseItem from "../ExpenseItem/ExpenseItem";

import "./InvoiceCycleItem.css";

type CycleExpense = Expense | DueTransaction;

interface InvoiceCycleBaseProps {
  onUpdate?: () => void;
}

interface InvoiceCycleExpenseProps extends InvoiceCycleBaseProps {
  variant: "expense";
  items: Expense[];
  onEdit: (expense: Expense) => void;
}

interface InvoiceCycleDueProps extends InvoiceCycleBaseProps {
  variant: "due";
  items: DueTransaction[];
  onEdit?: (expenseId: number) => void;
  editableIds?: Set<number>;
}

type InvoiceCycleItemProps = InvoiceCycleExpenseProps | InvoiceCycleDueProps;

function cycleTotals(items: CycleExpense[]) {
  const total = items.reduce((sum, item) => sum + Number(item.amount), 0);
  const paidTotal = items.reduce((sum, item) => sum + (item.paid ? Number(item.amount) : 0), 0);
  return { total, remaining: Math.max(0, total - paidTotal), allPaid: items.every((item) => item.paid) };
}

function InvoiceCycleItem(props: InvoiceCycleItemProps) {
  const { items, variant, onUpdate } = props;
  const [open, setOpen] = useState(false);
  const [paying, setPaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const first = items[0];
  const anchor = items.find((item) => !item.paid) ?? first;
  const { total, remaining, allPaid } = cycleTotals(items);
  const status = getDueStatus({ paid: allPaid, dueDate: first.dueDate });
  const name = invoiceCycleLabel(first.paymentMethodWalletName);
  const memberIds = [...new Set(items.flatMap((item) => item.memberId == null ? [] : [item.memberId]))];

  const payCycle = async (payload: PaymentConfirm) => {
    if (!anchor) return;
    setLoading(true);
    try {
      await updateExpensePaid(
        anchor.id,
        true,
        payload.paymentMethodId,
        Number(anchor.amount),
        payload.date,
        true,
        payload.sourceWalletId,
        payload.destinationWalletId,
      );
      onUpdate?.();
    } catch (err) {
      toastApiError(err, "Erro ao marcar como pago");
    } finally {
      setLoading(false);
    }
  };

  const toggle = () => setOpen((value) => !value);

  const chevron = (
    <button
      type="button"
      className="invoice-cycle-chevron"
      onClick={(event) => {
        event.stopPropagation();
        toggle();
      }}
      aria-expanded={open}
      title={open ? "Recolher" : "Expandir"}
    >
      {open ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
    </button>
  );

  const identity = (
    <>
      <ArrowDownRight size={variant === "due" ? 16 : 18} className={variant === "due" ? "due-icon" : "expense-icon"} />
      {memberIds.map((memberId) => <MemberAvatar key={memberId} memberId={memberId} />)}
    </>
  );

  const summary = (
    <>
      <span className={variant === "due" ? "due-card-value" : "item-value"}>{formatCurrency(total)}</span>
      {!allPaid && remaining < total && (
        <span className="invoice-cycle-remaining">{formatCurrency(remaining)} a pagar</span>
      )}
    </>
  );

  const chip = (
    <span onClick={(event) => event.stopPropagation()} onKeyDown={(event) => event.stopPropagation()}>
      <StatusChip
        status={status}
        paid={allPaid}
        type="expense"
        paidLabel={allPaid ? "Paga" : undefined}
        locked={allPaid}
        disabled={loading}
        onClick={() => setPaying(true)}
      />
    </span>
  );

  const title = (
    <span className="invoice-cycle-title">
      <span className={variant === "due" ? "due-card-name" : "item-name"} title={name}>{name}</span>
      {chevron}
    </span>
  );

  return (
    <div className={`invoice-cycle invoice-cycle-${variant}`}>
      {variant === "expense" ? (
        <div className={`expense-item-row invoice-cycle-row ${allPaid ? "unpaid" : ""}`} onClick={toggle}>
          <div className="item-cell item-name-cell">
            {identity}
            {title}
          </div>
          <div className="item-cell item-value-cell">
            <div className="invoice-cycle-amounts">{summary}</div>
          </div>
          <div className="item-cell item-date-cell item-payment-cell" />
          <div className="item-cell item-date-cell item-due-cell">
            <span className="item-date">{formatDate(first.dueDate) || "—"}</span>
          </div>
          <div className="item-cell item-wallet-cell">
            <span className="item-wallet">{paymentMethodLabel(first, "Fatura")}</span>
          </div>
          <div className="item-cell item-status-cell">{chip}</div>
          <div className="item-cell item-actions-cell" />
        </div>
      ) : (
        <div className={`due-card ${status} due-expense invoice-cycle-row`} onClick={toggle}>
          <div className="due-card-line">
            <div className="due-card-name-wrapper">
              {identity}
              {title}
            </div>
            {chip}
          </div>
          <div className="due-card-line due-card-meta">
            <span className="invoice-cycle-amounts">{summary}</span>
            <span className="due-card-due">{formatDate(first.dueDate) || "—"}</span>
          </div>
        </div>
      )}

      {open && variant === "expense" && (
        <div className="invoice-cycle-children">
          {items.map((expense) => (
            <ExpenseItem
              key={expense.id}
              expense={expense}
              nested
              onUpdate={onUpdate}
              onEdit={props.onEdit}
            />
          ))}
        </div>
      )}

      {open && variant === "due" && (
        <div className="invoice-cycle-children">
          {items.map((item) => (
            <DueCycleChild
              key={item.id}
              item={item}
              onUpdate={onUpdate}
              onEdit={props.editableIds?.has(item.id) ? props.onEdit : undefined}
            />
          ))}
        </div>
      )}

      <PaymentModal
        isOpen={paying}
        onClose={() => setPaying(false)}
        onConfirm={payCycle}
        initialPaymentMethodId={anchor.paymentMethodId}
        initialDate={anchor.date || anchor.dueDate}
        invoiceExpenseId={anchor.id}
        lockSettleInvoice
      />
    </div>
  );
}

function DueCycleChild({
  item,
  onUpdate,
  onEdit,
}: {
  item: DueTransaction;
  onUpdate?: () => void;
  onEdit?: (expenseId: number) => void;
}) {
  const [loading, setLoading] = useState(false);
  const [paying, setPaying] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [removed, setRemoved] = useState(false);
  const status = getDueStatus(item);
  const canDeleteLater = Boolean(
    item.installmentGroupId
    && item.installmentIndex != null
    && item.installmentCount != null
    && item.installmentIndex < item.installmentCount
  );

  const markUnpaid = async () => {
    setLoading(true);
    try {
      await updateExpensePaid(item.id, false, item.paymentMethodId ?? undefined, Number(item.amount));
      onUpdate?.();
    } catch (err) {
      toastApiError(err, "Erro ao atualizar pagamento");
    } finally {
      setLoading(false);
    }
  };

  const confirmPaid = async (payload: PaymentConfirm) => {
    setLoading(true);
    try {
      await updateExpensePaid(
        item.id,
        true,
        payload.paymentMethodId,
        Number(item.amount),
        payload.date,
        payload.settleInvoice,
        payload.sourceWalletId,
        payload.destinationWalletId,
        payload.categoryId,
      );
      onUpdate?.();
    } catch (err) {
      toastApiError(err, "Erro ao marcar como pago");
    } finally {
      setLoading(false);
    }
  };

  const remove = (scope?: "later") => {
    setDeleting(false);
    setRemoved(true);
    deleteWithUndo(
      "Despesa excluída",
      () => deleteExpense(item.id, scope),
      () => restoreExpense(item.id, scope),
      () => setRemoved(false),
      () => onUpdate?.(),
    );
  };

  if (removed) return null;

  return (
    <>
      <div className={`due-card due-cycle-child ${status} due-expense`}>
        <div className="due-card-line">
          <div className="due-card-name-wrapper">
            <MemberAvatar memberId={item.memberId} />
            <span className="due-card-name" title={item.name}>{item.name}</span>
          </div>
          <StatusChip
            status={status}
            paid={item.paid}
            type="expense"
            disabled={loading}
            onClick={() => (item.paid ? markUnpaid() : setPaying(true))}
          />
        </div>
        <div className="due-card-line due-card-meta">
          <span className="due-card-value">{formatCurrency(item.amount)}</span>
          <span className="due-card-context">
            <DeletedEntityLabel name={item.categoryName} deleted={item.categoryDeleted} />
          </span>
          <span className="due-cycle-actions">
            {onEdit && (
              <button type="button" className="item-action-btn edit-btn" title="Editar" onClick={() => onEdit(item.id)}>
                <Pencil size={16} />
              </button>
            )}
            <button type="button" className="item-action-btn delete-btn" title="Excluir" onClick={() => setDeleting(true)}>
              <Trash2 size={16} />
            </button>
          </span>
        </div>
      </div>
      <PaymentModal
        isOpen={paying}
        onClose={() => setPaying(false)}
        onConfirm={confirmPaid}
        initialPaymentMethodId={item.paymentMethodId}
        initialDate={item.date || item.dueDate}
        invoiceExpenseId={item.id}
        showCategory
        initialCategoryId={item.categoryId}
      />
      <ConfirmDialog
        isOpen={deleting}
        title="Excluir despesa"
        message={canDeleteLater
          ? `Deseja excluir a despesa "${item.name}"? Dá para excluir só esta parcela, ou esta e as posteriores.`
          : item.paid
            ? `Deseja excluir a despesa "${item.name}"? O valor de ${formatCurrency(item.amount)} volta para a carteira.`
            : `Deseja excluir a despesa "${item.name}"?`}
        confirmText={canDeleteLater ? "Excluir só esta" : "Excluir"}
        secondaryText={canDeleteLater ? "Excluir esta e as posteriores" : undefined}
        onConfirm={() => remove()}
        onSecondary={canDeleteLater ? () => remove("later") : undefined}
        onClose={() => setDeleting(false)}
      />
    </>
  );
}

export default InvoiceCycleItem;

import { useEffect, type ReactNode } from 'react';
import { closeModal, useModalStack } from '@/shared/router/modal-stack';
import { dayLabel } from '@/shared/date/date';
import { Toast } from '@/shared/ui/toast';
import { money, OPERATION_LABEL } from '../domain/labels';
import type { WealthData } from '../domain/models';
import { useContext } from './context';
import { DeleteDialog } from './delete-dialog';
import { IncomeForm } from './income-form';
import { InvestmentDetail } from './investment-detail';
import { InvestmentForm } from './investment-form';
import {
  incomeModal,
  investmentModal,
  operationEditModal,
  parseModal,
  type WealthModal,
} from './modal-ids';
import { OperationForm } from './operation-form';
import { SourceForm } from './source-form';
import { SourcesDialog } from './sources-dialog';

/** The popup of a URL id; `null` when what it points at is gone. */
const render = (
  modal: string,
  open: WealthModal,
  { sources, incomes, investments }: WealthData,
): ReactNode => {
  const source = (id: string) => sources.find((s) => s.id === id);
  const income = (id: string) => incomes.find((i) => i.id === id);
  const investment = (id: string) => investments.find((i) => i.id === id);

  switch (open.kind) {
    case 'income-new':
      return <IncomeForm key={modal} modal={modal} />;
    case 'investment-new':
      return <InvestmentForm key={modal} modal={modal} />;
    case 'sources':
      return <SourcesDialog key={modal} modal={modal} />;
    case 'source-new':
      return <SourceForm key={modal} modal={modal} />;
    case 'source': {
      const found = source(open.id);
      return found ? (
        <SourceForm key={modal} modal={modal} source={found} />
      ) : null;
    }
    case 'source-delete': {
      const found = source(open.id);
      return found ? (
        <DeleteDialog
          key={modal}
          modal={modal}
          title={`Usunąć źródło „${found.name}”?`}
          description="Przestanie być oczekiwane. Otrzymane już wpływy zostaną."
          change={{ type: 'delete-source', id: found.id }}
        />
      ) : null;
    }
    case 'receive': {
      const found = source(open.id);
      return found ? (
        <IncomeForm
          key={modal}
          modal={modal}
          expected={{ source: found, date: open.date }}
        />
      ) : null;
    }
    case 'income': {
      const found = income(open.id);
      return found ? (
        <IncomeForm key={modal} modal={modal} income={found} />
      ) : null;
    }
    case 'income-delete': {
      const found = income(open.id);
      return found ? (
        <DeleteDialog
          key={modal}
          modal={modal}
          parent={incomeModal(found.id)}
          title={`Usunąć przychód „${found.name}”?`}
          description={`${money(found.amount)} z ${dayLabel(found.date)}. Tego nie da się cofnąć.`}
          change={{ type: 'delete-income', id: found.id }}
        />
      ) : null;
    }
    case 'investment': {
      const found = investment(open.id);
      return found ? (
        <InvestmentDetail key={modal} modal={modal} investment={found} />
      ) : null;
    }
    case 'investment-edit': {
      const found = investment(open.id);
      return found ? (
        <InvestmentForm key={modal} modal={modal} investment={found} />
      ) : null;
    }
    case 'investment-delete': {
      const found = investment(open.id);
      return found ? (
        <DeleteDialog
          key={modal}
          modal={modal}
          parent={investmentModal(found.id)}
          title={`Usunąć inwestycję „${found.name}”?`}
          description="Znikną też jej wszystkie operacje. Tego nie da się cofnąć."
          change={{ type: 'delete-investment', id: found.id }}
        />
      ) : null;
    }
    case 'operation': {
      const found = investment(open.id);
      return found ? (
        <OperationForm
          key={modal}
          modal={modal}
          investment={found}
          initialType={open.type}
        />
      ) : null;
    }
    case 'operation-edit':
    case 'operation-delete': {
      const found = investment(open.id);
      const operation = found?.operations.find(
        (op) => op.id === open.operationId,
      );
      if (!found || !operation) return null;
      return open.kind === 'operation-edit' ? (
        <OperationForm
          key={modal}
          modal={modal}
          investment={found}
          operation={operation}
          initialType={operation.type}
        />
      ) : (
        <DeleteDialog
          key={modal}
          modal={modal}
          parent={operationEditModal(found.id, operation.id)}
          title={`Usunąć operację: ${OPERATION_LABEL[operation.type].toLowerCase()}?`}
          description={`${found.name}, ${dayLabel(operation.date)}. Wartość i wpłaty przeliczą się.`}
          change={{
            type: 'delete-operation',
            investmentId: found.id,
            operationId: operation.id,
          }}
        />
      );
    }
    default: {
      const never: never = open;
      return never;
    }
  }
};

/** The wealth popups of the URL stack and the write toasts. */
export const WealthModals = () => {
  const ctx = useContext();
  const stack = useModalStack();
  const ready = ctx.useReady();
  const data = ctx.useData();
  const notice = ctx.useNotice();
  const open = stack.flatMap((modal) => {
    const parsed = parseModal(modal);
    return parsed ? [{ modal, parsed }] : [];
  });

  // A deep link may open a popup on a tab that reads nothing.
  const needed = open.length > 0 && !ready;
  useEffect(() => {
    if (needed) ctx.load();
  }, [needed, ctx]);

  const shown = open.map(({ modal, parsed }) => ({
    modal,
    // The list and the blank forms need no data; the rest waits for it.
    view:
      ready || parsed.kind === 'sources' ? render(modal, parsed, data) : null,
  }));

  // A popup whose item is gone (stale link) must not linger in the URL.
  const dangling = ready
    ? shown.find(({ view }) => view === null)?.modal
    : undefined;
  useEffect(() => {
    if (dangling) closeModal(dangling);
  }, [dangling]);

  return (
    <>
      {shown.map(({ view }) => view)}
      {notice ? (
        <Toast
          key={notice.id}
          showSuccess
          data-e2e="wealth:toast"
          notice={notice}
          onClose={ctx.dismissNotice}
        />
      ) : null}
    </>
  );
};

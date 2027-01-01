import { useEffect } from 'react';
import { closeModal, useModalStack } from '@/shared/router/modal-stack';
import { Toast } from '@/shared/ui/toast';
import { useContext } from './context';
import { IncomeForm } from './income-form';
import { InvestmentDetail } from './investment-detail';
import { InvestmentForm } from './investment-form';
import {
  investmentOfModal,
  NEW_INCOME_MODAL,
  NEW_INVESTMENT_MODAL,
  operationOfModal,
  receiveOfModal,
} from './modal-ids';
import { OperationForm } from './operation-form';

/**
 * Wealth popups open in the URL stack, in stack order, plus the failure
 * toast. Rendered once the data is ready so deep links restore the stack.
 */
export const WealthModals = () => {
  const ctx = useContext();
  const ready = ctx.useReady();
  const stack = useModalStack();
  const investments = ctx.useInvestments();
  const sources = ctx.useSources();
  const notice = ctx.useNotice();

  // A deep link may open a form before any section read the data.
  const wanted = stack.some(
    (modal) =>
      modal === NEW_INCOME_MODAL ||
      modal === NEW_INVESTMENT_MODAL ||
      receiveOfModal(modal) !== null ||
      investmentOfModal(modal) !== null ||
      operationOfModal(modal) !== null,
  );
  useEffect(() => {
    if (wanted) ctx.load();
  }, [wanted, ctx]);

  // A popup of something gone (stale link) must not linger in the URL.
  const dangling = ready
    ? stack.find((modal) => {
        const id = investmentOfModal(modal) ?? operationOfModal(modal)?.id;
        const source = receiveOfModal(modal)?.sourceId;
        return (
          (id !== undefined &&
            id !== null &&
            !investments.some((i) => i.id === id)) ||
          (source !== undefined && !sources.some((s) => s.id === source))
        );
      })
    : undefined;
  useEffect(() => {
    if (dangling) closeModal(dangling);
  }, [dangling]);

  return (
    <>
      {ready
        ? stack.map((modal) => {
            if (modal === NEW_INCOME_MODAL)
              return <IncomeForm key={modal} modal={modal} />;
            if (modal === NEW_INVESTMENT_MODAL)
              return <InvestmentForm key={modal} modal={modal} />;
            const receive = receiveOfModal(modal);
            const source =
              receive && sources.find((s) => s.id === receive.sourceId);
            if (receive && source)
              return (
                <IncomeForm
                  key={modal}
                  modal={modal}
                  expected={{ source, date: receive.date }}
                />
              );
            const detail = investments.find(
              (i) => i.id === investmentOfModal(modal),
            );
            if (detail)
              return (
                <InvestmentDetail
                  key={modal}
                  modal={modal}
                  investment={detail}
                />
              );
            const operation = operationOfModal(modal);
            const target =
              operation && investments.find((i) => i.id === operation.id);
            if (operation && target)
              return (
                <OperationForm
                  key={modal}
                  modal={modal}
                  investment={target}
                  initialType={operation.type}
                />
              );
            return null;
          })
        : null}
      {notice ? (
        <Toast
          key={notice.id}
          data-e2e="wealth:toast"
          notice={notice}
          onClose={ctx.dismissNotice}
        />
      ) : null}
    </>
  );
};

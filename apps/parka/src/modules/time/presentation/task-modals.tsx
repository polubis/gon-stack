import { useEffect } from 'react';
import {
  closeModal,
  closeModalThen,
  useModalStack,
} from '@/shared/router/modal-stack';
import { CategoriesDialog } from './categories-dialog';
import { CategoryDialog } from './category-dialog';
import { useContext } from './context';
import { DeleteDialog } from './delete-dialog';
import type { Period } from '@/shared/period/period';
import { FiltersDrawer } from './filters-drawer';
import { BacklogAddDialog } from './backlog-add-dialog';
import { BacklogDialog } from './backlog-dialog';
import { PeriodDialog } from './period-dialog';
import {
  BACKLOG_MODAL,
  NEW_BACKLOG_MODAL,
  CATEGORIES_MODAL,
  FILTERS_MODAL,
  STATUSES_MODAL,
  deletedCategoryIdOf,
  deletedPriorityIdOf,
  editedPriorityIdOf,
  editPriorityModal,
  PRIORITIES_MODAL,
  deletedIdOf,
  duplicatedIdOf,
  editCategoryModal,
  editedBacklogIdOf,
  editedCategoryIdOf,
  editedIdOf,
  movedIdOf,
  editTaskModal,
  newTaskDayOf,
  NEW_CATEGORY_MODAL,
  NEW_PRIORITY_MODAL,
  NEW_RECURRING_TASK_MODAL,
  NEW_TASK_MODAL,
  viewedIdOf,
  TEMPLATES_MODAL,
  NEW_TEMPLATE_MODAL,
  periodOfModal,
  deletedTemplateIdOf,
  editedTemplateIdOf,
  editTemplateModal,
} from './modal-ids';
import { RecurringScopeDialog } from '@/shared/ui/recurring-scope-dialog';
import { MoveDialog } from './move-dialog';
import { PriorityDialog } from './priority-dialog';
import { PrioritiesDialog } from './priorities-dialog';
import { TemplateDialog } from './template-dialog';
import { TemplatesDialog } from './templates-dialog';
import { StatusesDialog } from './statuses-dialog';
import { TaskDialog } from './task-dialog';
import { TaskDetails } from './task-details';

/** Renders the popups that are open in the URL stack. */
export const TaskModals = ({
  defaultDay,
  period,
  onPeriodChange,
}: {
  defaultDay: string;
  /** Period the screen shows; the filters panel counts and edits it. */
  period: Period;
  onPeriodChange: (period: Period) => void;
}) => {
  const {
    tasks,
    backlog,
    categories,
    priorities,
    templates,
    deleteTemplate,
    deleteTask,
    deleteCategory,
    deletePriority,
    initializing,
    isLoading,
  } = useContext();
  const stack = useModalStack();

  // A deep link to a task that is gone must not leave a dead `modal=` param.
  useEffect(() => {
    if (initializing || isLoading) return;
    for (const modal of stack) {
      const id =
        editedIdOf(modal) ??
        editedBacklogIdOf(modal) ??
        viewedIdOf(modal) ??
        deletedIdOf(modal) ??
        duplicatedIdOf(modal) ??
        movedIdOf(modal);
      if (
        id !== null &&
        !tasks.some((task) => task.id === id) &&
        !backlog.some((task) => task.id === id)
      )
        closeModal(modal);
    }
  }, [initializing, isLoading, stack, tasks, backlog]);

  // Same for a category that is gone (deleted, or never existed).
  useEffect(() => {
    if (initializing) return;
    for (const modal of stack) {
      const id = editedCategoryIdOf(modal) ?? deletedCategoryIdOf(modal);
      if (id !== null && !categories.some((category) => category.id === id))
        closeModal(modal);
    }
  }, [initializing, stack, categories]);

  // And for a priority that is gone.
  useEffect(() => {
    if (initializing) return;
    for (const modal of stack) {
      const id = editedPriorityIdOf(modal) ?? deletedPriorityIdOf(modal);
      if (id !== null && !priorities.some((priority) => priority.id === id))
        closeModal(modal);
    }
  }, [initializing, stack, priorities]);

  // And for a template that is gone.
  useEffect(() => {
    if (initializing) return;
    for (const modal of stack) {
      const id = editedTemplateIdOf(modal) ?? deletedTemplateIdOf(modal);
      if (id !== null && !templates.some((template) => template.id === id))
        closeModal(modal);
    }
  }, [initializing, stack, templates]);

  const dialog = (modal: string) => {
    if (modal === NEW_TASK_MODAL)
      return <TaskDialog key={modal} modal={modal} defaultDay={defaultDay} />;
    if (modal === NEW_RECURRING_TASK_MODAL)
      return (
        <TaskDialog
          key={modal}
          modal={modal}
          defaultDay={defaultDay}
          startRepeating
        />
      );
    if (modal === BACKLOG_MODAL)
      return <BacklogDialog key={modal} modal={modal} />;
    if (modal === FILTERS_MODAL)
      return (
        <FiltersDrawer
          key={modal}
          modal={modal}
          period={period}
          onPeriodChange={onPeriodChange}
        />
      );
    if (modal === NEW_BACKLOG_MODAL)
      return <BacklogAddDialog key={modal} modal={modal} />;
    if (modal === NEW_CATEGORY_MODAL)
      return <CategoryDialog key={modal} modal={modal} />;
    if (modal === NEW_PRIORITY_MODAL)
      return <PriorityDialog key={modal} modal={modal} />;
    if (modal === STATUSES_MODAL)
      return <StatusesDialog key={modal} modal={modal} />;
    if (modal === TEMPLATES_MODAL)
      return <TemplatesDialog key={modal} modal={modal} />;
    if (modal === NEW_TEMPLATE_MODAL)
      return <TemplateDialog key={modal} modal={modal} />;
    if (modal === CATEGORIES_MODAL)
      return <CategoriesDialog key={modal} modal={modal} />;
    if (modal === PRIORITIES_MODAL)
      return <PrioritiesDialog key={modal} modal={modal} />;

    const editedTemplate = templates.find(
      (template) => template.id === editedTemplateIdOf(modal),
    );
    if (editedTemplate)
      return (
        <TemplateDialog key={modal} modal={modal} template={editedTemplate} />
      );

    const deletedTemplate = templates.find(
      (template) => template.id === deletedTemplateIdOf(modal),
    );
    if (deletedTemplate)
      return (
        <DeleteDialog
          key={modal}
          modal={modal}
          task={{ title: deletedTemplate.title }}
          title="Usunąć szablon?"
          description="Zadania utworzone z tego szablonu zostają bez zmian."
          onConfirm={() => {
            deleteTemplate(deletedTemplate.id);
            closeModalThen(modal, () =>
              closeModal(editTemplateModal(deletedTemplate.id)),
            );
          }}
        />
      );

    const editedPriority = priorities.find(
      (priority) => priority.id === editedPriorityIdOf(modal),
    );
    if (editedPriority)
      return (
        <PriorityDialog key={modal} modal={modal} priority={editedPriority} />
      );

    const deletedPriority = priorities.find(
      (priority) => priority.id === deletedPriorityIdOf(modal),
    );
    if (deletedPriority)
      return (
        <DeleteDialog
          key={modal}
          modal={modal}
          task={{ title: deletedPriority.name }}
          title="Usunąć priorytet?"
          description={`Priorytetu „${deletedPriority.name}” nie da się usunąć, dopóki używają go zadania, cykle lub szablony.`}
          onConfirm={() => {
            deletePriority(deletedPriority.id);
            closeModalThen(modal, () =>
              closeModal(editPriorityModal(deletedPriority.id)),
            );
          }}
        />
      );

    const editedCategory = categories.find(
      (category) => category.id === editedCategoryIdOf(modal),
    );
    if (editedCategory)
      return (
        <CategoryDialog key={modal} modal={modal} category={editedCategory} />
      );

    const deletedCategory = categories.find(
      (category) => category.id === deletedCategoryIdOf(modal),
    );
    if (deletedCategory)
      return (
        <DeleteDialog
          key={modal}
          modal={modal}
          task={{ title: deletedCategory.name }}
          title="Usunąć kategorię?"
          description={`Kategorii „${deletedCategory.name}” nie da się usunąć, dopóki używają jej zadania, cykle lub szablony.`}
          onConfirm={() => {
            deleteCategory(deletedCategory.id);
            closeModalThen(modal, () =>
              closeModal(editCategoryModal(deletedCategory.id)),
            );
          }}
        />
      );

    const span = periodOfModal(modal);
    if (span)
      return (
        <PeriodDialog key={modal} modal={modal} from={span.from} to={span.to} />
      );

    const newDay = newTaskDayOf(modal);
    if (newDay !== null)
      return <TaskDialog key={modal} modal={modal} defaultDay={newDay} />;

    const duplicatedId = duplicatedIdOf(modal);
    if (duplicatedId !== null) {
      const sourceTask = tasks.find((task) => task.id === duplicatedId);
      if (sourceTask)
        return (
          <TaskDialog
            key={modal}
            modal={modal}
            source={sourceTask}
            defaultDay={defaultDay}
          />
        );
      const sourceBacklog = backlog.find((task) => task.id === duplicatedId);
      if (sourceBacklog)
        return (
          <BacklogAddDialog key={modal} modal={modal} source={sourceBacklog} />
        );
    }

    const moved = [...tasks, ...backlog].find(
      (task) => task.id === movedIdOf(modal),
    );
    if (moved) return <MoveDialog key={modal} modal={modal} task={moved} />;

    const viewed = [...tasks, ...backlog].find(
      (task) => task.id === viewedIdOf(modal),
    );
    if (viewed) return <TaskDetails key={modal} modal={modal} task={viewed} />;

    const editedBacklog = backlog.find(
      (task) => task.id === editedBacklogIdOf(modal),
    );
    if (editedBacklog)
      return (
        <BacklogAddDialog key={modal} modal={modal} task={editedBacklog} />
      );

    const editedId = editedIdOf(modal);
    const edited = tasks.find((task) => task.id === editedId);
    if (edited)
      return (
        <TaskDialog
          key={modal}
          modal={modal}
          task={edited}
          defaultDay={defaultDay}
        />
      );

    const deleted = [...tasks, ...backlog].find(
      (task) => task.id === deletedIdOf(modal),
    );
    if (deleted && 'recurringId' in deleted && deleted.recurringId !== null)
      return (
        <RecurringScopeDialog
          key={modal}
          modal={modal}
          action="delete"
          title="Usunąć zadanie?"
          subject={`Zadanie „${deleted.title}” jest cykliczne. Wybierz, które zadania tej serii usunąć. Samo tworzenie kolejnych zadań się nie zmienia.`}
          confirmLabel="Usuń"
          onClose={() => closeModal(modal)}
          onConfirm={(scope) => {
            deleteTask(deleted.id, scope);
            closeModalThen(modal, () => closeModal(editTaskModal(deleted.id)));
          }}
        />
      );
    if (deleted)
      return (
        <DeleteDialog
          key={modal}
          modal={modal}
          task={deleted}
          onConfirm={() => {
            deleteTask(deleted.id);
            closeModalThen(modal, () => closeModal(editTaskModal(deleted.id)));
          }}
        />
      );

    return null;
  };

  return <>{stack.map(dialog)}</>;
};

import { useContext } from './context';
import { ModalShell } from './modal-shell';
import { TopicList } from './topic-list';

/** Every topic of the picked catalog, unfolded. */
export const TopicsDialog = ({ modal }: { modal: string }) => {
  const { topics, catalog, filters } = useContext();
  return (
    <ModalShell
      modal={modal}
      data-e2e="knowledge:topics-dialog"
      title="Tematy"
      description={catalog?.name ?? 'Wszystkie tematy'}
    >
      <TopicList
        topics={topics}
        scope={`${catalog?.id}:${JSON.stringify({ ...filters, catalogId: null })}`}
        folded={false}
      />
    </ModalShell>
  );
};

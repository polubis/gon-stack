import { CatalogPicker, cycleCatalog } from './catalog-picker';
import { useContext } from './context';
import {
  CatalogField,
  FilterGroup,
  FiltersPanel,
  FilterToggle,
} from './filters-panel';

/**
 * The panel of the app: written to the query params at once, so a link
 * restores the same view; categories and tags are the owner's to filter by.
 */
export const FiltersDrawer = ({ modal }: { modal: string }) => {
  const {
    filters,
    setFilters,
    categories,
    tags,
    topics,
    catalogs,
    catalog,
    selectCatalog,
    initializing,
    error,
  } = useContext();
  return (
    <FiltersPanel
      modal={modal}
      filters={filters}
      onChange={setFilters}
      shown={topics.length}
      picker={
        <CatalogField>
          <CatalogPicker
            inFilters
            loading={initializing}
            failed={error !== null}
            catalogs={catalogs}
            catalog={catalog}
            onStep={(by) => {
              const id = cycleCatalog(catalogs, catalog?.id ?? null, by);
              if (id) selectCatalog(id);
            }}
            onPick={selectCatalog}
          />
        </CatalogField>
      }
      groups={
        <>
          <FilterGroup label="Kategoria">
            {categories.map((category) => (
              <FilterToggle
                key={category.id}
                pressed={filters.categoryId === category.id}
                onClick={() =>
                  setFilters({
                    ...filters,
                    categoryId:
                      filters.categoryId === category.id ? null : category.id,
                  })
                }
              >
                <span
                  aria-hidden="true"
                  className="mr-2 size-2.5 rounded-full"
                  style={{ backgroundColor: category.color }}
                />
                {category.name}
              </FilterToggle>
            ))}
          </FilterGroup>
          <FilterGroup label="Tag">
            {tags.map((tag) => (
              <FilterToggle
                key={tag.id}
                pressed={filters.tagId === tag.id}
                onClick={() =>
                  setFilters({
                    ...filters,
                    tagId: filters.tagId === tag.id ? null : tag.id,
                  })
                }
              >
                {tag.name}
              </FilterToggle>
            ))}
          </FilterGroup>
        </>
      }
    />
  );
};

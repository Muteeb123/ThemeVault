import Link from 'next/link';
import { X } from 'lucide-react';
import AdSlot from '@/components/advertisements/AdSlot';
import { ButtonLink } from '@/components/common/Button';
import EmptyState from '@/components/common/EmptyState';
import ThemeGrid from '@/components/themes/ThemeGrid';
import FilterDrawer from './FilterDrawer';
import FilterPanel from './FilterPanel';
import Pagination from './Pagination';
import SearchForm from './SearchForm';
import SortSelect from './SortSelect';
import { SORT_OPTIONS, buildCatalogHref } from '@/lib/catalogParams';
import { queryThemes } from '@/services/themeService';
import { pluralize } from '@/utils/format';
import styles from './CatalogView.module.css';

/**
 * Complete catalog: search, filters, sorting, results count, pagination and empty state.
 * `fixed` pins a filter (e.g. the category on a category page) and hides its filter group.
 */
export default async function CatalogView({ basePath, params, fixed = {}, technologies, categories, headingLevel = 'h2' }) {
  const effective = { ...params, ...fixed };
  const result = await queryThemes(effective);

  const userFilters = ['technology', 'category'].filter((key) => params[key] && !fixed[key]);
  const isRefined = Boolean(params.query) || userFilters.length > 0;
  const clearHref = buildCatalogHref(basePath, { sort: params.sort }, {});
  const sortOptions = SORT_OPTIONS.map((option) => ({ ...option, href: buildCatalogHref(basePath, params, { sort: option.value }) }));
  const showFilters = Boolean(technologies || categories);
  const outOfRange = result.total > 0 && result.items.length === 0;

  return (
    <div className={`${styles.layout} ${showFilters ? '' : styles.layoutSingle}`}>
      {showFilters && (
        <FilterDrawer activeCount={userFilters.length}>
          <FilterPanel params={params} basePath={basePath} technologies={technologies} categories={categories} />
        </FilterDrawer>
      )}

      <div>
        <div className={styles.toolbar}>
          <div className={styles.search}>
            <SearchForm
              action={basePath}
              defaultValue={params.query}
              preserve={{ technology: fixed.technology ? '' : params.technology, category: fixed.category ? '' : params.category, sort: params.sort === 'latest' ? '' : params.sort }}
              id="catalog-search"
              variant="compact"
              placeholder="Search themes"
            />
          </div>
          <p className={styles.summary} aria-live="polite">
            <span>
              <span className={styles.count}>{pluralize(result.total, 'theme')}</span>
              {params.query && <> for “{params.query}”</>}
            </span>
            {isRefined && (
              <Link href={clearHref} className={styles.clear}>
                <X size={14} aria-hidden="true" />
                Clear filters
              </Link>
            )}
          </p>
          <div className={styles.controls}>
            <SortSelect options={sortOptions} value={params.sort} />
          </div>
        </div>

        {result.items.length > 0 ? (
          <ThemeGrid themes={result.items} priorityCount={3} headingLevel={headingLevel} />
        ) : (
          <EmptyState
            title={outOfRange ? 'This page is empty' : 'No themes match your search'}
            text={outOfRange ? 'There are fewer results than this page number. Go back to the first page to continue browsing.' : 'Try a different keyword or remove a filter to see more themes.'}
          >
            {outOfRange ? (
              <ButtonLink href={buildCatalogHref(basePath, params, { page: 1 })}>Go to first page</ButtonLink>
            ) : (
              <>
                {isRefined && <ButtonLink href={clearHref}>Clear filters</ButtonLink>}
                <ButtonLink href="/themes" variant="secondary">
                  Browse all themes
                </ButtonLink>
              </>
            )}
          </EmptyState>
        )}

        {result.items.length > 0 && <AdSlot placement="themes-listing" />}

        <Pagination basePath={basePath} params={params} page={result.page} totalPages={result.totalPages} />
      </div>
    </div>
  );
}

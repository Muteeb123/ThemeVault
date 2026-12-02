/**
 * Theme data access layer (public catalog).
 *
 * Phase 2: reads from MySQL (services/catalog/sqlCatalog.js).
 * Development fallback: when the DB_* variables are missing and NODE_ENV is
 * "development", the bundled seed data is used instead and a warning is logged once,
 * so `npm run dev` keeps working before a database is set up. In production a
 * missing database configuration is an error.
 *
 * Function names and return shapes are unchanged from Phase 1.
 */
import 'server-only';
import { cache } from 'react';
import { DatabaseNotConfiguredError, isDbConfigured } from '@/lib/db';
import * as sqlCatalog from './catalog/sqlCatalog';
import * as seedCatalog from './catalog/seedCatalog';

export function isUsingSeedFallback() {
  return !isDbConfigured() && process.env.NODE_ENV === 'development';
}

function source() {
  if (isDbConfigured()) return sqlCatalog;
  if (process.env.NODE_ENV === 'development') {
    if (!process.env.__THEMEVAULT_SEED_WARNED) {
      process.env.__THEMEVAULT_SEED_WARNED = '1';
      console.warn('[ThemeVault] DB_* environment variables are not set — using bundled seed data (development only). See README › Phase 2 setup.');
    }
    return seedCatalog;
  }
  throw new DatabaseNotConfiguredError();
}

export const getAllThemes = cache(() => source().getAllThemes());
export const getThemeBySlug = cache((slug) => source().getThemeBySlug(slug));
export const getThemeSlugs = cache(() => source().getThemeSlugs());
export const queryThemes = (options) => source().queryThemes(options);
export const getFeaturedThemes = cache((limit) => source().getFeaturedThemes(limit));
export const getTrendingThemes = (limit, deprioritizeSlugs) => source().getTrendingThemes(limit, deprioritizeSlugs);
export const getLatestThemes = cache((limit) => source().getLatestThemes(limit));
export const getMostDownloadedThemes = cache((limit) => source().getMostDownloadedThemes(limit));
export const getRelatedThemes = (theme, limit) => source().getRelatedThemes(theme, limit);
export const getCategories = cache(() => source().getCategories());
export const getCategoryBySlug = cache((slug) => source().getCategoryBySlug(slug));
export const getTechnologies = cache(() => source().getTechnologies());
export const getTechnologyBySlug = cache((slug) => source().getTechnologyBySlug(slug));
export const getRelatedItems = (item, list) => source().getRelatedItems(item, list);
export const getThemeFileStatus = (slug) => source().getThemeFileStatus(slug);

import ThemeGridSkeleton from '@/components/themes/ThemeGridSkeleton';

export default function Loading() {
  return (
    <div className="container" style={{ paddingBlock: 'var(--space-10)' }} aria-busy="true" aria-live="polite">
      <span className="visually-hidden">Loading themes…</span>
      <ThemeGridSkeleton count={20} />
    </div>
  );
}

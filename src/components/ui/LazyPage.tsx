import { Suspense, type ReactNode } from 'react';
import { CardGridSkeleton } from './States';

export function LazyPage({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="p-4">
          <CardGridSkeleton count={3} />
        </div>
      }
    >
      {children}
    </Suspense>
  );
}

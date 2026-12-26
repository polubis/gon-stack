import type { ComponentType, ReactNode } from 'react';
import { useAuthContext } from './context';
import { CheckingScreen } from './checking-screen';

type WithAuthOptions = {
  /** Rendered when signed out. Never redirects by itself; the fallback may. */
  fallback: ReactNode;
};

/**
 * HOC: shows a centered checking screen until the server answers who is signed
 * in, then the wrapped component when signed in, otherwise `fallback`.
 */
export const withAuth = <P extends object>(
  Component: ComponentType<P>,
  { fallback }: WithAuthOptions,
) => {
  const Guarded = (props: P) => {
    const auth = useAuthContext();
    switch (auth.status) {
      case 'checking':
        return <CheckingScreen />;
      case 'authenticated':
        return <Component {...props} />;
      case 'unauthenticated':
        return fallback;
      default: {
        const exhaustive: never = auth;
        return exhaustive;
      }
    }
  };

  Guarded.displayName = `withAuth(${Component.displayName ?? Component.name ?? 'Component'})`;
  return Guarded;
};

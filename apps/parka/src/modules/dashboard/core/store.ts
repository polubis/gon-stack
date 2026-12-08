import { atom } from '@repo/react-kit/supa-store';
import type { DashboardData, Resource } from '../domain/models';

const resource = <T>() => atom<Resource<T>>({ status: 'loading' });

export const createStore = () => ({
  finance: resource<DashboardData['finance']>(),
  time: resource<DashboardData['time']>(),
  knowledge: resource<DashboardData['knowledge']>(),
  notifications: resource<DashboardData['notifications']>(),
});

export type Store = ReturnType<typeof createStore>;

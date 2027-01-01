import {
  Bitcoin,
  Briefcase,
  Building2,
  ChartPie,
  HandCoins,
  House,
  Landmark,
  Laptop,
  PiggyBank,
  ScrollText,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import type { IncomeKind, InvestmentKind } from '../domain/models';

export const INCOME_KIND_ICON: Record<IncomeKind, LucideIcon> = {
  salary: Briefcase,
  freelance: Laptop,
  rental: House,
  benefit: HandCoins,
  other: Wallet,
};

export const INVESTMENT_KIND_ICON: Record<InvestmentKind, LucideIcon> = {
  etf: ChartPie,
  stocks: Building2,
  bonds: ScrollText,
  deposit: Landmark,
  retirement: PiggyBank,
  crypto: Bitcoin,
};

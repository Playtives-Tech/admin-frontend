import { api } from '@/lib/api';

export type WealthPlanSettings = {
  categories: Array<{
    id: 'collective' | 'ownership' | 'funding' | 'stocks' | 'savings';
    enabled: boolean;
    displayName: string;
    defaultAllocation: number;
    annualReturnPercent: number | null;
  }>;
  annualCashIncomePercent: number | null;
  warningReturnPercent: number;
  suggestedGoals: number[];
  maxYears: number;
  contributionStep: number;
};

export type WealthPlanConfig = { version: number; settings: WealthPlanSettings };

export const wealthPlanConfigService = {
  get: () => api<WealthPlanConfig>('/v1/admin/wealth-plan/config', { cache: 'no-store' }),
  update: (config: WealthPlanConfig) =>
    api<WealthPlanConfig>('/v1/admin/wealth-plan/config', {
      method: 'PATCH',
      body: JSON.stringify({ expectedVersion: config.version, settings: config.settings }),
    }),
};

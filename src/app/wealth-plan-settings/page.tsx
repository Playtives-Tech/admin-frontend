'use client';

import { useEffect, useState } from 'react';
import { Info as InfoIcon } from 'lucide-react';
import { DashboardShell } from '@/components/dashboard/shell';
import {
  wealthPlanConfigService,
  type WealthPlanConfig,
  type WealthPlanSettings,
} from '@/lib/services/wealth-plan-config-service';
import { notify } from '@/lib/notify';

function Info({ text }: { text: string }): React.JSX.Element {
  return (
    <span className="group relative inline-flex align-middle">
      <span
        tabIndex={0}
        role="img"
        aria-label={text}
        className="ml-1 rounded text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-600"
      >
        <InfoIcon size={15} strokeWidth={1.8} />
      </span>
      <span
        role="tooltip"
        className="pointer-events-none absolute bottom-full left-0 z-20 mb-2 hidden w-56 rounded-lg bg-slate-900 p-2 text-xs leading-5 text-white shadow-lg group-focus-within:block group-hover:block"
      >
        {text}
      </span>
    </span>
  );
}

function NumericField({
  value,
  onChange,
  min,
  max,
  nullable = false,
  integer = false,
  className,
}: {
  value: number | null;
  onChange: (value: number | null) => void;
  min: number;
  max: number;
  nullable?: boolean;
  integer?: boolean;
  className: string;
}): React.JSX.Element {
  const [text, setText] = useState(value === null ? '' : String(value));
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) setText(value === null ? '' : String(value));
  }, [value, focused]);

  return (
    <input
      type="text"
      inputMode="decimal"
      value={text}
      placeholder={nullable ? 'Unset' : undefined}
      onFocus={() => setFocused(true)}
      onChange={(event) => setText(event.target.value)}
      onBlur={() => {
        setFocused(false);
        const trimmed = text.trim();
        if (!trimmed && nullable) {
          onChange(null);
          return;
        }
        const next = Number(trimmed);
        if (
          trimmed &&
          Number.isFinite(next) &&
          next >= min &&
          next <= max &&
          (!integer || Number.isInteger(next))
        ) {
          onChange(next);
        } else {
          setText(value === null ? '' : String(value));
          notify.error(
            `Enter a value between ${min} and ${max}${nullable ? ', or leave it blank' : ''}.`,
          );
        }
      }}
      className={className}
    />
  );
}

export default function WealthPlanSettingsPage(): React.JSX.Element {
  const [config, setConfig] = useState<WealthPlanConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [suggestedInput, setSuggestedInput] = useState('');

  useEffect(() => {
    void wealthPlanConfigService
      .get()
      .then((loaded) => {
        setConfig(loaded);
        setSuggestedInput(loaded.settings.suggestedGoals.join(', '));
      })
      .catch((error: unknown) =>
        notify.error(error instanceof Error ? error.message : 'Could not load settings'),
      )
      .finally(() => setLoading(false));
  }, []);

  function change(settings: WealthPlanSettings): void {
    setConfig((current) => (current ? { ...current, settings } : current));
  }

  function moveCategory(settings: WealthPlanSettings, index: number, direction: -1 | 1): void {
    const nextIndex = index + direction;
    if (nextIndex < 0 || nextIndex >= settings.categories.length) return;
    const categories = [...settings.categories];
    [categories[index], categories[nextIndex]] = [categories[nextIndex], categories[index]];
    change({ ...settings, categories });
  }

  async function save(): Promise<void> {
    if (!config) return;
    setSaving(true);
    try {
      const suggestedGoals = suggestedInput.split(',').map((value) => Number(value.trim()));
      const saved = await wealthPlanConfigService.update({
        ...config,
        settings: { ...config.settings, suggestedGoals },
      });
      setConfig(saved);
      setSuggestedInput(saved.settings.suggestedGoals.join(', '));
      notify.success('Wealth Plan settings saved');
    } catch (error) {
      notify.error(error instanceof Error ? error.message : 'Could not save settings');
    } finally {
      setSaving(false);
    }
  }

  const settings = config?.settings;
  const total = settings?.categories.reduce((sum, item) => sum + item.defaultAllocation, 0) ?? 0;
  return (
    <DashboardShell title="Wealth Plan Settings" description="Configure new member plans">
      <div className="mx-auto max-w-5xl space-y-6 p-4 sm:p-8">
        <div>
          <p className="text-sm font-semibold text-emerald-700">
            Super administrator · Version {config?.version ?? '—'}
          </p>
          <h1 className="mt-1 text-2xl font-bold">Wealth Plan Settings</h1>
          <p className="mt-1 text-sm text-slate-600">
            New plans use these defaults. Saved plans keep their assumption snapshots.
          </p>
        </div>
        {loading ? (
          <p className="text-sm">Loading settings…</p>
        ) : !settings ? (
          <p className="text-sm">Settings unavailable.</p>
        ) : (
          <>
            <section className="rounded-2xl border bg-white p-5 sm:p-7">
              <h2 className="text-lg font-semibold">Investment categories</h2>
              <p className="mt-1 text-sm text-slate-600">
                These are editable 12-month planning examples, not approved product yields or
                guaranteed returns. Default allocation must total 100% across enabled categories.
              </p>
              <div className="mt-5 space-y-3">
                {settings.categories.map((item, index) => (
                  <div
                    key={item.id}
                    className="grid items-center gap-3 rounded-xl border p-3 sm:grid-cols-[auto_auto_minmax(0,1fr)_8rem_8rem]"
                  >
                    <label className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={item.enabled}
                        onChange={(event) =>
                          change({
                            ...settings,
                            categories: settings.categories.map((row, position) =>
                              position === index
                                ? {
                                    ...row,
                                    enabled: event.target.checked,
                                    defaultAllocation: event.target.checked
                                      ? row.defaultAllocation
                                      : 0,
                                  }
                                : row,
                            ),
                          })
                        }
                      />{' '}
                      On
                    </label>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        aria-label={`Move ${item.displayName} up`}
                        onClick={() => moveCategory(settings, index, -1)}
                        disabled={index === 0}
                        className="rounded border px-2 py-1 text-xs disabled:opacity-40"
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        aria-label={`Move ${item.displayName} down`}
                        onClick={() => moveCategory(settings, index, 1)}
                        disabled={index === settings.categories.length - 1}
                        className="rounded border px-2 py-1 text-xs disabled:opacity-40"
                      >
                        ↓
                      </button>
                    </div>
                    <input
                      aria-label={`${item.id} display name`}
                      value={item.displayName}
                      onChange={(event) =>
                        change({
                          ...settings,
                          categories: settings.categories.map((row, position) =>
                            position === index ? { ...row, displayName: event.target.value } : row,
                          ),
                        })
                      }
                      className="h-10 rounded-lg border px-3 text-sm"
                    />
                    <label className="text-xs text-slate-600">
                      Default mix %{' '}
                      <Info text="Starting share of the monthly budget for this category. All enabled categories must total 100%." />
                      <NumericField
                        min={0}
                        max={100}
                        integer
                        value={item.defaultAllocation}
                        onChange={(value) =>
                          change({
                            ...settings,
                            categories: settings.categories.map((row, position) =>
                              position === index ? { ...row, defaultAllocation: value ?? 0 } : row,
                            ),
                          })
                        }
                        className="mt-1 h-10 w-full rounded-lg border px-3 text-sm"
                      />
                    </label>
                    <label className="text-xs text-slate-600">
                      Annual return %{' '}
                      <Info text="Estimated total growth over 12 months. Cash paid out may differ." />
                      <NumericField
                        min={-99}
                        max={50}
                        nullable
                        value={item.annualReturnPercent}
                        onChange={(value) =>
                          change({
                            ...settings,
                            categories: settings.categories.map((row, position) =>
                              position === index
                                ? {
                                    ...row,
                                    annualReturnPercent: value,
                                  }
                                : row,
                            ),
                          })
                        }
                        className="mt-1 h-10 w-full rounded-lg border px-3 text-sm"
                      />
                    </label>
                  </div>
                ))}
              </div>
              <p
                className={`mt-3 text-sm font-semibold ${total === 100 ? 'text-emerald-700' : 'text-red-600'}`}
              >
                Total: {total}%
              </p>
            </section>
            <section className="rounded-2xl border bg-white p-5 sm:p-7">
              <h2 className="text-lg font-semibold">Income and planning controls</h2>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <label className="text-sm">
                  Annual cash income %{' '}
                  <Info text="Illustrative cash a future income-producing portfolio could pay over 12 months. This sets the wealth target, separately from investment growth." />
                  <NumericField
                    min={0}
                    max={50}
                    nullable
                    value={settings.annualCashIncomePercent}
                    onChange={(value) =>
                      change({
                        ...settings,
                        annualCashIncomePercent: value,
                      })
                    }
                    className="mt-2 h-11 w-full rounded-xl border px-3"
                  />
                </label>
                <label className="text-sm">
                  Maximum years <Info text="Longest timeline members can select for a new plan." />
                  <NumericField
                    min={1}
                    max={50}
                    integer
                    value={settings.maxYears}
                    onChange={(value) =>
                      change({ ...settings, maxYears: value ?? settings.maxYears })
                    }
                    className="mt-2 h-11 w-full rounded-xl border px-3"
                  />
                </label>
                <label className="text-sm">
                  Elevated return warning above (%){' '}
                  <Info text="Show a caution when a member enters a higher annual return." />
                  <NumericField
                    min={0}
                    max={50}
                    value={settings.warningReturnPercent}
                    onChange={(value) =>
                      change({
                        ...settings,
                        warningReturnPercent: value ?? settings.warningReturnPercent,
                      })
                    }
                    className="mt-2 h-11 w-full rounded-xl border px-3"
                  />
                </label>
                <label className="text-sm">
                  Budget step (₦){' '}
                  <Info text="Amount added or removed by the budget plus and minus buttons." />
                  <NumericField
                    min={1}
                    max={1000000000}
                    integer
                    value={settings.contributionStep}
                    onChange={(value) =>
                      change({ ...settings, contributionStep: value ?? settings.contributionStep })
                    }
                    className="mt-2 h-11 w-full rounded-xl border px-3"
                  />
                </label>
                <label className="text-sm">
                  Suggested goals (₦, comma separated){' '}
                  <Info text="Quick choices on the first Wealth Goal screen. Members can still type another amount." />
                  <input
                    type="text"
                    value={suggestedInput}
                    onChange={(event) => setSuggestedInput(event.target.value)}
                    className="mt-2 h-11 w-full rounded-xl border px-3"
                  />
                </label>
              </div>
            </section>
            <div className="flex items-center justify-end">
              <button
                type="button"
                onClick={() => void save()}
                disabled={saving || total !== 100}
                className="rounded-xl bg-emerald-700 px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"
              >
                {saving ? 'Saving…' : 'Save settings'}
              </button>
            </div>
          </>
        )}
      </div>
    </DashboardShell>
  );
}

'use client';

import { useEffect, useState } from 'react';
import { Info, Wallet } from 'lucide-react';
import { notify } from '@/lib/notify';
import {
  opportunityService,
  type PfreFee,
  type PfreTerms,
  type PfrePreview,
  type PfreVersion,
} from '@/lib/services/opportunity-service';

const inputClass = 'w-full rounded-xl border bg-background px-3 py-2 text-sm';
const buttonClass = 'rounded-xl border px-3 py-2 text-sm font-semibold disabled:opacity-50';
const pricingSections = [
  'Capital & units',
  'Income & returns',
  'Upfront fees',
  'Recurring fees',
  'Ownership',
  'Expenses & exit',
  'Financial summary',
] as const;
const ngn = (amount: number) =>
  `₦${amount.toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const pct = (value: number) => `${value.toFixed(4)}%`;
const fieldHelp: Record<string, string> = {
  'Asset / deployment budget (₦)':
    'Naira needed to buy or deploy the underlying asset, before acquisition costs and reserve.',
  'Acquisition costs (₦)': 'One-time approved costs of acquiring the asset or starting the trade.',
  'Initial restricted reserve (₦)':
    'Cash set aside at the start for approved future obligations; it is not company revenue.',
  'Other approved funding (₦)':
    'Funding supplied outside member capital, backed by an approved source.',
  'Member-funded units': 'Number of units offered to members. Match the main opportunity form.',
  'Capital per unit (₦)':
    'Naira capital contributed for one member unit. Match the main opportunity price.',
  'Minimum units': 'Smallest number of units a member may subscribe to.',
  'Maximum units per member': 'Optional upper limit on units one member may buy.',
  'Funding policy':
    'Choose whether the deal needs full funding or has a documented partial-funding approval.',
  'Income model': 'Describes how the opportunity expects to earn income.',
  'Income allocation': 'Choose proportional sharing or a specified member amount.',
  'Projection period (months)': 'Number of months covered by these projected income figures.',
  'Projected gross income (₦)':
    'Estimated total income before recurring fees, expenses and reserve deductions.',
  'Projected member income (₦)':
    'Estimated member share in naira; required for specified member allocation.',
  'Projected periodic expenses (₦)':
    'Estimated approved operating expenses for the projection period.',
  'Projected periodic reserve (₦)':
    'Estimated cash retained from income for approved future obligations.',
  'Principal repayment': 'When members should receive their capital back under the agreement.',
  Rollover: 'Whether principal or proceeds may continue into another cycle.',
};

function FieldTitle({
  label,
  help,
  required = false,
}: {
  label: string;
  help: string;
  required?: boolean;
}) {
  const [open, setOpen] = useState(false);
  return (
    <span className="relative flex items-center gap-1.5 font-medium">
      <span>
        {label}
        {required && (
          <span className="text-red-600" aria-label="required">
            {' '}
            *
          </span>
        )}
      </span>
      <button
        type="button"
        className="text-muted-foreground hover:text-foreground"
        aria-label={`About ${label}`}
        aria-expanded={open}
        onClick={(event) => {
          event.preventDefault();
          setOpen(!open);
        }}
      >
        <Info size={15} aria-hidden="true" />
      </button>
      {open && (
        <span
          role="status"
          className="absolute left-0 top-full z-20 mt-1 w-64 max-w-[80vw] rounded-lg border bg-background p-2 text-xs font-normal text-foreground shadow-lg"
        >
          {help}
        </span>
      )}
    </span>
  );
}

export type PfreSeed = {
  priceNaira: number;
  memberUnits: number;
  minimumUnits: number;
  maximumUnitsPerMember: number | null;
};
function initialTerms(seed: PfreSeed): PfreTerms {
  return {
    currency: 'NGN',
    assetBudgetNaira: Number((seed.priceNaira * seed.memberUnits).toFixed(2)),
    acquisitionCostsNaira: 0,
    initialReserveNaira: 0,
    otherApprovedFundingNaira: 0,
    memberUnits: seed.memberUnits,
    capitalPerUnitNaira: seed.priceNaira,
    minimumUnits: seed.minimumUnits,
    maximumUnitsPerMember: seed.maximumUnitsPerMember ?? null,
    fundingPolicy: 'FULL',
    partialFundingApprovalReference: null,
    incomeModel: 'VARIABLE',
    incomeAllocation: 'PRO_RATA',
    projectedGrossIncomeNaira: 0,
    projectedMemberIncomeNaira: null,
    periodMonths: 1,
    fees: [],
    holders: [{ name: 'Members', kind: 'MEMBER', units: seed.memberUnits }],
    projectedExpensesNaira: 0,
    projectedPeriodicReserveNaira: 0,
    principalPolicy: 'AT_MATURITY',
    rolloverPolicy: 'NONE',
  };
}

export function PfrePricingPanel({
  opportunityId,
  opportunityStatus,
  seed,
  pendingTerms,
  isSuperAdmin,
  onPendingChange,
}: {
  opportunityId?: string;
  opportunityStatus: string;
  seed: PfreSeed;
  pendingTerms?: PfreTerms | null;
  isSuperAdmin: boolean;
  onPendingChange?: (terms: PfreTerms | null) => void;
}) {
  const [terms, setTerms] = useState<PfreTerms>(() => pendingTerms ?? initialTerms(seed));
  const [versions, setVersions] = useState<PfreVersion[]>([]);
  const [preview, setPreview] = useState<PfrePreview | null>(null);
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [activeSection, setActiveSection] = useState(0);
  const latest = versions[0];
  const draft = versions.find((item) => item.status === 'DRAFT');
  const canEdit =
    opportunityStatus === 'DRAFT' &&
    (!latest || latest.status === 'DRAFT' || latest.status === 'APPROVED');
  const { priceNaira, memberUnits, minimumUnits, maximumUnitsPerMember } = seed;

  useEffect(() => {
    if (!opportunityId && !dirty)
      setTerms(initialTerms({ priceNaira, memberUnits, minimumUnits, maximumUnitsPerMember }));
  }, [priceNaira, memberUnits, minimumUnits, maximumUnitsPerMember, opportunityId, dirty]);

  useEffect(() => {
    if (!opportunityId && pendingTerms) {
      setTerms(pendingTerms);
      setDirty(true);
    }
  }, [opportunityId, pendingTerms]);

  useEffect(() => {
    if (!opportunityId) return;
    let active = true;
    opportunityService
      .pricingVersions(opportunityId)
      .then((records) => {
        if (!active) return;
        setVersions(records);
        if (records[0]) setTerms(records[0].terms);
      })
      .catch((error: unknown) =>
        notify.error(error instanceof Error ? error.message : 'Unable to load pricing'),
      );
    return () => {
      active = false;
    };
  }, [opportunityId]);

  const change = <K extends keyof PfreTerms>(key: K, value: PfreTerms[K]) => {
    const next = { ...terms, [key]: value };
    setTerms(next);
    setPreview(null);
    setDirty(true);
    if (!opportunityId) onPendingChange?.(next);
  };
  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    try {
      await action();
    } catch (error) {
      notify.error(error instanceof Error ? error.message : 'Pricing action failed');
    } finally {
      setBusy(false);
    }
  };
  const refresh = async () => {
    if (opportunityId) setVersions(await opportunityService.pricingVersions(opportunityId));
  };
  const saveDraft = () =>
    run(async () => {
      if (!opportunityId) {
        onPendingChange?.(terms);
        notify.success('Pricing is ready. Save the opportunity draft to attach it.');
        return;
      }
      const result = await opportunityService.pricingSaveDraft(
        opportunityId,
        terms,
        draft?.revision,
      );
      setPreview(result.preview);
      await refresh();
      setDirty(false);
      notify.success(`Pricing version ${result.version.version} saved as a draft`);
    });
  const submit = () => {
    if (!draft || dirty) return;
    void run(async () => {
      await opportunityService.pricingSubmit(opportunityId!, draft.version, draft.revision);
      await refresh();
      notify.success('Pricing submitted for independent review');
    });
  };
  const approve = () => {
    if (!latest || latest.status !== 'REVIEW') return;
    void run(async () => {
      await opportunityService.pricingApprove(opportunityId!, latest.version, latest.revision);
      await refresh();
      notify.success(
        'Pricing approved; it is not live until checkout and settlement controls are ready',
      );
    });
  };
  const returnToDraft = () => {
    if (!latest || latest.status !== 'REVIEW') return;
    void run(async () => {
      await opportunityService.pricingReturn(opportunityId!, latest.version, latest.revision);
      await refresh();
      notify.success('Pricing returned to draft');
    });
  };
  const numeric = (label: string, key: keyof PfreTerms, hint?: string) => (
    <label className="grid gap-1 text-sm">
      <FieldTitle
        label={label}
        help={hint || fieldHelp[label] || 'Enter the value for this pricing term.'}
        required={
          key !== 'maximumUnitsPerMember' &&
          (key !== 'projectedMemberIncomeNaira' || terms.incomeAllocation === 'MEMBER_AMOUNT')
        }
      />
      {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
      <input
        className={inputClass}
        required={
          key !== 'maximumUnitsPerMember' &&
          (key !== 'projectedMemberIncomeNaira' || terms.incomeAllocation === 'MEMBER_AMOUNT')
        }
        type="number"
        min="0"
        step={key.endsWith('Naira') ? '0.01' : '1'}
        value={(terms[key] as number | null) ?? ''}
        onChange={(event) =>
          change(
            key,
            (event.target.value === '' &&
            (key === 'maximumUnitsPerMember' || key === 'projectedMemberIncomeNaira')
              ? null
              : Number(event.target.value)) as never,
          )
        }
        disabled={!canEdit || busy}
      />
    </label>
  );
  const select = <K extends keyof PfreTerms>(
    label: string,
    key: K,
    options: Array<[PfreTerms[K], string]>,
  ) => (
    <label className="grid gap-1 text-sm">
      <FieldTitle
        label={label}
        help={fieldHelp[label] || 'Select how this pricing term applies.'}
        required
      />
      <select
        required
        className={inputClass}
        value={String(terms[key])}
        onChange={(event) => change(key, event.target.value as PfreTerms[K])}
        disabled={!canEdit || busy}
      >
        {options.map(([value, title]) => (
          <option key={String(value)} value={String(value)}>
            {title}
          </option>
        ))}
      </select>
    </label>
  );
  const setFee = (index: number, next: PfreFee) =>
    change(
      'fees',
      terms.fees.map((fee, i) => (i === index ? next : fee)),
    );

  return (
    <section className="rounded-2xl border bg-card p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand/10 text-brand">
            <Wallet className="size-[18px]" />
          </span>
          <div>
            <h2 className="text-base font-semibold tracking-tight">Pricing, fees & revenue</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Versioned finance proposal · checkout and payouts are unchanged
            </p>
          </div>
        </div>
        <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-900">
          {latest
            ? `V${latest.version} · ${latest.status}`
            : opportunityId
              ? 'No version'
              : 'New opportunity'}
        </span>
      </div>
      {!canEdit && (
        <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
          Pricing can be edited only on an unfunded opportunity draft. Review versions remain
          read-only.
        </p>
      )}
      <nav
        className="mt-5 flex gap-1 overflow-x-auto rounded-xl bg-muted/50 p-1.5"
        aria-label="Pricing sections"
      >
        {pricingSections.map((section, index) => (
          <button
            key={section}
            type="button"
            aria-current={activeSection === index ? 'step' : undefined}
            onClick={() => setActiveSection(index)}
            className={`flex min-h-9 shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand ${activeSection === index ? 'bg-brand text-brand-foreground shadow-sm' : 'text-muted-foreground hover:bg-background hover:text-foreground'}`}
          >
            <span
              className={`grid size-5 shrink-0 place-items-center rounded-full text-[10px] ${activeSection === index ? 'bg-white/20' : 'bg-brand/10 text-brand'}`}
            >
              {index + 1}
            </span>
            <span>{section}</span>
          </button>
        ))}
      </nav>
      <div className="mt-4">
        <Block
          section={0}
          activeSection={activeSection}
          title="1. Capital & unit structure"
          hint="Enter naira amounts. Capital and units must match the opportunity draft."
        >
          <div className="grid gap-3 sm:grid-cols-2">
            {numeric('Asset / deployment budget (₦)', 'assetBudgetNaira')}
            {numeric('Acquisition costs (₦)', 'acquisitionCostsNaira')}
            {numeric('Initial restricted reserve (₦)', 'initialReserveNaira')}
            {numeric('Other approved funding (₦)', 'otherApprovedFundingNaira')}
            {numeric('Member-funded units', 'memberUnits')}
            {numeric('Capital per unit (₦)', 'capitalPerUnitNaira')}
            {numeric('Minimum units', 'minimumUnits')}
            {numeric('Maximum units per member', 'maximumUnitsPerMember')}
            {select('Funding policy', 'fundingPolicy', [
              ['FULL', 'Fully funded'],
              ['APPROVED_PARTIAL', 'Approved partial funding'],
            ])}
            {terms.fundingPolicy === 'APPROVED_PARTIAL' && (
              <label className="grid gap-1 text-sm">
                <FieldTitle
                  label="Partial funding approval reference"
                  help="Reference to the approval allowing a funding shortfall."
                  required
                />
                <input
                  required
                  className={inputClass}
                  value={terms.partialFundingApprovalReference ?? ''}
                  disabled={!canEdit || busy}
                  onChange={(event) =>
                    change('partialFundingApprovalReference', event.target.value || null)
                  }
                />
              </label>
            )}
          </div>
        </Block>
        <Block
          section={1}
          activeSection={activeSection}
          title="2. Commercial income & returns"
          hint="These are projections, not payout instructions or guarantees."
        >
          <div className="grid gap-3 sm:grid-cols-2">
            {select('Income model', 'incomeModel', [
              ['FIXED', 'Fixed contractual'],
              ['VARIABLE', 'Variable profit'],
              ['HYBRID', 'Hybrid'],
              ['LEASE', 'Lease / rent'],
              ['DIVIDEND', 'Dividend'],
              ['APPRECIATION', 'Appreciation'],
              ['COMPOUNDING', 'Compounding'],
            ])}
            {select('Income allocation', 'incomeAllocation', [
              ['PRO_RATA', 'Pro rata by economic units'],
              ['MEMBER_AMOUNT', 'Fixed member amount; balance is company spread'],
            ])}
            {numeric('Projection period (months)', 'periodMonths')}
            {numeric('Projected gross income (₦)', 'projectedGrossIncomeNaira')}
            {numeric(
              'Projected member income (₦)',
              'projectedMemberIncomeNaira',
              terms.incomeAllocation === 'MEMBER_AMOUNT'
                ? 'Required. Only member holders are supported for this allocation.'
                : 'Optional exact cross-check.',
            )}
          </div>
        </Block>
        <Block
          section={2}
          activeSection={activeSection}
          title="3. Upfront fees"
          hint="Choose ADDED or INCLUDED explicitly. Member fees require a disclosure."
        >
          <FeeEditor
            category="UPFRONT"
            terms={terms}
            setFee={setFee}
            change={change}
            disabled={!canEdit || busy}
          />
        </Block>
        <Block
          section={3}
          activeSection={activeSection}
          title="4. Recurring fees & revenue"
          hint="V1 supports percentage of actual receipts only. Projection does not charge a fee."
        >
          <FeeEditor
            category="RECURRING"
            terms={terms}
            setFee={setFee}
            change={change}
            disabled={!canEdit || busy}
          />
        </Block>
        <Block
          section={4}
          activeSection={activeSection}
          title="5. Economic ownership & sweat equity"
          hint="Sweat equity units have no cash value raised. Member units must equal the member-funded units above."
        >
          <div className="grid gap-3">
            {terms.holders.map((holder, index) => (
              <div
                key={index}
                className="grid gap-2 rounded-lg border p-3 sm:grid-cols-[1fr_1fr_100px_auto]"
              >
                <label className="grid gap-1 text-xs">
                  <FieldTitle
                    label="Holder name"
                    help="Name of the party receiving an economic share."
                    required
                  />
                  <input
                    required
                    className={inputClass}
                    value={holder.name}
                    disabled={!canEdit || busy}
                    onChange={(event) =>
                      change(
                        'holders',
                        terms.holders.map((item, i) =>
                          i === index ? { ...item, name: event.target.value } : item,
                        ),
                      )
                    }
                  />
                </label>
                <label className="grid gap-1 text-xs">
                  <FieldTitle
                    label="Holder type"
                    help="Member, Playtives cash or sweat equity, partner, or other economic holder."
                    required
                  />
                  <select
                    required
                    className={inputClass}
                    value={holder.kind}
                    disabled={!canEdit || busy}
                    onChange={(event) =>
                      change(
                        'holders',
                        terms.holders.map((item, i) =>
                          i === index
                            ? { ...item, kind: event.target.value as typeof item.kind }
                            : item,
                        ),
                      )
                    }
                  >
                    {(
                      ['MEMBER', 'PLAYTIVES_SWEAT', 'PLAYTIVES_CASH', 'PARTNER', 'OTHER'] as const
                    ).map((kind) => (
                      <option key={kind}>{kind}</option>
                    ))}
                  </select>
                </label>
                <label className="grid gap-1 text-xs">
                  <FieldTitle
                    label="Economic units"
                    help="Units that determine this holder’s share of distributable income."
                    required
                  />
                  <input
                    required
                    className={inputClass}
                    type="number"
                    min="1"
                    step="1"
                    value={holder.units}
                    disabled={!canEdit || busy}
                    onChange={(event) =>
                      change(
                        'holders',
                        terms.holders.map((item, i) =>
                          i === index ? { ...item, units: Number(event.target.value) } : item,
                        ),
                      )
                    }
                  />
                </label>
                <button
                  type="button"
                  className={buttonClass}
                  disabled={!canEdit || busy || terms.holders.length === 1}
                  onClick={() =>
                    change(
                      'holders',
                      terms.holders.filter((_, i) => i !== index),
                    )
                  }
                >
                  Remove
                </button>
              </div>
            ))}
            <button
              type="button"
              className={buttonClass}
              disabled={!canEdit || busy}
              onClick={() =>
                change('holders', [...terms.holders, { name: '', kind: 'PARTNER', units: 1 }])
              }
            >
              Add holder
            </button>
          </div>
        </Block>
        <Block
          section={5}
          activeSection={activeSection}
          title="6. Expenses, reserves & exit"
          hint="Restricted reserves and approved costs are not company revenue."
        >
          <div className="grid gap-3 sm:grid-cols-2">
            {numeric('Projected periodic expenses (₦)', 'projectedExpensesNaira')}
            {numeric('Projected periodic reserve (₦)', 'projectedPeriodicReserveNaira')}
            {select('Principal repayment', 'principalPolicy', [
              ['AT_MATURITY', 'At maturity'],
              ['PERIODIC', 'Periodic'],
              ['ON_EXIT', 'On exit'],
            ])}
            {select('Rollover', 'rolloverPolicy', [
              ['NONE', 'None'],
              ['MEMBER_ELECTION', 'Member election'],
              ['COMPOUND', 'Compound'],
            ])}
          </div>
        </Block>
        <Block
          section={6}
          activeSection={activeSection}
          title="7. Financial summary & profitability"
          hint="Server-calculated values. Company income is gross; direct costs and overhead are not fully modelled here."
        >
          {preview ? (
            <div className="grid gap-2 sm:grid-cols-2">
              <Fact label="Capital target" value={ngn(preview.capitalTargetNaira)} />
              <Fact label="Funding need" value={ngn(preview.fundingNeedNaira)} />
              <Fact label="Funding shortfall" value={ngn(preview.shortfallNaira)} />
              <Fact label="Member payable per unit" value={ngn(preview.payablePerUnitNaira)} />
              <Fact label="Economic units" value={String(preview.totalEconomicUnits)} />
              <Fact label="Company ownership" value={pct(preview.companyOwnershipPercent)} />
              <Fact
                label="Projected distributable"
                value={ngn(preview.projectedDistributableNaira)}
              />
              <Fact
                label="Projected member income"
                value={ngn(preview.projectedMemberIncomeNaira)}
              />
              <Fact
                label="Projected company recurring fees"
                value={ngn(preview.projectedCompanyRecurringIncomeNaira)}
              />
              <Fact
                label="Projected company equity income"
                value={ngn(preview.projectedCompanyEquityIncomeNaira)}
              />
              <Fact
                label="Projected company spread"
                value={ngn(preview.projectedCompanySpreadNaira)}
              />
              <Fact
                label="Projected return on total paid"
                value={pct(preview.projectedReturnOnTotalPaidPercent)}
              />
              <Fact
                label="Simple annual illustration"
                value={pct(preview.simpleAnnualReturnOnTotalPaidPercent)}
              />
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              Preview to see server-calculated figures and validation.
            </p>
          )}
        </Block>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          className={buttonClass}
          disabled={busy}
          onClick={() =>
            void run(async () => {
              setPreview(await opportunityService.pricingPreview(terms));
              setActiveSection(6);
            })
          }
        >
          Preview calculations
        </button>
        <button
          type="button"
          className={`${buttonClass} bg-brand text-brand-foreground`}
          disabled={busy || !canEdit}
          onClick={saveDraft}
        >
          {opportunityId ? 'Save pricing draft' : 'Attach pricing on draft save'}
        </button>
        {draft && (
          <button type="button" className={buttonClass} disabled={busy || dirty} onClick={submit}>
            Submit for review
          </button>
        )}
        {latest?.status === 'REVIEW' && isSuperAdmin && (
          <>
            <button type="button" className={buttonClass} disabled={busy} onClick={returnToDraft}>
              Return to draft
            </button>
            <button type="button" className={buttonClass} disabled={busy} onClick={approve}>
              Approve version
            </button>
          </>
        )}
      </div>
      <p className="mt-3 text-xs text-muted-foreground">
        Fields marked * are required. Approval does not publish pricing. Batch B checkout and Batch
        C settlement must be implemented and verified before it can become active.
      </p>
    </section>
  );
}

function Block({
  section,
  activeSection,
  title,
  hint,
  children,
}: {
  section: number;
  activeSection: number;
  title: string;
  hint: string;
  children: React.ReactNode;
}) {
  return (
    <section
      className={`rounded-xl border p-4 sm:p-5 ${section === activeSection ? '' : 'hidden'}`}
      aria-hidden={section !== activeSection}
    >
      <h3 className="text-sm font-semibold sm:text-base">{title}</h3>
      <p className="mb-4 mt-1 text-xs text-muted-foreground">{hint}</p>
      {children}
    </section>
  );
}
function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-muted/40 p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="font-semibold">{value}</p>
    </div>
  );
}
function FeeEditor({
  category,
  terms,
  setFee,
  change,
  disabled,
}: {
  category: 'UPFRONT' | 'RECURRING';
  terms: PfreTerms;
  setFee: (index: number, fee: PfreFee) => void;
  change: <K extends keyof PfreTerms>(key: K, value: PfreTerms[K]) => void;
  disabled: boolean;
}) {
  return (
    <div className="grid gap-3">
      {terms.fees.map(
        (fee, index) =>
          fee.category === category && (
            <div key={index} className="grid gap-3 rounded-lg border p-3 sm:grid-cols-2">
              <label className="grid gap-1 text-xs">
                <FieldTitle
                  label="Fee code"
                  help="Unique uppercase identifier for this fee rule, such as SERVICE_FEE."
                  required
                />
                <input
                  required
                  className={inputClass}
                  value={fee.code}
                  disabled={disabled}
                  onChange={(e) => setFee(index, { ...fee, code: e.target.value.toUpperCase() })}
                />
              </label>
              <label className="grid gap-1 text-xs">
                <FieldTitle
                  label="Calculation"
                  help="Fixed naira per unit, a percentage of capital, or a percentage of actual receipts."
                  required
                />
                <select
                  required
                  className={inputClass}
                  value={fee.calculation}
                  disabled={disabled}
                  onChange={(e) =>
                    setFee(index, {
                      ...fee,
                      calculation: e.target.value as PfreFee['calculation'],
                      value: 0,
                    })
                  }
                >
                  {(category === 'UPFRONT'
                    ? ['FIXED_PER_UNIT', 'PERCENT_OF_CAPITAL']
                    : ['PERCENT_OF_RECEIPT']
                  ).map((value) => (
                    <option key={value}>{value}</option>
                  ))}
                </select>
              </label>
              <label className="grid gap-1 text-xs">
                <FieldTitle
                  label={
                    fee.calculation === 'FIXED_PER_UNIT' ? 'Amount per unit (₦)' : 'Percentage (%)'
                  }
                  help={
                    fee.calculation === 'FIXED_PER_UNIT'
                      ? 'Fee charged in naira for each unit. Enter the fee as a naira amount.'
                      : 'Enter a percentage, for example 5 for 5%. The calculation uses the percentage you enter.'
                  }
                  required
                />
                <input
                  required
                  className={inputClass}
                  type="number"
                  min="0"
                  max={fee.calculation === 'FIXED_PER_UNIT' ? undefined : 100}
                  step="0.01"
                  value={fee.value}
                  disabled={disabled}
                  onChange={(e) => setFee(index, { ...fee, value: Number(e.target.value) })}
                />
              </label>
              <label className="grid gap-1 text-xs">
                <FieldTitle label="Payer" help="Party responsible for paying this fee." required />
                <select
                  required
                  className={inputClass}
                  value={fee.payer}
                  disabled={disabled}
                  onChange={(e) =>
                    setFee(index, { ...fee, payer: e.target.value as PfreFee['payer'] })
                  }
                >
                  <option>MEMBER</option>
                  <option>PARTNER</option>
                </select>
              </label>
              <label className="grid gap-1 text-xs">
                <FieldTitle
                  label="Beneficiary"
                  help="Party entitled to receive this fee."
                  required
                />
                <select
                  required
                  className={inputClass}
                  value={fee.beneficiary}
                  disabled={disabled}
                  onChange={(e) =>
                    setFee(index, { ...fee, beneficiary: e.target.value as PfreFee['beneficiary'] })
                  }
                >
                  <option>PLAYTIVES</option>
                  <option>PARTNER</option>
                  <option>THIRD_PARTY</option>
                </select>
              </label>
              <label className="grid gap-1 text-xs">
                <FieldTitle
                  label="Collection"
                  help="Whether an upfront fee is added, included, separately invoiced, or deducted from an actual receipt."
                  required
                />
                <select
                  required
                  className={inputClass}
                  value={fee.collection}
                  disabled={disabled}
                  onChange={(e) =>
                    setFee(index, { ...fee, collection: e.target.value as PfreFee['collection'] })
                  }
                >
                  {(category === 'UPFRONT'
                    ? ['ADDED', 'INCLUDED', 'SEPARATE_INVOICE']
                    : ['DEDUCTED']
                  ).map((value) => (
                    <option key={value}>{value}</option>
                  ))}
                </select>
              </label>
              <label className="grid gap-1 text-xs">
                <FieldTitle
                  label="Priority"
                  help="Order in which this fee is applied among fee rules."
                  required
                />
                <input
                  required
                  className={inputClass}
                  type="number"
                  min="0"
                  step="1"
                  value={fee.priority}
                  disabled={disabled}
                  onChange={(e) => setFee(index, { ...fee, priority: Number(e.target.value) })}
                />
              </label>
              <div className="grid gap-2">
                <label className="flex items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    checked={fee.refundable}
                    disabled={disabled}
                    onChange={(e) => setFee(index, { ...fee, refundable: e.target.checked })}
                  />
                  <FieldTitle
                    label="Refundable"
                    help="Whether this fee may be returned under the agreement."
                  />
                </label>
                <label className="flex items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    checked={fee.enabled}
                    disabled={disabled}
                    onChange={(e) => setFee(index, { ...fee, enabled: e.target.checked })}
                  />
                  <FieldTitle
                    label="Enabled"
                    help="Disabled fee rules are retained in the draft but excluded from calculations."
                  />
                </label>
              </div>
              <label className="grid gap-1 text-xs sm:col-span-2">
                <FieldTitle
                  label="Member disclosure"
                  help="Plain language description shown to members for an enabled member-paid fee."
                  required={fee.enabled && fee.payer === 'MEMBER'}
                />
                <input
                  required={fee.enabled && fee.payer === 'MEMBER'}
                  className={inputClass}
                  value={fee.disclosure}
                  disabled={disabled}
                  onChange={(e) => setFee(index, { ...fee, disclosure: e.target.value })}
                />
              </label>
              <button
                type="button"
                className={buttonClass}
                disabled={disabled}
                onClick={() =>
                  change(
                    'fees',
                    terms.fees.filter((_, i) => i !== index),
                  )
                }
              >
                Remove fee
              </button>
            </div>
          ),
      )}
      <button
        type="button"
        className={buttonClass}
        disabled={disabled}
        onClick={() =>
          change('fees', [
            ...terms.fees,
            {
              code: '',
              category,
              calculation: category === 'UPFRONT' ? 'PERCENT_OF_CAPITAL' : 'PERCENT_OF_RECEIPT',
              value: 0,
              payer: 'MEMBER',
              beneficiary: 'PLAYTIVES',
              collection: category === 'UPFRONT' ? 'ADDED' : 'DEDUCTED',
              priority: terms.fees.length + 1,
              refundable: false,
              enabled: false,
              disclosure: '',
            },
          ])
        }
      >
        Add {category === 'UPFRONT' ? 'upfront' : 'recurring'} fee
      </button>
    </div>
  );
}

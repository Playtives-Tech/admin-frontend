import assert from 'node:assert/strict';
import test from 'node:test';
import { getClosingSoonDetails } from '../src/lib/opportunity-closing-soon.ts';

const fixedTerm = {
  assetLifecycleEnabled: false,
  commencementDate: '2026-11-07T00:00:00.000Z',
  distributionStartAt: null,
  durationMonths: 3,
  durationUnit: 'MONTHS',
  durationValue: 3,
  isConcluded: false,
  status: 'ACTIVE',
  termType: 'FIXED_TERM',
};

test('enters the final calendar month in Lagos and leaves at maturity', () => {
  assert.equal(getClosingSoonDetails(fixedTerm, new Date('2027-01-06T22:59:00Z')), null);
  assert.equal(
    getClosingSoonDetails(fixedTerm, new Date('2027-01-06T23:00:00Z'))?.endsAt.toISOString(),
    '2027-02-07T13:25:00.000Z',
  );
  assert.ok(getClosingSoonDetails(fixedTerm, new Date('2027-02-07T13:24:00Z')));
  assert.equal(getClosingSoonDetails(fixedTerm, new Date('2027-02-07T13:25:00Z')), null);
});

test('ignores concluded and open-ended deals', () => {
  const now = new Date('2027-01-20T12:00:00Z');
  assert.equal(getClosingSoonDetails({ ...fixedTerm, isConcluded: true }, now), null);
  assert.equal(getClosingSoonDetails({ ...fixedTerm, status: 'COMPLETED' }, now), null);
  assert.equal(getClosingSoonDetails({ ...fixedTerm, status: 'DRAFT' }, now), null);
  assert.equal(getClosingSoonDetails({ ...fixedTerm, termType: 'LIFE_OF_ASSET' }, now), null);
});

test('uses distribution start for asset lifecycle deals', () => {
  const now = new Date('2027-01-20T12:00:00Z');
  assert.equal(getClosingSoonDetails({ ...fixedTerm, assetLifecycleEnabled: true }, now), null);
  assert.ok(
    getClosingSoonDetails(
      {
        ...fixedTerm,
        assetLifecycleEnabled: true,
        commencementDate: '2026-09-01T00:00:00Z',
        distributionStartAt: fixedTerm.commencementDate,
      },
      now,
    ),
  );
});

test('clamps month-end maturity without showing a deal before it starts', () => {
  const deal = {
    ...fixedTerm,
    commencementDate: '2027-01-31T00:00:00Z',
    durationMonths: 1,
    durationValue: 1,
  };
  assert.equal(getClosingSoonDetails(deal, new Date('2027-01-30T12:00:00Z')), null);
  assert.equal(
    getClosingSoonDetails(deal, new Date('2027-01-31T12:00:00Z'))?.endsAt.toISOString(),
    '2027-02-28T13:25:00.000Z',
  );
});

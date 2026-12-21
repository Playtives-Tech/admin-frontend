'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { MdClose, MdDownload } from 'react-icons/md';
import { notify } from '@/lib/notify';
import { getGroupPayoutCard, type GroupPayoutCard } from '@/lib/services/payout-share-card-service';

export function GroupPayoutCard({
  batchId,
  onClose,
}: {
  batchId: string;
  onClose: () => void;
}): React.JSX.Element {
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [png, setPng] = useState<Blob | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    void getGroupPayoutCard(batchId)
      .then(async (card) => {
        const logo = await fetchDataUrl('/playtives-logo-mark.png').catch(() => null);
        const font = await fetchDataUrl('/Geist-latin.woff2').catch(() => null);
        const svg = groupSvg(card, logo, font);
        const blob = await toPng(svg);
        if (!active) return;
        setPng(blob);
        setImageUrl(URL.createObjectURL(blob));
      })
      .catch((cause) => {
        if (active)
          setError(cause instanceof Error ? cause.message : 'Could not create group card');
      });
    return () => {
      active = false;
    };
  }, [batchId]);
  useEffect(
    () => () => {
      if (imageUrl) URL.revokeObjectURL(imageUrl);
    },
    [imageUrl],
  );
  const download = () => {
    if (!png) return;
    const url = URL.createObjectURL(png);
    const link = document.createElement('a');
    link.href = url;
    link.download = `playtives-group-payout-${batchId}.png`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    notify.success('Group payout card downloaded');
  };
  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 p-3"
      role="dialog"
      aria-modal="true"
      aria-label="Group payout card"
    >
      <div className="flex max-h-[95vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl bg-background shadow-2xl">
        <header className="flex items-center justify-between border-b p-4">
          <h2 className="font-semibold">Shareable group payout</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg border p-2"
          >
            <MdClose />
          </button>
        </header>
        <div className="min-h-0 overflow-auto bg-white p-3">
          {error ? (
            <p role="alert" className="p-4 text-sm text-red-600">
              {error}
            </p>
          ) : imageUrl ? (
            <Image
              src={imageUrl}
              alt="Verified group payout card"
              width={1080}
              height={1350}
              unoptimized
              className="h-auto w-full"
            />
          ) : (
            <p className="p-10 text-center text-sm text-muted-foreground">Preparing card…</p>
          )}
        </div>
        <footer className="border-t p-4">
          <button
            type="button"
            disabled={!png}
            onClick={download}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-brand-foreground disabled:opacity-50"
          >
            <MdDownload className="size-5" />
            Download PNG
          </button>
        </footer>
      </div>
    </div>
  );
}

function groupSvg(card: GroupPayoutCard, logo: string | null, font: string | null): string {
  const dark = '#193b2c';
  const gold = '#c69b17';
  const capitalPaid = card.capitalReturnedMinorUnits > 0;
  const heroAmount = capitalPaid ? card.totalPaidMinorUnits : card.profitPaidMinorUnits;
  const heroLabel = capitalPaid ? 'Together, we co-funded' : 'Together, we earned';
  const range =
    card.minimumRatePercent == null
      ? '—'
      : card.minimumRatePercent === card.maximumRatePercent
        ? `${card.minimumRatePercent}%`
        : `${card.minimumRatePercent}–${card.maximumRatePercent}%`;
  const details = capitalPaid
    ? [
        [range, 'profit share this cycle'],
        [money(card.profitPaidMinorUnits), 'profit distributed'],
        [money(card.totalPaidMinorUnits), 'paid to member wallets'],
      ]
    : [
        [range, 'profit share this cycle'],
        [money(card.capitalWorkingMinorUnits), 'capital still working'],
        [date(card.cycleEndedAt), 'profit cycle ended'],
      ];
  const title = wrap(card.opportunityTitle, 43, 2)
    .map(
      (line, index) =>
        `<text x="540" y="${496 + index * 33}" text-anchor="middle" font-size="28" font-weight="700" fill="#ffffff">${escape(line)}</text>`,
    )
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350"><style>${font ? `@font-face{font-family:Geist;src:url('${font}') format('woff2')}` : ''}text{font-family:Geist,Arial,sans-serif}</style><rect width="1080" height="1350" fill="#ffffff"/>
  ${Array.from({ length: 19 }, (_, row) => Array.from({ length: 45 }, (_, column) => `<circle cx="${100 + column * 20}" cy="${20 + row * 18}" r="${row < 3 ? 1.2 : 2.4}" fill="#cce6d5"/>`).join('')).join('')}
  <g transform="rotate(-7 540 176)"><rect x="424" y="123" width="232" height="104" rx="10" fill="#ffffff" stroke="${gold}" stroke-width="5"/><text x="540" y="176" text-anchor="middle" font-size="43" font-weight="850" letter-spacing="3" fill="${gold}">${capitalPaid ? 'PAID' : 'PROFIT PAID'}</text><text x="540" y="207" text-anchor="middle" font-size="18" font-weight="750" letter-spacing="3" fill="${gold}">${escape(date(card.paidAt).toUpperCase())}</text></g>
  <text x="540" y="385" text-anchor="middle" font-size="22" letter-spacing="6" font-weight="750" fill="#6a7d70">OPPORTUNITY PAYOUT · ${capitalPaid ? 'CO-FUNDING' : 'PROFIT SHARE'}</text>
  <text x="540" y="465" text-anchor="middle" font-size="62" font-weight="850" fill="${dark}">We did it together.</text>
  <rect x="130" y="476" width="820" height="${title.includes('y="529"') ? 75 : 52}" rx="5" fill="${dark}"/>${title}
  <text x="540" y="630" text-anchor="middle" font-size="31" fill="#367054">${heroLabel}</text>
  <text x="540" y="780" text-anchor="middle" font-size="${money(heroAmount).length > 11 ? 116 : 144}" font-weight="850" letter-spacing="-5" fill="${dark}">${escape(money(heroAmount))}</text>
  <text x="540" y="835" text-anchor="middle" font-size="22" letter-spacing="5" fill="#84958a">${card.units} UNITS · ${card.memberCount} CO-FUNDERS · PAID TO WALLETS</text>
  <text x="540" y="910" text-anchor="middle" font-size="27" fill="#28674c">One co-funding and co-ownership at a time,</text><text x="540" y="947" text-anchor="middle" font-size="27" font-weight="750" fill="#28674c">we build wealth together.</text>
  ${details.map(([value, label], index) => `<text x="${202 + index * 338}" y="1024" text-anchor="middle" font-size="32" font-weight="800" fill="${dark}">${escape(value)}</text><text x="${202 + index * 338}" y="1055" text-anchor="middle" font-size="17" fill="#6a7d70">${escape(label)}</text>`).join('')}
  <text x="540" y="1146" text-anchor="middle" font-size="19" letter-spacing="4" fill="#6a7d70">${escape(date(card.cycleStartedAt).toUpperCase())} → ${escape(date(card.cycleEndedAt).toUpperCase())} · PROFIT CYCLE</text>
  ${logo ? `<image href="${logo}" x="423" y="1182" width="46" height="55"/>` : ''}<text x="478" y="1227" font-size="38" font-weight="700" fill="${dark}">Playtives</text><text x="540" y="1272" text-anchor="middle" font-size="19" fill="#6a7d70">playtives.com</text>
  <text x="540" y="1320" text-anchor="middle" font-size="15" fill="#86958b">Figures include verified wallet credits for this opportunity cycle only.</text></svg>`;
}

function money(minor: number): string {
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    maximumFractionDigits: 0,
  }).format(minor / 100);
}
function date(value: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Africa/Lagos',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(value));
}
function escape(value: string): string {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}
function wrap(value: string, max: number, limit: number): string[] {
  const lines: string[] = [];
  for (const word of value.split(/\s+/)) {
    const last = lines.at(-1);
    if (!last || last.length + word.length + 1 > max) lines.push(word);
    else lines[lines.length - 1] = `${last} ${word}`;
  }
  return lines.slice(0, limit);
}
async function fetchDataUrl(path: string): Promise<string> {
  const response = await fetch(path);
  if (!response.ok) throw new Error('Could not load card branding');
  const blob = await response.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not read card branding'));
    reader.readAsDataURL(blob);
  });
}
async function toPng(svg: string): Promise<Blob> {
  const image = new window.Image();
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }));
  try {
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error('Could not render group card'));
      image.src = url;
    });
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1350;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Could not prepare group card');
    context.drawImage(image, 0, 0);
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error('Could not create PNG'))),
        'image/png',
      ),
    );
  } finally {
    URL.revokeObjectURL(url);
  }
}

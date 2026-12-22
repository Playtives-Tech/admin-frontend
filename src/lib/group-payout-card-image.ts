import type { GroupPayoutCard } from './services/payout-share-card-service';

const dark = '#193b2c';
const gold = '#c69b17';
const muted = '#6a7d70';

export async function createGroupPayoutImage(card: GroupPayoutCard): Promise<Blob> {
  const [logo, font] = await Promise.all([
    fetchDataUrl('/playtives-logo-dark.png').catch(() => null),
    fetchDataUrl('/Geist-latin.woff2').catch(() => null),
  ]);
  const svg = groupPayoutSvg(card, logo, font);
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

export function groupPayoutSvg(
  card: GroupPayoutCard,
  logo: string | null,
  font: string | null,
): string {
  const capitalPaid = card.capitalReturnedMinorUnits > 0;
  const heroAmount = money(capitalPaid ? card.totalPaidMinorUnits : card.profitPaidMinorUnits);
  const titleLines = wrap(card.opportunityTitle, 42, 2);
  const bandHeight = titleLines.length > 1 ? 86 : 58;
  const bandBottom = 420 + bandHeight;
  const heroLabelY = bandBottom + 67;
  const heroY = heroLabelY + 134;
  const heroFont =
    heroAmount.length > 17 ? 79 : heroAmount.length > 13 ? 96 : heroAmount.length > 10 ? 115 : 139;
  const rate =
    card.minimumRatePercent == null
      ? '—'
      : card.minimumRatePercent === card.maximumRatePercent
        ? `${card.minimumRatePercent}%`
        : `${card.minimumRatePercent}–${card.maximumRatePercent}%`;
  const details = capitalPaid
    ? [
        [rate, 'Profit share this cycle'],
        [money(card.profitPaidMinorUnits), 'Profit distributed'],
        [money(card.totalPaidMinorUnits), 'Paid to wallets'],
      ]
    : [
        [rate, 'Profit share this cycle'],
        [money(card.capitalWorkingMinorUnits), 'Capital still working'],
        [date(card.cycleEndedAt), 'Profit cycle ended'],
      ];
  const title = titleLines
    .map(
      (line, index) =>
        `<text x="540" y="${titleLines.length > 1 ? 456 + index * 34 : 458}" text-anchor="middle" font-size="27" font-weight="700" fill="#fff"${line.length > 37 ? ' textLength="760" lengthAdjust="spacingAndGlyphs"' : ''}>${escape(line)}</text>`,
    )
    .join('');
  const dots = Array.from({ length: 17 }, (_, row) =>
    Array.from({ length: 43 }, (_, column) => {
      const x = 120 + column * 20;
      const y = 18 + row * 19;
      const distance = Math.hypot((x - 540) / 460, (y - 160) / 220);
      const opacity = Math.max(0.13, 0.68 - distance * 0.35);
      return `<circle cx="${x}" cy="${y}" r="${row < 3 ? 1.2 : 2.2}" fill="#b9ddc8" opacity="${opacity.toFixed(2)}"/>`;
    }).join(''),
  ).join('');
  const confetti = [
    [175, 112, 28, '#82ad94'],
    [195, 270, -18, gold],
    [235, 175, -24, dark],
    [290, 205, 18, gold],
    [305, 95, 35, dark],
    [335, 145, -12, '#82ad94'],
    [380, 260, 35, gold],
    [390, 105, 17, '#82ad94'],
    [435, 92, -20, dark],
    [465, 260, -28, '#82ad94'],
    [505, 95, 30, gold],
    [590, 275, 16, dark],
    [650, 100, 27, gold],
    [670, 285, -17, gold],
    [710, 250, -30, '#82ad94'],
    [750, 155, 21, dark],
    [775, 85, -24, '#82ad94'],
    [820, 205, -17, gold],
    [865, 125, 35, '#82ad94'],
    [895, 275, 25, dark],
  ]
    .map(
      ([x, y, rotate, color]) =>
        `<rect x="${x}" y="${y}" width="9" height="23" rx="1" fill="${color}" transform="rotate(${rotate} ${x} ${y})"/>`,
    )
    .join('');
  const metrics = details
    .map(([value, label], index) => {
      const x = 205 + index * 335;
      const size = value.length > 16 ? 29 : value.length > 12 ? 33 : 38;
      return `<text x="${x}" y="1026" text-anchor="middle" font-size="${size}" font-weight="740" fill="${dark}"${value.length > 12 ? ' textLength="292" lengthAdjust="spacingAndGlyphs"' : ''}>${escape(value)}</text><text x="${x}" y="1061" text-anchor="middle" font-size="19" fill="${muted}">${escape(label)}</text>`;
    })
    .join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
    <style>${font ? `@font-face{font-family:Geist;src:url('${font}') format('woff2')}` : ''}text{font-family:Geist,Arial,sans-serif;font-variant-numeric:tabular-nums}</style>
    <rect width="1080" height="1350" fill="#fff"/>
    ${dots}${confetti}
    <g transform="rotate(-7 540 174)"><rect x="425" y="126" width="230" height="100" rx="9" fill="#fff" stroke="${gold}" stroke-width="4"/><text x="540" y="174" text-anchor="middle" font-size="${capitalPaid ? 43 : 30}" font-weight="820" letter-spacing="${capitalPaid ? 2 : 1}" fill="${gold}"${capitalPaid ? '' : ' textLength="198" lengthAdjust="spacingAndGlyphs"'}>${capitalPaid ? 'PAID' : 'PROFIT PAID'}</text><text x="540" y="205" text-anchor="middle" font-size="17" font-weight="720" letter-spacing="2" fill="${gold}">${escape(date(card.paidAt).toUpperCase())}</text></g>
    <text x="540" y="380" text-anchor="middle" font-size="18" letter-spacing="4" font-weight="700" fill="${muted}">OPPORTUNITY PAYOUT · ${capitalPaid ? 'CO-FUNDING' : 'PROFIT SHARE'}</text>
    <rect x="130" y="420" width="820" height="${bandHeight}" rx="5" fill="${dark}"/>${title}
    <text x="540" y="${heroLabelY}" text-anchor="middle" font-size="29" fill="#367054">${capitalPaid ? 'Together, we co-funded' : 'Together, we earned'}</text>
    <text x="540" y="${heroY}" text-anchor="middle" font-size="${heroFont}" font-weight="820" letter-spacing="-4" fill="${dark}"${heroAmount.length > 11 ? ' textLength="850" lengthAdjust="spacingAndGlyphs"' : ''}>${escape(heroAmount)}</text>
    <text x="540" y="${heroY + 44}" text-anchor="middle" font-size="19" letter-spacing="3" fill="#829489">${card.units} UNITS · ${card.memberCount} CO-FUNDERS · PAID TO WALLETS</text>
    <text x="540" y="840" text-anchor="middle" font-size="25" fill="#28674c">One co-funding and co-ownership at a time,</text><text x="540" y="874" text-anchor="middle" font-size="25" font-weight="700" fill="#28674c">we build wealth together.</text>
    ${metrics}
    <text x="540" y="1144" text-anchor="middle" font-size="17" letter-spacing="3" fill="${muted}">${escape(date(card.cycleStartedAt).toUpperCase())} → ${escape(date(card.cycleEndedAt).toUpperCase())} · PROFIT CYCLE</text>
    ${logo ? `<image href="${logo}" x="425" y="1181" width="230" height="55"/>` : `<text x="540" y="1223" text-anchor="middle" font-size="36" font-weight="700" fill="${dark}">Playtives</text>`}<text x="540" y="1270" text-anchor="middle" font-size="18" fill="${muted}">playtives.com</text>
  </svg>`;
}

function money(minor: number): string {
  const hasKobo = minor % 100 !== 0;
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    minimumFractionDigits: hasKobo ? 2 : 0,
    maximumFractionDigits: hasKobo ? 2 : 0,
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
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}
function wrap(value: string, max: number, limit: number): string[] {
  const lines: string[] = [];
  for (const word of value.split(/\s+/)) {
    const last = lines.at(-1);
    if (!last || last.length + word.length + 1 > max) lines.push(word);
    else lines[lines.length - 1] = `${last} ${word}`;
  }
  if (lines.length > limit) lines[limit - 1] = `${lines[limit - 1].replace(/\s+$/, '')}…`;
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

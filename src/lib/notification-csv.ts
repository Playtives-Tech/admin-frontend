export type ParsedEmailCsv = Readonly<{
  emails: string[];
  invalid: string[];
  duplicates: number;
}>;

export function parseEmailCsv(source: string): ParsedEmailCsv {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  const text = source.replace(/^\uFEFF/, '');
  for (let index = 0; index < text.length; index++) {
    const char = text[index];
    if (char === '"') {
      if (quoted && text[index + 1] === '"') { cell += '"'; index++; }
      else quoted = !quoted;
    } else if (char === ',' && !quoted) {
      row.push(cell.trim()); cell = '';
    } else if ((char === '\n' || char === '\r') && !quoted) {
      if (char === '\r' && text[index + 1] === '\n') index++;
      row.push(cell.trim());
      if (row.some(Boolean)) rows.push(row);
      row = []; cell = '';
    } else cell += char;
  }
  if (quoted) throw new Error('The CSV has an unclosed quoted field.');
  row.push(cell.trim());
  if (row.some(Boolean)) rows.push(row);
  if (!rows.length) throw new Error('The CSV is empty.');

  const first = rows[0].map((value) => value.toLowerCase().replace(/[\s_-]/g, ''));
  const emailIndex = first.findIndex((value) => ['email', 'emailaddress', 'emailid'].includes(value));
  if (emailIndex < 0 && rows[0].length > 1) throw new Error('Add an Email column to the CSV.');
  const column = Math.max(emailIndex, 0);
  const data = emailIndex >= 0 ? rows.slice(1) : rows;
  const seen = new Set<string>();
  const emails: string[] = [];
  const invalid: string[] = [];
  let duplicates = 0;
  for (const [index, fields] of data.entries()) {
    const email = (fields[column] ?? '').trim().toLowerCase();
    if (!/^[^\s@,]+@[^\s@,]+\.[^\s@,]+$/.test(email)) {
      invalid.push(`Row ${index + (emailIndex >= 0 ? 2 : 1)}: ${email || 'missing email'}`);
    } else if (seen.has(email)) duplicates++;
    else { seen.add(email); emails.push(email); }
  }
  return { emails, invalid, duplicates };
}

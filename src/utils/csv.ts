export interface ParsedCsv {
  headers: string[];
  rows: string[][];
}

export function parseCsv(text: string): ParsedCsv {
  const clean = text.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = '';
  let inQuotes = false;

  for (let i = 0; i < clean.length; i++) {
    const char = clean[i];
    const next = clean[i + 1];

    if (inQuotes) {
      if (char === '"' && next === '"') {
        currentField += '"';
        i++;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        currentField += char;
      }
    } else if (char === '"') {
      inQuotes = true;
    } else if (char === ',') {
      currentRow.push(currentField.trim());
      currentField = '';
    } else if (char === '\r' && next === '\n') {
      currentRow.push(currentField.trim());
      if (currentRow.some((cell) => cell !== '')) {
        rows.push(currentRow);
      }
      currentRow = [];
      currentField = '';
      i++;
    } else if (char === '\n' || char === '\r') {
      currentRow.push(currentField.trim());
      if (currentRow.some((cell) => cell !== '')) {
        rows.push(currentRow);
      }
      currentRow = [];
      currentField = '';
    } else {
      currentField += char;
    }
  }

  if (currentField !== '' || currentRow.length > 0) {
    currentRow.push(currentField.trim());
    if (currentRow.some((cell) => cell !== '')) {
      rows.push(currentRow);
    }
  }

  if (rows.length === 0) {
    return { headers: [], rows: [] };
  }

  return {
    headers: rows[0],
    rows: rows.slice(1),
  };
}

export function detectNameAndEmailColumns(
  headers: string[],
  rows: string[][] = []
): {
  nameIndex: number;
  emailIndex: number;
} {
  // Column 0 is treated as Form Timestamp; default Name to column 1 (2nd column)
  const nameIndex = headers.length > 1 ? 1 : 0;

  // Scan remaining columns (excluding timestamp col 0 and nameIndex) for '@' email values
  let emailIndex = -1;
  const sampleRows = rows.slice(0, 25);

  for (let col = 1; col < headers.length; col++) {
    if (col === nameIndex) continue;
    const hasAtSign = sampleRows.some((row) => (row[col] ?? '').includes('@'));
    if (hasAtSign) {
      emailIndex = col;
      break;
    }
  }

  // Fallback to column 2 (3rd column) if present, else column 1
  if (emailIndex === -1) {
    if (headers.length > 2) {
      emailIndex = 2;
    } else {
      emailIndex = headers.length > 1 ? 1 : 0;
    }
  }

  return { nameIndex, emailIndex };
}

export function maskEmail(email: string): string {
  const parts = email.split('@');
  if (parts.length !== 2) return '***';
  const [local, domain] = parts;
  const visible = local.slice(0, 2);
  return `${visible}${'*'.repeat(Math.max(3, local.length - 2))}@${domain}`;
}

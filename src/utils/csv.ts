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

export function detectNameAndEmailColumns(headers: string[]): {
  nameIndex: number;
  emailIndex: number;
} {
  let nameIndex = -1;
  let emailIndex = -1;

  headers.forEach((header, idx) => {
    const h = header.trim().toLowerCase();
    if (
      emailIndex === -1 &&
      (h === 'email' ||
        h === 'email address' ||
        h === 'e-mail' ||
        h.includes('email') ||
        h.includes('διεύθυνση email'))
    ) {
      emailIndex = idx;
      return;
    }
    if (
      nameIndex === -1 &&
      (h === 'full name' ||
        h === 'name' ||
        h === 'ονοματεπώνυμο' ||
        h === 'όνομα' ||
        h.includes('full name') ||
        h.includes('ονοματεπώνυμο') ||
        h.includes('name'))
    ) {
      nameIndex = idx;
    }
  });

  return {
    nameIndex: nameIndex === -1 ? 0 : nameIndex,
    emailIndex: emailIndex === -1 ? Math.min(1, headers.length - 1) : emailIndex,
  };
}

export function maskEmail(email: string): string {
  const parts = email.split('@');
  if (parts.length !== 2) return '***';
  const [local, domain] = parts;
  const visible = local.slice(0, 2);
  return `${visible}${'*'.repeat(Math.max(3, local.length - 2))}@${domain}`;
}

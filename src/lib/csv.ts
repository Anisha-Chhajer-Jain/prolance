export function escapeCsvCell(value: string | number) {
  const text = String(value).replaceAll('"', '""');
  const safeText = /^[=+\-@]/.test(text) ? `'${text}` : text;
  return `"${safeText}"`;
}

export function buildCsv(rows: (string | number)[][]) {
  return rows.map((row) => row.map(escapeCsvCell).join(",")).join("\r\n");
}

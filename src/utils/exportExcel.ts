import * as XLSX from "xlsx";

/**
 * Export an array of objects to an Excel (.xlsx) file.
 *
 * @param rows     - The data rows to export (all fields will be included).
 * @param fileName - The name of the downloaded file (without extension).
 * @param sheetName - Optional sheet name (defaults to "Sheet1").
 */
export function exportToExcel<T extends Record<string, unknown>>(
  rows: T[],
  fileName: string,
  sheetName = "Sheet1"
): void {
  if (rows.length === 0) return;

  // Flatten nested objects / arrays for readability in Excel
  const flatRows = rows.map((row) => flattenObject(row));

  const worksheet = XLSX.utils.json_to_sheet(flatRows);

  // Auto-size columns based on header + content width
  const headers = Object.keys(flatRows[0] ?? {});
  worksheet["!cols"] = headers.map((header) => {
    const maxLen = Math.max(
      header.length,
      ...flatRows.map((r) => String(r[header] ?? "").length)
    );
    return { wch: Math.min(maxLen + 2, 50) };
  });

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);

  XLSX.writeFile(workbook, `${fileName}.xlsx`);
}

/**
 * Recursively flatten a nested object so that `{ quote: { id: 1 } }` becomes `{ "quote.id": 1 }`.
 * Arrays are JSON-stringified.
 */
function flattenObject(
  obj: Record<string, unknown>,
  prefix = ""
): Record<string, unknown> {
  const result: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(obj)) {
    const newKey = prefix ? `${prefix}.${key}` : key;

    if (value === null || value === undefined) {
      result[newKey] = "";
    } else if (Array.isArray(value)) {
      result[newKey] = JSON.stringify(value);
    } else if (typeof value === "object" && !(value instanceof Date)) {
      Object.assign(result, flattenObject(value as Record<string, unknown>, newKey));
    } else {
      result[newKey] = value;
    }
  }

  return result;
}

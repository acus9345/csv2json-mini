/** Options for {@link csvToJson}. */
export interface CsvOptions {
  /** Field separator. Default `,`. */
  delimiter?: string;
  /** Treat the first row as column names (default `true`). When `false`, rows are returned as arrays. */
  header?: boolean;
  /** Trim spaces around unquoted values (default `false`). */
  trim?: boolean;
}

/** One parsed row: an object keyed by column name, or an array when `header` is `false`. */
export type CsvRow = Record<string, string> | string[];

/** Thrown for CSV that can't be parsed; the message says where and how to fix it. */
export class CsvError extends Error {
  constructor(message: string, readonly line: number) {
    super(`Line ${line}: ${message}`);
    this.name = "CsvError";
  }
}

interface ParsedRow {
  values: string[];
  line: number;
}

function parseRows(text: string, delimiter = ",", trim = false): ParsedRow[] {
  if (typeof text !== "string") throw new TypeError('parseCsv(text): text must be a string, for example parseCsv("a,b\\n1,2").');
  if (typeof delimiter !== "string" || delimiter.length !== 1 || delimiter === '"' || delimiter === "\n" || delimiter === "\r") {
    throw new TypeError(`delimiter must be one character other than a quote or line break, got ${JSON.stringify(delimiter)}.`);
  }
  const rows: ParsedRow[] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  let wasQuoted = false;
  let justClosedQuote = false;
  let line = 1;
  let rowLine = 1;
  let quoteLine = 1;
  const input = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text; // drop a UTF-8 BOM

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (inQuotes) {
      if (ch === '"') {
        if (input[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
          justClosedQuote = true;
        }
      } else {
        if (ch === "\n" || (ch === "\r" && input[i + 1] !== "\n")) line++;
        field += ch;
      }
      continue;
    }
    if (justClosedQuote && ch !== delimiter && ch !== "\n" && ch !== "\r") {
      throw new CsvError("unexpected text after closing quote. Put a delimiter or line break right after the closing quote.", line);
    }
    if (ch === '"') {
      if (field !== "") throw new CsvError(`a quote appears in the middle of an unquoted value. Wrap the whole value in quotes and double the inner quote ("").`, line);
      inQuotes = true;
      wasQuoted = true;
      quoteLine = line;
    } else if (ch === delimiter) {
      row.push(trim && !wasQuoted ? field.trim() : field);
      field = "";
      wasQuoted = false;
      justClosedQuote = false;
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && input[i + 1] === "\n") i++;
      // Ignore completely empty unquoted lines (for example a blank line at the end of the file).
      if (row.length > 0 || field !== "" || wasQuoted) {
        row.push(trim && !wasQuoted ? field.trim() : field);
        rows.push({ values: row, line: rowLine });
      }
      row = [];
      field = "";
      wasQuoted = false;
      justClosedQuote = false;
      line++;
      rowLine = line;
    } else {
      field += ch;
    }
  }
  if (inQuotes) throw new CsvError("a quoted value is never closed. Add the missing closing quote.", quoteLine);
  if (field !== "" || wasQuoted || row.length > 0) {
    row.push(trim && !wasQuoted ? field.trim() : field);
    rows.push({ values: row, line: rowLine });
  }
  return rows;
}

/**
 * Split CSV text into rows of fields (RFC 4180): quoted fields may contain the delimiter,
 * line breaks and doubled quotes (`""`). Handles `\n` and `\r\n` line endings.
 */
export function parseCsv(text: string, delimiter = ","): string[][] {
  return parseRows(text, delimiter).map((r) => r.values);
}

/**
 * Convert CSV text to JSON-ready rows.
 * @example csvToJson("name,age\nAda,36") // [{ name: "Ada", age: "36" }]
 */
export function csvToJson(text: string, options: CsvOptions = {}): CsvRow[] {
  const { delimiter = ",", header = true, trim = false } = options;
  const rows = parseRows(text, delimiter, trim);
  if (!header) return rows.map((r) => r.values);
  const [headerRow, ...data] = rows;
  if (!headerRow) return [];
  const columns = headerRow.values;
  const seen = new Set<string>();
  columns.forEach((name, index) => {
    if (name === "") throw new CsvError(`column ${index + 1} has no name. Give every header column a name, or use header: false.`, headerRow.line);
    if (seen.has(name)) throw new CsvError(`the column name "${name}" appears twice. Column names must be unique, or use header: false.`, headerRow.line);
    seen.add(name);
  });
  return data.map(({ values, line }) => {
    if (values.length !== columns.length) {
      throw new CsvError(`expected ${columns.length} values (one per column) but found ${values.length}. Check for a missing or extra delimiter.`, line);
    }
    return Object.fromEntries(columns.map((name, i) => [name, values[i] ?? ""]));
  });
}

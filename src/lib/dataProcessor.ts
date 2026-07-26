import Papa from 'papaparse';
import * as XLSX from 'xlsx';

// ─── Types ───────────────────────────────────────────────────────────────────

export type ColType = 'numeric' | 'categorical' | 'date' | 'boolean';
export type ParsedRow = Record<string, string | number | null>;

export interface ColumnProfile {
  name: string;
  type: ColType;
  missingCount: number;
  missingPct: number;
  uniqueCount: number;
  // numeric
  mean?: number;
  median?: number;
  min?: number;
  max?: number;
  stdDev?: number;
  // categorical / date
  topValues?: Array<{ value: string; count: number }>;
  dateMin?: string;
  dateMax?: string;
}

export interface DataProfile {
  rowCount: number;
  colCount: number;
  columns: ColumnProfile[];
  duplicateCount: number;
  overallMissingPct: number;
}

export interface CleaningAction {
  description: string;
  count: number;
}

export interface Aggregation {
  key: string;
  label: string;
  type: 'bar' | 'line' | 'pie';
  xKey: string;
  yKey: string;
  data: Array<Record<string, unknown>>;
  previewText: string;
}

export type Aggregations = Record<string, Aggregation>;

export interface ProcessedData {
  originalRowCount: number;
  cleanedRows: ParsedRow[];
  profile: DataProfile;
  cleaningActions: CleaningAction[];
  aggregations: Aggregations;
  metrics: Record<string, string | number>;
  confidenceScore: number;
}

// ─── Utilities ───────────────────────────────────────────────────────────────

function parseNum(v: unknown): number | null {
  if (v === null || v === undefined || v === '') return null;
  const s = String(v).replace(/[$,% \t]/g, '');
  const n = parseFloat(s);
  return isNaN(n) ? null : n;
}

function isDateStr(v: unknown): boolean {
  const s = String(v).trim();
  return (
    /^\d{4}[-/]\d{1,2}[-/]\d{1,2}$/.test(s) ||
    /^\d{1,2}[-/]\d{1,2}[-/]\d{4}$/.test(s) ||
    /^\d{4}-\d{2}-\d{2}T/.test(s)
  );
}

function detectType(values: unknown[]): ColType {
  const nonEmpty = values.filter((v) => v !== null && v !== undefined && String(v).trim() !== '');
  if (nonEmpty.length === 0) return 'categorical';

  const boolSet = new Set(['true', 'false', 'yes', 'no', '1', '0']);
  if (nonEmpty.every((v) => boolSet.has(String(v).toLowerCase()))) return 'boolean';

  if (nonEmpty.filter((v) => isDateStr(v)).length / nonEmpty.length >= 0.75) return 'date';

  const numericCount = nonEmpty.filter((v) => parseNum(v) !== null).length;
  if (numericCount / nonEmpty.length >= 0.8) return 'numeric';

  return 'categorical';
}

function numerics(values: unknown[]): number[] {
  return values.map(parseNum).filter((n): n is number => n !== null);
}

function median(nums: number[]): number {
  if (nums.length === 0) return 0;
  const sorted = [...nums].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

function mean(nums: number[]): number {
  if (nums.length === 0) return 0;
  return nums.reduce((a, b) => a + b, 0) / nums.length;
}

function stdDev(nums: number[]): number {
  if (nums.length < 2) return 0;
  const m = mean(nums);
  return Math.sqrt(nums.reduce((acc, n) => acc + (n - m) ** 2, 0) / nums.length);
}

function mode(values: string[]): string {
  const freq: Record<string, number> = {};
  for (const v of values) freq[v] = (freq[v] || 0) + 1;
  return Object.entries(freq).sort((a, b) => b[1] - a[1])[0]?.[0] ?? '';
}

function formatNum(n: number): string {
  if (Math.abs(n) >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (Math.abs(n) >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return n.toFixed(n % 1 === 0 ? 0 : 2);
}

function extractMonth(dateStr: string): string {
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr.slice(0, 7);
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${months[d.getMonth()]} ${d.getFullYear()}`;
  } catch {
    return dateStr.slice(0, 7);
  }
}

function rowKey(row: ParsedRow): string {
  return JSON.stringify(Object.values(row));
}

// ─── Profiling ────────────────────────────────────────────────────────────────

function profileColumn(name: string, rows: ParsedRow[]): ColumnProfile {
  const values = rows.map((r) => r[name]);
  const type = detectType(values);
  const missing = values.filter((v) => v === null || v === undefined || String(v).trim() === '').length;
  const nonEmpty = values.filter((v) => v !== null && v !== undefined && String(v).trim() !== '');
  const unique = new Set(nonEmpty.map(String)).size;

  const base: ColumnProfile = {
    name,
    type,
    missingCount: missing,
    missingPct: rows.length > 0 ? (missing / rows.length) * 100 : 0,
    uniqueCount: unique,
  };

  if (type === 'numeric') {
    const nums = numerics(values);
    base.mean = mean(nums);
    base.median = median(nums);
    base.min = Math.min(...nums);
    base.max = Math.max(...nums);
    base.stdDev = stdDev(nums);
  } else if (type === 'date') {
    const strs = nonEmpty.map(String).sort();
    base.dateMin = strs[0];
    base.dateMax = strs[strs.length - 1];
  } else {
    const freq: Record<string, number> = {};
    for (const v of nonEmpty) {
      const s = String(v);
      freq[s] = (freq[s] || 0) + 1;
    }
    base.topValues = Object.entries(freq)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([value, count]) => ({ value, count }));
  }

  return base;
}

export function profileData(rows: ParsedRow[]): DataProfile {
  if (rows.length === 0) {
    return { rowCount: 0, colCount: 0, columns: [], duplicateCount: 0, overallMissingPct: 0 };
  }
  const headers = Object.keys(rows[0]);
  const columns = headers.map((h) => profileColumn(h, rows));

  const seen = new Set<string>();
  let dupes = 0;
  for (const row of rows) {
    const k = rowKey(row);
    if (seen.has(k)) dupes++;
    else seen.add(k);
  }

  const totalCells = rows.length * headers.length;
  const totalMissing = columns.reduce((acc, c) => acc + c.missingCount, 0);

  return {
    rowCount: rows.length,
    colCount: headers.length,
    columns,
    duplicateCount: dupes,
    overallMissingPct: totalCells > 0 ? (totalMissing / totalCells) * 100 : 0,
  };
}

// ─── Cleaning ─────────────────────────────────────────────────────────────────

export function cleanData(
  rows: ParsedRow[],
  profile: DataProfile
): { rows: ParsedRow[]; actions: CleaningAction[] } {
  const actions: CleaningAction[] = [];
  let working = [...rows];

  // Remove duplicates
  if (profile.duplicateCount > 0) {
    const seen = new Set<string>();
    const deduped: ParsedRow[] = [];
    for (const row of working) {
      const k = rowKey(row);
      if (!seen.has(k)) {
        seen.add(k);
        deduped.push(row);
      }
    }
    actions.push({ description: `Removed ${profile.duplicateCount} duplicate rows`, count: profile.duplicateCount });
    working = deduped;
  }

  // Impute missing values per column
  for (const col of profile.columns) {
    if (col.missingCount === 0) continue;
    if (col.missingPct > 60) continue; // too much missing to safely fill

    let filled = 0;
    if (col.type === 'numeric') {
      const nums = numerics(working.map((r) => r[col.name]));
      const fill = median(nums);
      working = working.map((row) => {
        if (row[col.name] === null || row[col.name] === undefined || String(row[col.name]).trim() === '') {
          filled++;
          return { ...row, [col.name]: fill };
        }
        return row;
      });
      if (filled > 0) {
        actions.push({ description: `Filled ${filled} missing values in "${col.name}" using the median`, count: filled });
      }
    } else if (col.type === 'categorical') {
      const vals = working
        .map((r) => r[col.name])
        .filter((v) => v !== null && v !== undefined && String(v).trim() !== '')
        .map(String);
      const fill = mode(vals) || 'Unknown';
      working = working.map((row) => {
        if (row[col.name] === null || row[col.name] === undefined || String(row[col.name]).trim() === '') {
          filled++;
          return { ...row, [col.name]: fill };
        }
        return row;
      });
      if (filled > 0) {
        actions.push({ description: `Filled ${filled} missing values in "${col.name}" using the most common value`, count: filled });
      }
    }
  }

  // Fix stray text in numeric columns
  for (const col of profile.columns) {
    if (col.type !== 'numeric') continue;
    let fixed = 0;
    const nums = numerics(working.map((r) => r[col.name]));
    const fill = median(nums);
    working = working.map((row) => {
      const parsed = parseNum(row[col.name]);
      if (parsed === null && row[col.name] !== null && String(row[col.name]).trim() !== '') {
        fixed++;
        return { ...row, [col.name]: fill };
      }
      return row;
    });
    if (fixed > 0) {
      actions.push({ description: `Fixed ${fixed} non-numeric values in "${col.name}"`, count: fixed });
    }
  }

  return { rows: working, actions };
}

// ─── Aggregations ─────────────────────────────────────────────────────────────

function topByCategory(
  rows: ParsedRow[],
  catCol: string,
  numCol: string,
  n = 10
): Array<{ name: string; value: number }> {
  const map: Record<string, number> = {};
  for (const row of rows) {
    const k = String(row[catCol] ?? 'Unknown');
    const v = parseNum(row[numCol]) ?? 0;
    map[k] = (map[k] || 0) + v;
  }
  return Object.entries(map)
    .map(([name, value]) => ({ name, value: Math.round(value * 100) / 100 }))
    .sort((a, b) => b.value - a.value)
    .slice(0, n);
}

function timelineByMonth(
  rows: ParsedRow[],
  dateCol: string,
  numCol: string
): Array<{ name: string; value: number }> {
  const map: Record<string, number> = {};
  for (const row of rows) {
    const d = String(row[dateCol] ?? '');
    if (!d) continue;
    const month = extractMonth(d);
    const v = parseNum(row[numCol]) ?? 0;
    map[month] = (map[month] || 0) + v;
  }
  // Sort chronologically by reconstructing date
  const entries = Object.entries(map).map(([name, value]) => ({ name, value: Math.round(value * 100) / 100 }));
  // Keep original insertion order (months appear in data order)
  return entries;
}

export function computeAggregations(rows: ParsedRow[], profile: DataProfile): Aggregations {
  const aggs: Aggregations = {};
  const numCols = profile.columns.filter((c) => c.type === 'numeric');
  const catCols = profile.columns.filter((c) => c.type === 'categorical' && c.uniqueCount > 1 && c.uniqueCount <= 50);
  const dateCols = profile.columns.filter((c) => c.type === 'date');

  // Pick primary numeric column (highest sum = probably revenue/value)
  const primaryNum = numCols.reduce(
    (best, col) => {
      const s = numerics(rows.map((r) => r[col.name])).reduce((a, b) => a + b, 0);
      return s > best.sum ? { col, sum: s } : best;
    },
    { col: numCols[0], sum: -Infinity }
  ).col;

  const secondaryNum = numCols.find((c) => c !== primaryNum);

  for (const catCol of catCols.slice(0, 3)) {
    for (const numCol of numCols.slice(0, 2)) {
      // top10
      const topData = topByCategory(rows, catCol.name, numCol.name, 10);
      if (topData.length >= 2) {
        const key = `top10_${catCol.name}_${numCol.name}`;
        const preview = topData
          .slice(0, 3)
          .map((d) => `${d.name} (${formatNum(d.value)})`)
          .join(' | ');
        aggs[key] = {
          key,
          label: `Top ${catCol.name} by ${numCol.name}`,
          type: 'bar',
          xKey: 'name',
          yKey: 'value',
          data: topData,
          previewText: preview,
        };

        // bottom5
        const bottomData = [...topData].reverse().slice(0, 5);
        if (bottomData.length >= 2) {
          const bkey = `bottom5_${catCol.name}_${numCol.name}`;
          const bpreview = bottomData
            .slice(0, 3)
            .map((d) => `${d.name} (${formatNum(d.value)})`)
            .join(' | ');
          aggs[bkey] = {
            key: bkey,
            label: `Lowest ${catCol.name} by ${numCol.name}`,
            type: 'bar',
            xKey: 'name',
            yKey: 'value',
            data: bottomData,
            previewText: bpreview,
          };
        }
      }

      // category pie/bar
      const catData = topByCategory(rows, catCol.name, numCol.name, 8);
      if (catData.length >= 2 && catData.length <= 8) {
        const ckey = `category_${catCol.name}_${numCol.name}`;
        aggs[ckey] = {
          key: ckey,
          label: `${numCol.name} by ${catCol.name}`,
          type: 'pie',
          xKey: 'name',
          yKey: 'value',
          data: catData,
          previewText: catData
            .slice(0, 3)
            .map((d) => `${d.name} (${formatNum(d.value)})`)
            .join(' | '),
        };
      }
    }
  }

  // Timeline aggregations
  for (const dateCol of dateCols.slice(0, 1)) {
    for (const numCol of numCols.slice(0, 2)) {
      const timeData = timelineByMonth(rows, dateCol.name, numCol.name);
      if (timeData.length >= 2) {
        const key = `timeline_${dateCol.name}_${numCol.name}`;
        aggs[key] = {
          key,
          label: `${numCol.name} over time`,
          type: 'line',
          xKey: 'name',
          yKey: 'value',
          data: timeData,
          previewText: timeData
            .slice(0, 3)
            .map((d) => `${d.name} (${formatNum(d.value)})`)
            .join(' | '),
        };
      }
    }
  }

  // Frequency distribution for categorical columns (when no numeric match)
  for (const catCol of catCols.slice(0, 2)) {
    const key = `freq_${catCol.name}`;
    if (aggs[key]) continue;
    const freq: Record<string, number> = {};
    for (const row of rows) {
      const k = String(row[catCol.name] ?? 'Unknown');
      freq[k] = (freq[k] || 0) + 1;
    }
    const data = Object.entries(freq)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 10);
    if (data.length >= 2) {
      aggs[key] = {
        key,
        label: `${catCol.name} distribution`,
        type: 'bar',
        xKey: 'name',
        yKey: 'value',
        data,
        previewText: data
          .slice(0, 3)
          .map((d) => `${d.name} (${d.value})`)
          .join(' | '),
      };
    }
  }

  // Scatter: primary vs secondary numeric
  if (primaryNum && secondaryNum) {
    const scatterData = rows.slice(0, 200).map((row) => ({
      x: parseNum(row[primaryNum.name]) ?? 0,
      y: parseNum(row[secondaryNum.name]) ?? 0,
    }));
    const key = `scatter_${primaryNum.name}_${secondaryNum.name}`;
    aggs[key] = {
      key,
      label: `${primaryNum.name} vs ${secondaryNum.name}`,
      type: 'bar', // recharts bar used as placeholder; we render as scatter
      xKey: 'x',
      yKey: 'y',
      data: scatterData,
      previewText: `${rows.length} data points`,
    };
  }

  return aggs;
}

// ─── Metrics ─────────────────────────────────────────────────────────────────

export function computeMetrics(rows: ParsedRow[], profile: DataProfile): Record<string, string | number> {
  const metrics: Record<string, string | number> = {
    row_count: rows.length,
    col_count: profile.colCount,
    duplicate_count: profile.duplicateCount,
    missing_pct: Math.round(profile.overallMissingPct * 10) / 10,
  };

  for (const col of profile.columns) {
    if (col.type === 'numeric') {
      const nums = numerics(rows.map((r) => r[col.name]));
      metrics[`sum_${col.name}`] = Math.round(nums.reduce((a, b) => a + b, 0) * 100) / 100;
      metrics[`mean_${col.name}`] = Math.round((col.mean ?? 0) * 100) / 100;
      metrics[`median_${col.name}`] = Math.round((col.median ?? 0) * 100) / 100;
      metrics[`min_${col.name}`] = col.min ?? 0;
      metrics[`max_${col.name}`] = col.max ?? 0;
    }
    if (col.type === 'date') {
      metrics[`date_range`] = `${col.dateMin} to ${col.dateMax}`;
    }
    if (col.type === 'categorical') {
      metrics[`unique_${col.name}`] = col.uniqueCount;
      if (col.topValues?.[0]) {
        metrics[`top_${col.name}`] = col.topValues[0].value;
      }
    }
  }

  return metrics;
}

// ─── Confidence Score ────────────────────────────────────────────────────────

export function computeConfidenceScore(profile: DataProfile): number {
  let score = 100;
  score -= profile.overallMissingPct * 0.5;
  if (profile.duplicateCount > 0) {
    score -= Math.min(10, (profile.duplicateCount / profile.rowCount) * 100 * 2);
  }
  if (profile.rowCount < 20) score -= 35;
  else if (profile.rowCount < 50) score -= 20;
  else if (profile.rowCount < 100) score -= 10;
  return Math.max(10, Math.min(100, Math.round(score)));
}

// ─── Parsing ─────────────────────────────────────────────────────────────────

export function parseCsvString(csv: string): ParsedRow[] {
  const result = Papa.parse<Record<string, string>>(csv.trim(), {
    header: true,
    skipEmptyLines: true,
    dynamicTyping: false,
  });
  return result.data.map((row) => {
    const out: ParsedRow = {};
    for (const [k, v] of Object.entries(row)) {
      out[k] = v === '' ? null : v;
    }
    return out;
  });
}

export async function parseFile(file: File): Promise<{ rows: ParsedRow[]; error?: string }> {
  const name = file.name.toLowerCase();

  if (file.size === 0) {
    return { rows: [], error: 'This file appears to be empty. Please try another file.' };
  }
  if (file.size > 50 * 1024 * 1024) {
    return { rows: [], error: 'File is too large (max 50 MB). Please upload a smaller dataset.' };
  }

  try {
    if (name.endsWith('.csv')) {
      const text = await file.text();
      const result = Papa.parse<Record<string, string>>(text.trim(), {
        header: true,
        skipEmptyLines: true,
        dynamicTyping: false,
      });
      if (result.errors.length > 0 && result.data.length === 0) {
        return { rows: [], error: 'Could not read this CSV file. It may be corrupted or use an unsupported format.' };
      }
      const rows: ParsedRow[] = result.data.map((row) => {
        const out: ParsedRow = {};
        for (const [k, v] of Object.entries(row)) {
          out[k] = v === '' ? null : v;
        }
        return out;
      });
      return { rows };
    }

    if (name.endsWith('.xlsx') || name.endsWith('.xls')) {
      const buffer = await file.arrayBuffer();
      const wb = XLSX.read(buffer, { type: 'array' });
      const ws = wb.Sheets[wb.SheetNames[0]];
      if (!ws) return { rows: [], error: 'The spreadsheet has no sheets. Please check the file.' };
      const json = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws, { defval: null });
      const rows: ParsedRow[] = json.map((row) => {
        const out: ParsedRow = {};
        for (const [k, v] of Object.entries(row)) {
          if (typeof v === 'number') out[k] = v;
          else if (v === null || v === undefined) out[k] = null;
          else out[k] = String(v);
        }
        return out;
      });
      return { rows };
    }

    return { rows: [], error: 'Unsupported file type. Please upload a CSV, XLS, or XLSX file.' };
  } catch {
    return { rows: [], error: 'Could not read this file. It may be corrupted or password-protected.' };
  }
}

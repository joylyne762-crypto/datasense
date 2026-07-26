import type { DataProfile, CleaningAction, Aggregations, ParsedRow } from './dataProcessor';

// ─── Types ───────────────────────────────────────────────────────────────────

export interface KPICard {
  label: string;
  value: string;
  subtext?: string;
}

export interface SelectedChart {
  aggregationKey: string;
  title: string;
  type: 'bar' | 'line' | 'pie';
  takeaway: string;
  color: string;
  reverse?: boolean;
}

export interface GeminiAnalysis {
  dataType: string;
  dataTypeReason: string;
  confidenceExplanation: string;
  cleaningSummary: string;
  kpiCards: KPICard[];
  selectedCharts: SelectedChart[];
  report: string;
}

// ─── Prompt builder ───────────────────────────────────────────────────────────

async function translateTextWithGroq(text: string, targetLanguage: string, apiKey: string): Promise<string> {
  if (!text || targetLanguage === 'English') return text;

  const instruction =
    targetLanguage === 'Kikuyu'
      ? 'Translate the following text to Kikuyu. Do not output Swahili, English, or any other language. Return only the Kikuyu translation and nothing else.'
      : targetLanguage === 'Kiswahili'
        ? 'Translate the following text to Kiswahili. Do not output English, Kikuyu, or any other language. Return only the Kiswahili translation and nothing else.'
        : `Translate the following text to ${targetLanguage}. Preserve the meaning and keep it natural. Return only the translated text in ${targetLanguage} and nothing else.`;

  const response = await fetch(
    `https://api.groq.com/openai/v1/chat/completions`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [
          {
            role: 'user',
            content: `${instruction}\n\n${text}`,
          },
        ],
        temperature: 0.1,
        max_tokens: Math.max(600, Math.min(1800, text.length * 3)),
      }),
    }
  );

  if (!response.ok) return text;

  const json = await response.json();
  return json?.choices?.[0]?.message?.content?.trim() || text;
}

async function localizeAnalysis(analysis: GeminiAnalysis, targetLanguage: string, apiKey: string): Promise<GeminiAnalysis> {
  if (!targetLanguage || targetLanguage === 'English') return analysis;

  const localized: GeminiAnalysis = {
    ...analysis,
    kpiCards: [],
    selectedCharts: [],
  };

  localized.dataType = await translateTextWithGroq(analysis.dataType, targetLanguage, apiKey);
  localized.dataTypeReason = await translateTextWithGroq(analysis.dataTypeReason, targetLanguage, apiKey);
  localized.confidenceExplanation = await translateTextWithGroq(analysis.confidenceExplanation, targetLanguage, apiKey);
  localized.cleaningSummary = await translateTextWithGroq(analysis.cleaningSummary, targetLanguage, apiKey);
  localized.report = await translateTextWithGroq(analysis.report, targetLanguage, apiKey);

  localized.kpiCards = await Promise.all(
    analysis.kpiCards.map(async (card) => ({
      ...card,
      label: await translateTextWithGroq(card.label, targetLanguage, apiKey),
      subtext: card.subtext ? await translateTextWithGroq(card.subtext, targetLanguage, apiKey) : undefined,
    }))
  );

  localized.selectedCharts = await Promise.all(
    analysis.selectedCharts.map(async (chart) => ({
      ...chart,
      title: await translateTextWithGroq(chart.title, targetLanguage, apiKey),
      takeaway: await translateTextWithGroq(chart.takeaway, targetLanguage, apiKey),
    }))
  );

  return localized;
}

function buildPrompt(params: {
  fileName: string;
  profile: DataProfile;
  cleanedRows: ParsedRow[];
  cleaningActions: CleaningAction[];
  aggregations: Aggregations;
  metrics: Record<string, string | number>;
  language: string;
  confidenceScore: number;
}): string {
  const { fileName, profile, cleanedRows, cleaningActions, aggregations, metrics, language, confidenceScore } = params;

  const colSummary = profile.columns
    .map((c) => {
      let extra = '';
      if (c.type === 'numeric') extra = ` (min=${c.min}, max=${c.max}, mean=${c.mean?.toFixed(1)})`;
      if (c.type === 'categorical') extra = ` (${c.uniqueCount} unique values; top: ${c.topValues?.slice(0, 3).map((t) => t.value).join(', ')})`;
      if (c.type === 'date') extra = ` (${c.dateMin} to ${c.dateMax})`;
      return `  - ${c.name}: ${c.type}${extra}, missing=${c.missingPct.toFixed(1)}%`;
    })
    .join('\n');

  const aggSummary = Object.values(aggregations)
    .map((a) => `  KEY: ${a.key}\n  TYPE: ${a.type}\n  LABEL: ${a.label}\n  PREVIEW: ${a.previewText}`)
    .join('\n---\n');

  const sampleRows = JSON.stringify(cleanedRows.slice(0, 8), null, 2);

  const metricsSummary = Object.entries(metrics)
    .map(([k, v]) => `  ${k}: ${v}`)
    .join('\n');

  const cleaningText =
    cleaningActions.length > 0
      ? cleaningActions.map((a) => `  - ${a.description}`).join('\n')
      : '  - No cleaning needed';

  const CHART_COLORS = ['#00d4ff', '#7c3aed', '#10b981', '#f59e0b', '#f43f5e', '#3b82f6'];

  return `You are a senior business data analyst. Analyze the following dataset and return a JSON business analysis.

DATASET FILE: ${fileName}
ROWS: ${profile.rowCount} | COLUMNS: ${profile.colCount}
LANGUAGE FOR ALL TEXT OUTPUT: ${language}
IMPORTANT: You must write every text field in exactly the requested language: ${language}. Do not translate to Swahili, English, or any other language. If ${language} is Kikuyu, write in Kikuyu only. If ${language} is Kiswahili, write in Kiswahili only. If ${language} is another local language, write in that language only. Do not switch languages mid-response. Do not use a fallback language. Preserve the requested language in labels, takeaways, report, and all other text.

COLUMN PROFILE:
${colSummary}

COMPUTED METRICS:
${metricsSummary}

DATA QUALITY:
  - Overall missing data: ${profile.overallMissingPct.toFixed(1)}%
  - Duplicate rows found and removed: ${profile.duplicateCount}
  - Data confidence score (pre-calculated): ${confidenceScore}/100

CLEANING PERFORMED:
${cleaningText}

SAMPLE DATA (first 8 rows after cleaning):
${sampleRows}

AVAILABLE PRE-COMPUTED AGGREGATIONS (select 4–6 for the dashboard):
${aggSummary}

AVAILABLE CHART COLORS: ${CHART_COLORS.join(', ')}

Return ONLY a valid JSON object with this EXACT structure (no markdown, no explanation outside the JSON):

{
  "dataType": "short label e.g. 'Sales / Transaction Data' or 'Inventory Stock Data'",
  "dataTypeReason": "one sentence explaining how column names and values reveal the data type",
  "confidenceExplanation": "one sentence in plain business language explaining what ${confidenceScore}/100 means for reliability",
  "cleaningSummary": "2–3 sentences describing what was cleaned, using 'we' and avoiding technical jargon",
  "kpiCards": [
    { "label": "metric name", "value": "formatted value string e.g. '$48,392' or '72 items'", "subtext": "brief context" }
  ],
  "selectedCharts": [
    {
      "aggregationKey": "EXACT key from AVAILABLE PRE-COMPUTED AGGREGATIONS above",
      "title": "chart title",
      "type": "bar" | "line" | "pie",
      "takeaway": "one-line business insight in ${language}",
      "color": "one hex color from AVAILABLE CHART COLORS",
      "reverse": false
    }
  ],
  "report": "A 4–6 paragraph business analyst report covering: (1) what type of data this is and the period it covers, (2) what's working well / top performers, (3) what's underperforming or at risk, (4) specific risks like dead stock, declining trends, or churn signals, (5) one or two concrete recommendations. Write in ${language} in a clear, professional tone — like a business analyst's note to a manager. No bullet points. No technical terms. No mention of 'AI', 'data cleaning', 'imputation', 'algorithm', 'Gemini', or 'model'."
}

RULES:
1. aggregationKey values MUST be exact strings from the AVAILABLE PRE-COMPUTED AGGREGATIONS list above.
2. Select 4–6 charts. Prioritize charts showing business value (revenue, top performers, trends).
3. Include 3–4 KPI cards showing the most important headline numbers.
4. ALL text fields (labels, takeaways, report, cleaningSummary, confidenceExplanation) MUST be written in ${language}.
5. If the requested language is Kikuyu, do not output Swahili or English. If the requested language is another local language, keep all output in that language.
6. Do not include any text outside the JSON object.`;
}

// ─── API call ─────────────────────────────────────────────────────────────────

export async function analyzeWithGemini(params: {
  fileName: string;
  profile: DataProfile;
  cleanedRows: ParsedRow[];
  cleaningActions: CleaningAction[];
  aggregations: Aggregations;
  metrics: Record<string, string | number>;
  language: string;
  confidenceScore: number;
}): Promise<GeminiAnalysis> {
  const apiKey = import.meta.env.VITE_GROQ_API_KEY;
  if (!apiKey) {
    throw new Error('Groq API key not configured. Please add VITE_GROQ_API_KEY to your environment variables.');
  }

  const prompt = buildPrompt(params);

  const makeRequest = async (retryPrompt: string) => {
    const response = await fetch(
      `https://api.groq.com/openai/v1/chat/completions`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile',
          messages: [
            {
              role: 'user',
              content: retryPrompt,
            }
          ],
          temperature: 0.2,
          max_tokens: 4096,
        }),
      }
    );

    return response;
  };

  let response = await makeRequest(prompt);

  if (!response.ok && response.status === 429) {
    response = await makeRequest(`${prompt}\n\nIMPORTANT: If the requested language is Kikuyu or another local language, do not fall back to Swahili or English. Return the answer strictly in the requested language.`);
  }

  if (!response.ok) {
    const err = await response.text();
    if (response.status === 401 || response.status === 403) {
      throw new Error('Invalid Groq API key. Please check your VITE_GROQ_API_KEY and try again.');
    }
    if (response.status === 429) {
      throw new Error('Too many requests. Please wait a moment and try again.');
    }
    throw new Error(`Analysis service returned an error (${response.status}). Please try again. ${err.slice(0, 200)}`);
  }

  const json = await response.json();
  const text = json?.choices?.[0]?.message?.content;

  if (!text) {
    throw new Error('Received an empty response from the analysis service. Please try again.');
  }

  let parsed: GeminiAnalysis;
  try {
    parsed = JSON.parse(text);
  } catch {
    // Try to extract JSON from the text if it's wrapped in markdown
    const match = text.match(/\{[\s\S]*\}/);
    if (match) {
      try {
        parsed = JSON.parse(match[0]);
      } catch {
        throw new Error('Could not parse the analysis response. Please try again.');
      }
    } else {
      throw new Error('Could not parse the analysis response. Please try again.');
    }
  }

  parsed = await localizeAnalysis(parsed, params.language, apiKey);

  // Validate that selected chart keys actually exist in aggregations
  if (parsed.selectedCharts) {
    parsed.selectedCharts = parsed.selectedCharts.filter((c) => {
      if (!params.aggregations[c.aggregationKey]) {
        console.warn(`Gemini returned unknown aggregationKey: ${c.aggregationKey} — skipping`);
        return false;
      }
      return true;
    });
  }

  return parsed;
}

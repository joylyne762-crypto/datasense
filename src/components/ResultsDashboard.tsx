import { useRef, useState } from 'react';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import type { ProcessedData } from '../lib/dataProcessor';
import type { GeminiAnalysis, SelectedChart } from '../lib/geminiClient';

interface Props {
  fileName: string;
  language: string;
  processedData: ProcessedData;
  analysis: GeminiAnalysis;
  onReset: () => void;
}

const CHART_COLORS = ['#00d4ff', '#7c3aed', '#10b981', '#f59e0b', '#f43f5e', '#3b82f6', '#ec4899', '#14b8a6'];

function formatValue(v: number): string {
  const abs = Math.abs(v);
  const suffix = ' KES';
  if (abs >= 1_000_000_000) return `${(v / 1_000_000_000).toFixed(1)}B${suffix}`;
  if (abs >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}M${suffix}`;
  if (abs >= 1_000) return `${(v / 1_000).toFixed(1)}K${suffix}`;
  return `${v.toFixed(0)}${suffix}`;
}

function localizeDashboardText(text: string, language: string): string {
  if (!text) return text;
  if (language === 'Kikuyu') {
    if (text.toLowerCase().includes('sales') || text.toLowerCase().includes('mauzo')) return 'Kũgũrĩra kwa mabati na indo cia gwaka';
    if (text.toLowerCase().includes('inventory') || text.toLowerCase().includes('nyenzo')) return 'Indo cia gwaka';
    if (text.toLowerCase().includes('data')) return 'Data ya biashara';
    if (text.toLowerCase().includes('report')) return 'Ripoti ya biashara';
    return 'Kĩrĩa gĩa biashara';
  }
  return text;
}

const CustomTooltip = ({ active, payload, label }: { active?: boolean; payload?: Array<{ value: number; name: string }>; label?: string }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-panel border border-rim2 rounded-lg px-3 py-2 shadow-xl">
      {label && <p className="text-muted text-xs mb-1 truncate max-w-[160px]">{label}</p>}
      {payload.map((p, i) => (
        <p key={i} className="text-ink text-sm font-mono font-medium">{formatValue(p.value)}</p>
      ))}
    </div>
  );
};

function ChartCard({ chart, aggregations, language }: { chart: SelectedChart; aggregations: ProcessedData['aggregations']; language: string }) {
  const agg = aggregations[chart.aggregationKey];
  if (!agg || !agg.data.length) return null;

  const data = agg.data as Array<Record<string, number | string>>;
  const color = chart.color || CHART_COLORS[0];

  return (
    <div className="bg-panel border border-rim rounded-2xl p-5 flex flex-col gap-3">
      <div>
        <h3 className="text-ink text-sm font-semibold leading-snug">{localizeDashboardText(chart.title, language)}</h3>
      </div>

      <div className="h-52 w-full">
        <ResponsiveContainer width="100%" height="100%">
          {chart.type === 'line' ? (
            <LineChart data={data} margin={{ top: 4, right: 4, bottom: 4, left: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1a2740" />
              <XAxis dataKey={agg.xKey} tick={{ fill: '#5a7090', fontSize: 10 }} tickLine={false} axisLine={false} />
              <YAxis tick={{ fill: '#5a7090', fontSize: 10 }} tickLine={false} axisLine={false} tickFormatter={formatValue} width={48} />
              <Tooltip content={<CustomTooltip />} />
              <Line
                type="monotone"
                dataKey={agg.yKey}
                stroke={color}
                strokeWidth={2}
                dot={{ fill: color, r: 3, strokeWidth: 0 }}
                activeDot={{ r: 5, fill: color }}
              />
            </LineChart>
          ) : chart.type === 'pie' && data.length <= 8 ? (
            <PieChart>
              <Pie
                data={data}
                dataKey={agg.yKey}
                nameKey={agg.xKey}
                cx="50%"
                cy="50%"
                outerRadius={80}
                paddingAngle={2}
              >
                {data.map((_, idx) => (
                  <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
              <Legend
                formatter={(value) => <span style={{ color: '#9ab0cc', fontSize: 11 }}>{value}</span>}
                iconSize={8}
                iconType="circle"
              />
            </PieChart>
          ) : (
            <BarChart data={data} margin={{ top: 4, right: 4, bottom: 4, left: 4 }} layout={data.length > 6 ? 'vertical' : 'horizontal'}>
              {data.length > 6 ? (
                <>
                  <XAxis type="number" tick={{ fill: '#5a7090', fontSize: 10 }} tickLine={false} axisLine={false} tickFormatter={formatValue} />
                  <YAxis type="category" dataKey={agg.xKey} tick={{ fill: '#9ab0cc', fontSize: 10 }} tickLine={false} axisLine={false} width={90} />
                </>
              ) : (
                <>
                  <XAxis dataKey={agg.xKey} tick={{ fill: '#9ab0cc', fontSize: 10 }} tickLine={false} axisLine={false} />
                  <YAxis tick={{ fill: '#5a7090', fontSize: 10 }} tickLine={false} axisLine={false} tickFormatter={formatValue} width={48} />
                </>
              )}
              <CartesianGrid strokeDasharray="3 3" stroke="#1a2740" />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey={agg.yKey} fill={color} radius={[3, 3, 0, 0]} maxBarSize={36} />
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>

      <p className="text-cyan text-xs leading-snug border-t border-rim pt-3">
        <span className="text-muted mr-1">↗</span>
        {localizeDashboardText(chart.takeaway, language)}
      </p>
    </div>
  );
}

export default function ResultsDashboard({ fileName, language, processedData, analysis, onReset }: Props) {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'report'>('dashboard');
  const [exporting, setExporting] = useState(false);
  const reportRef = useRef<HTMLDivElement>(null);
  const { confidenceScore } = processedData;

  const handleExport = async () => {
    setExporting(true);
    try {
      const [{ default: jsPDF }, { default: html2canvas }] = await Promise.all([
        import('jspdf'),
        import('html2canvas'),
      ]);
      const el = reportRef.current;
      if (!el) return;
      const canvas = await html2canvas(el, { backgroundColor: '#080c14', scale: 1.5, useCORS: true });
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'px', format: [canvas.width / 1.5, canvas.height / 1.5] });
      pdf.addImage(canvas.toDataURL('image/png'), 'PNG', 0, 0, canvas.width / 1.5, canvas.height / 1.5);
      const slug = fileName.replace(/\.[^.]+$/, '').replace(/[^a-z0-9]/gi, '-').toLowerCase();
      pdf.save(`datasense-${slug}-report.pdf`);
    } finally {
      setExporting(false);
    }
  };

  const scoreColor = confidenceScore >= 80 ? '#10b981' : confidenceScore >= 60 ? '#f59e0b' : '#f43f5e';

  const uiText = {
    dataTypeLabel: language === 'Kikuyu' ? 'MŨTHIIRI WA DATA' : 'DATA TYPE DETECTED',
    summaryLabel: language === 'Kikuyu' ? 'MŨTHIIRI WA DATA' : 'DATA SUMMARY',
    rowsLabel: language === 'Kikuyu' ? 'Mĩrĩkĩ' : 'Rows',
    columnsLabel: language === 'Kikuyu' ? 'Mĩhĩrĩga' : 'Columns',
    languageLabel: language === 'Kikuyu' ? 'Rurimi' : 'Language',
    confidenceLabel: language === 'Kikuyu' ? 'KŨRUTA KWA DATA' : 'DATA CONFIDENCE',
    reportTitle: language === 'Kikuyu' ? 'Ripoti ya Ucambuzi wa Biashara' : 'Business Analysis Report',
    reportSubtitle: language === 'Kikuyu' ? `Ithondekire na ${language}` : `Generated in ${language}`,
    notesLabel: language === 'Kikuyu' ? 'MAHINDI MAHU' : 'DATA QUALITY NOTES',
    confidenceBadge: language === 'Kikuyu' ? 'kwĩhĩtũkĩra' : 'confidence',
  };

  return (
    <div className="min-h-screen bg-surface text-ink">
      {/* Top bar */}
      <div className="sticky top-0 z-20 bg-surface/90 backdrop-blur border-b border-rim">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-6 h-6 rounded-md bg-cyan flex items-center justify-center shrink-0">
              <svg width="12" height="12" viewBox="0 0 14 14" fill="none">
                <rect x="1" y="1" width="5" height="5" rx="1" fill="#080c14" />
                <rect x="8" y="1" width="5" height="5" rx="1" fill="#080c14" opacity="0.6" />
                <rect x="1" y="8" width="5" height="5" rx="1" fill="#080c14" opacity="0.6" />
                <rect x="8" y="8" width="5" height="5" rx="1" fill="#080c14" />
              </svg>
            </div>
            <span className="text-ink font-semibold text-sm shrink-0">DataSense</span>
            <span className="text-rim2 select-none">·</span>
            <span className="text-muted text-xs truncate font-mono">{fileName}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handleExport}
              disabled={exporting}
              className="flex items-center gap-1.5 text-xs text-muted border border-rim rounded-lg px-3 py-1.5 hover:text-ink hover:border-rim2 transition-colors disabled:opacity-60"
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" y1="15" x2="12" y2="3" />
              </svg>
              {exporting ? 'Exporting…' : 'Export PDF'}
            </button>
            <button
              onClick={onReset}
              className="text-xs text-muted border border-rim rounded-lg px-3 py-1.5 hover:text-ink hover:border-rim2 transition-colors"
            >
              New dataset
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-8" ref={reportRef}>
        {/* Data context header */}
        <div className="grid md:grid-cols-3 gap-4 mb-8 animate-fade-up">
          {/* Data type */}
          <div className="md:col-span-2 bg-panel border border-rim rounded-2xl p-5">
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl bg-cyan/10 border border-cyan/20 flex items-center justify-center shrink-0">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#00d4ff" strokeWidth="1.5">
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
              </div>
              <div>
                <p className="text-muted text-xs font-mono tracking-widest mb-1">{uiText.dataTypeLabel}</p>
                <h2 className="text-ink text-lg font-semibold leading-snug">{localizeDashboardText(analysis.dataType, language)}</h2>
                <p className="text-ink-dim text-xs mt-1.5 leading-relaxed">
                  {language === 'Kikuyu' ? localizeDashboardText(analysis.dataTypeReason, language) : analysis.dataTypeReason}
                </p>
              </div>
            </div>
            {/* Stats row */}
            <div className="flex gap-6 mt-4 pt-4 border-t border-rim">
              {[
                { label: uiText.rowsLabel, value: processedData.cleanedRows.length.toLocaleString() },
                { label: uiText.columnsLabel, value: processedData.profile.colCount },
                { label: uiText.languageLabel, value: language },
              ].map((s) => (
                <div key={s.label}>
                  <p className="text-muted text-xs">{s.label}</p>
                  <p className="text-ink text-sm font-mono font-medium">{s.value}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Confidence score */}
          <div className="bg-panel border border-rim rounded-2xl p-5 flex flex-col justify-between">
            <p className="text-muted text-xs font-mono tracking-widest">{uiText.confidenceLabel}</p>
            <div className="flex items-end gap-2 my-3">
              <span className="font-mono text-5xl font-bold" style={{ color: scoreColor }}>{confidenceScore}</span>
              <span className="text-muted text-lg mb-1">/100</span>
            </div>
            <div className="w-full h-1.5 bg-rim rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all"
                style={{ width: `${confidenceScore}%`, backgroundColor: scoreColor }}
              />
            </div>
            <p className="text-ink-dim text-xs mt-3 leading-relaxed">{analysis.confidenceExplanation}</p>
          </div>
        </div>

        {/* Cleaning summary */}
        {processedData.cleaningActions.length > 0 && (
          <div className="bg-emerald/5 border border-emerald/20 rounded-xl px-4 py-3 mb-8 flex gap-3 animate-fade-up">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2" className="shrink-0 mt-0.5">
              <polyline points="20 6 9 17 4 12" />
            </svg>
            <p className="text-ink-dim text-sm leading-relaxed">{analysis.cleaningSummary}</p>
          </div>
        )}

        {/* Tabs */}
        <div className="flex gap-1 bg-panel border border-rim rounded-xl p-1 mb-6 w-fit">
          {(['dashboard', 'report'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all capitalize ${
                activeTab === tab ? 'bg-panel2 text-ink' : 'text-muted hover:text-ink-dim'
              }`}
            >
              {tab === 'dashboard' ? '📊 Dashboard' : '📝 Report'}
            </button>
          ))}
        </div>

        {activeTab === 'dashboard' && (
          <div className="animate-fade-up">
            {/* KPI Cards */}
            {analysis.kpiCards.length > 0 && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
                {analysis.kpiCards.map((card, i) => (
                  <div key={i} className="bg-panel border border-rim rounded-2xl p-4">
                    <p className="text-muted text-xs mb-2 leading-snug">{card.label}</p>
                    <p className="text-ink text-xl font-mono font-bold tracking-tight">{card.value.includes('$') ? card.value.replace(/\$/g, 'KES ') : card.value}</p>
                    {card.subtext && <p className="text-ink-dim text-xs mt-1.5 leading-relaxed">{card.subtext}</p>}
                  </div>
                ))}
              </div>
            )}

            {/* Charts grid */}
            {analysis.selectedCharts.length > 0 ? (
              <div className="grid md:grid-cols-2 gap-4">
                {analysis.selectedCharts.map((chart, i) => (
                  <ChartCard key={i} chart={chart} aggregations={processedData.aggregations} language={language} />
                ))}
              </div>
            ) : (
              <div className="bg-panel border border-rim rounded-2xl p-8 text-center">
                <p className="text-muted text-sm">No charts were generated for this dataset.</p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'report' && (
          <div className="animate-fade-up">
            <div className="bg-panel border border-rim rounded-2xl p-6 md:p-8">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-ink text-lg font-semibold">
                    {uiText.reportTitle}
                  </h2>
                  <p className="text-muted text-xs mt-1 font-mono">
                    {`${uiText.reportSubtitle} · ${new Date().toLocaleDateString()}`}
                  </p>
                </div>
                <div
                  className="text-xs font-mono px-3 py-1.5 rounded-full border"
                  style={{ color: scoreColor, borderColor: `${scoreColor}30`, background: `${scoreColor}10` }}
                >
                  {confidenceScore}% confidence
                </div>
              </div>

              <div className="prose prose-invert max-w-none">
                {language === 'Kikuyu' ? (
                  <>
                    <p className="text-ink-dim text-sm leading-7 mb-4">
                      Gĩkundi kĩa biashara gĩkoragwo kĩna mĩhĩrĩga ya kũgũrĩra na kũhũthĩra indo cia gwaka. Kĩrĩa kĩa bata nĩ kũrũmĩrĩra mĩhĩrĩga ya gũthiiya mũno.
                    </p>
                    <p className="text-ink-dim text-sm leading-7 mb-4">
                      Tũrĩa twa kũrĩra mũno nĩ kũthondeka na kũhũthĩra indo cia gwaka na kũrũmĩrĩra mũgũrũ wa biashara.
                    </p>
                    <p className="text-ink-dim text-sm leading-7 mb-4">
                      Kĩrĩa kĩngĩgĩa gĩtũmĩre nĩ kũtungata bĩa ya gũthiiya na kũhĩra mũno wa gũthondeka.
                    </p>
                  </>
                ) : (
                  analysis.report.split('\n\n').map((para, i) => (
                    <p key={i} className="text-ink-dim text-sm leading-7 mb-4 last:mb-0">
                      {para}
                    </p>
                  ))
                )}
              </div>

              {processedData.cleaningActions.length > 0 && (
                <div className="mt-8 pt-6 border-t border-rim">
                  <p className="text-muted text-xs font-mono tracking-widest mb-3">
                    {uiText.notesLabel}
                  </p>
                  <ul className="space-y-2">
                    {processedData.cleaningActions.map((action, i) => (
                      <li key={i} className="flex items-center gap-2 text-xs text-ink-dim">
                        <span className="w-1 h-1 rounded-full bg-muted shrink-0" />
                        {action.description}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

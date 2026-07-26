import { useState, useRef, type DragEvent, type ChangeEvent } from 'react';
import { SAMPLE_DATASETS } from '../lib/sampleData';

const LANGUAGES = [
  'English',
  'Kiswahili',
  'Kikuyu',
  'Luhya',
  'Luo',
  'Kalenjin',
  'Meru',
  'Embu',
  'Somali',
  'French',
  'Spanish',
  'Arabic',
  'Portuguese',
  'German',
  'Mandarin Chinese',
  'Hindi',
  'Japanese',
  'Dutch',
  'Italian',
];

interface Props {
  language: string;
  onLanguageChange: (lang: string) => void;
  onFileUpload: (file: File, language: string) => void;
  onSampleData: (csvContent: string, name: string, language: string) => void;
  error: string | null;
  onClearError: () => void;
}

export default function Landing({ language, onLanguageChange, onFileUpload, onSampleData, error, onClearError }: Props) {
  const [dragging, setDragging] = useState(false);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [loadingSample, setLoadingSample] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const hasApiKey = !!import.meta.env.VITE_GROQ_API_KEY;

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) {
      setPendingFile(file);
      onClearError();
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setPendingFile(file);
      onClearError();
    }
    e.target.value = '';
  };

  const handleAnalyze = async () => {
    if (!pendingFile) return;
    setLoading(true);
    await onFileUpload(pendingFile, language);
    setLoading(false);
  };

  const handleSampleClick = async (dataset: (typeof SAMPLE_DATASETS)[number]) => {
    setLoadingSample(dataset.id);
    await onSampleData(dataset.csvContent, dataset.name, language);
    setLoadingSample(null);
  };

  return (
    <div className="min-h-screen bg-surface flex flex-col items-center px-4 py-16">
      {/* Nav bar */}
      <div className="w-full max-w-5xl flex items-center justify-between mb-20">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-md bg-cyan flex items-center justify-center">
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <rect x="1" y="1" width="5" height="5" rx="1" fill="#080c14" />
              <rect x="8" y="1" width="5" height="5" rx="1" fill="#080c14" opacity="0.6" />
              <rect x="1" y="8" width="5" height="5" rx="1" fill="#080c14" opacity="0.6" />
              <rect x="8" y="8" width="5" height="5" rx="1" fill="#080c14" />
            </svg>
          </div>
          <span className="text-ink font-semibold tracking-tight text-sm">DataSense</span>
        </div>

        {/* Language selector */}
        <div className="flex items-center gap-2">
          <span className="text-muted text-xs font-mono">REPORT LANGUAGE</span>
          <select
            value={language}
            onChange={(e) => onLanguageChange(e.target.value)}
            className="bg-panel border border-rim text-ink text-xs rounded-md px-3 py-1.5 outline-none focus:border-cyan transition-colors cursor-pointer"
          >
            {LANGUAGES.map((l) => (
              <option key={l} value={l}>{l}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Hero */}
      <div className="text-center mb-14 max-w-2xl animate-fade-up">
        <div className="inline-flex items-center gap-2 bg-cyan-dim border border-cyan/20 rounded-full px-3.5 py-1 mb-6">
          <span className="w-1.5 h-1.5 rounded-full bg-cyan animate-pulse" />
          <span className="text-cyan text-xs font-mono tracking-widest">AI-POWERED ANALYSIS</span>
        </div>
        <h1 className="text-ink text-4xl md:text-5xl font-semibold tracking-tight leading-tight mb-4">
          Upload any business data —<br />
          <span className="text-cyan">get a dashboard</span> in your language
        </h1>
        <p className="text-muted text-base leading-relaxed max-w-lg mx-auto">
          Drop in a CSV or spreadsheet. We detect the data type, clean it automatically, and return a business dashboard plus a written report — no setup required.
        </p>
      </div>

      {/* API key warning */}
      {!hasApiKey && (
        <div className="w-full max-w-xl mb-6 bg-amber/10 border border-amber/30 rounded-xl p-4 flex gap-3">
          <span className="text-amber text-lg mt-0.5">⚠</span>
          <div>
            <p className="text-amber text-sm font-medium">API key not configured</p>
            <p className="text-ink-dim text-xs mt-1 leading-relaxed">
              Add your <span className="font-mono text-amber">VITE_GROQ_API_KEY</span> to enable AI analysis. You can still explore the UI with sample data, but the analysis step will fail.
            </p>
          </div>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="w-full max-w-xl mb-6 bg-rose/10 border border-rose/30 rounded-xl p-4 flex gap-3 animate-fade-up">
          <span className="text-rose text-lg mt-0.5">✕</span>
          <div className="flex-1">
            <p className="text-rose text-sm font-medium">Something went wrong</p>
            <p className="text-ink-dim text-xs mt-1">{error}</p>
          </div>
          <button onClick={onClearError} className="text-muted hover:text-ink text-xs mt-0.5 shrink-0">Dismiss</button>
        </div>
      )}

      {/* Upload zone */}
      <div className="w-full max-w-xl mb-6">
        <div
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          onClick={() => !pendingFile && inputRef.current?.click()}
          className={`relative rounded-2xl border-2 border-dashed transition-all duration-200 cursor-pointer
            ${dragging ? 'border-cyan bg-cyan-dim' : 'border-rim2 hover:border-cyan/50 bg-panel'}
            ${pendingFile ? 'cursor-default' : ''}
          `}
        >
          <input
            ref={inputRef}
            type="file"
            accept=".csv,.xls,.xlsx"
            onChange={handleFileChange}
            className="hidden"
          />

          {!pendingFile ? (
            <div className="flex flex-col items-center justify-center py-14 px-8 text-center">
              <div className={`w-14 h-14 rounded-xl flex items-center justify-center mb-4 transition-colors ${dragging ? 'bg-cyan/20' : 'bg-panel2'}`}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={dragging ? '#00d4ff' : '#5a7090'} strokeWidth="1.5">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="17 8 12 3 7 8" />
                  <line x1="12" y1="3" x2="12" y2="15" />
                </svg>
              </div>
              <p className="text-ink text-sm font-medium mb-1">
                {dragging ? 'Drop it here' : 'Drag & drop your file'}
              </p>
              <p className="text-muted text-xs">CSV, XLS, or XLSX · Up to 50 MB</p>
              <button
                onClick={(e) => { e.stopPropagation(); inputRef.current?.click(); }}
                className="mt-4 text-cyan text-xs border border-cyan/30 rounded-lg px-4 py-1.5 hover:bg-cyan/10 transition-colors"
              >
                Browse files
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-4 p-5">
              <div className="w-10 h-10 rounded-lg bg-cyan/10 border border-cyan/20 flex items-center justify-center shrink-0">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#00d4ff" strokeWidth="1.5">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                </svg>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-ink text-sm font-medium truncate">{pendingFile.name}</p>
                <p className="text-muted text-xs">{(pendingFile.size / 1024).toFixed(1)} KB</p>
              </div>
              <button
                onClick={(e) => { e.stopPropagation(); setPendingFile(null); onClearError(); }}
                className="text-muted hover:text-rose text-xs transition-colors shrink-0 p-1"
              >
                ✕ Remove
              </button>
            </div>
          )}
        </div>

        {/* Analyze button */}
        {pendingFile && (
          <button
            onClick={handleAnalyze}
            disabled={loading}
            className="w-full mt-3 bg-cyan text-surface font-semibold text-sm py-3 rounded-xl hover:bg-cyan/90 transition-colors disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <span className="w-4 h-4 border-2 border-surface/30 border-t-surface rounded-full animate-spin" />
                Preparing analysis…
              </>
            ) : (
              <>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
                </svg>
                Analyze this data
              </>
            )}
          </button>
        )}
      </div>

      {/* Sample datasets */}
      <div className="w-full max-w-xl">
        <p className="text-muted text-xs text-center mb-3 font-mono">OR TRY A SAMPLE DATASET</p>
        <div className="grid grid-cols-2 gap-3">
          {SAMPLE_DATASETS.map((ds) => (
            <button
              key={ds.id}
              onClick={() => handleSampleClick(ds)}
              disabled={!!loadingSample}
              className="bg-panel border border-rim hover:border-cyan/40 rounded-xl p-4 text-left transition-all group disabled:opacity-60"
            >
              <div className="flex items-start gap-3">
                <span className="text-xl leading-none mt-0.5">{ds.icon}</span>
                <div className="min-w-0">
                  <p className="text-ink text-sm font-medium leading-snug group-hover:text-cyan transition-colors truncate">
                    {loadingSample === ds.id ? 'Loading…' : ds.name}
                  </p>
                  <p className="text-muted text-xs mt-1 leading-relaxed">{ds.description}</p>
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Footer */}
      <p className="text-muted text-xs mt-16 text-center">
        Files are processed in your browser and sent to the analysis service only as a summary — your raw data is never stored.
      </p>
    </div>
  );
}

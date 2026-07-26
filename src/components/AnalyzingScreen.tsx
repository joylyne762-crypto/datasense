import { useEffect, useState } from 'react';

const STEPS = [
  { label: 'Reading your data', sub: 'Parsing rows and columns…' },
  { label: 'Checking data quality', sub: 'Finding gaps and inconsistencies…' },
  { label: 'Understanding your business context', sub: 'Identifying data type and key metrics…' },
  { label: 'Building your dashboard', sub: 'Generating charts and insights…' },
  { label: 'Writing your report', sub: 'Summarizing findings in your language…' },
];

export default function AnalyzingScreen() {
  const [currentStep, setCurrentStep] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentStep((s) => Math.min(s + 1, STEPS.length - 1));
    }, 2200);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen bg-surface flex flex-col items-center justify-center px-4">
      {/* Logo */}
      <div className="flex items-center gap-2.5 mb-16">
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

      {/* Spinner */}
      <div className="relative mb-12">
        <div className="w-20 h-20 rounded-full border border-rim2" />
        <div
          className="absolute inset-0 rounded-full border-2 border-transparent border-t-cyan"
          style={{ animation: 'spin 1.2s linear infinite' }}
        />
        <div className="absolute inset-0 flex items-center justify-center">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#00d4ff" strokeWidth="1.5">
            <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
          </svg>
        </div>
      </div>

      {/* Steps */}
      <div className="w-full max-w-sm space-y-3">
        {STEPS.map((step, i) => {
          const done = i < currentStep;
          const active = i === currentStep;
          return (
            <div
              key={i}
              className={`flex items-center gap-3 rounded-xl px-4 py-3 transition-all duration-500 ${
                active ? 'bg-panel border border-rim2' : 'opacity-30'
              }`}
            >
              <div className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 transition-all ${
                done ? 'bg-emerald' : active ? 'bg-cyan/20 border border-cyan' : 'border border-rim2'
              }`}>
                {done ? (
                  <svg width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="#080c14" strokeWidth="2">
                    <polyline points="2 6 5 9 10 3" />
                  </svg>
                ) : active ? (
                  <span className="w-2 h-2 rounded-full bg-cyan animate-pulse" />
                ) : null}
              </div>
              <div>
                <p className={`text-sm font-medium ${active ? 'text-ink' : 'text-muted'}`}>{step.label}</p>
                {active && <p className="text-muted text-xs mt-0.5">{step.sub}</p>}
              </div>
            </div>
          );
        })}
      </div>

      <p className="text-muted text-xs mt-10 text-center max-w-xs leading-relaxed">
        This usually takes 10–20 seconds depending on your dataset size.
      </p>
    </div>
  );
}

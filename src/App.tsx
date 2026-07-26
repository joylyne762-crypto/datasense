import { useState, useCallback } from 'react';
import Landing from './components/Landing';
import AnalyzingScreen from './components/AnalyzingScreen';
import ResultsDashboard from './components/ResultsDashboard';
import {
  parseFile,
  parseCsvString,
  profileData,
  cleanData,
  computeAggregations,
  computeMetrics,
  computeConfidenceScore,
  type ParsedRow,
  type ProcessedData,
} from './lib/dataProcessor';
import { analyzeWithGemini, type GeminiAnalysis } from './lib/geminiClient';

type Stage = 'landing' | 'analyzing' | 'results';

export interface AppState {
  stage: Stage;
  language: string;
  fileName: string;
  rowCount: number;
  colCount: number;
  processedData: ProcessedData | null;
  analysis: GeminiAnalysis | null;
  error: string | null;
}

const INITIAL_STATE: AppState = {
  stage: 'landing',
  language: 'English',
  fileName: '',
  rowCount: 0,
  colCount: 0,
  processedData: null,
  analysis: null,
  error: null,
};

export default function App() {
  const [state, setState] = useState<AppState>(INITIAL_STATE);

  const runAnalysis = useCallback(
    async (rows: ParsedRow[], fileName: string, language: string) => {
      setState((s) => ({ ...s, stage: 'analyzing', error: null }));

      try {
        // Profile
        const profile = profileData(rows);

        // Clean
        const { rows: cleanedRows, actions: cleaningActions } = cleanData(rows, profile);

        // Aggregate
        const aggregations = computeAggregations(cleanedRows, profile);
        const metrics = computeMetrics(cleanedRows, profile);
        const confidenceScore = computeConfidenceScore(profile);

        const processedData: ProcessedData = {
          originalRowCount: rows.length,
          cleanedRows,
          profile,
          cleaningActions,
          aggregations,
          metrics,
          confidenceScore,
        };

        // Call Gemini
        const analysis = await analyzeWithGemini({
          fileName,
          profile,
          cleanedRows,
          cleaningActions,
          aggregations,
          metrics,
          language,
          confidenceScore,
        });

        setState((s) => ({
          ...s,
          stage: 'results',
          processedData,
          analysis,
          fileName,
          rowCount: cleanedRows.length,
          colCount: profile.colCount,
        }));
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'An unexpected error occurred. Please try again.';
        setState((s) => ({ ...s, stage: 'landing', error: msg }));
      }
    },
    []
  );

  const handleFileUpload = useCallback(
    async (file: File, language: string) => {
      const { rows, error } = await parseFile(file);
      if (error) {
        setState((s) => ({ ...s, error }));
        return;
      }
      if (rows.length === 0) {
        setState((s) => ({ ...s, error: 'This file has no data rows. Please check it and try again.' }));
        return;
      }
      setState((s) => ({
        ...s,
        fileName: file.name,
        rowCount: rows.length,
        colCount: Object.keys(rows[0] ?? {}).length,
        error: null,
      }));
      await runAnalysis(rows, file.name, language);
    },
    [runAnalysis]
  );

  const handleSampleData = useCallback(
    async (csvContent: string, datasetName: string, language: string) => {
      const rows = parseCsvString(csvContent);
      if (rows.length === 0) {
        setState((s) => ({ ...s, error: 'Could not load sample data. Please try again.' }));
        return;
      }
      setState((s) => ({
        ...s,
        fileName: datasetName,
        rowCount: rows.length,
        colCount: Object.keys(rows[0] ?? {}).length,
        error: null,
      }));
      await runAnalysis(rows, datasetName, language);
    },
    [runAnalysis]
  );

  const handleReset = useCallback(() => {
    setState(INITIAL_STATE);
  }, []);

  const handleLanguageChange = useCallback((language: string) => {
    setState((s) => ({ ...s, language }));
  }, []);

  if (state.stage === 'analyzing') {
    return <AnalyzingScreen />;
  }

  if (state.stage === 'results' && state.processedData && state.analysis) {
    return (
      <ResultsDashboard
        fileName={state.fileName}
        language={state.language}
        processedData={state.processedData}
        analysis={state.analysis}
        onReset={handleReset}
      />
    );
  }

  return (
    <Landing
      language={state.language}
      onLanguageChange={handleLanguageChange}
      onFileUpload={handleFileUpload}
      onSampleData={handleSampleData}
      error={state.error}
      onClearError={() => setState((s) => ({ ...s, error: null }))}
    />
  );
}

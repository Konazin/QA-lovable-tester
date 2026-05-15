import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { TestCase, BugReport, TestRun, TestResult, ProjectSettings, TestStatus, TestTemplate, TestCategory } from '../types';
import { defaultTemplates } from '../data/templates';

interface QAContextType {
  // Test Cases
  testCases: TestCase[];
  addTestCase: (tc: Omit<TestCase, 'id' | 'createdAt' | 'updatedAt'>) => void;
  updateTestCase: (id: string, updates: Partial<TestCase>) => void;
  deleteTestCase: (id: string) => void;
  updateTestCaseStatus: (id: string, status: TestStatus) => void;
  
  // Bug Reports
  bugs: BugReport[];
  addBug: (bug: Omit<BugReport, 'id' | 'createdAt' | 'status'>) => void;
  updateBug: (id: string, updates: Partial<BugReport>) => void;
  deleteBug: (id: string) => void;
  
  // Test Runs
  testRuns: TestRun[];
  startTestRun: (name: string, description: string, testCaseIds: string[]) => string;
  updateTestResult: (runId: string, testCaseId: string, result: Partial<TestResult>) => void;
  completeTestRun: (runId: string) => void;
  
  // Templates
  templates: TestTemplate[];
  applyTemplate: (templateId: string) => void;
  
  // Settings
  settings: ProjectSettings;
  updateSettings: (updates: Partial<ProjectSettings>) => void;
  
  // Stats
  getStats: () => {
    total: number;
    passed: number;
    failed: number;
    skipped: number;
    pending: number;
    passRate: number;
    totalBugs: number;
    criticalBugs: number;
  };
}

const QAContext = createContext<QAContextType | undefined>(undefined);

const STORAGE_KEY = 'lovable-qa-data';

interface StorageData {
  testCases: TestCase[];
  bugs: BugReport[];
  testRuns: TestRun[];
  settings: ProjectSettings;
}

const defaultSettings: ProjectSettings = {
  projectName: 'Meu Projeto Lovable',
  projectUrl: '',
  defaultSeverity: 'medium',
  autoSave: true,
};

export function QAProvider({ children }: { children: ReactNode }) {
  const [testCases, setTestCases] = useState<TestCase[]>([]);
  const [bugs, setBugs] = useState<BugReport[]>([]);
  const [testRuns, setTestRuns] = useState<TestRun[]>([]);
  const [settings, setSettings] = useState<ProjectSettings>(defaultSettings);
  const [templates] = useState<TestTemplate[]>(defaultTemplates);

  // Load from localStorage
  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const data: StorageData = JSON.parse(saved);
        setTestCases(data.testCases || []);
        setBugs(data.bugs || []);
        setTestRuns(data.testRuns || []);
        setSettings(data.settings || defaultSettings);
      } catch {
        console.error('Failed to load saved data');
      }
    }
  }, []);

  // Save to localStorage
  useEffect(() => {
    if (settings.autoSave) {
      const data: StorageData = { testCases, bugs, testRuns, settings };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    }
  }, [testCases, bugs, testRuns, settings]);

  const addTestCase = (tc: Omit<TestCase, 'id' | 'createdAt' | 'updatedAt'>) => {
    const now = new Date().toISOString();
    const newTc: TestCase = {
      ...tc,
      id: uuidv4(),
      createdAt: now,
      updatedAt: now,
    };
    setTestCases(prev => [...prev, newTc]);
  };

  const updateTestCase = (id: string, updates: Partial<TestCase>) => {
    setTestCases(prev =>
      prev.map(tc =>
        tc.id === id ? { ...tc, ...updates, updatedAt: new Date().toISOString() } : tc
      )
    );
  };

  const deleteTestCase = (id: string) => {
    setTestCases(prev => prev.filter(tc => tc.id !== id));
  };

  const updateTestCaseStatus = (id: string, status: TestStatus) => {
    updateTestCase(id, { status });
  };

  const addBug = (bug: Omit<BugReport, 'id' | 'createdAt' | 'status'>) => {
    const newBug: BugReport = {
      ...bug,
      id: uuidv4(),
      createdAt: new Date().toISOString(),
      status: 'open',
    };
    setBugs(prev => [...prev, newBug]);
  };

  const updateBug = (id: string, updates: Partial<BugReport>) => {
    setBugs(prev => prev.map(b => b.id === id ? { ...b, ...updates } : b));
  };

  const deleteBug = (id: string) => {
    setBugs(prev => prev.filter(b => b.id !== id));
  };

  const startTestRun = (name: string, description: string, testCaseIds: string[]): string => {
    const runId = uuidv4();
    const newRun: TestRun = {
      id: runId,
      name,
      description,
      testCases: testCaseIds,
      startedAt: new Date().toISOString(),
      status: 'running',
      results: [],
    };
    setTestRuns(prev => [...prev, newRun]);
    return runId;
  };

  const updateTestResult = (runId: string, testCaseId: string, result: Partial<TestResult>) => {
    setTestRuns(prev =>
      prev.map(run => {
        if (run.id !== runId) return run;
        const existingIdx = run.results.findIndex(r => r.testCaseId === testCaseId);
        const newResult: TestResult = {
          testCaseId,
          status: result.status || 'pending',
          executedAt: new Date().toISOString(),
          notes: result.notes,
          duration: result.duration,
        };
        const newResults = [...run.results];
        if (existingIdx >= 0) {
          newResults[existingIdx] = { ...newResults[existingIdx], ...newResult };
        } else {
          newResults.push(newResult);
        }
        return { ...run, results: newResults };
      })
    );
  };

  const completeTestRun = (runId: string) => {
    setTestRuns(prev =>
      prev.map(run =>
        run.id === runId
          ? { ...run, status: 'completed', completedAt: new Date().toISOString() }
          : run
      )
    );
  };

  const applyTemplate = (templateId: string) => {
    const template = templates.find(t => t.id === templateId);
    if (!template) return;
    
    const now = new Date().toISOString();
    const newCases: TestCase[] = template.testCases.map(tc => ({
      ...tc,
      id: uuidv4(),
      status: 'pending' as TestStatus,
      createdAt: now,
      updatedAt: now,
      templateId: template.id,
      steps: tc.steps.map(step => ({
        ...step,
        id: uuidv4(),
        status: 'pending' as TestStatus,
      })),
    }));
    
    setTestCases(prev => [...prev, ...newCases]);
  };

  const updateSettings = (updates: Partial<ProjectSettings>) => {
    setSettings(prev => ({ ...prev, ...updates }));
  };

  const getStats = () => {
    const total = testCases.length;
    const passed = testCases.filter(tc => tc.status === 'pass').length;
    const failed = testCases.filter(tc => tc.status === 'fail').length;
    const skipped = testCases.filter(tc => tc.status === 'skip').length;
    const pending = testCases.filter(tc => tc.status === 'pending').length;
    const passRate = total > 0 ? Math.round((passed / total) * 100) : 0;
    const totalBugs = bugs.length;
    const criticalBugs = bugs.filter(b => b.severity === 'critical' && b.status !== 'closed').length;

    return { total, passed, failed, skipped, pending, passRate, totalBugs, criticalBugs };
  };

  return (
    <QAContext.Provider
      value={{
        testCases,
        addTestCase,
        updateTestCase,
        deleteTestCase,
        updateTestCaseStatus,
        bugs,
        addBug,
        updateBug,
        deleteBug,
        testRuns,
        startTestRun,
        updateTestResult,
        completeTestRun,
        templates,
        applyTemplate,
        settings,
        updateSettings,
        getStats,
      }}
    >
      {children}
    </QAContext.Provider>
  );
}

export function useQA() {
  const context = useContext(QAContext);
  if (!context) {
    throw new Error('useQA must be used within a QAProvider');
  }
  return context;
}

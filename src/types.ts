export type TestStatus = 'pass' | 'fail' | 'skip' | 'pending' | 'running';
export type Severity = 'critical' | 'high' | 'medium' | 'low';
export type TestCategory = 
  | 'authentication'
  | 'crud'
  | 'payments'
  | 'ui-ux'
  | 'api'
  | 'performance'
  | 'security'
  | 'responsive'
  | 'accessibility'
  | 'integration'
  | 'custom';

export interface TestCase {
  id: string;
  title: string;
  description: string;
  category: TestCategory;
  severity: Severity;
  steps: TestStep[];
  expectedResults: string;
  status: TestStatus;
  createdAt: string;
  updatedAt: string;
  tags: string[];
  templateId?: string;
}

export interface TestStep {
  id: string;
  order: number;
  action: string;
  expectedResult: string;
  status: TestStatus;
  notes?: string;
}

export interface BugReport {
  id: string;
  title: string;
  description: string;
  severity: Severity;
  testCaseId?: string;
  stepsToReproduce: string;
  actualResult: string;
  expectedResult: string;
  screenshot?: string;
  status: 'open' | 'in-progress' | 'resolved' | 'closed';
  createdAt: string;
  assignedTo?: string;
}

export interface TestRun {
  id: string;
  name: string;
  description: string;
  testCases: string[];
  startedAt: string;
  completedAt?: string;
  status: 'running' | 'completed' | 'aborted';
  results: TestResult[];
}

export interface TestResult {
  testCaseId: string;
  status: TestStatus;
  executedAt: string;
  notes?: string;
  duration?: number;
}

export interface TestTemplate {
  id: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  category: TestCategory;
  testCases: Omit<TestCase, 'id' | 'createdAt' | 'updatedAt' | 'status'>[];
}

export interface ProjectSettings {
  projectName: string;
  projectUrl: string;
  lovableProjectId?: string;
  defaultSeverity: Severity;
  autoSave: boolean;
}

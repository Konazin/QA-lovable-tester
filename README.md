# QA Platform

Professional quality assurance testing platform for modern web applications. Provides test case management, automated security scanning, visual analysis, accessibility auditing, and comprehensive reporting — all in a single interface.

## Features

### Test Management

- **Test Plans** — organize by modules, sprints, releases
- **Test Cases** — full CRUD with versioning, tags, reusable steps, and templates
- **Test Execution** — manual, step-by-step runner with progress tracking
- **Test Suites** — group by functionality, risk, regression, smoke tests

### Automated Security Testing

- **XSS Detection** — reflected and stored injection with real payloads
- **SQL Injection** — parameter scanning with common injection patterns
- **CORS Misconfiguration** — wildcard origin and credential exposure checks
- **Path Traversal** — directory traversal and sensitive file access attempts
- **Open Redirect** — unvalidated redirect parameter testing
- **Security Headers** — CSP, HSTS, X-Frame-Options, X-Content-Type-Options
- **SSL/TLS** — HTTPS enforcement and redirect validation
- **Sensitive File Exposure** — `.env`, `.git`, `package.json`, admin panels

### Visual & UI Analysis

- **Color Contrast** — WCAG AA compliance checking (≥4.5:1 text ratio)
- **Font Consistency** — detect excessive font families
- **Alt Text Audit** — missing image alternative text detection
- **Broken Links** — internal link validation
- **Button Labels** — unlabeled button and accessibility check
- **Z-index Overlap** — overlapping element detection

### Accessibility (WCAG 2.1)

- **Heading Hierarchy** — proper h1→h2→h3 structure validation
- **Form Labels** — input/textarea/select label association
- **Focus Visibility** — outline: none anti-pattern detection
- **ARIA Landmarks** — main, nav, header, footer presence check
- **Tab Order** — tabindex > 0 detection
- **Viewport Meta** — mobile viewport configuration

### Responsiveness

- **Horizontal Overflow** — unintended scroll detection
- **Touch Targets** — minimum 44x44px sizing check
- **Media Queries** — responsive breakpoint coverage
- **Theme Color** — mobile theme-color meta tag

### Performance

- **Core Web Vitals** — LCP, TTFB measurement
- **Blocking Scripts** — async/defer attribute validation
- **Image Optimization** — lazy loading and format detection
- **Cache Headers** — Cache-Control, ETag validation
- **Resource Count** — total requests and payload size analysis

### Integrity & SEO

- **Favicon** — icon presence validation
- **Open Graph** — social sharing meta tags
- **robots.txt** — exposure and sensitive path scanning

### Bug Tracking

- **Bug Reports** — severity, priority, status workflow
- **Auto-Creation** — critical/high severity results auto-create tickets
- **Evidence** — payload details, response info, reproduction steps

### Reporting

- **Dashboard** — coverage overview, pass/fail ratios, category breakdown
- **Category Analytics** — per-category pass rates and trends
- **Export** — CSV and JSON export for test results and bug reports
- **Execution History** — previous run tracking with results

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | React 18 + TypeScript |
| Build | Vite 5 |
| Routing | React Router 6 |
| UI | Bootstrap 5 + react-bootstrap |
| Charts | Chart.js + react-chartjs-2 |
| Icons | react-icons (Font Awesome) |
| Dates | date-fns |
| Storage | localStorage (browser) |

## Getting Started

### Prerequisites

- Node.js 18+
- npm or pnpm

### Installation

```bash
npm install
npm run dev
```

The application starts at `http://localhost:5173`.

### Build

```bash
npm run build
```

Production output is written to `dist/`.

## Usage

### 1. Import Templates

Start by importing pre-built test templates from the Templates page:

- Authentication & Login (5 cases)
- CRUD & Forms (4 cases)
- Payments & Checkout (3 cases)
- UI/UX & Design (2 cases)
- Responsiveness & Mobile (2 cases)
- API & Integration (2 cases)
- Security (2 cases)
- Performance (1 case)
- Accessibility (1 case)

### 2. Execute Manual Tests

Use the Test Runner to execute test cases step-by-step:

1. Select test cases to include in the run
2. Follow each step and mark pass/fail/skip
3. Failed tests can auto-create bug reports
4. View results on the dashboard

### 3. Run Automated Tests

Enter your application URL and run automated security and quality scans:

1. Navigate to Automated Tests
2. Enter the target URL
3. Select test categories (Security, UI, Accessibility, etc.)
4. Click Execute
5. Review results grouped by category
6. Critical findings auto-create bug reports

## Project Structure

```
src/
├── components/          # Shared UI components
│   └── Sidebar.tsx
├── context/             # React context for state management
│   └── QAContext.tsx
├── data/                # Static data and templates
│   └── templates.ts
├── pages/               # Page components
│   ├── Dashboard.tsx
│   ├── TestCases.tsx
│   ├── TestRunner.tsx
│   ├── AutoTests.tsx
│   ├── Bugs.tsx
│   ├── Templates.tsx
│   ├── Reports.tsx
│   └── Settings.tsx
├── services/            # Business logic
│   └── autoTests.ts     # Automated test engine
├── types.ts             # TypeScript type definitions
├── index.css            # Global styles (dark theme)
├── App.tsx              # Router and layout
└── main.tsx             # Entry point
```

## Data Persistence

All data (test cases, bugs, test runs, settings) is stored in browser `localStorage`. Backups can be exported and imported as JSON from Settings.

## Architecture

### State Management

Single React context (`QAContext`) manages all application state:

- Test cases (CRUD, status updates)
- Bug reports (creation, status workflow)
- Test runs (execution tracking, results)
- Templates (import into test cases)
- Settings (project config, preferences)

### Automated Test Engine

The `autoTests.ts` service implements a proxy-based HTTP scanning engine:

1. Direct fetch attempt (CORS-enabled servers)
2. Fallback to CORS proxies (corsproxy.io, allorigins, codetabs)
3. DOMParser-based HTML analysis for visual/accessibility tests
4. Pattern matching for security vulnerability detection
5. Result normalization into a unified `AutoTestResult` format

### CORS Handling

Cross-origin requests use a multi-proxy fallback strategy to bypass browser restrictions when the target server doesn't provide CORS headers.

## License

MIT

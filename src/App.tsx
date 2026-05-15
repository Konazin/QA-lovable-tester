import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { QAProvider } from './context/QAContext';
import Sidebar from './components/Sidebar';
import Dashboard from './pages/Dashboard';
import TestCases from './pages/TestCases';
import TestRunner from './pages/TestRunner';
import Bugs from './pages/Bugs';
import Templates from './pages/Templates';
import Reports from './pages/Reports';
import Settings from './pages/Settings';
import AutoTests from './pages/AutoTests';

export default function App() {
  return (
    <QAProvider>
      <BrowserRouter>
        <Sidebar />
        <main className="main-content">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/test-cases" element={<TestCases />} />
            <Route path="/test-runner" element={<TestRunner />} />
            <Route path="/auto-tests" element={<AutoTests />} />
            <Route path="/bugs" element={<Bugs />} />
            <Route path="/templates" element={<Templates />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/settings" element={<Settings />} />
          </Routes>
        </main>
      </BrowserRouter>
    </QAProvider>
  );
}

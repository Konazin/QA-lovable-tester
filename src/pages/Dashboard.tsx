import { useQA } from '../context/QAContext';
import { FaCheckCircle, FaTimesCircle, FaForward, FaClock, FaBug, FaExclamationTriangle, FaPlay } from 'react-icons/fa';
import { Chart as ChartJS, ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement, Title } from 'chart.js';
import { Doughnut, Bar } from 'react-chartjs-2';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement, Title);

export default function Dashboard() {
  const { testCases, bugs, testRuns, getStats } = useQA();
  const stats = getStats();

  const doughnutData = {
    labels: ['Passou', 'Falhou', 'Pulou', 'Pendente'],
    datasets: [
      {
        data: [stats.passed, stats.failed, stats.skipped, stats.pending],
        backgroundColor: ['#00b894', '#e17055', '#fdcb6e', '#74b9ff'],
        borderWidth: 0,
      },
    ],
  };

  const recentRuns = [...testRuns].sort((a, b) => 
    new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime()
  ).slice(0, 5);

  const criticalBugs = bugs.filter(b => b.severity === 'critical' && b.status !== 'closed');

  return (
    <div>
      <div className="page-header">
        <h1>Dashboard</h1>
        <p>Visão geral da qualidade do seu projeto Lovable</p>
      </div>

      {/* Stats Cards */}
      <div className="row g-4 mb-4">
        <div className="col-md-3">
          <div className="stat-card">
            <div className="stat-icon" style={{ background: 'rgba(108, 92, 231, 0.1)', color: '#6c5ce7' }}>
              <FaCheckCircle />
            </div>
            <div className="stat-value" style={{ color: '#00b894' }}>{stats.passed}</div>
            <div className="stat-label">Testes Aprovados</div>
          </div>
        </div>
        <div className="col-md-3">
          <div className="stat-card">
            <div className="stat-icon" style={{ background: 'rgba(225, 112, 85, 0.1)', color: '#e17055' }}>
              <FaTimesCircle />
            </div>
            <div className="stat-value" style={{ color: '#e17055' }}>{stats.failed}</div>
            <div className="stat-label">Testes Falharam</div>
          </div>
        </div>
        <div className="col-md-3">
          <div className="stat-card">
            <div className="stat-icon" style={{ background: 'rgba(116, 185, 255, 0.1)', color: '#74b9ff' }}>
              <FaClock />
            </div>
            <div className="stat-value" style={{ color: '#0984e3' }}>{stats.pending}</div>
            <div className="stat-label">Pendentes</div>
          </div>
        </div>
        <div className="col-md-3">
          <div className="stat-card">
            <div className="stat-icon" style={{ background: 'rgba(214, 48, 49, 0.1)', color: '#d63031' }}>
              <FaBug />
            </div>
            <div className="stat-value" style={{ color: '#d63031' }}>{stats.criticalBugs}</div>
            <div className="stat-label">Bugs Críticos</div>
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="row g-4 mb-4">
        <div className="col-md-4">
          <div className="chart-container">
            <h5 className="mb-3">Distribuição de Status</h5>
            <div style={{ maxWidth: '250px', margin: '0 auto' }}>
              <Doughnut data={doughnutData} options={{ cutout: '65%' }} />
            </div>
            <div className="text-center mt-3">
              <span className="badge bg-success fs-6">{stats.passRate}%</span>
              <div className="text-muted small mt-1">Taxa de Aprovação</div>
            </div>
          </div>
        </div>
        <div className="col-md-8">
          <div className="chart-container">
            <h5 className="mb-3">Progresso por Categoria</h5>
            <Bar
              data={{
                labels: ['Auth', 'CRUD', 'Payments', 'UI/UX', 'API', 'Security', 'Performance', 'Responsive', 'A11y'],
                datasets: [
                  {
                    label: 'Passou',
                    data: [
                      testCases.filter(tc => tc.category === 'authentication' && tc.status === 'pass').length,
                      testCases.filter(tc => tc.category === 'crud' && tc.status === 'pass').length,
                      testCases.filter(tc => tc.category === 'payments' && tc.status === 'pass').length,
                      testCases.filter(tc => tc.category === 'ui-ux' && tc.status === 'pass').length,
                      testCases.filter(tc => tc.category === 'api' && tc.status === 'pass').length,
                      testCases.filter(tc => tc.category === 'security' && tc.status === 'pass').length,
                      testCases.filter(tc => tc.category === 'performance' && tc.status === 'pass').length,
                      testCases.filter(tc => tc.category === 'responsive' && tc.status === 'pass').length,
                      testCases.filter(tc => tc.category === 'accessibility' && tc.status === 'pass').length,
                    ],
                    backgroundColor: '#00b894',
                  },
                  {
                    label: 'Falhou',
                    data: [
                      testCases.filter(tc => tc.category === 'authentication' && tc.status === 'fail').length,
                      testCases.filter(tc => tc.category === 'crud' && tc.status === 'fail').length,
                      testCases.filter(tc => tc.category === 'payments' && tc.status === 'fail').length,
                      testCases.filter(tc => tc.category === 'ui-ux' && tc.status === 'fail').length,
                      testCases.filter(tc => tc.category === 'api' && tc.status === 'fail').length,
                      testCases.filter(tc => tc.category === 'security' && tc.status === 'fail').length,
                      testCases.filter(tc => tc.category === 'performance' && tc.status === 'fail').length,
                      testCases.filter(tc => tc.category === 'responsive' && tc.status === 'fail').length,
                      testCases.filter(tc => tc.category === 'accessibility' && tc.status === 'fail').length,
                    ],
                    backgroundColor: '#e17055',
                  },
                ],
              }}
              options={{
                responsive: true,
                plugins: {
                  legend: { position: 'top' as const },
                },
                scales: {
                  x: { stacked: true },
                  y: { stacked: true, beginAtZero: true },
                },
              }}
            />
          </div>
        </div>
      </div>

      {/* Recent Runs & Critical Bugs */}
      <div className="row g-4">
        <div className="col-md-6">
          <div className="chart-container">
            <h5 className="mb-3">Execuções Recentes</h5>
            {recentRuns.length === 0 ? (
              <div className="empty-state">
                <FaPlay />
                <p>Nenhuma execução ainda</p>
              </div>
            ) : (
              <div>
                {recentRuns.map(run => {
                  const passed = run.results.filter(r => r.status === 'pass').length;
                  const total = run.testCases.length;
                  const pct = total > 0 ? Math.round((passed / total) * 100) : 0;
                  return (
                    <div key={run.id} className="d-flex justify-content-between align-items-center py-2 border-bottom">
                      <div>
                        <div className="fw-bold">{run.name}</div>
                        <small className="text-muted">
                          {format(new Date(run.startedAt), "dd 'de' MMM 'às' HH:mm", { locale: ptBR })}
                        </small>
                      </div>
                      <div className="text-end">
                        <span className={`badge ${run.status === 'completed' ? 'bg-success' : 'bg-warning'}`}>
                          {run.status === 'completed' ? 'Completo' : 'Em progresso'}
                        </span>
                        <div className="small text-muted">{passed}/{total} ({pct}%)</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
        <div className="col-md-6">
          <div className="chart-container">
            <h5 className="mb-3">
              <FaExclamationTriangle className="text-danger me-2" />
              Bugs Críticos Abertos
            </h5>
            {criticalBugs.length === 0 ? (
              <div className="empty-state">
                <FaCheckCircle style={{ color: '#00b894' }} />
                <p>Nenhum bug crítico aberto!</p>
              </div>
            ) : (
              <div>
                {criticalBugs.map(bug => (
                  <div key={bug.id} className="py-2 border-bottom">
                    <div className="fw-bold text-danger">{bug.title}</div>
                    <small className="text-muted">{bug.description.substring(0, 80)}...</small>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

import { useState } from 'react';
import { useQA } from '../context/QAContext';
import { FaDownload, FaChartPie, FaFileCsv, FaFileCode } from 'react-icons/fa';
import { Card, Row, Col, Button, Table, Badge, Form } from 'react-bootstrap';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

const categoryLabels: Record<string, string> = {
  authentication: 'Autenticação',
  crud: 'CRUD',
  payments: 'Pagamentos',
  'ui-ux': 'UI/UX',
  api: 'API',
  performance: 'Performance',
  security: 'Segurança',
  responsive: 'Responsivo',
  accessibility: 'Acessibilidade',
  integration: 'Integração',
  custom: 'Customizado',
};

export default function Reports() {
  const { testCases, bugs, testRuns, getStats } = useQA();
  const stats = getStats();
  const [exportFormat, setExportFormat] = useState<'csv' | 'json'>('csv');

  const exportToCSV = () => {
    const headers = ['ID', 'Título', 'Categoria', 'Severidade', 'Status', 'Tags', 'Data Criação'];
    const rows = testCases.map(tc => [
      tc.id,
      `"${tc.title}"`,
      categoryLabels[tc.category] || tc.category,
      tc.severity,
      tc.status,
      tc.tags.join('; '),
      format(new Date(tc.createdAt), 'dd/MM/yyyy HH:mm', { locale: ptBR }),
    ]);

    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    downloadFile(csv, 'relatorio-testes.csv', 'text/csv');
  };

  const exportToJSON = () => {
    const data = {
      exportedAt: new Date().toISOString(),
      summary: stats,
      testCases: testCases.map(tc => ({
        ...tc,
        categoryLabel: categoryLabels[tc.category] || tc.category,
      })),
      bugs: bugs,
      testRuns: testRuns,
    };
    const json = JSON.stringify(data, null, 2);
    downloadFile(json, 'relatorio-testes.json', 'application/json');
  };

  const exportBugsCSV = () => {
    const headers = ['ID', 'Título', 'Severidade', 'Status', 'Data', 'Descrição'];
    const rows = bugs.map(b => [
      b.id,
      `"${b.title}"`,
      b.severity,
      b.status,
      format(new Date(b.createdAt), 'dd/MM/yyyy HH:mm', { locale: ptBR }),
      `"${b.description}"`,
    ]);

    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    downloadFile(csv, 'relatorio-bugs.csv', 'text/csv');
  };

  const downloadFile = (content: string, filename: string, type: string) => {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Category breakdown
  const categories = [...new Set(testCases.map(tc => tc.category))];

  return (
    <div>
      <div className="page-header">
        <h1>Relatórios</h1>
        <p>Exporte e analise os resultados dos testes</p>
      </div>

      {/* Summary Stats */}
      <Row className="g-4 mb-4">
        <Col md={3}>
          <Card className="border-0 shadow-sm text-center">
            <Card.Body>
              <h2 className="text-primary">{stats.total}</h2>
              <p className="text-muted mb-0">Total de Testes</p>
            </Card.Body>
          </Card>
        </Col>
        <Col md={3}>
          <Card className="border-0 shadow-sm text-center">
            <Card.Body>
              <h2 className="text-success">{stats.passRate}%</h2>
              <p className="text-muted mb-0">Taxa de Aprovação</p>
            </Card.Body>
          </Card>
        </Col>
        <Col md={3}>
          <Card className="border-0 shadow-sm text-center">
            <Card.Body>
              <h2 className="text-danger">{stats.totalBugs}</h2>
              <p className="text-muted mb-0">Total de Bugs</p>
            </Card.Body>
          </Card>
        </Col>
        <Col md={3}>
          <Card className="border-0 shadow-sm text-center">
            <Card.Body>
              <h2 className="text-info">{testRuns.length}</h2>
              <p className="text-muted mb-0">Execuções</p>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Export Section */}
      <Card className="mb-4 border-0 shadow-sm">
        <Card.Header className="bg-white">
          <h5 className="mb-0"><FaDownload className="me-2" /> Exportar Relatórios</h5>
        </Card.Header>
        <Card.Body>
          <Row className="g-3">
            <Col md={6}>
              <h6>Test Cases</h6>
              <p className="text-muted small">Exporte todos os casos de teste com status e detalhes</p>
              <div className="d-flex gap-2">
                <Button variant="outline-primary" onClick={exportToCSV}>
                  <FaFileCsv className="me-2" /> CSV
                </Button>
                <Button variant="outline-primary" onClick={exportToJSON}>
                  <FaFileCode className="me-2" /> JSON
                </Button>
              </div>
            </Col>
            <Col md={6}>
              <h6>Bugs</h6>
              <p className="text-muted small">Exporte todos os bugs reportados com severidade e status</p>
              <Button variant="outline-danger" onClick={exportBugsCSV}>
                <FaFileCsv className="me-2" /> Exportar Bugs CSV
              </Button>
            </Col>
          </Row>
        </Card.Body>
      </Card>

      {/* Category Breakdown */}
      <Card className="mb-4 border-0 shadow-sm">
        <Card.Header className="bg-white">
          <h5 className="mb-0"><FaChartPie className="me-2" /> Resumo por Categoria</h5>
        </Card.Header>
        <Card.Body>
          {categories.length === 0 ? (
            <p className="text-muted text-center">Nenhum teste cadastrado ainda</p>
          ) : (
            <Table responsive className="report-table">
              <thead>
                <tr>
                  <th>Categoria</th>
                  <th>Total</th>
                  <th>Aprovados</th>
                  <th>Falharam</th>
                  <th>Pendentes</th>
                  <th>Taxa de Aprovação</th>
                </tr>
              </thead>
              <tbody>
                {categories.map(cat => {
                  const catTests = testCases.filter(tc => tc.category === cat);
                  const total = catTests.length;
                  const passed = catTests.filter(tc => tc.status === 'pass').length;
                  const failed = catTests.filter(tc => tc.status === 'fail').length;
                  const pending = catTests.filter(tc => tc.status === 'pending').length;
                  const rate = total > 0 ? Math.round((passed / total) * 100) : 0;

                  return (
                    <tr key={cat}>
                      <td><strong>{categoryLabels[cat] || cat}</strong></td>
                      <td>{total}</td>
                      <td><span className="text-success">{passed}</span></td>
                      <td><span className="text-danger">{failed}</span></td>
                      <td><span className="text-info">{pending}</span></td>
                      <td>
                        <Badge bg={rate >= 80 ? 'success' : rate >= 50 ? 'warning' : 'danger'}>
                          {rate}%
                        </Badge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </Table>
          )}
        </Card.Body>
      </Card>

      {/* Severity Distribution */}
      <Card className="mb-4 border-0 shadow-sm">
        <Card.Header className="bg-white">
          <h5 className="mb-0">Distribuição por Severidade</h5>
        </Card.Header>
        <Card.Body>
          <Table responsive className="report-table">
            <thead>
              <tr>
                <th>Severidade</th>
                <th>Testes</th>
                <th>Bugs Abertos</th>
              </tr>
            </thead>
            <tbody>
              {(['critical', 'high', 'medium', 'low'] as const).map(sev => {
                const testCount = testCases.filter(tc => tc.severity === sev).length;
                const bugCount = bugs.filter(b => b.severity === sev && b.status !== 'closed').length;
                const dotColors: Record<string, string> = { critical: '#dc3545', high: '#fd7e14', medium: '#ffc107', low: '#198754' };
                return (
                  <tr key={sev}>
                    <td><span style={{ display: 'inline-block', width: '10px', height: '10px', borderRadius: '50%', background: dotColors[sev], marginRight: '8px' }} /><strong>{sev.charAt(0).toUpperCase() + sev.slice(1)}</strong></td>
                    <td>{testCount}</td>
                    <td>{bugCount > 0 ? <Badge bg="danger">{bugCount} abertos</Badge> : <Badge bg="success">Nenhum</Badge>}</td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        </Card.Body>
      </Card>

      {/* Test Runs History */}
      <Card className="border-0 shadow-sm">
        <Card.Header className="bg-white">
          <h5 className="mb-0">Histórico de Execuções</h5>
        </Card.Header>
        <Card.Body>
          {testRuns.length === 0 ? (
            <p className="text-muted text-center">Nenhuma execução registrada</p>
          ) : (
            <Table responsive className="report-table">
              <thead>
                <tr>
                  <th>Nome</th>
                  <th>Início</th>
                  <th>Status</th>
                  <th>Resultados</th>
                </tr>
              </thead>
              <tbody>
                {[...testRuns]
                  .sort((a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime())
                  .map(run => {
                    const passed = run.results.filter(r => r.status === 'pass').length;
                    const failed = run.results.filter(r => r.status === 'fail').length;
                    const total = run.testCases.length;
                    return (
                      <tr key={run.id}>
                        <td>
                          <strong>{run.name}</strong>
                          {run.description && <div className="small text-muted">{run.description}</div>}
                        </td>
                        <td>
                          {format(new Date(run.startedAt), "dd 'de' MMM 'às' HH:mm", { locale: ptBR })}
                        </td>
                        <td>
                          <Badge bg={run.status === 'completed' ? 'success' : 'warning'}>
                            {run.status === 'completed' ? 'Completo' : 'Em progresso'}
                          </Badge>
                        </td>
                        <td>
                          <span className="text-success">{passed}✓</span>{' '}
                          <span className="text-danger">{failed}✗</span>{' '}
                          <span className="text-muted">({total} total)</span>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </Table>
          )}
        </Card.Body>
      </Card>
    </div>
  );
}

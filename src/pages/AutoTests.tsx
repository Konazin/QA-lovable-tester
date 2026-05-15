import { useState, useRef } from 'react';
import { useQA } from '../context/QAContext';
import { autoTestSuites, AutoTestResult } from '../services/autoTests';
import { FaPlay, FaSpinner, FaCheck, FaTimes, FaExclamationTriangle, FaDownload, FaSearch, FaArrowsAlt, FaBug } from 'react-icons/fa';
import { Card, Row, Col, Button, Badge, ProgressBar, Alert, Form, InputGroup, Collapse } from 'react-bootstrap';

const CATEGORY_GROUPS: Record<string, { name: string; icon: string; color: string }> = {
  security: { name: 'Segurança', icon: 'SEG', color: '#e17055' },
  headers: { name: 'Headers de Segurança', icon: 'HDR', color: '#6c5ce7' },
  ui: { name: 'UI / Pixel Perfect', icon: 'UI', color: '#a29bfe' },
  a11y: { name: 'Acessibilidade', icon: 'A11Y', color: '#00b894' },
  responsive: { name: 'Responsividade', icon: 'RESP', color: '#fdcb6e' },
  performance: { name: 'Performance', icon: 'PERF', color: '#00cec9' },
  integrity: { name: 'Integridade', icon: 'INT', color: '#636e72' },
};

const statusIcon = (status: AutoTestResult['status']) => {
  switch (status) {
    case 'pass': return <FaCheck style={{ color: '#00b894' }} />;
    case 'fail': return <FaTimes style={{ color: '#d63031' }} />;
    case 'warning': return <FaExclamationTriangle style={{ color: '#fdcb6e' }} />;
    case 'error': return <FaExclamationTriangle style={{ color: '#636e72' }} />;
  }
};

const severityBadge = (severity: AutoTestResult['severity']) => {
  const map = {
    critical: { bg: 'danger', label: 'Crítico' },
    high: { bg: 'warning', label: 'Alto' },
    medium: { bg: 'info', label: 'Médio' },
    low: { bg: 'secondary', label: 'Baixo' },
  };
  const { bg, label } = map[severity];
  return <Badge bg={bg}>{label}</Badge>;
};

export default function AutoTests() {
  const { settings, addBug } = useQA();
  const [targetUrl, setTargetUrl] = useState(settings.projectUrl || '');
  const corsProxy = undefined; // usa fallback de proxies interno
  const [running, setRunning] = useState(false);
  const [currentSuite, setCurrentSuite] = useState<string | null>(null);
  const [allResults, setAllResults] = useState<AutoTestResult[]>([]);
  const [completedSuites, setCompletedSuites] = useState<string[]>([]);
  const [expandedResults, setExpandedResults] = useState<Set<string>>(new Set());
  const [filterStatus, setFilterStatus] = useState<'all' | 'pass' | 'fail' | 'warning' | 'error'>('all');
  const [filterSeverity, setFilterSeverity] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSuites, setSelectedSuites] = useState<string[]>(autoTestSuites.map(s => s.id));
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set(Object.keys(CATEGORY_GROUPS)));

  const toggleCategory = (cat: string) => {
    setExpandedCategories(prev => {
      const next = new Set(prev);
      if (next.has(cat)) next.delete(cat);
      else next.add(cat);
      return next;
    });
  };

  const toggleSuite = (id: string) => {
    setSelectedSuites(prev =>
      prev.includes(id) ? prev.filter(s => s !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    const allSelected = selectedSuites.length === autoTestSuites.length;
    setSelectedSuites(allSelected ? [] : autoTestSuites.map(s => s.id));
  };

  const selectCategory = (cat: string) => {
    const catSuites = autoTestSuites.filter(s => s.categoryGroup === cat).map(s => s.id);
    const allSelected = catSuites.every(id => selectedSuites.includes(id));
    setSelectedSuites(prev =>
      allSelected ? prev.filter(id => !catSuites.includes(id)) : [...new Set([...prev, ...catSuites])]
    );
  };

  const toggleExpand = (id: string) => {
    setExpandedResults(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const expandAll = () => {
    if (expandedResults.size === filteredResults.length) {
      setExpandedResults(new Set());
    } else {
      setExpandedResults(new Set(filteredResults.map(r => r.name + r.category)));
    }
  };

  const runAll = async () => {
    if (!targetUrl.trim()) return;
    setRunning(true);
    setAllResults([]);
    setCompletedSuites([]);
    setCurrentSuite(null);

    const suitesToRun = autoTestSuites.filter(s => selectedSuites.includes(s.id));

    for (const suite of suitesToRun) {
      setCurrentSuite(suite.id);
      try {
        const results = await suite.run(targetUrl.replace(/\/+$/, ''), corsProxy);
        setAllResults(prev => [...prev, ...results]);
        setCompletedSuites(prev => [...prev, suite.id]);

        for (const r of results) {
          if (r.status === 'fail' && (r.severity === 'critical' || r.severity === 'high')) {
            addBug({
              title: `[AutoTest] ${r.name}`,
              description: r.detail,
              severity: r.severity,
              stepsToReproduce: `Teste automático: ${targetUrl}\nPayload: ${r.payload || 'N/A'}`,
              actualResult: r.detail,
              expectedResult: 'Teste deveria passar sem vulnerabilidades detectadas',
            });
          }
        }
      } catch (err: any) {
        setAllResults(prev => [...prev, {
          name: suite.name,
          category: suite.categoryGroup,
          status: 'error',
          severity: 'medium',
          detail: `Erro ao executar: ${err.message}`,
          duration: 0,
        }]);
        setCompletedSuites(prev => [...prev, suite.id]);
      }
    }

    setRunning(false);
    setCurrentSuite(null);
  };

  const exportResults = () => {
    const data = {
      exportedAt: new Date().toISOString(),
      targetUrl,
      totalTests: allResults.length,
      passed: allResults.filter(r => r.status === 'pass').length,
      failed: allResults.filter(r => r.status === 'fail').length,
      warnings: allResults.filter(r => r.status === 'warning').length,
      results: allResults,
    };
    const json = JSON.stringify(data, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `auto-test-results-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredResults = allResults.filter(r => {
    const matchStatus = filterStatus === 'all' || r.status === filterStatus;
    const matchSeverity = filterSeverity === 'all' || r.severity === filterSeverity;
    const matchSearch = searchTerm === '' ||
      r.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.detail.toLowerCase().includes(searchTerm.toLowerCase());
    return matchStatus && matchSeverity && matchSearch;
  });

  const summary = {
    total: allResults.length,
    passed: allResults.filter(r => r.status === 'pass').length,
    failed: allResults.filter(r => r.status === 'fail').length,
    warnings: allResults.filter(r => r.status === 'warning').length,
    errors: allResults.filter(r => r.status === 'error').length,
  };

  const totalSuites = autoTestSuites.length;
  const progress = totalSuites > 0 ? Math.round((completedSuites.length / totalSuites) * 100) : 0;

  const selectedCount = selectedSuites.length;

  // Group suites by category
  const groupedSuites = Object.entries(CATEGORY_GROUPS).map(([key, cat]) => ({
    ...cat,
    id: key,
    suites: autoTestSuites.filter(s => s.categoryGroup === key),
  }));

  return (
    <div>
      <div className="page-header">
        <h1>Testes Automáticos</h1>
        <p>Execute testes de segurança, UI, acessibilidade e qualidade contra seu projeto Lovable</p>
      </div>

      {/* URL Input & Controls */}
      <Card className="mb-4 border-0 shadow-sm">
        <Card.Body>
          <Row className="g-3 align-items-end">
            <Col md={6}>
              <Form.Group>
                <Form.Label><strong>URL do Projeto</strong></Form.Label>
                <Form.Control
                  value={targetUrl}
                  onChange={e => setTargetUrl(e.target.value)}
                  placeholder="https://meu-projeto.lovable.app"
                  disabled={running}
                />
                <Form.Text className="text-muted">
                  URL pública do seu projeto para testes reais
                </Form.Text>
              </Form.Group>
            </Col>
            <Col md={6} className="text-end">
              {!running ? (
                <Button
                  className="btn-lovable"
                  onClick={runAll}
                  disabled={!targetUrl.trim() || selectedCount === 0}
                >
                  <FaPlay className="me-2" />
                  Executar {selectedCount} Testes
                </Button>
              ) : (
                <Button variant="danger" onClick={() => { setRunning(false); setCurrentSuite(null); }}>
                  <FaTimes className="me-2" /> Abortar
                </Button>
              )}
            </Col>
          </Row>

          {/* Category Groups with Suite Selection */}
          <div className="mt-3">
            <Form.Check
              type="checkbox"
              label={`Selecionar todos (${autoTestSuites.length} suites)`}
              checked={selectedCount === autoTestSuites.length}
              onChange={toggleSelectAll}
              disabled={running}
              className="mb-3 fw-bold"
            />
            {groupedSuites.map(cat => {
              const catSelected = cat.suites.every(s => selectedSuites.includes(s.id));
              const catPartial = cat.suites.some(s => selectedSuites.includes(s.id)) && !catSelected;
              return (
                <div key={cat.id} className="mb-2">
                  <div
                    className="d-flex align-items-center gap-2 py-1 px-2 rounded"
                    style={{ background: '#f8f9fa', cursor: 'pointer' }}
                    onClick={() => !running && toggleCategory(cat.id)}
                  >
                    <span style={{ fontSize: '1.1rem' }}>{cat.icon}</span>
                    <strong style={{ color: cat.color }}>{cat.name}</strong>
                    <small className="text-muted">({cat.suites.length} testes)</small>
                    <Form.Check
                      type="checkbox"
                      checked={catSelected}
                      onChange={() => !running && selectCategory(cat.id)}
                      onClick={e => e.stopPropagation()}
                      disabled={running}
                    />
                    <span className="ms-auto text-muted small">
                      {expandedCategories.has(cat.id) ? '▲' : '▼'}
                    </span>
                  </div>
                  <Collapse in={expandedCategories.has(cat.id)}>
                    <div className="d-flex flex-wrap gap-2 ps-4 pt-1">
                      {cat.suites.map(suite => (
                        <Badge
                          key={suite.id}
                          bg={selectedSuites.includes(suite.id) ? 'primary' : 'light'}
                          text={selectedSuites.includes(suite.id) ? undefined : 'dark'}
                          style={{ cursor: running ? 'default' : 'pointer', padding: '6px 10px', fontSize: '0.8rem' }}
                          onClick={() => !running && toggleSuite(suite.id)}
                        >
                          {suite.icon} {suite.name}
                          {completedSuites.includes(suite.id) && ' ✓'}
                          {currentSuite === suite.id && ' ⏳'}
                        </Badge>
                      ))}
                    </div>
                  </Collapse>
                </div>
              );
            })}
          </div>
        </Card.Body>
      </Card>

      {/* Progress */}
      {running && (
        <Card className="mb-4 border-0 shadow-sm">
          <Card.Body>
            <div className="d-flex justify-content-between mb-2">
              <span className="fw-bold">
                <FaSpinner className="spin me-2" /> Executando testes...
              </span>
              <span>{progress}%</span>
            </div>
            <ProgressBar now={progress} style={{ height: '8px' }} />
            {currentSuite && (
              <small className="text-muted mt-2 d-block">
                Executando: {autoTestSuites.find(s => s.id === currentSuite)?.name}
              </small>
            )}
          </Card.Body>
        </Card>
      )}

      {/* Summary */}
      {allResults.length > 0 && (
        <>
          <Row className="g-3 mb-4">
            <Col md={2}>
              <Card className="border-0 shadow-sm text-center">
                <Card.Body>
                  <h3>{summary.total}</h3>
                  <small className="text-muted">Total</small>
                </Card.Body>
              </Card>
            </Col>
            <Col md={2}>
              <Card className="border-0 shadow-sm text-center">
                <Card.Body>
                  <h3 className="text-success">{summary.passed}</h3>
                  <small className="text-muted">Passou</small>
                </Card.Body>
              </Card>
            </Col>
            <Col md={2}>
              <Card className="border-0 shadow-sm text-center">
                <Card.Body>
                  <h3 className="text-danger">{summary.failed}</h3>
                  <small className="text-muted">Falhou</small>
                </Card.Body>
              </Card>
            </Col>
            <Col md={2}>
              <Card className="border-0 shadow-sm text-center">
                <Card.Body>
                  <h3 className="text-warning">{summary.warnings}</h3>
                  <small className="text-muted">Avisos</small>
                </Card.Body>
              </Card>
            </Col>
            <Col md={2}>
              <Card className="border-0 shadow-sm text-center">
                <Card.Body>
                  <h3 className="text-secondary">{summary.errors}</h3>
                  <small className="text-muted">Erros</small>
                </Card.Body>
              </Card>
            </Col>
            <Col md={2}>
              <Card className="border-0 shadow-sm text-center">
                <Card.Body>
                  <h3 className="text-primary">
                    {summary.total > 0 ? Math.round((summary.passed / summary.total) * 100) : 0}%
                  </h3>
                  <small className="text-muted">Score</small>
                </Card.Body>
              </Card>
            </Col>
          </Row>

          {/* Filters */}
          <Card className="mb-4 border-0 shadow-sm">
            <Card.Body>
              <Row className="g-3 align-items-center">
                <Col md={5}>
                  <InputGroup>
                    <InputGroup.Text><FaSearch /></InputGroup.Text>
                    <Form.Control
                      placeholder="Buscar resultados..."
                      value={searchTerm}
                      onChange={e => setSearchTerm(e.target.value)}
                    />
                  </InputGroup>
                </Col>
                <Col md={2}>
                  <Form.Select value={filterStatus} onChange={e => setFilterStatus(e.target.value as any)}>
                    <option value="all">Todos Status</option>
                    <option value="pass">Passou</option>
                    <option value="fail">Falhou</option>
                    <option value="warning">Aviso</option>
                    <option value="error">Erro</option>
                  </Form.Select>
                </Col>
                <Col md={2}>
                  <Form.Select value={filterSeverity} onChange={e => setFilterSeverity(e.target.value)}>
                    <option value="all">Todas Severidades</option>
                    <option value="critical">Crítico</option>
                    <option value="high">Alto</option>
                    <option value="medium">Médio</option>
                    <option value="low">Baixo</option>
                  </Form.Select>
                </Col>
                <Col md={3} className="text-end">
                  <Button variant="outline-secondary" size="sm" className="me-2" onClick={expandAll}>
                    <FaArrowsAlt className="me-1" /> {expandedResults.size === filteredResults.length ? 'Recolher' : 'Expandir'}
                  </Button>
                  <Button variant="outline-primary" size="sm" onClick={exportResults}>
                    <FaDownload className="me-1" /> Exportar
                  </Button>
                </Col>
              </Row>
            </Card.Body>
          </Card>

          {/* Results by Category */}
          {groupedSuites.map(cat => {
            const catResults = filteredResults.filter(r => r.category === cat.id || 
              (cat.id === 'security' && ['xss', 'sqli', 'cors', 'traversal', 'redirect', 'ssl'].includes(r.category)) ||
              (cat.id === 'headers' && r.category === 'headers') ||
              (cat.id === 'integrity' && ['exposure', 'og', 'favicon'].includes(r.category)));
            
            if (catResults.length === 0) return null;

            return (
              <div key={cat.id} className="mb-4">
                <h5 className="mb-3" style={{ color: cat.color }}>
                  {cat.icon} {cat.name} ({catResults.length})
                </h5>
                {catResults
                  .sort((a, b) => {
                    const order = { fail: 0, error: 1, warning: 2, pass: 3 };
                    return (order[a.status] || 3) - (order[b.status] || 3);
                  })
                  .map((result, idx) => {
                    const key = result.name + result.category + idx;
                    const isExpanded = expandedResults.has(key);
                    return (
                      <Card
                        key={idx}
                        className="mb-2 border-0 shadow-sm"
                        style={{ cursor: 'pointer', borderLeft: `4px solid ${
                          result.status === 'fail' ? '#d63031' :
                          result.status === 'warning' ? '#fdcb6e' :
                          result.status === 'error' ? '#636e72' : '#00b894'
                        }` }}
                        onClick={() => toggleExpand(key)}
                      >
                        <Card.Body className="py-2">
                          <div className="d-flex align-items-center gap-2">
                            <span className="fs-5">{statusIcon(result.status)}</span>
                            <div className="flex-grow-1">
                              <strong>{result.name}</strong>
                            </div>
                            {severityBadge(result.severity)}
                            <small className="text-muted ms-2">{result.duration}ms</small>
                            <span className={`ms-2 ${isExpanded ? 'text-primary' : 'text-muted'}`}>
                              {isExpanded ? '▲' : '▼'}
                            </span>
                          </div>
                          <Collapse in={isExpanded}>
                            <div className="mt-2 p-2 bg-light rounded">
                              <p className="mb-1">{result.detail}</p>
                              {result.payload && (
                                <div className="mb-1">
                                  <strong>Payload:</strong>
                                  <code className="d-block mt-1 p-1 bg-dark text-light rounded small">
                                    {result.payload}
                                  </code>
                                </div>
                              )}
                              {result.responseInfo && (
                                <small className="text-muted">
                                  <strong>Info:</strong> {result.responseInfo}
                                </small>
                              )}
                            </div>
                          </Collapse>
                        </Card.Body>
                      </Card>
                    );
                  })}
              </div>
            );
          })}
        </>
      )}

      {/* Suite Descriptions (when no results) */}
      {allResults.length === 0 && (
        <>
          {groupedSuites.map(cat => (
            <div key={cat.id} className="mb-4">
              <h5 className="mb-3" style={{ color: cat.color }}>
                {cat.icon} {cat.name}
              </h5>
              <Row className="g-3">
                {cat.suites.map(suite => (
                  <Col md={4} key={suite.id}>
                    <Card className="h-100 border-0 shadow-sm" style={{ borderTop: `3px solid ${suite.color}` }}>
                      <Card.Body>
                        <div className="d-flex align-items-center gap-2 mb-2">
                          <span style={{ fontSize: '1.5rem' }}>{suite.icon}</span>
                          <h6 className="mb-0">{suite.name}</h6>
                        </div>
                        <p className="text-muted small mb-2">{suite.description}</p>
                        <Badge bg={selectedSuites.includes(suite.id) ? 'success' : 'light'} text={selectedSuites.includes(suite.id) ? undefined : 'dark'}>
                          {selectedSuites.includes(suite.id) ? '✓ Selecionado' : 'Não selecionado'}
                        </Badge>
                      </Card.Body>
                    </Card>
                  </Col>
                ))}
              </Row>
            </div>
          ))}
        </>
      )}

      <style>{`
        .spin { animation: spin 1s linear infinite; }
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}

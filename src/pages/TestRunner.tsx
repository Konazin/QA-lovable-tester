import { useState } from 'react';
import { useQA } from '../context/QAContext';
import { TestCase, TestStatus } from '../types';
import { FaPlay, FaCheck, FaTimes, FaForward, FaBug, FaSave, FaStopCircle } from 'react-icons/fa';
import {
  Button, Form, Card, Badge, Row, Col, Modal, ListGroup, ProgressBar, Alert
} from 'react-bootstrap';

export default function TestRunner() {
  const { testCases, updateTestCaseStatus, startTestRun, updateTestResult, completeTestRun, addBug } = useQA();
  const [showStartModal, setShowStartModal] = useState(false);
  const [activeRun, setActiveRun] = useState<string | null>(null);
  const [runName, setRunName] = useState('');
  const [runDescription, setRunDescription] = useState('');
  const [selectedCases, setSelectedCases] = useState<string[]>([]);
  const [currentStep, setCurrentStep] = useState(0);
  const [showBugModal, setShowBugModal] = useState(false);
  const [bugTitle, setBugTitle] = useState('');
  const [bugDescription, setBugDescription] = useState('');
  const [bugSeverity, setBugSeverity] = useState<'critical' | 'high' | 'medium' | 'low'>('medium');
  const [bugTestCaseId, setBugTestCaseId] = useState('');

  const pendingCases = testCases.filter(tc => tc.status === 'pending' || tc.status === 'running');
  const availableCases = testCases.filter(tc => tc.status !== 'pass');

  const startRun = () => {
    if (selectedCases.length === 0 || !runName.trim()) return;
    const runId = startTestRun(runName, runDescription, selectedCases);
    setActiveRun(runId);
    setCurrentStep(0);
    setShowStartModal(false);
  };

  const selectAll = () => {
    setSelectedCases(availableCases.map(tc => tc.id));
  };

  const toggleCase = (id: string) => {
    setSelectedCases(prev =>
      prev.includes(id) ? prev.filter(c => c !== id) : [...prev, id]
    );
  };

  const currentTestCase = activeRun
    ? testCases.find(tc => tc.id === selectedCases[currentStep])
    : null;

  const markStatus = (status: TestStatus) => {
    if (!currentTestCase) return;
    updateTestCaseStatus(currentTestCase.id, status);
    
    // Also update the run result
    const runs = JSON.parse(localStorage.getItem('lovable-qa-data') || '{}').testRuns || [];
    const currentRun = runs.find((r: any) => r.id === activeRun);
    if (currentRun && activeRun) {
      updateTestResult(activeRun, currentTestCase.id, { status });
    }

    if (status === 'fail') {
      setBugTestCaseId(currentTestCase.id);
      setShowBugModal(true);
    }

    // Move to next
    if (currentStep < selectedCases.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      completeTestRun(activeRun!);
      setActiveRun(null);
    }
  };

  const reportBug = () => {
    if (!bugTitle.trim()) return;
    addBug({
      title: bugTitle,
      description: bugDescription,
      severity: bugSeverity,
      testCaseId: bugTestCaseId || undefined,
      stepsToReproduce: currentTestCase?.steps.map(s => s.action).join('\n') || '',
      actualResult: 'Teste falhou durante execução',
      expectedResult: currentTestCase?.expectedResults || '',
    });
    setShowBugModal(false);
    setBugTitle('');
    setBugDescription('');
  };

  const progress = selectedCases.length > 0 ? Math.round((currentStep / selectedCases.length) * 100) : 0;

  if (activeRun && currentTestCase) {
    return (
      <div>
        <div className="page-header">
          <h1>Executando Testes</h1>
          <p>{runName} - Passo {currentStep + 1} de {selectedCases.length}</p>
        </div>

        <ProgressBar now={progress} label={`${progress}%`} className="mb-4" style={{ height: '12px' }} />

        <Row className="g-4">
          <Col md={8}>
            <Card className="border-0 shadow-sm">
              <Card.Header className="bg-white">
                <div className="d-flex justify-content-between align-items-center">
                  <h4 className="mb-0">{currentTestCase.title}</h4>
                  <Badge bg="secondary">{currentTestCase.category}</Badge>
                </div>
              </Card.Header>
              <Card.Body>
                <p className="text-muted">{currentTestCase.description}</p>
                
                <h6 className="mt-4 mb-3">Passos do Teste:</h6>
                <ListGroup variant="flush">
                  {currentTestCase.steps.map((step, idx) => (
                    <ListGroup.Item key={idx} className="px-0">
                      <div className="d-flex gap-3">
                        <span className="badge bg-primary" style={{ minWidth: '30px' }}>{idx + 1}</span>
                        <div>
                          <div className="fw-bold">{step.action || 'Sem ação definida'}</div>
                          <small className="text-muted">Esperado: {step.expectedResult || '-'}</small>
                        </div>
                      </div>
                    </ListGroup.Item>
                  ))}
                </ListGroup>

                <div className="mt-4 p-3 bg-light rounded">
                  <strong>Resultado Esperado:</strong>
                  <p className="mb-0">{currentTestCase.expectedResults}</p>
                </div>
              </Card.Body>
            </Card>
          </Col>

          <Col md={4}>
            <Card className="border-0 shadow-sm sticky-top" style={{ top: '20px' }}>
              <Card.Header className="bg-white">
                <h6 className="mb-0">Ações</h6>
              </Card.Header>
              <Card.Body>
                <div className="d-grid gap-2">
                  <Button
                    variant="success"
                    size="lg"
                    onClick={() => markStatus('pass')}
                  >
                    <FaCheck className="me-2" /> Aprovado
                  </Button>
                  <Button
                    variant="danger"
                    size="lg"
                    onClick={() => markStatus('fail')}
                  >
                    <FaTimes className="me-2" /> Falhou
                  </Button>
                  <Button
                    variant="warning"
                    onClick={() => markStatus('skip')}
                  >
                    <FaForward className="me-2" /> Pular
                  </Button>
                  <hr />
                  <Button
                    variant="secondary"
                    onClick={() => {
                      completeTestRun(activeRun);
                      setActiveRun(null);
                    }}
                  >
                    <FaStopCircle className="me-2" /> Encerrar Execução
                  </Button>
                </div>
              </Card.Body>
            </Card>
          </Col>
        </Row>

        {/* Bug Report Modal */}
        <Modal show={showBugModal} onHide={() => setShowBugModal(false)} className="modal-lovable">
          <Modal.Header closeButton>
            <Modal.Title>Reportar Bug</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <Form>
              <Form.Group className="mb-3">
                <Form.Label>Título do Bug *</Form.Label>
                <Form.Control
                  value={bugTitle}
                  onChange={e => setBugTitle(e.target.value)}
                  placeholder="Descreva o bug brevemente"
                />
              </Form.Group>
              <Form.Group className="mb-3">
                <Form.Label>Severidade</Form.Label>
                <Form.Select value={bugSeverity} onChange={e => setBugSeverity(e.target.value as any)}>
                  <option value="critical">Crítico</option>
                  <option value="high">Alto</option>
                  <option value="medium">Médio</option>
                  <option value="low">Baixo</option>
                </Form.Select>
              </Form.Group>
              <Form.Group className="mb-3">
                <Form.Label>Descrição</Form.Label>
                <Form.Control
                  as="textarea"
                  rows={4}
                  value={bugDescription}
                  onChange={e => setBugDescription(e.target.value)}
                  placeholder="Descreva o bug em detalhes..."
                />
              </Form.Group>
            </Form>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setShowBugModal(false)}>Pular</Button>
            <Button variant="danger" onClick={reportBug}>
              <FaBug className="me-2" /> Reportar Bug
            </Button>
          </Modal.Footer>
        </Modal>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header d-flex justify-content-between align-items-start">
        <div>
          <h1>Executar Testes</h1>
          <p>Selecione os casos de teste e inicie uma execução</p>
        </div>
        <Button className="btn-lovable" onClick={() => setShowStartModal(true)}>
          <FaPlay className="me-2" /> Nova Execução
        </Button>
      </div>

      <Alert variant="info">
        <strong>Dica:</strong> Você pode importar templates na aba Templates para ter casos de teste pré-configurados.
      </Alert>

      <Card className="border-0 shadow-sm">
        <Card.Header className="bg-white">
          <div className="d-flex justify-content-between align-items-center">
            <h5 className="mb-0">Casos de Teste Disponíveis ({availableCases.length})</h5>
            <Button variant="outline-primary" size="sm" onClick={selectAll}>
              Selecionar Todos
            </Button>
          </div>
        </Card.Header>
        <Card.Body>
          {availableCases.length === 0 ? (
            <div className="empty-state">
              <FaCheck style={{ color: '#00b894' }} />
              <h5>Todos os testes estão aprovados!</h5>
              <p>Não há testes pendentes para executar</p>
            </div>
          ) : (
            <Row>
              {availableCases.map(tc => (
                <Col md={6} key={tc.id} className="mb-2">
                  <Card
                    className={`cursor-pointer ${selectedCases.includes(tc.id) ? 'border-primary' : ''}`}
                    style={{ cursor: 'pointer' }}
                    onClick={() => toggleCase(tc.id)}
                  >
                    <Card.Body className="py-2">
                      <div className="d-flex align-items-center gap-2">
                        <Form.Check
                          type="checkbox"
                          checked={selectedCases.includes(tc.id)}
                          onChange={() => {}}
                        />
                        <div className="flex-grow-1">
                          <div className="fw-bold">{tc.title}</div>
                          <small className="text-muted">{tc.category} • {tc.severity}</small>
                        </div>
                        <Badge bg={tc.status === 'fail' ? 'danger' : 'info'}>
                          {tc.status === 'fail' ? 'Falhou' : 'Pendente'}
                        </Badge>
                      </div>
                    </Card.Body>
                  </Card>
                </Col>
              ))}
            </Row>
          )}
        </Card.Body>
      </Card>

      {/* Start Run Modal */}
      <Modal show={showStartModal} onHide={() => setShowStartModal(false)} className="modal-lovable">
        <Modal.Header closeButton>
          <Modal.Title>Iniciar Execução de Testes</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form>
            <Form.Group className="mb-3">
              <Form.Label>Nome da Execução *</Form.Label>
              <Form.Control
                value={runName}
                onChange={e => setRunName(e.target.value)}
                placeholder="Ex: Sprint 5 - Testes de Regressão"
              />
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Descrição</Form.Label>
              <Form.Control
                as="textarea"
                rows={2}
                value={runDescription}
                onChange={e => setRunDescription(e.target.value)}
                placeholder="Descreva o objetivo desta execução..."
              />
            </Form.Group>
            <div className="p-3 bg-light rounded">
              <strong>{selectedCases.length}</strong> casos de teste selecionados
            </div>
          </Form>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowStartModal(false)}>Cancelar</Button>
          <Button
            className="btn-lovable"
            onClick={startRun}
            disabled={selectedCases.length === 0 || !runName.trim()}
          >
            <FaPlay className="me-2" /> Iniciar Execução
          </Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
}

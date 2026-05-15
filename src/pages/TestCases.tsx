import { useState } from 'react';
import { useQA } from '../context/QAContext';
import { TestCase, TestCategory, Severity, TestStep } from '../types';
import { FaPlus, FaEdit, FaTrash, FaSearch, FaCheck, FaTimes } from 'react-icons/fa';
import { v4 as uuidv4 } from 'uuid';
import {
  Modal, Button, Form, Badge, Table, InputGroup, FormControl,
  Dropdown, DropdownButton, Row, Col, Card
} from 'react-bootstrap';

const categoryLabels: Record<TestCategory, string> = {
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

const severityLabels: Record<Severity, string> = {
  critical: 'Crítico',
  high: 'Alto',
  medium: 'Médio',
  low: 'Baixo',
};

export default function TestCases() {
  const { testCases, addTestCase, updateTestCase, deleteTestCase, updateTestCaseStatus } = useQA();
  const [showModal, setShowModal] = useState(false);
  const [editingCase, setEditingCase] = useState<TestCase | null>(null);
  const [search, setSearch] = useState('');
  const [filterCategory, setFilterCategory] = useState<TestCategory | 'all'>('all');
  const [filterStatus, setFilterStatus] = useState<TestCase['status'] | 'all'>('all');

  // Form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<TestCategory>('custom');
  const [severity, setSeverity] = useState<Severity>('medium');
  const [expectedResults, setExpectedResults] = useState('');
  const [steps, setSteps] = useState<TestStep[]>([]);
  const [tags, setTags] = useState('');

  const filtered = testCases.filter(tc => {
    const matchSearch = tc.title.toLowerCase().includes(search.toLowerCase()) ||
      tc.description.toLowerCase().includes(search.toLowerCase());
    const matchCategory = filterCategory === 'all' || tc.category === filterCategory;
    const matchStatus = filterStatus === 'all' || tc.status === filterStatus;
    return matchSearch && matchCategory && matchStatus;
  });

  const openNew = () => {
    setEditingCase(null);
    setTitle('');
    setDescription('');
    setCategory('custom');
    setSeverity('medium');
    setExpectedResults('');
    setSteps([{ id: uuidv4(), order: 1, action: '', expectedResult: '', status: 'pending' }]);
    setTags('');
    setShowModal(true);
  };

  const openEdit = (tc: TestCase) => {
    setEditingCase(tc);
    setTitle(tc.title);
    setDescription(tc.description);
    setCategory(tc.category);
    setSeverity(tc.severity);
    setExpectedResults(tc.expectedResults);
    setSteps(tc.steps);
    setTags(tc.tags.join(', '));
    setShowModal(true);
  };

  const handleSave = () => {
    if (!title.trim()) return;
    
    const caseData = {
      title,
      description,
      category,
      severity,
      steps,
      expectedResults,
      tags: tags.split(',').map(t => t.trim()).filter(Boolean),
      status: editingCase?.status || 'pending',
    };

    if (editingCase) {
      updateTestCase(editingCase.id, caseData);
    } else {
      addTestCase(caseData);
    }
    setShowModal(false);
  };

  const addStep = () => {
    setSteps([...steps, { id: uuidv4(), order: steps.length + 1, action: '', expectedResult: '', status: 'pending' }]);
  };

  const removeStep = (id: string) => {
    setSteps(steps.filter(s => s.id !== id).map((s, i) => ({ ...s, order: i + 1 })));
  };

  const updateStep = (id: string, field: keyof TestStep, value: string) => {
    setSteps(steps.map(s => s.id === id ? { ...s, [field]: value } : s));
  };

  const getStatusBadge = (status: TestCase['status']) => {
    const map: Record<TestCase['status'], { variant: string; label: string }> = {
      pass: { variant: 'success', label: 'Aprovado' },
      fail: { variant: 'danger', label: 'Falhou' },
      skip: { variant: 'warning', label: 'Pulado' },
      pending: { variant: 'info', label: 'Pendente' },
      running: { variant: 'primary', label: 'Executando' },
    };
    const { variant, label } = map[status];
    return <Badge bg={variant}>{label}</Badge>;
  };

  return (
    <div>
      <div className="page-header d-flex justify-content-between align-items-start">
        <div>
          <h1>Casos de Teste</h1>
          <p>Gerencie seus casos de teste manualmente ou importe de templates</p>
        </div>
        <button className="btn btn-lovable" onClick={openNew}>
          <FaPlus className="me-2" /> Novo Caso de Teste
        </button>
      </div>

      {/* Filters */}
      <Card className="mb-4 border-0 shadow-sm">
        <Card.Body>
          <Row className="g-3">
            <Col md={5}>
              <InputGroup>
                <InputGroup.Text><FaSearch /></InputGroup.Text>
                <FormControl
                  placeholder="Buscar casos de teste..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />
              </InputGroup>
            </Col>
            <Col md={3}>
              <DropdownButton
                variant="outline-secondary"
                title={filterCategory === 'all' ? 'Todas Categorias' : categoryLabels[filterCategory]}
                onSelect={v => setFilterCategory(v as TestCategory | 'all')}
              >
                <Dropdown.Item eventKey="all">Todas Categorias</Dropdown.Item>
                {Object.entries(categoryLabels).map(([key, label]) => (
                  <Dropdown.Item key={key} eventKey={key}>{label}</Dropdown.Item>
                ))}
              </DropdownButton>
            </Col>
            <Col md={3}>
              <DropdownButton
                variant="outline-secondary"
                title={filterStatus === 'all' ? 'Todos Status' : getStatusBadge(filterStatus as TestCase['status']).props.children}
                onSelect={v => setFilterStatus(v as TestCase['status'] | 'all')}
              >
                <Dropdown.Item eventKey="all">Todos Status</Dropdown.Item>
                <Dropdown.Item eventKey="pending">Pendente</Dropdown.Item>
                <Dropdown.Item eventKey="pass">Aprovado</Dropdown.Item>
                <Dropdown.Item eventKey="fail">Falhou</Dropdown.Item>
                <Dropdown.Item eventKey="skip">Pulado</Dropdown.Item>
              </DropdownButton>
            </Col>
            <Col md={1} className="text-end">
              <small className="text-muted">{filtered.length} testes</small>
            </Col>
          </Row>
        </Card.Body>
      </Card>

      {/* Test Cases List */}
      {filtered.length === 0 ? (
        <div className="empty-state">
          <FaEdit />
          <h5>Nenhum caso de teste encontrado</h5>
          <p>Crie um novo caso de teste ou importe de um template</p>
        </div>
      ) : (
        <div>
          {filtered.map(tc => (
            <div key={tc.id} className={`test-card status-${tc.status}`}>
              <div className="d-flex justify-content-between align-items-start">
                <div className="flex-grow-1">
                  <div className="d-flex align-items-center gap-2 mb-2">
                    <h5 className="mb-0">{tc.title}</h5>
                    {getStatusBadge(tc.status)}
                    <Badge bg="secondary">{categoryLabels[tc.category]}</Badge>
                  </div>
                  <p className="text-muted mb-2">{tc.description}</p>
                  <div className="d-flex gap-3 small text-muted">
                    <span>{tc.steps.length} passos</span>
                    <span className={`severity-${tc.severity}`}>
                      {severityLabels[tc.severity]}
                    </span>
                    {tc.tags.length > 0 && (
                      <span>{tc.tags.join(', ')}</span>
                    )}
                  </div>
                </div>
                <div className="d-flex gap-2">
                  <Dropdown>
                    <Dropdown.Toggle variant="outline-secondary" size="sm">Status</Dropdown.Toggle>
                    <Dropdown.Menu>
                      <Dropdown.Item onClick={() => updateTestCaseStatus(tc.id, 'pending')}>Pendente</Dropdown.Item>
                      <Dropdown.Item onClick={() => updateTestCaseStatus(tc.id, 'pass')}>Aprovado</Dropdown.Item>
                      <Dropdown.Item onClick={() => updateTestCaseStatus(tc.id, 'fail')}>Falhou</Dropdown.Item>
                      <Dropdown.Item onClick={() => updateTestCaseStatus(tc.id, 'skip')}>Pular</Dropdown.Item>
                    </Dropdown.Menu>
                  </Dropdown>
                  <Button variant="outline-primary" size="sm" onClick={() => openEdit(tc)}>
                    <FaEdit />
                  </Button>
                  <Button variant="outline-danger" size="sm" onClick={() => deleteTestCase(tc.id)}>
                    <FaTrash />
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      <Modal show={showModal} onHide={() => setShowModal(false)} size="lg" className="modal-lovable">
        <Modal.Header closeButton>
          <Modal.Title>{editingCase ? 'Editar Caso de Teste' : 'Novo Caso de Teste'}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form>
            <Row className="g-3">
              <Col md={12}>
                <Form.Group>
                  <Form.Label>Título *</Form.Label>
                  <Form.Control value={title} onChange={e => setTitle(e.target.value)} placeholder="Ex: Login com credenciais válidas" />
                </Form.Group>
              </Col>
              <Col md={12}>
                <Form.Group>
                  <Form.Label>Descrição</Form.Label>
                  <Form.Control as="textarea" rows={2} value={description} onChange={e => setDescription(e.target.value)} />
                </Form.Group>
              </Col>
              <Col md={4}>
                <Form.Group>
                  <Form.Label>Categoria</Form.Label>
                  <Form.Select value={category} onChange={e => setCategory(e.target.value as TestCategory)}>
                    {Object.entries(categoryLabels).map(([key, label]) => (
                      <option key={key} value={key}>{label}</option>
                    ))}
                  </Form.Select>
                </Form.Group>
              </Col>
              <Col md={4}>
                <Form.Group>
                  <Form.Label>Severidade</Form.Label>
                  <Form.Select value={severity} onChange={e => setSeverity(e.target.value as Severity)}>
                    {Object.entries(severityLabels).map(([key, label]) => (
                      <option key={key} value={key}>{label}</option>
                    ))}
                  </Form.Select>
                </Form.Group>
              </Col>
              <Col md={4}>
                <Form.Group>
                  <Form.Label>Tags (separadas por vírgula)</Form.Label>
                  <Form.Control value={tags} onChange={e => setTags(e.target.value)} placeholder="login, auth, smoke" />
                </Form.Group>
              </Col>
              <Col md={12}>
                <Form.Group>
                  <Form.Label>Resultado Esperado</Form.Label>
                  <Form.Control as="textarea" rows={2} value={expectedResults} onChange={e => setExpectedResults(e.target.value)} />
                </Form.Group>
              </Col>
              <Col md={12}>
                <div className="d-flex justify-content-between align-items-center mb-2">
                  <Form.Label className="mb-0">Passos do Teste</Form.Label>
                  <Button variant="outline-primary" size="sm" onClick={addStep}>+ Adicionar Passo</Button>
                </div>
                {steps.map((step, idx) => (
                  <Card key={step.id} className="mb-2">
                    <Card.Body className="p-2">
                      <div className="d-flex gap-2 align-items-start">
                        <span className="badge bg-secondary mt-2">{idx + 1}</span>
                        <div className="flex-grow-1">
                          <Form.Control
                            size="sm"
                            placeholder="Ação"
                            value={step.action}
                            onChange={e => updateStep(step.id, 'action', e.target.value)}
                            className="mb-1"
                          />
                          <Form.Control
                            size="sm"
                            placeholder="Resultado esperado do passo"
                            value={step.expectedResult}
                            onChange={e => updateStep(step.id, 'expectedResult', e.target.value)}
                          />
                        </div>
                        {steps.length > 1 && (
                          <Button variant="outline-danger" size="sm" onClick={() => removeStep(step.id)}>
                            <FaTimes />
                          </Button>
                        )}
                      </div>
                    </Card.Body>
                  </Card>
                ))}
              </Col>
            </Row>
          </Form>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowModal(false)}>Cancelar</Button>
          <Button className="btn-lovable" onClick={handleSave}>
            <FaCheck className="me-2" /> Salvar
          </Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
}

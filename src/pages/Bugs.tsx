import { useState } from 'react';
import { useQA } from '../context/QAContext';
import { BugReport, Severity } from '../types';
import { FaPlus, FaEdit, FaTrash, FaSearch, FaFilter, FaBug } from 'react-icons/fa';
import {
  Modal, Button, Form, Badge, Table, InputGroup, FormControl,
  Dropdown, DropdownButton, Row, Col, Card
} from 'react-bootstrap';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

const severityLabels: Record<Severity, string> = {
  critical: 'Crítico',
  high: 'Alto',
  medium: 'Médio',
  low: 'Baixo',
};

const statusLabels: Record<BugReport['status'], string> = {
  open: 'Aberto',
  'in-progress': 'Em Progresso',
  resolved: 'Resolvido',
  closed: 'Fechado',
};

export default function Bugs() {
  const { bugs, addBug, updateBug, deleteBug } = useQA();
  const [showModal, setShowModal] = useState(false);
  const [editingBug, setEditingBug] = useState<BugReport | null>(null);
  const [search, setSearch] = useState('');
  const [filterSeverity, setFilterSeverity] = useState<Severity | 'all'>('all');
  const [filterStatus, setFilterStatus] = useState<BugReport['status'] | 'all'>('all');

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [severity, setSeverity] = useState<Severity>('medium');
  const [stepsToReproduce, setStepsToReproduce] = useState('');
  const [actualResult, setActualResult] = useState('');
  const [expectedResult, setExpectedResult] = useState('');

  const filtered = bugs.filter(b => {
    const matchSearch = b.title.toLowerCase().includes(search.toLowerCase()) ||
      b.description.toLowerCase().includes(search.toLowerCase());
    const matchSeverity = filterSeverity === 'all' || b.severity === filterSeverity;
    const matchStatus = filterStatus === 'all' || b.status === filterStatus;
    return matchSearch && matchSeverity && matchStatus;
  });

  const openNew = () => {
    setEditingBug(null);
    setTitle('');
    setDescription('');
    setSeverity('medium');
    setStepsToReproduce('');
    setActualResult('');
    setExpectedResult('');
    setShowModal(true);
  };

  const openEdit = (bug: BugReport) => {
    setEditingBug(bug);
    setTitle(bug.title);
    setDescription(bug.description);
    setSeverity(bug.severity);
    setStepsToReproduce(bug.stepsToReproduce);
    setActualResult(bug.actualResult);
    setExpectedResult(bug.expectedResult);
    setShowModal(true);
  };

  const handleSave = () => {
    if (!title.trim()) return;
    
    const bugData = {
      title,
      description,
      severity,
      stepsToReproduce,
      actualResult,
      expectedResult,
    };

    if (editingBug) {
      updateBug(editingBug.id, bugData);
    } else {
      addBug(bugData);
    }
    setShowModal(false);
  };

  const getSeverityBadge = (severity: Severity) => {
    const colors: Record<Severity, string> = {
      critical: 'danger',
      high: 'warning',
      medium: 'info',
      low: 'success',
    };
    const dotColors: Record<Severity, string> = {
      critical: '#dc3545',
      high: '#fd7e14',
      medium: '#0dcaf0',
      low: '#198754',
    };
    return (
      <Badge bg={colors[severity]}>
        <span style={{ display: 'inline-block', width: '8px', height: '8px', borderRadius: '50%', background: dotColors[severity], marginRight: '6px' }} />
        {severityLabels[severity]}
      </Badge>
    );
  };

  const getStatusBadge = (status: BugReport['status']) => {
    const colors: Record<BugReport['status'], string> = {
      open: 'danger',
      'in-progress': 'warning',
      resolved: 'success',
      closed: 'secondary',
    };
    return <Badge bg={colors[status]}>{statusLabels[status]}</Badge>;
  };

  return (
    <div>
      <div className="page-header d-flex justify-content-between align-items-start">
        <div>
          <h1>Reporte de Bugs</h1>
          <p>Gerencie bugs encontrados durante os testes</p>
        </div>
        <button className="btn btn-lovable" onClick={openNew}>
          <FaPlus className="me-2" /> Reportar Bug
        </button>
      </div>

      {/* Stats */}
      <Row className="g-3 mb-4">
        <Col md={3}>
          <Card className="border-0 shadow-sm">
            <Card.Body className="text-center">
              <h3 className="text-danger">{bugs.filter(b => b.status === 'open').length}</h3>
              <small className="text-muted">Abertos</small>
            </Card.Body>
          </Card>
        </Col>
        <Col md={3}>
          <Card className="border-0 shadow-sm">
            <Card.Body className="text-center">
              <h3 className="text-warning">{bugs.filter(b => b.status === 'in-progress').length}</h3>
              <small className="text-muted">Em Progresso</small>
            </Card.Body>
          </Card>
        </Col>
        <Col md={3}>
          <Card className="border-0 shadow-sm">
            <Card.Body className="text-center">
              <h3 className="text-success">{bugs.filter(b => b.status === 'resolved').length}</h3>
              <small className="text-muted">Resolvidos</small>
            </Card.Body>
          </Card>
        </Col>
        <Col md={3}>
          <Card className="border-0 shadow-sm">
            <Card.Body className="text-center">
              <h3 className="text-danger">{bugs.filter(b => b.severity === 'critical' && b.status !== 'closed').length}</h3>
              <small className="text-muted">Críticos</small>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Filters */}
      <Card className="mb-4 border-0 shadow-sm">
        <Card.Body>
          <Row className="g-3">
            <Col md={5}>
              <InputGroup>
                <InputGroup.Text><FaSearch /></InputGroup.Text>
                <FormControl
                  placeholder="Buscar bugs..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />
              </InputGroup>
            </Col>
            <Col md={3}>
              <DropdownButton
                variant="outline-secondary"
                title={filterSeverity === 'all' ? 'Todas Severidades' : severityLabels[filterSeverity]}
                onSelect={v => setFilterSeverity(v as Severity | 'all')}
              >
                <Dropdown.Item eventKey="all">Todas Severidades</Dropdown.Item>
                {Object.entries(severityLabels).map(([key, label]) => (
                  <Dropdown.Item key={key} eventKey={key}>{label}</Dropdown.Item>
                ))}
              </DropdownButton>
            </Col>
            <Col md={3}>
              <DropdownButton
                variant="outline-secondary"
                title={filterStatus === 'all' ? 'Todos Status' : statusLabels[filterStatus]}
                onSelect={v => setFilterStatus(v as BugReport['status'] | 'all')}
              >
                <Dropdown.Item eventKey="all">Todos Status</Dropdown.Item>
                <Dropdown.Item eventKey="open">Aberto</Dropdown.Item>
                <Dropdown.Item eventKey="in-progress">Em Progresso</Dropdown.Item>
                <Dropdown.Item eventKey="resolved">Resolvido</Dropdown.Item>
                <Dropdown.Item eventKey="closed">Fechado</Dropdown.Item>
              </DropdownButton>
            </Col>
            <Col md={1} className="text-end">
              <small className="text-muted">{filtered.length} bugs</small>
            </Col>
          </Row>
        </Card.Body>
      </Card>

      {/* Bugs Table */}
      {filtered.length === 0 ? (
        <div className="empty-state">
          <FaBug />
          <h5>Nenhum bug encontrado</h5>
          <p>Ótimo sinal! Reporte bugs conforme encontrar durante os testes</p>
        </div>
      ) : (
        <Card className="border-0 shadow-sm">
          <div className="table-responsive">
            <Table className="report-table mb-0">
              <thead>
                <tr>
                  <th>Severidade</th>
                  <th>Título</th>
                  <th>Status</th>
                  <th>Data</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {filtered.sort((a, b) => {
                  const severityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
                  return severityOrder[a.severity] - severityOrder[b.severity];
                }).map(bug => (
                  <tr key={bug.id}>
                    <td>{getSeverityBadge(bug.severity)}</td>
                    <td>
                      <div className="fw-bold">{bug.title}</div>
                      <small className="text-muted">{bug.description.substring(0, 60)}...</small>
                    </td>
                    <td>
                      <Dropdown>
                        <Dropdown.Toggle variant="outline-secondary" size="sm">
                          {getStatusBadge(bug.status)}
                        </Dropdown.Toggle>
                        <Dropdown.Menu>
                          <Dropdown.Item onClick={() => updateBug(bug.id, { status: 'open' })}>
                            <span style={{ display: 'inline-block', width: '10px', height: '10px', borderRadius: '50%', background: '#dc3545', marginRight: '8px' }} />
                            Aberto
                          </Dropdown.Item>
                          <Dropdown.Item onClick={() => updateBug(bug.id, { status: 'in-progress' })}>
                            <span style={{ display: 'inline-block', width: '10px', height: '10px', borderRadius: '50%', background: '#ffc107', marginRight: '8px' }} />
                            Em Progresso
                          </Dropdown.Item>
                          <Dropdown.Item onClick={() => updateBug(bug.id, { status: 'resolved' })}>
                            <span style={{ display: 'inline-block', width: '10px', height: '10px', borderRadius: '50%', background: '#198754', marginRight: '8px' }} />
                            Resolvido
                          </Dropdown.Item>
                          <Dropdown.Item onClick={() => updateBug(bug.id, { status: 'closed' })}>
                            <span style={{ display: 'inline-block', width: '10px', height: '10px', borderRadius: '50%', background: '#6c757d', marginRight: '8px' }} />
                            Fechado
                          </Dropdown.Item>
                        </Dropdown.Menu>
                      </Dropdown>
                    </td>
                    <td>
                      <small>
                        {format(new Date(bug.createdAt), "dd/MM/yyyy HH:mm", { locale: ptBR })}
                      </small>
                    </td>
                    <td>
                      <div className="d-flex gap-1">
                        <Button variant="outline-primary" size="sm" onClick={() => openEdit(bug)}>
                          <FaEdit />
                        </Button>
                        <Button variant="outline-danger" size="sm" onClick={() => deleteBug(bug.id)}>
                          <FaTrash />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </div>
        </Card>
      )}

      {/* Modal */}
      <Modal show={showModal} onHide={() => setShowModal(false)} size="lg" className="modal-lovable">
        <Modal.Header closeButton>
          <Modal.Title>{editingBug ? 'Editar Bug' : 'Reportar Bug'}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form>
            <Row className="g-3">
              <Col md={12}>
                <Form.Group>
                  <Form.Label>Título *</Form.Label>
                  <Form.Control
                    value={title}
                    onChange={e => setTitle(e.target.value)}
                    placeholder="Descreva o bug brevemente"
                  />
                </Form.Group>
              </Col>
              <Col md={4}>
                <Form.Group>
                  <Form.Label>Severidade</Form.Label>
                  <Form.Select value={severity} onChange={e => setSeverity(e.target.value as Severity)}>
                    <option value="critical">Crítico</option>
                    <option value="high">Alto</option>
                    <option value="medium">Médio</option>
                    <option value="low">Baixo</option>
                  </Form.Select>
                </Form.Group>
              </Col>
              <Col md={8}>
                <Form.Group>
                  <Form.Label>Descrição</Form.Label>
                  <Form.Control
                    as="textarea"
                    rows={2}
                    value={description}
                    onChange={e => setDescription(e.target.value)}
                    placeholder="Descreva o bug em detalhes..."
                  />
                </Form.Group>
              </Col>
              <Col md={12}>
                <Form.Group>
                  <Form.Label>Passos para Reproduzir</Form.Label>
                  <Form.Control
                    as="textarea"
                    rows={3}
                    value={stepsToReproduce}
                    onChange={e => setStepsToReproduce(e.target.value)}
                    placeholder="1. Acesse a página X&#10;2. Clique no botão Y&#10;3. Observe o erro"
                  />
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group>
                  <Form.Label>Resultado Atual</Form.Label>
                  <Form.Control
                    as="textarea"
                    rows={2}
                    value={actualResult}
                    onChange={e => setActualResult(e.target.value)}
                    placeholder="O que aconteceu..."
                  />
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group>
                  <Form.Label>Resultado Esperado</Form.Label>
                  <Form.Control
                    as="textarea"
                    rows={2}
                    value={expectedResult}
                    onChange={e => setExpectedResult(e.target.value)}
                    placeholder="O que deveria acontecer..."
                  />
                </Form.Group>
              </Col>
            </Row>
          </Form>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowModal(false)}>Cancelar</Button>
          <Button className="btn-lovable" onClick={handleSave}>
            <FaBug className="me-2" /> Salvar Bug
          </Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
}

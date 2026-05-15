import { useState } from 'react';
import { useQA } from '../context/QAContext';
import { TestCategory } from '../types';
import { FaCheck, FaDownload, FaSearch } from 'react-icons/fa';
import {
  Modal, Button, Form, Badge, Row, Col, Card, InputGroup, FormControl, Alert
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

export default function Templates() {
  const { templates, applyTemplate, testCases } = useQA();
  const [showModal, setShowModal] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [filterCategory, setFilterCategory] = useState<TestCategory | 'all'>('all');
  const [showSuccess, setShowSuccess] = useState(false);

  const filtered = templates.filter(t => {
    const matchSearch = t.name.toLowerCase().includes(search.toLowerCase()) ||
      t.description.toLowerCase().includes(search.toLowerCase());
    const matchCategory = filterCategory === 'all' || t.category === filterCategory;
    return matchSearch && matchCategory;
  });

  const handleApply = () => {
    if (!selectedTemplate) return;
    applyTemplate(selectedTemplate);
    setShowModal(false);
    setShowSuccess(true);
    setTimeout(() => setShowSuccess(false), 3000);
  };

  const getAppliedCount = (templateId: string) => {
    return testCases.filter(tc => tc.templateId === templateId).length;
  };

  return (
    <div>
      <div className="page-header">
        <h1>Templates de Teste</h1>
        <p>Templates pré-configurados específicos para sistemas Lovable</p>
      </div>

      {showSuccess && (
        <Alert variant="success" onClose={() => setShowSuccess(false)} dismissible>
          <FaCheck className="me-2" />
          Template importado com sucesso! Os casos de teste foram adicionados à sua lista.
        </Alert>
      )}

      {/* Filters */}
      <Card className="mb-4 border-0 shadow-sm">
        <Card.Body>
          <Row className="g-3">
            <Col md={6}>
              <InputGroup>
                <InputGroup.Text><FaSearch /></InputGroup.Text>
                <FormControl
                  placeholder="Buscar templates..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />
              </InputGroup>
            </Col>
            <Col md={4}>
              <div className="d-flex flex-wrap gap-2">
                <Badge
                  bg={filterCategory === 'all' ? 'primary' : 'light'}
                  style={{ cursor: 'pointer', padding: '8px 12px' }}
                  onClick={() => setFilterCategory('all')}
                >
                  Todos
                </Badge>
                {Object.entries(categoryLabels).map(([key, label]) => (
                  <Badge
                    key={key}
                    bg={filterCategory === key ? 'primary' : 'light'}
                    style={{ cursor: 'pointer', padding: '8px 12px' }}
                    onClick={() => setFilterCategory(key as TestCategory)}
                  >
                    {label}
                  </Badge>
                ))}
              </div>
            </Col>
            <Col md={2} className="text-end">
              <small className="text-muted">{filtered.length} templates</small>
            </Col>
          </Row>
        </Card.Body>
      </Card>

      {/* Templates Grid */}
      <Row className="g-4">
        {filtered.map(template => (
          <Col md={4} key={template.id}>
            <Card className="template-card h-100 border-0">
              <div
                className="template-icon"
                style={{ background: `${template.color}15`, color: template.color }}
              >
                {template.icon}
              </div>
              <h5>{template.name}</h5>
              <p className="text-muted small">{template.description}</p>
              <div className="d-flex justify-content-between align-items-center mt-3">
                <div>
                  <Badge bg="secondary">{template.testCases.length} casos de teste</Badge>
                  {getAppliedCount(template.id) > 0 && (
                    <Badge bg="success" className="ms-2">
                      ✓ {getAppliedCount(template.id)} aplicados
                    </Badge>
                  )}
                </div>
              </div>
              <div className="mt-3">
                <h6 className="small text-muted mb-2">Inclui:</h6>
                <div className="d-flex flex-wrap gap-1">
                  {template.testCases.slice(0, 3).map((tc, idx) => (
                    <Badge key={idx} bg="light" text="dark" className="small">
                      {tc.title.substring(0, 25)}...
                    </Badge>
                  ))}
                  {template.testCases.length > 3 && (
                    <Badge bg="light" text="dark">+{template.testCases.length - 3} mais</Badge>
                  )}
                </div>
              </div>
              <Button
                className="btn-lovable w-100 mt-3"
                onClick={() => {
                  setSelectedTemplate(template.id);
                  setShowModal(true);
                }}
              >
                <FaDownload className="me-2" />
                {getAppliedCount(template.id) > 0 ? 'Aplicar Novamente' : 'Aplicar Template'}
              </Button>
            </Card>
          </Col>
        ))}
      </Row>

      {/* Confirm Modal */}
      <Modal show={showModal} onHide={() => setShowModal(false)} className="modal-lovable">
        <Modal.Header closeButton>
          <Modal.Title>Aplicar Template</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {selectedTemplate && (
            <>
              {(() => {
                const template = templates.find(t => t.id === selectedTemplate);
                if (!template) return null;
                return (
                  <div>
                    <div className="d-flex align-items-center gap-3 mb-3">
                      <span style={{ fontSize: '2rem' }}>{template.icon}</span>
                      <div>
                        <h5 className="mb-0">{template.name}</h5>
                        <small className="text-muted">{template.testCases.length} casos de teste</small>
                      </div>
                    </div>
                    <p>Os seguintes casos de teste serão adicionados:</p>
                    <ul className="list-group">
                      {template.testCases.map((tc, idx) => (
                        <li key={idx} className="list-group-item">
                          <strong>{tc.title}</strong>
                          <div className="small text-muted">{tc.description}</div>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })()}
            </>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowModal(false)}>Cancelar</Button>
          <Button className="btn-lovable" onClick={handleApply}>
            <FaDownload className="me-2" /> Aplicar Template
          </Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
}

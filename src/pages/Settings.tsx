import { useState } from 'react';
import { useQA } from '../context/QAContext';
import { FaSave, FaTrash, FaDownload, FaUpload } from 'react-icons/fa';
import { Card, Form, Button, Row, Col, Alert, Modal } from 'react-bootstrap';

export default function Settings() {
  const { settings, updateSettings, testCases, bugs, testRuns } = useQA();
  const [projectName, setProjectName] = useState(settings.projectName);
  const [projectUrl, setProjectUrl] = useState(settings.projectUrl);
  const [showResetModal, setShowResetModal] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  const handleSave = () => {
    updateSettings({
      projectName,
      projectUrl,
    });
    setShowSuccess(true);
    setTimeout(() => setShowSuccess(false), 3000);
  };

  const exportAllData = () => {
    const data = {
      version: '1.0',
      exportedAt: new Date().toISOString(),
      testCases,
      bugs,
      testRuns,
      settings,
    };
    const json = JSON.stringify(data, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lovable-qa-backup-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const importData = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = JSON.parse(e.target?.result as string);
        if (data.testCases && data.bugs && data.testRuns) {
          localStorage.setItem('lovable-qa-data', JSON.stringify({
            testCases: data.testCases,
            bugs: data.bugs,
            testRuns: data.testRuns,
            settings: data.settings || settings,
          }));
          window.location.reload();
        }
      } catch {
        alert('Arquivo inválido');
      }
    };
    reader.readAsText(file);
  };

  const resetAll = () => {
    localStorage.removeItem('lovable-qa-data');
    window.location.reload();
  };

  return (
    <div>
      <div className="page-header">
        <h1>Configurações</h1>
        <p>Configure seu projeto e gerencie seus dados</p>
      </div>

      {showSuccess && (
        <Alert variant="success" onClose={() => setShowSuccess(false)} dismissible>
          ✓ Configurações salvas com sucesso!
        </Alert>
      )}

      <Row className="g-4">
        <Col md={8}>
          <Card className="border-0 shadow-sm mb-4">
            <Card.Header className="bg-white">
              <h5 className="mb-0">Informações do Projeto</h5>
            </Card.Header>
            <Card.Body>
              <Form>
                <Form.Group className="mb-3">
                  <Form.Label>Nome do Projeto</Form.Label>
                  <Form.Control
                    value={projectName}
                    onChange={e => setProjectName(e.target.value)}
                    placeholder="Meu Projeto Lovable"
                  />
                </Form.Group>
                <Form.Group className="mb-3">
                  <Form.Label>URL do Projeto</Form.Label>
                  <Form.Control
                    value={projectUrl}
                    onChange={e => setProjectUrl(e.target.value)}
                    placeholder="https://meu-projeto.lovable.app"
                  />
                  <Form.Text className="text-muted">
                    URL de preview do seu projeto Lovable
                  </Form.Text>
                </Form.Group>
                <Button className="btn-lovable" onClick={handleSave}>
                  <FaSave className="me-2" /> Salvar Configurações
                </Button>
              </Form>
            </Card.Body>
          </Card>

          <Card className="border-0 shadow-sm">
            <Card.Header className="bg-white">
              <h5 className="mb-0">Preferências de Teste</h5>
            </Card.Header>
            <Card.Body>
              <Form>
                <Form.Check
                  type="switch"
                  id="auto-save"
                  label="Auto-save (salvar automaticamente no navegador)"
                  checked={settings.autoSave}
                  onChange={e => updateSettings({ autoSave: e.target.checked })}
                  className="mb-3"
                />
                <Form.Group>
                  <Form.Label>Severidade Padrão para Novos Testes</Form.Label>
                  <Form.Select
                    value={settings.defaultSeverity}
                    onChange={e => updateSettings({ defaultSeverity: e.target.value as any })}
                  >
                    <option value="critical">Crítico</option>
                    <option value="high">Alto</option>
                    <option value="medium">Médio</option>
                    <option value="low">Baixo</option>
                  </Form.Select>
                </Form.Group>
              </Form>
            </Card.Body>
          </Card>
        </Col>

        <Col md={4}>
          <Card className="border-0 shadow-sm mb-4">
            <Card.Header className="bg-white">
              <h5 className="mb-0">Backup & Restauração</h5>
            </Card.Header>
            <Card.Body>
              <div className="d-grid gap-2">
                <Button variant="outline-primary" onClick={exportAllData}>
                  <FaDownload className="me-2" /> Exportar Backup
                </Button>
                <div>
                  <Form.Control
                    type="file"
                    accept=".json"
                    onChange={importData}
                    style={{ display: 'none' }}
                    id="import-file"
                  />
                  <label htmlFor="import-file" className="btn btn-outline-secondary w-100" style={{ cursor: 'pointer' }}>
                    <FaUpload className="me-2" /> Importar Backup
                  </label>
                </div>
              </div>
              <hr />
              <p className="small text-muted">
                Exporte todos os seus dados (testes, bugs, execuções) para um arquivo JSON.
              </p>
            </Card.Body>
          </Card>

          <Card className="border-0 shadow-sm">
            <Card.Header className="bg-white">
              <h5 className="mb-0 text-danger">Zona de Perigo</h5>
            </Card.Header>
            <Card.Body>
              <p className="small text-muted">
                Esta ação irá apagar permanentemente todos os dados de testes, bugs e execuções.
              </p>
              <Button variant="outline-danger" onClick={() => setShowResetModal(true)}>
                <FaTrash className="me-2" /> Resetar Tudo
              </Button>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Reset Modal */}
      <Modal show={showResetModal} onHide={() => setShowResetModal(false)}>
        <Modal.Header closeButton>
          <Modal.Title>Confirmar Reset</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <p>Tem certeza que deseja apagar <strong>todos</strong> os dados?</p>
          <p className="text-danger">Esta ação não pode ser desfeita!</p>
          <ul className="text-muted">
            <li>{testCases.length} casos de teste serão removidos</li>
            <li>{bugs.length} bugs serão removidos</li>
            <li>{testRuns.length} execuções serão removidas</li>
          </ul>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowResetModal(false)}>Cancelar</Button>
          <Button variant="danger" onClick={resetAll}>
            <FaTrash className="me-2" /> Sim, Resetar Tudo
          </Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
}

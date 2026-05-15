import { TestTemplate, TestCategory, Severity } from '../types';

interface TemplateTestCaseDef {
  title: string;
  description: string;
  category: TestCategory;
  severity: Severity;
  steps: { order: number; action: string; expectedResult: string }[];
  expectedResults: string;
  tags: string[];
}

interface TemplateDef {
  id: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  category: TestCategory;
  testCases: TemplateTestCaseDef[];
}

const rawTemplates: TemplateDef[] = [
  {
    id: 'tpl-auth',
    name: 'Autenticação & Login',
    description: 'Testes completos para sistemas de login, registro, recuperação de senha e autenticação social',
    icon: 'AUTH',
    color: '#6c5ce7',
    category: 'authentication',
    testCases: [
      {
        title: 'Login com credenciais válidas',
        description: 'Verificar se o usuário consegue fazer login com email e senha corretos',
        category: 'authentication',
        severity: 'critical',
        steps: [
          { order: 1, action: 'Acessar a página de login', expectedResult: 'Página de login carrega corretamente' },
          { order: 2, action: 'Inserir email válido', expectedResult: 'Campo aceita o email sem erros' },
          { order: 3, action: 'Inserir senha correta', expectedResult: 'Campo aceita a senha (oculta)' },
          { order: 4, action: 'Clicar em "Entrar"', expectedResult: 'Redireciona para o dashboard' },
        ],
        expectedResults: 'Usuário autenticado e redirecionado para a página principal',
        tags: ['login', 'auth', 'smoke'],
      },
      {
        title: 'Login com credenciais inválidas',
        description: 'Verificar se o sistema bloqueia login com credenciais incorretas',
        category: 'authentication',
        severity: 'high',
        steps: [
          { order: 1, action: 'Acessar a página de login', expectedResult: 'Página de login carrega corretamente' },
          { order: 2, action: 'Inserir email inválido ou senha errada', expectedResult: 'Campos aceitam a entrada' },
          { order: 3, action: 'Clicar em "Entrar"', expectedResult: 'Exibe mensagem de erro clara' },
        ],
        expectedResults: 'Mensagem de erro exibida, usuário permanece na página de login',
        tags: ['login', 'auth', 'negative'],
      },
      {
        title: 'Registro de novo usuário',
        description: 'Verificar fluxo completo de criação de conta',
        category: 'authentication',
        severity: 'critical',
        steps: [
          { order: 1, action: 'Acessar a página de registro', expectedResult: 'Formulário de registro carrega' },
          { order: 2, action: 'Preencher todos os campos obrigatórios', expectedResult: 'Campos aceitam os dados' },
          { order: 3, action: 'Clicar em "Cadastrar"', expectedResult: 'Conta criada com sucesso' },
          { order: 4, action: 'Verificar email de confirmação', expectedResult: 'Email recebido com link de verificação' },
        ],
        expectedResults: 'Conta criada e email de confirmação enviado',
        tags: ['registro', 'auth', 'email'],
      },
      {
        title: 'Recuperação de senha',
        description: 'Verificar se o fluxo de "esqueci minha senha" funciona',
        category: 'authentication',
        severity: 'high',
        steps: [
          { order: 1, action: 'Clicar em "Esqueci minha senha"', expectedResult: 'Formulário de recuperação abre' },
          { order: 2, action: 'Inserir email cadastrado', expectedResult: 'Email aceito' },
          { order: 3, action: 'Clicar em "Enviar link"', expectedResult: 'Mensagem de confirmação exibida' },
          { order: 4, action: 'Verificar email recebido', expectedResult: 'Email com link de redefinição recebido' },
        ],
        expectedResults: 'Email de recuperação enviado com link válido',
        tags: ['senha', 'auth', 'email'],
      },
      {
        title: 'Login social (Google/GitHub)',
        description: 'Verificar autenticação via provedores sociais',
        category: 'authentication',
        severity: 'medium',
        steps: [
          { order: 1, action: 'Clicar em "Login com Google"', expectedResult: 'Redireciona para OAuth do Google' },
          { order: 2, action: 'Autorizar o acesso', expectedResult: 'Autorização concedida' },
          { order: 3, action: 'Verificar redirecionamento', expectedResult: 'Retorna ao app autenticado' },
        ],
        expectedResults: 'Usuário autenticado via provedor social',
        tags: ['oauth', 'social', 'auth'],
      },
    ],
  },
  {
    id: 'tpl-crud',
    name: 'CRUD & Formulários',
    description: 'Testes para criação, leitura, atualização e deleção de registros',
    icon: 'CRUD',
    color: '#00b894',
    category: 'crud',
    testCases: [
      {
        title: 'Criar novo registro',
        description: 'Verificar se é possível criar um novo item via formulário',
        category: 'crud',
        severity: 'critical',
        steps: [
          { order: 1, action: 'Clicar em "Novo"', expectedResult: 'Formulário de criação abre' },
          { order: 2, action: 'Preencher campos obrigatórios', expectedResult: 'Dados inseridos sem erro' },
          { order: 3, action: 'Clicar em "Salvar"', expectedResult: 'Registro criado com sucesso' },
          { order: 4, action: 'Verificar na lista', expectedResult: 'Novo item aparece na listagem' },
        ],
        expectedResults: 'Registro criado e exibido na lista',
        tags: ['create', 'crud', 'formulário'],
      },
      {
        title: 'Editar registro existente',
        description: 'Verificar se é possível editar um item existente',
        category: 'crud',
        severity: 'high',
        steps: [
          { order: 1, action: 'Selecionar um registro', expectedResult: 'Registro selecionado' },
          { order: 2, action: 'Clicar em "Editar"', expectedResult: 'Formulário abre com dados preenchidos' },
          { order: 3, action: 'Modificar campos', expectedResult: 'Alterações aplicadas' },
          { order: 4, action: 'Clicar em "Salvar"', expectedResult: 'Alterações salvas com sucesso' },
        ],
        expectedResults: 'Registro atualizado com as novas informações',
        tags: ['update', 'crud'],
      },
      {
        title: 'Deletar registro',
        description: 'Verificar se é possível deletar um item com confirmação',
        category: 'crud',
        severity: 'high',
        steps: [
          { order: 1, action: 'Selecionar um registro', expectedResult: 'Registro selecionado' },
          { order: 2, action: 'Clicar em "Deletar"', expectedResult: 'Modal de confirmação aparece' },
          { order: 3, action: 'Confirmar deleção', expectedResult: 'Registro removido da lista' },
        ],
        expectedResults: 'Registro deletado permanentemente',
        tags: ['delete', 'crud'],
      },
      {
        title: 'Validação de formulário',
        description: 'Verificar se as validações de campos obrigatórios funcionam',
        category: 'crud',
        severity: 'medium',
        steps: [
          { order: 1, action: 'Abrir formulário de criação', expectedResult: 'Formulário vazio abre' },
          { order: 2, action: 'Tentar salvar sem preencher campos', expectedResult: 'Erros de validação exibidos' },
          { order: 3, action: 'Preencher com dados inválidos', expectedResult: 'Erros específicos por campo' },
        ],
        expectedResults: 'Validações impedem dados inválidos',
        tags: ['validação', 'formulário'],
      },
    ],
  },
  {
    id: 'tpl-payments',
    name: 'Pagamentos & Checkout',
    description: 'Testes para fluxo de pagamento, integração com Stripe e processamento',
    icon: 'PAY',
    color: '#e17055',
    category: 'payments',
    testCases: [
      {
        title: 'Fluxo de checkout completo',
        description: 'Verificar o fluxo completo do carrinho até a confirmação de pagamento',
        category: 'payments',
        severity: 'critical',
        steps: [
          { order: 1, action: 'Adicionar item ao carrinho', expectedResult: 'Item adicionado com sucesso' },
          { order: 2, action: 'Ir para checkout', expectedResult: 'Página de checkout carrega' },
          { order: 3, action: 'Preencher dados de pagamento', expectedResult: 'Dados aceitos pelo formulário' },
          { order: 4, action: 'Confirmar pagamento', expectedResult: 'Processamento iniciado' },
          { order: 5, action: 'Verificar confirmação', expectedResult: 'Página de sucesso exibida' },
        ],
        expectedResults: 'Pagamento processado e confirmação exibida',
        tags: ['checkout', 'pagamento', 'stripe'],
      },
      {
        title: 'Pagamento com cartão recusado',
        description: 'Verificar tratamento de erro quando cartão é recusado',
        category: 'payments',
        severity: 'high',
        steps: [
          { order: 1, action: 'Inserir cartão com fundos insuficientes', expectedResult: 'Formulário aceita os dados' },
          { order: 2, action: 'Tentar processar pagamento', expectedResult: 'Erro retornado pelo gateway' },
          { order: 3, action: 'Verificar mensagem de erro', expectedResult: 'Mensagem clara exibida ao usuário' },
        ],
        expectedResults: 'Erro tratado gracefulment, usuário pode tentar outro cartão',
        tags: ['pagamento', 'erro', 'negative'],
      },
      {
        title: 'Cálculo de totais e impostos',
        description: 'Verificar se os cálculos de preço estão corretos',
        category: 'payments',
        severity: 'critical',
        steps: [
          { order: 1, action: 'Adicionar múltiplos itens', expectedResult: 'Itens no carrinho' },
          { order: 2, action: 'Verificar subtotal', expectedResult: 'Soma correta dos itens' },
          { order: 3, action: 'Aplicar cupom de desconto', expectedResult: 'Desconto aplicado corretamente' },
          { order: 4, action: 'Verificar total final', expectedResult: 'Total com desconto e impostos' },
        ],
        expectedResults: 'Todos os valores calculados corretamente',
        tags: ['cálculo', 'preço', 'impostos'],
      },
    ],
  },
  {
    id: 'tpl-uiux',
    name: 'UI/UX & Design',
    description: 'Testes de interface, consistência visual e experiência do usuário',
    icon: 'UI',
    color: '#74b9ff',
    category: 'ui-ux',
    testCases: [
      {
        title: 'Consistência visual',
        description: 'Verificar se cores, fontes e espaçamentos seguem o design system',
        category: 'ui-ux',
        severity: 'medium',
        steps: [
          { order: 1, action: 'Navegar por todas as páginas', expectedResult: 'Consistência visual mantida' },
          { order: 2, action: 'Verificar tipografia', expectedResult: 'Fontes e tamanhos consistentes' },
          { order: 3, action: 'Verificar espaçamentos', expectedResult: 'Padding e margin uniformes' },
        ],
        expectedResults: 'Interface consistente em todas as páginas',
        tags: ['design', 'visual', 'consistência'],
      },
      {
        title: 'Feedback de loading',
        description: 'Verificar se indicadores de carregamento são exibidos',
        category: 'ui-ux',
        severity: 'medium',
        steps: [
          { order: 1, action: 'Disparar ação que carrega dados', expectedResult: 'Spinner/loading exibido' },
          { order: 2, action: 'Aguardar carregamento', expectedResult: 'Loading desaparece ao completar' },
        ],
        expectedResults: 'Feedback visual de loading adequado',
        tags: ['loading', 'ux', 'feedback'],
      },
    ],
  },
  {
    id: 'tpl-responsive',
    name: 'Responsividade & Mobile',
    description: 'Testes de layout responsivo em diferentes tamanhos de tela',
    icon: 'MOBILE',
    color: '#fdcb6e',
    category: 'responsive',
    testCases: [
      {
        title: 'Layout mobile (< 768px)',
        description: 'Verificar se o layout funciona em telas pequenas',
        category: 'responsive',
        severity: 'high',
        steps: [
          { order: 1, action: 'Redimensionar para 375px', expectedResult: 'Layout adapta corretamente' },
          { order: 2, action: 'Verificar menu hamburger', expectedResult: 'Menu abre/fecha corretamente' },
          { order: 3, action: 'Testar interações touch', expectedResult: 'Botões e links clicáveis' },
        ],
        expectedResults: 'App totalmente funcional em mobile',
        tags: ['mobile', 'responsivo'],
      },
      {
        title: 'Layout tablet (768px - 1024px)',
        description: 'Verificar layout em tablets',
        category: 'responsive',
        severity: 'medium',
        steps: [
          { order: 1, action: 'Redimensionar para 768px', expectedResult: 'Layout adapta para tablet' },
          { order: 2, action: 'Verificar grid', expectedResult: 'Colunas ajustam corretamente' },
        ],
        expectedResults: 'Layout otimizado para tablet',
        tags: ['tablet', 'responsivo'],
      },
    ],
  },
  {
    id: 'tpl-api',
    name: 'API & Integração',
    description: 'Testes de endpoints, respostas da API e integração backend',
    icon: 'API',
    color: '#a29bfe',
    category: 'api',
    testCases: [
      {
        title: 'Endpoint GET retorna dados',
        description: 'Verificar se os endpoints GET retornam os dados esperados',
        category: 'api',
        severity: 'critical',
        steps: [
          { order: 1, action: 'Fazer requisição GET', expectedResult: 'Status 200 OK' },
          { order: 2, action: 'Verificar response body', expectedResult: 'JSON com estrutura correta' },
          { order: 3, action: 'Verificar headers', expectedResult: 'Content-Type e auth headers corretos' },
        ],
        expectedResults: 'Dados retornados corretamente',
        tags: ['api', 'get', 'endpoint'],
      },
      {
        title: 'Endpoint POST cria recurso',
        description: 'Verificar se endpoints POST criam recursos corretamente',
        category: 'api',
        severity: 'critical',
        steps: [
          { order: 1, action: 'Fazer requisição POST com payload', expectedResult: 'Status 201 Created' },
          { order: 2, action: 'Verificar recurso criado', expectedResult: 'Recurso existe no banco' },
        ],
        expectedResults: 'Recurso criado via API',
        tags: ['api', 'post', 'create'],
      },
    ],
  },
  {
    id: 'tpl-security',
    name: 'Segurança',
    description: 'Testes de segurança, XSS, CSRF e proteção de dados',
    icon: 'SEC',
    color: '#d63031',
    category: 'security',
    testCases: [
      {
        title: 'Proteção contra XSS',
        description: 'Verificar se inputs são sanitizados contra scripts maliciosos',
        category: 'security',
        severity: 'critical',
        steps: [
          { order: 1, action: 'Inserir script em campo de texto', expectedResult: 'Script sanitizado' },
          { order: 2, action: 'Salvar e visualizar', expectedResult: 'Script não executa' },
        ],
        expectedResults: 'XSS prevenido',
        tags: ['segurança', 'xss'],
      },
      {
        title: 'Autenticação de rotas protegidas',
        description: 'Verificar se rotas autenticadas bloqueiam acesso não autorizado',
        category: 'security',
        severity: 'critical',
        steps: [
          { order: 1, action: 'Acessar rota protegida sem login', expectedResult: 'Redireciona para login' },
          { order: 2, action: 'Acessar com token expirado', expectedResult: 'Solicita re-login' },
        ],
        expectedResults: 'Rotas protegidas corretamente',
        tags: ['segurança', 'auth', 'rotas'],
      },
    ],
  },
  {
    id: 'tpl-performance',
    name: 'Performance',
    description: 'Testes de velocidade de carregamento e otimização',
    icon: 'PERF',
    color: '#00cec9',
    category: 'performance',
    testCases: [
      {
        title: 'Primeiro carregamento (LCP)',
        description: 'Verificar tempo de carregamento da primeira página',
        category: 'performance',
        severity: 'high',
        steps: [
          { order: 1, action: 'Abrir DevTools > Performance', expectedResult: 'DevTools aberto' },
          { order: 2, action: 'Carregar página com cache limpo', expectedResult: 'Página carrega' },
          { order: 3, action: 'Verificar LCP', expectedResult: 'LCP < 2.5s' },
        ],
        expectedResults: 'Carregamento dentro dos limites aceitáveis',
        tags: ['performance', 'lcp', 'loading'],
      },
    ],
  },
  {
    id: 'tpl-accessibility',
    name: 'Acessibilidade (a11y)',
    description: 'Testes de acessibilidade conforme WCAG 2.1',
    icon: 'A11Y',
    color: '#6c5ce7',
    category: 'accessibility',
    testCases: [
      {
        title: 'Navegação por teclado',
        description: 'Verificar se toda a interface é navegável por teclado',
        category: 'accessibility',
        severity: 'high',
        steps: [
          { order: 1, action: 'Usar apenas Tab/Shift+Tab', expectedResult: 'Todos os elementos focáveis' },
          { order: 2, action: 'Verificar focus visible', expectedResult: 'Focus ring visível' },
          { order: 3, action: 'Testar Enter/Space em botões', expectedResult: 'Ações executadas' },
        ],
        expectedResults: 'Navegação completa por teclado',
        tags: ['a11y', 'teclado'],
      },
    ],
  },
];

// Convert to TestTemplate type
export const defaultTemplates: TestTemplate[] = rawTemplates.map(t => ({
  ...t,
  testCases: t.testCases.map(tc => ({
    ...tc,
    steps: tc.steps.map(s => ({ ...s, id: '', status: 'pending' as const })),
  })),
}));

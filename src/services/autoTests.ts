export interface AutoTestResult {
  name: string;
  category: string;
  status: 'pass' | 'fail' | 'warning' | 'error';
  severity: 'critical' | 'high' | 'medium' | 'low';
  detail: string;
  duration: number;
  payload?: string;
  responseInfo?: string;
}

export interface AutoTestSuite {
  id: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  categoryGroup: string;
  run: (baseUrl: string, corsProxy?: string) => Promise<AutoTestResult[]>;
}

// ── XSS Payloads ──────────────────────────────────────
const XSS_PAYLOADS = [
  '<script>alert("XSS")</script>',
  '"><script>alert(1)</script>',
  "'-alert(1)-'",
  '<img src=x onerror=alert(1)>',
  '<svg/onload=alert(1)>',
  'javascript:alert(1)',
  '<iframe src="javascript:alert(1)">',
  '<body onload=alert(1)>',
  '<input onfocus=alert(1) autofocus>',
  '<marquee onstart=alert(1)>',
  '<details open ontoggle=alert(1)>',
];

// ── SQL Injection Payloads ────────────────────────────
const SQLI_PAYLOADS = [
  "' OR '1'='1",
  "' OR 1=1--",
  "' UNION SELECT NULL--",
  "admin'--",
  "'; DROP TABLE users--",
  "1; SELECT * FROM information_schema.tables",
  "' AND 1=CONVERT(int,(SELECT TOP 1 table_name FROM information_schema.tables))--",
];

// ── Path Traversal Payloads ───────────────────────────
const TRAVERSAL_PAYLOADS = [
  '../../../etc/passwd',
  '..%2F..%2F..%2Fetc%2Fpasswd',
  '....//....//....//etc/passwd',
  '/etc/shadow',
  'C:\\Windows\\System32\\drivers\\etc\\hosts',
];

// ── Security Headers to Check ─────────────────────────
const SECURITY_HEADERS = [
  { name: 'Content-Security-Policy', severity: 'high' as const, detail: 'CSP previne XSS e injection' },
  { name: 'X-Content-Type-Options', severity: 'medium' as const, detail: 'Previne MIME sniffing' },
  { name: 'X-Frame-Options', severity: 'medium' as const, detail: 'Previne clickjacking' },
  { name: 'Strict-Transport-Security', severity: 'high' as const, detail: 'Força HTTPS' },
  { name: 'X-XSS-Protection', severity: 'low' as const, detail: 'Proteção XSS legacy' },
  { name: 'Referrer-Policy', severity: 'low' as const, detail: 'Controla referrer info' },
  { name: 'Permissions-Policy', severity: 'low' as const, detail: 'Controla features do browser' },
];

// ── CORS Proxies ──────────────────────────────────────
function buildProxyUrl(url: string, proxyBase: string): string {
  // corsproxy.io expects raw URL after ?
  if (proxyBase.includes('corsproxy.io')) {
    return `${proxyBase}${url}`;
  }
  // allorigins and codetabs need encoded URL
  return `${proxyBase}${encodeURIComponent(url)}`;
}

async function fetchWithProxy(url: string, options: RequestInit, timeout: number): Promise<Response | null> {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeout);
  try {
    // Try direct fetch first (works if server has CORS headers)
    try {
      const res = await fetch(url, { ...options, signal: controller.signal });
      return res; // return even non-ok responses for security tests
    } catch { /* fall through to proxies */ }

    // Try CORS proxies as fallback
    const proxies = [
      'https://corsproxy.io/?',
      'https://api.allorigins.win/raw?url=',
      'https://api.codetabs.com/v1/proxy?quest=',
    ];

    for (const proxy of proxies) {
      try {
        const proxyUrl = buildProxyUrl(url, proxy);
        const res = await fetch(proxyUrl, { ...options, signal: controller.signal });
        return res;
      } catch {
        continue; // try next proxy
      }
    }
    return null;
  } finally {
    clearTimeout(id);
  }
}

async function timed<T>(fn: () => Promise<T>): Promise<{ result: T; duration: number }> {
  const start = performance.now();
  const result = await fn();
  const duration = Math.round(performance.now() - start);
  return { result, duration };
}

function buildUrl(baseUrl: string, path: string): string {
  const base = baseUrl.replace(/\/+$/, '');
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return `${base}${cleanPath}`;
}

// ── Test Suites ───────────────────────────────────────
export const autoTestSuites: AutoTestSuite[] = [
  {
    id: 'xss-reflected',
    name: 'XSS Refletido',
    description: 'Testa parâmetros de URL com payloads XSS para detectar reflexão não sanitizada',
    icon: '💉',
    color: '#e17055',
    categoryGroup: 'security',
    run: async (baseUrl: string, corsProxy?: string) => {
      const results: AutoTestResult[] = [];
      const testParams = ['q', 'search', 'name', 'input', 'text', 'id', 'callback', 'redirect', 'url'];

      for (const param of testParams) {
        for (const payload of XSS_PAYLOADS.slice(0, 5)) {
          const url = buildUrl(baseUrl, `/?${param}=${encodeURIComponent(payload)}`);
          const { result: res, duration } = await timed(async () => {
            try {
              return await fetchWithProxy(url, {}, 5000);
            } catch {
              return null;
            }
          });

          if (!res) {
            results.push({
              name: `XSS no parâmetro "${param}"`,
              category: 'xss',
              status: 'error',
              severity: 'medium',
              detail: `Falha ao conectar com ${url}`,
              duration,
              payload,
            });
            continue;
          }

          const text = await res.text();
          const reflected = text.includes(payload) || text.includes(encodeURIComponent(payload));

          if (reflected) {
            // Check if it's properly encoded/sanitised in context
            const hasScriptTag = text.includes('<script>alert');
            const hasOnEvent = text.includes('onerror=') || text.includes('onload=');
            
            if (hasScriptTag || hasOnEvent) {
              results.push({
                name: `XSS Refletido no parâmetro "${param}"`,
                category: 'xss',
                status: 'fail',
                severity: 'critical',
                detail: `Payload refletido sem sanitização adequada! O payload aparece no HTML renderizado.`,
                duration,
                payload,
                responseInfo: `Status: ${res.status}, Content-Type: ${res.headers.get('content-type')}`,
              });
            } else {
              results.push({
                name: `XSS no parâmetro "${param}"`,
                category: 'xss',
                status: 'warning',
                severity: 'high',
                detail: `Payload refletido mas parece estar HTML-encoded. Verificar manualmente.`,
                duration,
                payload,
                responseInfo: `Status: ${res.status}`,
              });
            }
          } else {
            results.push({
              name: `XSS no parâmetro "${param}"`,
              category: 'xss',
              status: 'pass',
              severity: 'critical',
              detail: `Payload não refletido — aparente sanitização correta.`,
              duration,
              payload,
            });
          }
        }
      }

      return results;
    },
  },
  {
    id: 'xss-stored-form',
    name: 'XSS em Formulários',
    description: 'Tenta enviar payloads XSS via POST simulando submissão de formulário',
    icon: '📝',
    color: '#d63031',
    categoryGroup: 'security',
    run: async (baseUrl: string, corsProxy?: string) => {
      const results: AutoTestResult[] = [];
      const endpoints = ['/api/comments', '/api/feedback', '/api/messages', '/api/posts', '/api/reviews', '/submit', '/contact'];

      for (const endpoint of endpoints) {
        const url = buildUrl(baseUrl, endpoint);
        const payload = '<script>alert("XSS")</script>';

        const { result: res, duration } = await timed(async () => {
          try {
            return await fetchWithProxy(url, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ content: payload, message: payload, text: payload, body: payload }),
            }, 5000);
          } catch {
            return null;
          }
        });

        if (!res) {
          results.push({
            name: `XSS POST em ${endpoint}`,
            category: 'xss',
            status: 'error',
            severity: 'medium',
            detail: `Endpoint não respondeu — pode não existir ou bloquear CORS.`,
            duration,
            payload,
          });
          continue;
        }

        if (res.status >= 200 && res.status < 300) {
          const text = await res.text();
          if (text.includes('<script>alert')) {
            results.push({
              name: `XSS Stored em ${endpoint}`,
              category: 'xss',
              status: 'fail',
              severity: 'critical',
              detail: `Servidor aceitou e refletiu o payload XSS sem sanitização!`,
              duration,
              payload,
              responseInfo: `Status: ${res.status}`,
            });
          } else {
            results.push({
              name: `XSS POST em ${endpoint}`,
              category: 'xss',
              status: 'pass',
              severity: 'critical',
              detail: `Payload enviado com sucesso, sem reflexão detectada.`,
              duration,
              payload,
              responseInfo: `Status: ${res.status}`,
            });
          }
        } else if (res.status === 403 || res.status === 405) {
          results.push({
            name: `XSS POST em ${endpoint}`,
            category: 'xss',
            status: 'pass',
            severity: 'critical',
            detail: `Endpoint bloqueou a requisição (${res.status}) — boa proteção.`,
            duration,
            payload,
          });
        } else {
          results.push({
            name: `XSS POST em ${endpoint}`,
            category: 'xss',
            status: 'warning',
            severity: 'medium',
            detail: `Resposta inesperada: ${res.status}`,
            duration,
            payload,
          });
        }
      }

      return results;
    },
  },
  {
    id: 'security-headers',
    name: 'Headers de Segurança',
    description: 'Verifica presença de headers de segurança HTTP essenciais',
    icon: '🛡️',
    color: '#6c5ce7',
    categoryGroup: 'headers',
    run: async (baseUrl: string, corsProxy?: string) => {
      const results: AutoTestResult[] = [];
      const { result: res, duration: totalDuration } = await timed(async () => {
        try {
          return await fetchWithProxy(baseUrl, {}, 5000);
        } catch {
          return null;
        }
      });

      if (!res) {
        return [{
          name: 'Headers de Segurança',
          category: 'headers',
          status: 'error',
          severity: 'high',
          detail: 'Não foi possível conectar ao servidor para verificar headers.',
          duration: totalDuration,
        }];
      }

      for (const header of SECURITY_HEADERS) {
        const value = res.headers.get(header.name);
        const duration = totalDuration;

        if (value) {
          results.push({
            name: header.name,
            category: 'headers',
            status: 'pass',
            severity: header.severity,
            detail: `${header.detail}. Valor: ${value.substring(0, 80)}`,
            duration,
          });
        } else {
          results.push({
            name: header.name,
            category: 'headers',
            status: 'fail',
            severity: header.severity,
            detail: `Header ausente! ${header.detail}.`,
            duration,
          });
        }
      }

      // Check for server info leaks
      const serverHeader = res.headers.get('server');
      const xPoweredBy = res.headers.get('x-powered-by');

      if (serverHeader) {
        results.push({
          name: 'Server Header (info leak)',
          category: 'headers',
          status: 'warning',
          severity: 'low',
          detail: `Header "Server" exposto: "${serverHeader}" — revela tecnologia do servidor.`,
          duration: totalDuration,
        });
      }

      if (xPoweredBy) {
        results.push({
          name: 'X-Powered-By (info leak)',
          category: 'headers',
          status: 'warning',
          severity: 'low',
          detail: `Header "X-Powered-By" exposto: "${xPoweredBy}" — revela stack.`,
          duration: totalDuration,
        });
      }

      return results;
    },
  },
  {
    id: 'sqli-basic',
    name: 'SQL Injection Básico',
    description: 'Testa parâmetros de URL com payloads SQLi básicos',
    icon: '🗃️',
    color: '#e17055',
    categoryGroup: 'security',
    run: async (baseUrl: string, corsProxy?: string) => {
      const results: AutoTestResult[] = [];
      const testParams = ['id', 'user', 'search', 'q', 'page', 'item', 'product'];

      for (const param of testParams) {
        for (const payload of SQLI_PAYLOADS.slice(0, 3)) {
          const url = buildUrl(baseUrl, `/?${param}=${encodeURIComponent(payload)}`);
          const { result: res, duration } = await timed(async () => {
            try {
              return await fetchWithProxy(url, {}, 5000);
            } catch {
              return null;
            }
          });

          if (!res) continue;

          const text = await res.text();
          const sqlErrorPatterns = [
            /sql\s+syntax/i, /mysql/i, /postgres/i, /sqlite/i,
            /ORA-\d+/i, /unclosed quotation/i, /incorrect syntax/i,
            /mysqli?_?query/i, /PDOException/i,
          ];

          const hasSqlError = sqlErrorPatterns.some(p => p.test(text));

          if (hasSqlError) {
            results.push({
              name: `SQLi no parâmetro "${param}"`,
              category: 'sqli',
              status: 'fail',
              severity: 'critical',
              detail: `Erro de SQL detectado na resposta! Possível vulnerabilidade.`,
              duration,
              payload,
              responseInfo: `Status: ${res.status}`,
            });
          } else if (res.status === 500) {
            results.push({
              name: `SQLi no parâmetro "${param}"`,
              category: 'sqli',
              status: 'warning',
              severity: 'high',
              detail: `Status 500 retornado — possível erro interno causado pelo payload.`,
              duration,
              payload,
            });
          } else {
            results.push({
              name: `SQLi no parâmetro "${param}"`,
              category: 'sqli',
              status: 'pass',
              severity: 'critical',
              detail: `Nenhum erro SQL detectado.`,
              duration,
              payload,
            });
          }
        }
      }

      return results;
    },
  },
  {
    id: 'cors-check',
    name: 'CORS Configuration',
    description: 'Verifica se a configuração CORS permite origens arbitrárias',
    icon: '🌐',
    color: '#0984e3',
    categoryGroup: 'security',
    run: async (baseUrl: string, corsProxy?: string) => {
      const results: AutoTestResult[] = [];
      const evilOrigin = 'https://evil-site-attacker.com';

      const { result: res, duration } = await timed(async () => {
        try {
          return await fetchWithProxy(baseUrl, {
            headers: { Origin: evilOrigin },
          }, 5000);
        } catch {
          return null;
        }
      });

      if (!res) {
        return [{
          name: 'CORS Check',
          category: 'cors',
          status: 'error',
          severity: 'medium',
          detail: 'Não foi possível conectar para verificar CORS.',
          duration,
        }];
      }

      const acao = res.headers.get('Access-Control-Allow-Origin');
      const acam = res.headers.get('Access-Control-Allow-Methods');
      const acac = res.headers.get('Access-Control-Allow-Credentials');

      if (acao === '*') {
        results.push({
          name: 'CORS - Allow-Origin: *',
          category: 'cors',
          status: 'fail',
          severity: 'high',
          detail: 'Wildcard (*) no Access-Control-Allow-Origin permite qualquer origem ler dados!',
          duration,
          responseInfo: `ACAO: ${acao}`,
        });
      } else if (acao === evilOrigin) {
        results.push({
          name: 'CORS - Origin Reflection',
          category: 'cors',
          status: 'fail',
          severity: 'critical',
          detail: 'Servidor reflete o Origin da requisição — qualquer domínio pode acessar!',
          duration,
          responseInfo: `ACAO: ${acao}`,
        });
      } else if (acao) {
        results.push({
          name: 'CORS - Allow-Origin configurado',
          category: 'cors',
          status: 'pass',
          severity: 'high',
          detail: `Origem restrita: ${acao}`,
          duration,
          responseInfo: `ACAO: ${acao}`,
        });
      } else {
        results.push({
          name: 'CORS - Sem header ACAO',
          category: 'cors',
          status: 'pass',
          severity: 'high',
          detail: 'Sem header CORS — same-origin policy padrão protege.',
          duration,
        });
      }

      if (acac === 'true' && acao === '*') {
        results.push({
          name: 'CORS - Credentials com wildcard',
          category: 'cors',
          status: 'fail',
          severity: 'critical',
          detail: 'Access-Control-Allow-Credentials: true com Allow-Origin: * — MUITO PERIGOSO!',
          duration,
          responseInfo: `ACAC: ${acac}`,
        });
      }

      return results;
    },
  },
  {
    id: 'path-traversal',
    name: 'Path Traversal',
    description: 'Tenta acessar arquivos do servidor via path traversal',
    icon: '📁',
    color: '#fdcb6e',
    categoryGroup: 'security',
    run: async (baseUrl: string, corsProxy?: string) => {
      const results: AutoTestResult[] = [];

      for (const payload of TRAVERSAL_PAYLOADS.slice(0, 3)) {
        const url = buildUrl(baseUrl, `/static/${payload}`);
        const { result: res, duration } = await timed(async () => {
          try {
            return await fetchWithProxy(url, {}, 5000);
          } catch {
            return null;
          }
        });

        if (!res) continue;

        if (res.status === 200) {
          const text = await res.text();
          const sensitivePatterns = [/root:/, /\/bin\/bash/, /\[boot loader\]/, /NT AUTHORITY/];
          const isSensitive = sensitivePatterns.some(p => p.test(text));

          if (isSensitive) {
            results.push({
              name: `Path Traversal: ${payload}`,
              category: 'traversal',
              status: 'fail',
              severity: 'critical',
              detail: 'Arquivo sensível acessível! Servidor expõe arquivos do sistema.',
              duration,
              payload,
              responseInfo: `Status: ${res.status}, Size: ${text.length} bytes`,
            });
          } else {
            results.push({
              name: `Path Traversal: ${payload}`,
              category: 'traversal',
              status: 'warning',
              severity: 'high',
              detail: `Status 200 retornado — verificar conteúdo manualmente.`,
              duration,
              payload,
            });
          }
        } else if (res.status === 403 || res.status === 404) {
          results.push({
            name: `Path Traversal: ${payload}`,
            category: 'traversal',
            status: 'pass',
            severity: 'critical',
            detail: `Bloqueado (${res.status}) — proteção contra traversal ativa.`,
            duration,
            payload,
          });
        }
      }

      return results;
    },
  },
  {
    id: 'ssl-tls',
    name: 'SSL/TLS Check',
    description: 'Verifica se o site usa HTTPS e redireciona corretamente',
    icon: '🔒',
    color: '#00b894',
    categoryGroup: 'security',
    run: async (baseUrl: string, corsProxy?: string) => {
      const results: AutoTestResult[] = [];

      const isHttps = baseUrl.startsWith('https://');
      const duration = 0;

      if (!isHttps) {
        results.push({
          name: 'HTTPS não detectado',
          category: 'ssl',
          status: 'fail',
          severity: 'critical',
          detail: 'URL não usa HTTPS! Dados trafegam em texto puro.',
          duration,
        });
      } else {
        results.push({
          name: 'HTTPS ativo',
          category: 'ssl',
          status: 'pass',
          severity: 'critical',
          detail: 'Conexão usa HTTPS.',
          duration,
        });
      }

      // Check HTTP -> HTTPS redirect
      const httpUrl = baseUrl.replace('https://', 'http://');
      if (httpUrl !== baseUrl) {
        const { result: res, duration: redirectDuration } = await timed(async () => {
          try {
            return await fetchWithProxy(httpUrl, { redirect: 'manual' }, 5000);
          } catch {
            return null;
          }
        });

        if (res && (res.status === 301 || res.status === 302 || res.status === 307 || res.status === 308)) {
          const location = res.headers.get('location');
          results.push({
            name: 'Redirect HTTP → HTTPS',
            category: 'ssl',
            status: 'pass',
            severity: 'high',
            detail: `HTTP redireciona para HTTPS (${res.status} → ${location}).`,
            duration: redirectDuration,
          });
        } else if (res && res.status >= 200 && res.status < 300) {
          results.push({
            name: 'Sem redirect HTTP → HTTPS',
            category: 'ssl',
            status: 'fail',
            severity: 'high',
            detail: 'HTTP serve conteúdo sem redirecionar para HTTPS!',
            duration: redirectDuration,
          });
        }
      }

      return results;
    },
  },
  {
    id: 'performance-basic',
    name: 'Performance Básica',
    description: 'Mede tempos de resposta e tamanho de payloads',
    icon: '⚡',
    color: '#00cec9',
    categoryGroup: 'performance',
    run: async (baseUrl: string, corsProxy?: string) => {
      const results: AutoTestResult[] = [];

      // Main page load
      const { result: res, duration } = await timed(async () => {
        try {
          return await fetchWithProxy(baseUrl, {}, 15000);
        } catch {
          return null;
        }
      });

      if (!res) {
        return [{
          name: 'Performance',
          category: 'performance',
          status: 'error',
          severity: 'medium',
          detail: 'Não foi possível conectar para medir performance.',
          duration,
        }];
      }

      const contentLength = res.headers.get('content-length');
      const contentType = res.headers.get('content-type') || '';

      // TTFB check
      if (duration > 3000) {
        results.push({
          name: 'Time to First Byte (TTFB)',
          category: 'performance',
          status: 'fail',
          severity: 'high',
          detail: `TTFB muito alto: ${duration}ms (ideal: < 600ms)`,
          duration,
        });
      } else if (duration > 1000) {
        results.push({
          name: 'Time to First Byte (TTFB)',
          category: 'performance',
          status: 'warning',
          severity: 'medium',
          detail: `TTFB razoável: ${duration}ms (ideal: < 600ms)`,
          duration,
        });
      } else {
        results.push({
          name: 'Time to First Byte (TTFB)',
          category: 'performance',
          status: 'pass',
          severity: 'medium',
          detail: `TTFB bom: ${duration}ms`,
          duration,
        });
      }

      // Response size
      if (contentLength) {
        const sizeKB = Math.round(parseInt(contentLength) / 1024);
        if (sizeKB > 2000) {
          results.push({
            name: 'Tamanho da resposta',
            category: 'performance',
            status: 'warning',
            severity: 'low',
            detail: `Resposta grande: ${sizeKB}KB — considerar otimização.`,
            duration,
          });
        } else {
          results.push({
            name: 'Tamanho da resposta',
            category: 'performance',
            status: 'pass',
            severity: 'low',
            detail: `Tamanho OK: ${sizeKB}KB`,
            duration,
          });
        }
      }

      // Compression check
      const contentEncoding = res.headers.get('content-encoding');
      if (contentType.includes('html') || contentType.includes('javascript')) {
        if (contentEncoding) {
          results.push({
            name: 'Compressão',
            category: 'performance',
            status: 'pass',
            severity: 'low',
            detail: `Compressão ativa: ${contentEncoding}`,
            duration,
          });
        } else {
          results.push({
            name: 'Sem compressão',
            category: 'performance',
            status: 'warning',
            severity: 'medium',
            detail: 'Resposta sem compressão (gzip/br) — adicionar para melhorar performance.',
            duration,
          });
        }
      }

      return results;
    },
  },
  {
    id: 'open-redirect',
    name: 'Open Redirect',
    description: 'Testa se parâmetros de redirect permitem redirecionar para sites externos',
    icon: '↗️',
    color: '#a29bfe',
    categoryGroup: 'security',
    run: async (baseUrl: string, corsProxy?: string) => {
      const results: AutoTestResult[] = [];
      const redirectParams = ['redirect', 'url', 'next', 'return', 'to', 'dest', 'redir', 'returnUrl', 'continue'];
      const evilUrl = 'https://evil-site-attacker.com';

      for (const param of redirectParams) {
        const url = buildUrl(baseUrl, `/?${param}=${encodeURIComponent(evilUrl)}`);
        const { result: res, duration } = await timed(async () => {
          try {
            return await fetchWithProxy(url, { redirect: 'manual' }, 5000);
          } catch {
            return null;
          }
        });

        if (!res) continue;

        if ([301, 302, 303, 307, 308].includes(res.status)) {
          const location = res.headers.get('location') || '';
          if (location.includes('evil-site-attacker')) {
            results.push({
              name: `Open Redirect no parâmetro "${param}"`,
              category: 'redirect',
              status: 'fail',
              severity: 'high',
              detail: `Servidor redireciona para URL externo! Vulnerável a phishing.`,
              duration,
              payload: evilUrl,
              responseInfo: `Location: ${location}`,
            });
          } else {
            results.push({
              name: `Redirect no parâmetro "${param}"`,
              category: 'redirect',
              status: 'pass',
              severity: 'high',
              detail: `Redirecionamento validado — não permite domínio externo.`,
              duration,
              payload: evilUrl,
            });
          }
        }
      }

      if (results.length === 0) {
        results.push({
          name: 'Open Redirect',
          category: 'redirect',
          status: 'pass',
          severity: 'high',
          detail: 'Nenhum parâmetro de redirect detectado.',
          duration: 0,
        });
      }

      return results;
    },
  },
  {
    id: 'robots-sitemap',
    name: 'Robots.txt & Exposição',
    description: 'Verifica robots.txt e arquivos sensíveis expostos',
    icon: '🤖',
    color: '#636e72',
    categoryGroup: 'integrity',
    run: async (baseUrl: string, corsProxy?: string) => {
      const results: AutoTestResult[] = [];
      const sensitivePaths = [
        '/robots.txt', '/sitemap.xml', '/.env', '/.git/config',
        '/api/', '/admin', '/.well-known/security.txt',
        '/wp-admin', '/phpinfo.php', '/server-status',
        '/debug', '/.DS_Store', '/package.json',
      ];

      for (const path of sensitivePaths) {
        const url = buildUrl(baseUrl, path);
        const { result: res, duration } = await timed(async () => {
          try {
            return await fetchWithProxy(url, {}, 5000);
          } catch {
            return null;
          }
        });

        if (!res) continue;

        if (res.status === 200) {
          if (path === '/.env' || path === '/.git/config' || path === '/server-status') {
            results.push({
              name: `Arquivo sensível exposto: ${path}`,
              category: 'exposure',
              status: 'fail',
              severity: 'critical',
              detail: `${path} acessível publicamente! Remover imediatamente.`,
              duration,
            });
          } else if (path === '/robots.txt' || path === '/sitemap.xml') {
            const text = await res.text();
            const disallowLines = (text.match(/Disallow:/gi) || []).length;
            results.push({
              name: `${path} encontrado`,
              category: 'exposure',
              status: 'pass',
              severity: 'low',
              detail: `${path} existe com ${disallowLines} regras Disallow.`,
              duration,
              responseInfo: `Size: ${text.length} bytes`,
            });
          } else if (path === '/package.json') {
            results.push({
              name: 'package.json exposto',
              category: 'exposure',
              status: 'warning',
              severity: 'medium',
              detail: 'package.json acessível — revela dependências e versões.',
              duration,
            });
          } else {
            results.push({
              name: `Path acessível: ${path}`,
              category: 'exposure',
              status: 'warning',
              severity: 'low',
              detail: `Status 200 — verificar se deve ser público.`,
              duration,
            });
          }
        } else if (res.status === 403) {
          results.push({
            name: `${path} — bloqueado`,
            category: 'exposure',
            status: 'pass',
            severity: 'low',
            detail: `Acesso negado (403) — protegido.`,
            duration,
          });
        }
      }

      return results;
    },
  },

  // ═══════════════════════════════════════════════════════
  // NEW SUITES: UI, Accessibility, Responsiveness, Performance, Integrity
  // ═══════════════════════════════════════════════════════

  // ── UI / Pixel Perfect ────────────────────────────────
  {
    id: 'ui-color-contrast',
    name: 'Contraste de Cores (WCAG)',
    description: 'Analisa contraste entre texto e fundo nos elementos visíveis',
    icon: '🎨',
    color: '#e17055',
    categoryGroup: 'ui',
    run: async (baseUrl: string, corsProxy?: string) => {
      const results: AutoTestResult[] = [];
      const { result: res, duration } = await timed(async () => {
        try { return await fetchWithProxy(baseUrl, {}, 5000); } catch { return null; }
      });
      if (!res) {
        return [{ name: 'Contraste de Cores', category: 'ui', status: 'error', severity: 'medium', detail: 'Não foi possível acessar a página.', duration }];
      }
      const html = await res.text();
      const doc = new DOMParser().parseFromString(html, 'text/html');
      
      // Extract inline styles and <style> blocks for color analysis
      const styleBlocks = doc.querySelectorAll('style');
      let hasCustomColors = false;
      let cssText = '';
      styleBlocks.forEach(s => { cssText += s.textContent; hasCustomColors = true; });
      
      // Check for obvious bad patterns
      const lightOnLight = /color\s*:\s*#?(fff|fff{3}|ffffff|f5f5f5|eee|eeeeee)\b[^;]*;[^;]*background[^;]*#?(fff|fff{3}|ffffff|f5f5f5|eee|eeeeee)/i.test(cssText);
      const darkOnDark = /color\s*:\s*#?(000|000{3}|000000|111|111111|222|222222|333|333333)\b[^;]*;[^;]*background[^;]*#?(000|000{3}|000000|111|111111|222|222222|333|333333)/i.test(cssText);

      if (lightOnLight || darkOnDark) {
        results.push({
          name: 'Contraste de Cores',
          category: 'ui',
          status: 'fail',
          severity: 'high',
          detail: 'Possível baixo contraste detectado no CSS — cores similares para texto e fundo.',
          duration,
        });
      } else if (hasCustomColors) {
        results.push({
          name: 'Contraste de Cores',
          category: 'ui',
          status: 'pass',
          severity: 'high',
          detail: 'CSS com cores detectado. Verificar manualmente com ferramenta de contraste para WCAG AA (≥4.5:1).',
          duration,
        });
      } else {
        results.push({
          name: 'Contraste de Cores',
          category: 'ui',
          status: 'warning',
          severity: 'medium',
          detail: 'Sem blocos <style> inline encontrados. Verificar CSS externo.',
          duration,
        });
      }

      return results;
    },
  },
  {
    id: 'ui-font-consistency',
    name: 'Consistência de Fontes',
    description: 'Detecta se há muitas famílias de fontes diferentes (inconsistência visual)',
    icon: '🔤',
    color: '#a29bfe',
    categoryGroup: 'ui',
    run: async (baseUrl: string, corsProxy?: string) => {
      const results: AutoTestResult[] = [];
      const { result: res, duration } = await timed(async () => {
        try { return await fetchWithProxy(baseUrl, {}, 5000); } catch { return null; }
      });
      if (!res) {
        return [{ name: 'Consistência de Fontes', category: 'ui', status: 'error', severity: 'low', detail: 'Não foi possível acessar a página.', duration }];
      }
      const html = await res.text();
      const doc = new DOMParser().parseFromString(html, 'text/html');
      
      const fontFamilies = new Set<string>();
      // Check inline styles
      doc.querySelectorAll('[style]').forEach(el => {
        const style = (el as HTMLElement).getAttribute('style') || '';
        const match = style.match(/font-family\s*:\s*([^;]+)/i);
        if (match) fontFamilies.add(match[1].trim());
      });
      // Check style blocks
      doc.querySelectorAll('style').forEach(s => {
        const matches = s.textContent.match(/font-family\s*:\s*([^;]+)/gi);
        if (matches) matches.forEach(m => {
          const val = m.replace(/font-family\s*:\s*/i, '').trim();
          fontFamilies.add(val);
        });
      });
      // Check Google Fonts links
      doc.querySelectorAll('link[href*="fonts.googleapis"]').forEach(link => {
        const href = link.getAttribute('href') || '';
        const match = href.match(/family=([^&]+)/);
        if (match) fontFamilies.add(decodeURIComponent(match[1].replace(/\+/g, ' ')));
      });

      if (fontFamilies.size > 4) {
        results.push({
          name: 'Consistência de Fontes',
          category: 'ui',
          status: 'warning',
          severity: 'medium',
          detail: `${fontFamilies.size} famílias de fontes detectadas: ${[...fontFamilies].slice(0, 5).join(', ')}. Ideal: 2-3.`,
          duration,
        });
      } else if (fontFamilies.size > 0) {
        results.push({
          name: 'Consistência de Fontes',
          category: 'ui',
          status: 'pass',
          severity: 'low',
          detail: `${fontFamilies.size} família(s) de fontes — consistente.`,
          duration,
        });
      } else {
        results.push({
          name: 'Consistência de Fontes',
          category: 'ui',
          status: 'pass',
          severity: 'low',
          detail: 'Usando fontes padrão do sistema.',
          duration,
        });
      }

      return results;
    },
  },
  {
    id: 'ui-alt-text',
    name: 'Imagens sem Alt Text',
    description: 'Verifica se todas as imagens possuem texto alternativo para acessibilidade',
    icon: '🖼️',
    color: '#00b894',
    categoryGroup: 'ui',
    run: async (baseUrl: string, corsProxy?: string) => {
      const results: AutoTestResult[] = [];
      const { result: res, duration } = await timed(async () => {
        try { return await fetchWithProxy(baseUrl, {}, 5000); } catch { return null; }
      });
      if (!res) return [];
      const html = await res.text();
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const images = doc.querySelectorAll('img');
      const missingAlt: string[] = [];
      images.forEach(img => {
        const alt = img.getAttribute('alt');
        const src = img.getAttribute('src') || '';
        if (alt === null || alt === undefined) missingAlt.push(src);
      });

      if (missingAlt.length > 0) {
        results.push({
          name: 'Imagens sem Alt Text',
          category: 'ui',
          status: 'fail',
          severity: 'medium',
          detail: `${missingAlt.length} imagem(ns) sem alt: ${missingAlt.slice(0, 3).join(', ')}.`,
          duration,
        });
      } else {
        results.push({
          name: 'Imagens com Alt Text',
          category: 'ui',
          status: 'pass',
          severity: 'medium',
          detail: `Todas as ${images.length} imagem(ns) possuem alt text.`,
          duration,
        });
      }

      return results;
    },
  },
  {
    id: 'ui-broken-links',
    name: 'Links Internos Quebrados',
    description: 'Testa todos os links internos da página com HEAD requests',
    icon: '🔗',
    color: '#74b9ff',
    categoryGroup: 'ui',
    run: async (baseUrl: string, corsProxy?: string) => {
      const results: AutoTestResult[] = [];
      const { result: res, duration } = await timed(async () => {
        try { return await fetchWithProxy(baseUrl, {}, 5000); } catch { return null; }
      });
      if (!res) return [];
      const html = await res.text();
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const links = doc.querySelectorAll('a[href]');
      const internalLinks: string[] = [];
      const base = new URL(baseUrl);

      links.forEach(a => {
        const href = a.getAttribute('href') || '';
        if (href.startsWith('/') || href.startsWith(base.origin)) {
          internalLinks.push(href);
        }
      });

      const broken: string[] = [];
      for (const link of internalLinks.slice(0, 20)) {
        const url = link.startsWith('http') ? link : buildUrl(baseUrl, link);
        try {
          const headRes = await fetchWithProxy(url, { method: 'HEAD' }, 3000);
          if (headRes && headRes.status >= 400 && headRes.status !== 403) broken.push(link);
        } catch {
          broken.push(link);
        }
      }

      if (broken.length > 0) {
        results.push({
          name: 'Links Internos Quebrados',
          category: 'ui',
          status: 'fail',
          severity: 'high',
          detail: `${broken.length} link(s) quebrado(s): ${broken.slice(0, 3).join(', ')}.`,
          duration,
        });
      } else {
        results.push({
          name: 'Links Internos OK',
          category: 'ui',
          status: 'pass',
          severity: 'high',
          detail: `${internalLinks.length} link(s) interno(s) testados — todos OK.`,
          duration,
        });
      }

      return results;
    },
  },
  {
    id: 'ui-button-labels',
    name: 'Botões sem Label',
    description: 'Detecta botões sem texto visível, aria-label ou aria-labelledby',
    icon: '🔘',
    color: '#fdcb6e',
    categoryGroup: 'ui',
    run: async (baseUrl: string, corsProxy?: string) => {
      const results: AutoTestResult[] = [];
      const { result: res, duration } = await timed(async () => {
        try { return await fetchWithProxy(baseUrl, {}, 5000); } catch { return null; }
      });
      if (!res) return [];
      const html = await res.text();
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const buttons = doc.querySelectorAll('button, [role="button"]');
      const unlabeled: string[] = [];

      buttons.forEach(btn => {
        const text = btn.textContent?.trim() || '';
        const ariaLabel = btn.getAttribute('aria-label') || '';
        const title = btn.getAttribute('title') || '';
        const hasIcon = btn.querySelector('svg, img, i');
        if (!text && !ariaLabel && !title && !hasIcon) {
          unlabeled.push(btn.outerHTML.substring(0, 60));
        }
      });

      if (unlabeled.length > 0) {
        results.push({
          name: 'Botões sem Label',
          category: 'ui',
          status: 'fail',
          severity: 'medium',
          detail: `${unlabeled.length} botão(ões) sem texto ou label acessível.`,
          duration,
        });
      } else {
        results.push({
          name: 'Botões com Label',
          category: 'ui',
          status: 'pass',
          severity: 'medium',
          detail: `Todos os ${buttons.length} botões possuem label.`,
          duration,
        });
      }

      return results;
    },
  },
  {
    id: 'ui-overlapping-elements',
    name: 'Elementos Sobrepostos',
    description: 'Verifica se há muitos elementos com z-index alto (possível sobreposição)',
    icon: '📚',
    color: '#636e72',
    categoryGroup: 'ui',
    run: async (baseUrl: string, corsProxy?: string) => {
      const results: AutoTestResult[] = [];
      const { result: res, duration } = await timed(async () => {
        try { return await fetchWithProxy(baseUrl, {}, 5000); } catch { return null; }
      });
      if (!res) return [];
      const html = await res.text();
      const doc = new DOMParser().parseFromString(html, 'text/html');
      let highZIndexCount = 0;
      
      doc.querySelectorAll('[style]').forEach(el => {
        const style = (el as HTMLElement).getAttribute('style') || '';
        if (/z-index\s*:\s*\d{2,}/.test(style)) highZIndexCount++;
      });
      doc.querySelectorAll('style').forEach(s => {
        const matches = s.textContent.match(/z-index\s*:\s*\d{2,}/g);
        if (matches) highZIndexCount += matches.length;
      });

      if (highZIndexCount > 10) {
        results.push({
          name: 'Elementos com z-index alto',
          category: 'ui',
          status: 'warning',
          severity: 'low',
          detail: `${highZIndexCount} elementos com z-index ≥ 10 — verificar sobreposições.`,
          duration,
        });
      } else {
        results.push({
          name: 'z-index OK',
          category: 'ui',
          status: 'pass',
          severity: 'low',
          detail: `${highZIndexCount} elementos com z-index alto — dentro do normal.`,
          duration,
        });
      }

      return results;
    },
  },

  // ── Accessibility ────────────────────────────────────
  {
    id: 'a11y-heading-hierarchy',
    name: 'Hierarquia de Headings',
    description: 'Verifica se a hierarquia h1→h2→h3 está correta sem pulos',
    icon: '📑',
    color: '#6c5ce7',
    categoryGroup: 'a11y',
    run: async (baseUrl: string, corsProxy?: string) => {
      const results: AutoTestResult[] = [];
      const { result: res, duration } = await timed(async () => {
        try { return await fetchWithProxy(baseUrl, {}, 5000); } catch { return null; }
      });
      if (!res) return [];
      const html = await res.text();
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const headings = doc.querySelectorAll('h1, h2, h3, h4, h5, h6');
      const levels: number[] = [];
      headings.forEach(h => levels.push(parseInt(h.tagName[1])));

      if (levels.length === 0) {
        results.push({
          name: 'Hierarquia de Headings',
          category: 'a11y',
          status: 'fail',
          severity: 'medium',
          detail: 'Nenhum heading (h1-h6) encontrado na página.',
          duration,
        });
      } else {
        const hasSkip = levels.some((l, i) => i > 0 && l > levels[i - 1] + 1);
        const h1Count = levels.filter(l => l === 1).length;
        if (hasSkip) {
          results.push({
            name: 'Hierarquia de Headings',
            category: 'a11y',
            status: 'fail',
            severity: 'medium',
            detail: `Hierarquia pulada detectada (ex: h1 → h3).`,
            duration,
          });
        } else if (h1Count > 1) {
          results.push({
            name: 'Hierarquia de Headings',
            category: 'a11y',
            status: 'warning',
            severity: 'low',
            detail: `${h1Count} elementos <h1> — ideal: apenas 1.`,
            duration,
          });
        } else {
          results.push({
            name: 'Hierarquia de Headings',
            category: 'a11y',
            status: 'pass',
            severity: 'medium',
            detail: `Hierarquia correta com ${headings.length} headings.`,
            duration,
          });
        }
      }

      return results;
    },
  },
  {
    id: 'a11y-form-labels',
    name: 'Form Labels',
    description: 'Verifica se todo <input> tem <label> associado ou aria-label',
    icon: '🏷️',
    color: '#00b894',
    categoryGroup: 'a11y',
    run: async (baseUrl: string, corsProxy?: string) => {
      const results: AutoTestResult[] = [];
      const { result: res, duration } = await timed(async () => {
        try { return await fetchWithProxy(baseUrl, {}, 5000); } catch { return null; }
      });
      if (!res) return [];
      const html = await res.text();
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const inputs = doc.querySelectorAll('input:not([type="hidden"]), textarea, select');
      const unlabeled: string[] = [];

      inputs.forEach(input => {
        const id = input.getAttribute('id') || '';
        const ariaLabel = input.getAttribute('aria-label') || '';
        const ariaLabelledBy = input.getAttribute('aria-labelledby') || '';
        const placeholder = input.getAttribute('placeholder') || '';
        const hasLabel = id && doc.querySelector(`label[for="${id}"]`);
        if (!hasLabel && !ariaLabel && !ariaLabelledBy && !placeholder) {
          unlabeled.push(input.getAttribute('name') || input.getAttribute('id') || 'unknown');
        }
      });

      if (unlabeled.length > 0) {
        results.push({
          name: 'Form Labels',
          category: 'a11y',
          status: 'fail',
          severity: 'high',
          detail: `${unlabeled.length} campo(s) sem label: ${unlabeled.slice(0, 3).join(', ')}.`,
          duration,
        });
      } else {
        results.push({
          name: 'Form Labels',
          category: 'a11y',
          status: 'pass',
          severity: 'high',
          detail: `Todos os ${inputs.length} campos possuem label.`,
          duration,
        });
      }

      return results;
    },
  },
  {
    id: 'a11y-focus-visible',
    name: 'Focus Visible',
    description: 'Verifica se há outline: none sem alternativa (anti-pattern de acessibilidade)',
    icon: '👁️',
    color: '#e17055',
    categoryGroup: 'a11y',
    run: async (baseUrl: string, corsProxy?: string) => {
      const results: AutoTestResult[] = [];
      const { result: res, duration } = await timed(async () => {
        try { return await fetchWithProxy(baseUrl, {}, 5000); } catch { return null; }
      });
      if (!res) return [];
      const html = await res.text();
      const doc = new DOMParser().parseFromString(html, 'text/html');
      let hasBadOutline = false;
      doc.querySelectorAll('style').forEach(s => {
        if (/outline\s*:\s*(none|0)/i.test(s.textContent) && !/:focus/.test(s.textContent)) {
          hasBadOutline = true;
        }
      });

      if (hasBadOutline) {
        results.push({
          name: 'Focus Visible',
          category: 'a11y',
          status: 'fail',
          severity: 'medium',
          detail: 'outline: none detectado sem :focus alternativa — difícil navegar por teclado.',
          duration,
        });
      } else {
        results.push({
          name: 'Focus Visible',
          category: 'a11y',
          status: 'pass',
          severity: 'medium',
          detail: 'Sem outline: none problemático detectado.',
          duration,
        });
      }

      return results;
    },
  },
  {
    id: 'a11y-landmarks',
    name: 'Landmarks ARIA',
    description: 'Verifica presença de <main>, <nav>, <header>, <footer> ou roles equivalentes',
    icon: '🏛️',
    color: '#a29bfe',
    categoryGroup: 'a11y',
    run: async (baseUrl: string, corsProxy?: string) => {
      const results: AutoTestResult[] = [];
      const { result: res, duration } = await timed(async () => {
        try { return await fetchWithProxy(baseUrl, {}, 5000); } catch { return null; }
      });
      if (!res) return [];
      const html = await res.text();
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const hasMain = doc.querySelector('main, [role="main"]');
      const hasNav = doc.querySelector('nav, [role="navigation"]');
      const missing: string[] = [];
      if (!hasMain) missing.push('<main>');
      if (!hasNav) missing.push('<nav>');

      if (missing.length > 0) {
        results.push({
          name: 'Landmarks ARIA',
          category: 'a11y',
          status: 'fail',
          severity: 'medium',
          detail: `Sem landmarks: ${missing.join(', ')}. Adicionar para acessibilidade.`,
          duration,
        });
      } else {
        results.push({
          name: 'Landmarks ARIA',
          category: 'a11y',
          status: 'pass',
          severity: 'medium',
          detail: 'Landmarks <main> e <nav> presentes.',
          duration,
        });
      }

      return results;
    },
  },
  {
    id: 'a11y-tabindex',
    name: 'Tab Order (tabindex)',
    description: 'Detecta tabindex > 0 que quebra a ordem natural de tabulação',
    icon: '⌨️',
    color: '#fdcb6e',
    categoryGroup: 'a11y',
    run: async (baseUrl: string, corsProxy?: string) => {
      const results: AutoTestResult[] = [];
      const { result: res, duration } = await timed(async () => {
        try { return await fetchWithProxy(baseUrl, {}, 5000); } catch { return null; }
      });
      if (!res) return [];
      const html = await res.text();
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const badTabindex: string[] = [];
      doc.querySelectorAll('[tabindex]').forEach(el => {
        const val = parseInt(el.getAttribute('tabindex') || '0');
        if (val > 0) badTabindex.push(`tabindex="${val}"`);
      });

      if (badTabindex.length > 0) {
        results.push({
          name: 'Tab Order',
          category: 'a11y',
          status: 'fail',
          severity: 'medium',
          detail: `${badTabindex.length} elemento(s) com tabindex > 0 — quebra ordem natural.`,
          duration,
        });
      } else {
        results.push({
          name: 'Tab Order',
          category: 'a11y',
          status: 'pass',
          severity: 'medium',
          detail: 'Sem tabindex > 0 — ordem natural preservada.',
          duration,
        });
      }

      return results;
    },
  },
  {
    id: 'a11y-viewport',
    name: 'Meta Viewport',
    description: 'Verifica se <meta name="viewport"> existe (essencial para mobile)',
    icon: '📱',
    color: '#00cec9',
    categoryGroup: 'a11y',
    run: async (baseUrl: string, corsProxy?: string) => {
      const results: AutoTestResult[] = [];
      const { result: res, duration } = await timed(async () => {
        try { return await fetchWithProxy(baseUrl, {}, 5000); } catch { return null; }
      });
      if (!res) return [];
      const html = await res.text();
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const viewport = doc.querySelector('meta[name="viewport"]');
      const content = viewport?.getAttribute('content') || '';

      if (viewport && content.includes('width=device-width')) {
        results.push({
          name: 'Meta Viewport',
          category: 'a11y',
          status: 'pass',
          severity: 'high',
          detail: 'Viewport configurado corretamente para mobile.',
          duration,
        });
      } else if (viewport) {
        results.push({
          name: 'Meta Viewport',
          category: 'a11y',
          status: 'warning',
          severity: 'high',
          detail: `Viewport presente mas sem width=device-width: ${content}.`,
          duration,
        });
      } else {
        results.push({
          name: 'Meta Viewport',
          category: 'a11y',
          status: 'fail',
          severity: 'high',
          detail: 'Sem meta viewport — site pode não funcionar bem em mobile.',
          duration,
        });
      }

      return results;
    },
  },

  // ── Responsiveness ───────────────────────────────────
  {
    id: 'resp-horizontal-overflow',
    name: 'Overflow Horizontal',
    description: 'Detecta elementos com largura maior que a viewport (scroll horizontal indesejado)',
    icon: '↔️',
    color: '#e17055',
    categoryGroup: 'responsive',
    run: async (baseUrl: string, corsProxy?: string) => {
      const results: AutoTestResult[] = [];
      const { result: res, duration } = await timed(async () => {
        try { return await fetchWithProxy(baseUrl, {}, 5000); } catch { return null; }
      });
      if (!res) return [];
      const html = await res.text();
      const doc = new DOMParser().parseFromString(html, 'text/html');
      let hasOverflow = false;
      doc.querySelectorAll('[style]').forEach(el => {
        const style = (el as HTMLElement).getAttribute('style') || '';
        if (/width\s*:\s*\d{4,}px/.test(style) || /min-width\s*:\s*\d{4,}px/.test(style)) {
          hasOverflow = true;
        }
      });

      if (hasOverflow) {
        results.push({
          name: 'Overflow Horizontal',
          category: 'responsive',
          status: 'warning',
          severity: 'medium',
          detail: 'Elementos com width ≥ 1000px em CSS inline — pode causar scroll horizontal.',
          duration,
        });
      } else {
        results.push({
          name: 'Overflow Horizontal',
          category: 'responsive',
          status: 'pass',
          severity: 'medium',
          detail: 'Sem elementos com largura fixa excessiva detectados.',
          duration,
        });
      }

      return results;
    },
  },
  {
    id: 'resp-touch-targets',
    name: 'Touch Targets',
    description: 'Verifica se botões e links têm tamanho mínimo de 44x44px (requisito WCAG/Apple)',
    icon: '👆',
    color: '#00b894',
    categoryGroup: 'responsive',
    run: async (baseUrl: string, corsProxy?: string) => {
      const results: AutoTestResult[] = [];
      const { result: res, duration } = await timed(async () => {
        try { return await fetchWithProxy(baseUrl, {}, 5000); } catch { return null; }
      });
      if (!res) return [];
      const html = await res.text();
      const doc = new DOMParser().parseFromString(html, 'text/html');
      let smallTargets = 0;
      doc.querySelectorAll('button, a, [role="button"]').forEach(el => {
        const style = (el as HTMLElement).getAttribute('style') || '';
        const wMatch = style.match(/width\s*:\s*(\d+)px/);
        const hMatch = style.match(/height\s*:\s*(\d+)px/);
        if (wMatch && hMatch) {
          if (parseInt(wMatch[1]) < 44 || parseInt(hMatch[1]) < 44) smallTargets++;
        }
      });

      if (smallTargets > 0) {
        results.push({
          name: 'Touch Targets',
          category: 'responsive',
          status: 'fail',
          severity: 'medium',
          detail: `${smallTargets} elemento(s) com tamanho < 44x44px — difícil toque em mobile.`,
          duration,
        });
      } else {
        results.push({
          name: 'Touch Targets',
          category: 'responsive',
          status: 'pass',
          severity: 'medium',
          detail: 'Sem touch targets pequenos detectados em inline styles.',
          duration,
        });
      }

      return results;
    },
  },
  {
    id: 'resp-media-queries',
    name: 'Media Queries',
    description: 'Verifica se há media queries para responsividade no CSS',
    icon: '📐',
    color: '#fdcb6e',
    categoryGroup: 'responsive',
    run: async (baseUrl: string, corsProxy?: string) => {
      const results: AutoTestResult[] = [];
      const { result: res, duration } = await timed(async () => {
        try { return await fetchWithProxy(baseUrl, {}, 5000); } catch { return null; }
      });
      if (!res) return [];
      const html = await res.text();
      const doc = new DOMParser().parseFromString(html, 'text/html');
      let mediaQueryCount = 0;
      doc.querySelectorAll('style').forEach(s => {
        const matches = s.textContent.match(/@media/gi);
        if (matches) mediaQueryCount += matches.length;
      });

      if (mediaQueryCount >= 3) {
        results.push({
          name: 'Media Queries',
          category: 'responsive',
          status: 'pass',
          severity: 'medium',
          detail: `${mediaQueryCount} media queries detectadas — responsividade presente.`,
          duration,
        });
      } else if (mediaQueryCount > 0) {
        results.push({
          name: 'Media Queries',
          category: 'responsive',
          status: 'warning',
          severity: 'medium',
          detail: `Apenas ${mediaQueryCount} media query(s) — verificar cobertura de breakpoints.`,
          duration,
        });
      } else {
        results.push({
          name: 'Media Queries',
          category: 'responsive',
          status: 'fail',
          severity: 'high',
          detail: 'Sem media queries em <style> inline — site pode não ser responsivo.',
          duration,
        });
      }

      return results;
    },
  },
  {
    id: 'resp-theme-color',
    name: 'Meta Theme Color',
    description: 'Verifica se meta theme-color está presente para mobile',
    icon: '🎨',
    color: '#a29bfe',
    categoryGroup: 'responsive',
    run: async (baseUrl: string, corsProxy?: string) => {
      const results: AutoTestResult[] = [];
      const { result: res, duration } = await timed(async () => {
        try { return await fetchWithProxy(baseUrl, {}, 5000); } catch { return null; }
      });
      if (!res) return [];
      const html = await res.text();
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const themeColor = doc.querySelector('meta[name="theme-color"]');

      if (themeColor) {
        results.push({
          name: 'Meta Theme Color',
          category: 'responsive',
          status: 'pass',
          severity: 'low',
          detail: `theme-color definido: ${themeColor.getAttribute('content')}.`,
          duration,
        });
      } else {
        results.push({
          name: 'Meta Theme Color',
          category: 'responsive',
          status: 'warning',
          severity: 'low',
          detail: 'Sem meta theme-color — barra do browser mobile usa cor padrão.',
          duration,
        });
      }

      return results;
    },
  },

  // ── Performance ──────────────────────────────────────
  {
    id: 'perf-blocking-scripts',
    name: 'Scripts Bloqueantes',
    description: 'Detecta <script> no <head> sem async ou defer',
    icon: '🚫',
    color: '#d63031',
    categoryGroup: 'performance',
    run: async (baseUrl: string, corsProxy?: string) => {
      const results: AutoTestResult[] = [];
      const { result: res, duration } = await timed(async () => {
        try { return await fetchWithProxy(baseUrl, {}, 5000); } catch { return null; }
      });
      if (!res) return [];
      const html = await res.text();
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const headScripts = doc.querySelectorAll('head script[src]');
      const blocking: string[] = [];
      headScripts.forEach(s => {
        if (!s.hasAttribute('async') && !s.hasAttribute('defer')) {
          blocking.push(s.getAttribute('src') || 'inline');
        }
      });

      if (blocking.length > 0) {
        results.push({
          name: 'Scripts Bloqueantes',
          category: 'performance',
          status: 'warning',
          severity: 'high',
          detail: `${blocking.length} script(s) bloqueante(s) no <head>.`,
          duration,
        });
      } else {
        results.push({
          name: 'Scripts Bloqueantes',
          category: 'performance',
          status: 'pass',
          severity: 'high',
          detail: 'Sem scripts bloqueantes no <head>.',
          duration,
        });
      }

      return results;
    },
  },
  {
    id: 'perf-image-optimization',
    name: 'Imagens Não Otimizadas',
    description: 'Detecta imagens sem lazy loading e em formatos não otimizados',
    icon: '🖼️',
    color: '#00cec9',
    categoryGroup: 'performance',
    run: async (baseUrl: string, corsProxy?: string) => {
      const results: AutoTestResult[] = [];
      const { result: res, duration } = await timed(async () => {
        try { return await fetchWithProxy(baseUrl, {}, 5000); } catch { return null; }
      });
      if (!res) return [];
      const html = await res.text();
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const images = doc.querySelectorAll('img');
      let noLazy = 0;
      let nonModernFormat = 0;
      images.forEach(img => {
        if (!img.hasAttribute('loading') || img.getAttribute('loading') !== 'lazy') noLazy++;
        const src = img.getAttribute('src') || '';
        if (/\.(jpg|jpeg|png|gif|bmp)(\?.*)?$/i.test(src)) nonModernFormat++;
      });

      if (noLazy > 5) {
        results.push({
          name: 'Lazy Loading de Imagens',
          category: 'performance',
          status: 'warning',
          severity: 'medium',
          detail: `${noLazy} imagem(ns) sem loading="lazy" — adicionar para performance.`,
          duration,
        });
      } else {
        results.push({
          name: 'Lazy Loading de Imagens',
          category: 'performance',
          status: 'pass',
          severity: 'medium',
          detail: 'Imagens com lazy loading adequado.',
          duration,
        });
      }

      if (nonModernFormat > 3) {
        results.push({
          name: 'Formato de Imagens',
          category: 'performance',
          status: 'warning',
          severity: 'low',
          detail: `${nonModernFormat} imagem(ns) em formato legado (JPG/PNG) — considerar WebP/AVIF.`,
          duration,
        });
      }

      return results;
    },
  },
  {
    id: 'perf-cache-headers',
    name: 'Cache Headers',
    description: 'Verifica se Cache-Control está presente nos responses',
    icon: '💾',
    color: '#6c5ce7',
    categoryGroup: 'performance',
    run: async (baseUrl: string, corsProxy?: string) => {
      const results: AutoTestResult[] = [];
      const { result: res, duration } = await timed(async () => {
        try { return await fetchWithProxy(baseUrl, {}, 5000); } catch { return null; }
      });
      if (!res) return [];
      const cacheControl = res.headers.get('cache-control');
      const etag = res.headers.get('etag');
      const lastModified = res.headers.get('last-modified');

      if (cacheControl || etag || lastModified) {
        results.push({
          name: 'Cache Headers',
          category: 'performance',
          status: 'pass',
          severity: 'medium',
          detail: `Cache configurado: ${cacheControl || etag || lastModified}.`,
          duration,
        });
      } else {
        results.push({
          name: 'Cache Headers',
          category: 'performance',
          status: 'fail',
          severity: 'medium',
          detail: 'Sem headers de cache (Cache-Control, ETag, Last-Modified).',
          duration,
        });
      }

      return results;
    },
  },
  {
    id: 'perf-total-requests',
    name: 'Total de Requests',
    description: 'Conta recursos carregados e tamanho total da página',
    icon: '📊',
    color: '#74b9ff',
    categoryGroup: 'performance',
    run: async (baseUrl: string, corsProxy?: string) => {
      const results: AutoTestResult[] = [];
      const { result: res, duration } = await timed(async () => {
        try { return await fetchWithProxy(baseUrl, {}, 10000); } catch { return null; }
      });
      if (!res) return [];
      const html = await res.text();
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const scripts = doc.querySelectorAll('script[src]').length;
      const stylesheets = doc.querySelectorAll('link[rel="stylesheet"]').length;
      const images = doc.querySelectorAll('img').length;
      const totalResources = scripts + stylesheets + images;
      const sizeKB = Math.round(new Blob([html]).size / 1024);

      results.push({
        name: 'Total de Recursos',
        category: 'performance',
        status: totalResources > 50 ? 'warning' : 'pass',
        severity: 'low',
        detail: `${totalResources} recursos: ${scripts} scripts, ${stylesheets} CSS, ${images} imagens. HTML: ${sizeKB}KB.`,
        duration,
      });

      return results;
    },
  },

  // ── Integrity ────────────────────────────────────────
  {
    id: 'int-favicon',
    name: 'Favicon Presente',
    description: 'Verifica se <link rel="icon"> existe',
    icon: '🏳️',
    color: '#636e72',
    categoryGroup: 'integrity',
    run: async (baseUrl: string, corsProxy?: string) => {
      const results: AutoTestResult[] = [];
      const { result: res, duration } = await timed(async () => {
        try { return await fetchWithProxy(baseUrl, {}, 5000); } catch { return null; }
      });
      if (!res) return [];
      const html = await res.text();
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const favicon = doc.querySelector('link[rel="icon"], link[rel="shortcut icon"], link[rel="apple-touch-icon"]');

      if (favicon) {
        results.push({
          name: 'Favicon',
          category: 'integrity',
          status: 'pass',
          severity: 'low',
          detail: 'Favicon presente.',
          duration,
        });
      } else {
        results.push({
          name: 'Favicon',
          category: 'integrity',
          status: 'warning',
          severity: 'low',
          detail: 'Sem favicon — browser mostra ícone padrão.',
          duration,
        });
      }

      return results;
    },
  },
  {
    id: 'int-open-graph',
    name: 'Open Graph Tags',
    description: 'Verifica se og:title, og:description, og:image estão presentes para SEO/social',
    icon: '📢',
    color: '#0984e3',
    categoryGroup: 'integrity',
    run: async (baseUrl: string, corsProxy?: string) => {
      const results: AutoTestResult[] = [];
      const { result: res, duration } = await timed(async () => {
        try { return await fetchWithProxy(baseUrl, {}, 5000); } catch { return null; }
      });
      if (!res) return [];
      const html = await res.text();
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const ogTitle = doc.querySelector('meta[property="og:title"]');
      const ogDesc = doc.querySelector('meta[property="og:description"]');
      const ogImage = doc.querySelector('meta[property="og:image"]');
      const missing: string[] = [];
      if (!ogTitle) missing.push('og:title');
      if (!ogDesc) missing.push('og:description');
      if (!ogImage) missing.push('og:image');

      if (missing.length === 0) {
        results.push({
          name: 'Open Graph Tags',
          category: 'integrity',
          status: 'pass',
          severity: 'low',
          detail: 'Todas as tags Open Graph presentes.',
          duration,
        });
      } else if (missing.length <= 2) {
        results.push({
          name: 'Open Graph Tags',
          category: 'integrity',
          status: 'warning',
          severity: 'low',
          detail: `Faltando: ${missing.join(', ')}.`,
          duration,
        });
      } else {
        results.push({
          name: 'Open Graph Tags',
          category: 'integrity',
          status: 'fail',
          severity: 'medium',
          detail: `Sem tags Open Graph: ${missing.join(', ')}. Link fica feio ao compartilhar.`,
          duration,
        });
      }

      return results;
    },
  },
];

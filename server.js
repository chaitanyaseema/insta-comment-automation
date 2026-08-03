const http = require('http');
const fs = require('fs');
const path = require('path');

const publicPort = Number(process.env.PORT || 3000);
const n8nPort = 5678;
const n8nHost = '127.0.0.1';
const configToken = process.env.META_CONFIG_UI_TOKEN || '';
const template = fs.readFileSync(path.join(__dirname, 'public', 'index.html'), 'utf8');

function isAuthorized(request) {
  if (!configToken) return false;
  const url = new URL(request.url, 'http://localhost');
  return url.searchParams.get('token') === configToken;
}

function renderDashboard() {
  const iframeUrl = '/webhook/instagram-config?token=' + encodeURIComponent(configToken);
  return template
    .replaceAll('__CONFIG_IFRAME_URL__', iframeUrl)
    .replaceAll('__N8N_EDITOR_URL__', '/workflow/instagramCommentAutomation');
}

function proxyToN8n(request, response) {
  const proxyRequest = http.request({
    hostname: n8nHost,
    port: n8nPort,
    path: request.url,
    method: request.method,
    headers: {
      ...request.headers,
      host: n8nHost + ':' + n8nPort,
      'x-forwarded-proto': 'https',
      'x-forwarded-host': request.headers.host || ''
    }
  }, (proxyResponse) => {
    response.writeHead(proxyResponse.statusCode || 502, proxyResponse.headers);
    proxyResponse.pipe(response);
  });

  proxyRequest.on('error', (error) => {
    if (!response.headersSent) response.writeHead(502, { 'content-type': 'text/plain; charset=utf-8' });
    response.end('n8n is still starting. Please refresh in a few seconds. ' + error.message);
  });

  request.pipe(proxyRequest);
}

const server = http.createServer((request, response) => {
  const url = new URL(request.url, 'http://localhost');

  if (url.pathname === '/' && request.method === 'GET') {
    if (!isAuthorized(request)) {
      response.writeHead(401, { 'content-type': 'text/plain; charset=utf-8' });
      response.end('Open this page with your private UI token: /?token=YOUR_META_CONFIG_UI_TOKEN');
      return;
    }

    response.writeHead(200, {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'no-store'
    });
    response.end(renderDashboard());
    return;
  }

  proxyToN8n(request, response);
});

server.on('upgrade', (request, socket, head) => {
  const proxyRequest = http.request({
    hostname: n8nHost,
    port: n8nPort,
    path: request.url,
    method: request.method,
    headers: {
      ...request.headers,
      host: n8nHost + ':' + n8nPort,
      'x-forwarded-proto': 'https',
      'x-forwarded-host': request.headers.host || ''
    }
  });

  proxyRequest.on('upgrade', (proxyResponse, proxySocket, proxyHead) => {
    const statusLine = 'HTTP/1.1 ' + proxyResponse.statusCode + ' ' + (proxyResponse.statusMessage || 'Switching Protocols') + '\r\n';
    const headers = Object.entries(proxyResponse.headers)
      .flatMap(([name, values]) => (Array.isArray(values) ? values : [values]).map((value) => name + ': ' + value + '\r\n'))
      .join('');
    socket.write(statusLine + headers + '\r\n');
    if (proxyHead.length) socket.write(proxyHead);
    if (head.length) proxySocket.write(head);
    proxySocket.pipe(socket).pipe(proxySocket);
  });

  proxyRequest.on('error', () => socket.destroy());
  proxyRequest.end();
});

server.listen(publicPort, '0.0.0.0', () => {
  console.log('Instagram dashboard listening on port ' + publicPort);
});

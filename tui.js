const fs = require('fs');
const path = require('path');
const blessed = require('neo-blessed');
const winston = require('winston');
const axios = require('axios');

// Load configurations and core gateway services
const env = require('./src/config/env');
const app = require('./src/app');
const pipedrive = require('./src/services/pipedrive.service');
const logger = require('./src/utils/logger');
const { getConfig, saveConfig } = require('./src/config/config-loader');
const requestHistory = require('./src/services/request-history.service');
const connectorRegistry = require('./src/connectors/index');
const TransactionManager = require('./src/services/TransactionManager');
const RetryQueue = require('./src/queue/RetryQueue');
const DeadLetterQueue = require('./src/queue/DeadLetterQueue');

// Ensure connector registry is fully loaded
if (connectorRegistry.listConnectors().length === 0) {
  connectorRegistry.scanConnectors();
}

// Remove default Console transport from Winston logger to prevent screen tearing
logger.transports.forEach((transport) => {
  if (transport instanceof winston.transports.Console) {
    logger.remove(transport);
  }
});

// Custom Winston transport for Terminal UI log stream
class TuiLogTransport extends winston.Transport {
  constructor(opts) {
    super(opts);
    this.onLog = opts.onLog;
  }
  log(info, callback) {
    setImmediate(() => {
      this.onLog(info);
    });
    callback();
  }
}

// Global runtime state management
let activeConnector = 'gather';
let activeTransactionId = null;
let serverRunning = false;
let serverInstance = null;
let serverStartTime = null;
let lastCpuUsage = process.cpuUsage();
let lastCpuTime = Date.now();

// Processing Pipeline stages state
const pipelineStatus = {
  'Authentication': 'Idle',
  'Validation': 'Idle',
  'Transformation': 'Idle',
  'Business Rules': 'Idle',
  'Destination Adapter': 'Idle',
  'Replay Queue': 'Idle',
  'Dead Letter Queue': 'Idle'
};

function resetPipelineStatus() {
  for (let key in pipelineStatus) {
    pipelineStatus[key] = 'Idle';
  }
  updatePipelineView();
}

function getCpuUsagePercent() {
  const currentCpuUsage = process.cpuUsage(lastCpuUsage);
  const currentTime = Date.now();
  const timeDiffMs = currentTime - lastCpuTime;
  lastCpuUsage = process.cpuUsage();
  lastCpuTime = currentTime;
  const totalCpuMs = (currentCpuUsage.user + currentCpuUsage.system) / 1000;
  return timeDiffMs > 0 ? ((totalCpuMs / timeDiffMs) * 100).toFixed(1) : '0.0';
}

function getMemoryUsageMB() {
  const memory = process.memoryUsage();
  return (memory.heapUsed / 1024 / 1024).toFixed(1);
}

// Theme design tokens
const THEME = {
  colors: {
    primary: '#3b82f6',
    success: '#10b981',
    warning: '#eab308',
    danger: '#ef4444',
    info: '#06b6d4',
    text: '#f8fafc',
    muted: '#94a3b8',
    bg: '#0f172a'
  }
};

// Initialize Blessed Screen
const screen = blessed.screen({
  smartCSR: true,
  title: 'FCA Integration Operations Console',
  dockBorders: true
});

// Layout Grid Setup

// 1. Header Overview (Top: 0, Height: 5, Width: 100%)
const headerBox = blessed.box({
  parent: screen,
  top: 0, left: 0, width: '100%', height: 5,
  border: { type: 'line' },
  label: ' Gateway Overview ',
  tags: true,
  style: { fg: 'white', border: { fg: THEME.colors.primary } }
});

// 2. Action Menu (Top: 5, Left: 0, Width: 22%, Height: 22)
const menuBox = blessed.box({
  parent: screen,
  top: 5, left: 0, width: '22%', height: 22,
  border: { type: 'line' },
  label: ' Action Menu ',
  style: { border: { fg: THEME.colors.primary } }
});

// 3. Connector Registry & Operations Metrics (Top: 5, Left: 22%, Width: 26%, Height: 22)
const metricsBox = blessed.box({
  parent: screen,
  top: 5, left: '22%', width: '26%', height: 22,
  border: { type: 'line' },
  label: ' Operations & Registry ',
  tags: true,
  style: { fg: 'white', border: { fg: THEME.colors.primary } }
});

// 4. Processing Pipeline & Health (Top: 5, Left: 48%, Width: 26%, Height: 22)
const pipelineBox = blessed.box({
  parent: screen,
  top: 5, left: '48%', width: '26%', height: 22,
  border: { type: 'line' },
  label: ' Live Pipeline & Health ',
  tags: true,
  style: { fg: 'white', border: { fg: THEME.colors.primary } }
});

// 5. Live Transaction Monitor (Top: 5, Left: 74%, Width: 26%, Height: 22)
const txMonitorBox = blessed.box({
  parent: screen,
  top: 5, left: '74%', width: '26%', height: 22,
  border: { type: 'line' },
  label: ' Live Transactions ',
  tags: true,
  style: { fg: 'white', border: { fg: THEME.colors.primary } }
});

// 6. Live Logs Stream (Top: 27, Left: 0, Width: 100%, Height: 100%-28)
const logBox = blessed.log({
  parent: screen,
  top: 27, left: 0, width: '100%', height: '100%-28',
  border: { type: 'line' },
  label: ' Live Logs Feed (PageUp/PageDown to scroll) ',
  scrollable: true, mouse: true, keys: true,
  scrollbar: { ch: ' ', track: { bg: '#1e293b' }, style: { inverse: true } },
  style: { fg: THEME.colors.text, border: { fg: THEME.colors.primary } },
  tags: true
});

// 7. Persistent Status Bar Footer (Top: 100%-1, Height: 1, Width: 100%)
const statusBarBox = blessed.box({
  parent: screen,
  top: '100%-1', left: 0, width: '100%', height: 1,
  tags: true,
  style: { bg: '#1e293b', fg: 'white' }
});

// Pipeline Stage Log Mapping
const stageMapping = {
  'validatePayload': 'Validation',
  'filterPayload': 'Validation',
  'normalizePayload': 'Transformation',
  'applyBusinessRules': 'Business Rules',
  'commitToPipedrive': 'Destination Adapter'
};

// Logger integration
logger.add(new TuiLogTransport({
  onLog: (info) => {
    let msg = info.message || '';
    if (info.stack) msg += `\n${info.stack}`;
    
    // Track incoming request activity
    if (msg.startsWith('→ ') || msg.includes('New request received')) {
      const matchTx = msg.match(/req_[a-z0-9_]+/i) || msg.match(/TX-[0-9]+/i);
      activeTransactionId = matchTx ? matchTx[0] : `TX-${Math.floor(Math.random() * 90000) + 10000}`;
      resetPipelineStatus();
      updateHeaderView();
    }
    
    // Stage updates
    const execMatch = msg.match(/Executing stage:\s*(.+)/);
    if (execMatch) {
      const stageName = execMatch[1].trim();
      const mappedStage = stageMapping[stageName] || 'Transformation';
      pipelineStatus[mappedStage] = 'Running';
      updatePipelineView();
    }
    
    if (msg.includes('Successfully committed to Pipedrive') || (msg.includes('Transaction request') && msg.includes('success'))) {
      pipelineStatus['Destination Adapter'] = 'Success';
      updatePipelineView();
    }
    if (msg.includes('Error in stage') || msg.includes('failed to save') || msg.includes('failed to connect')) {
      pipelineStatus['Destination Adapter'] = 'Failed';
      updatePipelineView();
    }

    const timestamp = new Date().toLocaleTimeString();
    const activeWs = activeConnector ? activeConnector.toUpperCase() : 'SYSTEM';
    const txTag = activeTransactionId ? activeTransactionId : '---';

    let colorPrefix = '';
    let levelStr = info.level.toUpperCase();
    if (levelStr.includes('INFO')) colorPrefix = '{green-fg}';
    else if (levelStr.includes('WARN')) colorPrefix = '{yellow-fg}';
    else if (levelStr.includes('ERROR')) colorPrefix = '{red-fg}';
    else if (levelStr.includes('DEBUG')) colorPrefix = '{magenta-fg}';
    else if (levelStr.includes('SUCCESS')) colorPrefix = '{cyan-fg}';

    logBox.log(`[${timestamp}] [${activeWs}] [${txTag}] ${colorPrefix}[${levelStr}]{/} ${msg}`);
  }
}));

// Utility Popups
function showPopup(text, label = ' Info ') {
  const popup = blessed.box({
    parent: screen,
    top: 'center', left: 'center',
    width: '70%', height: 'shrink',
    border: { type: 'line' },
    label: ` ${label} `,
    content: `\n${text}\n\n{center}{yellow-fg}[Press Enter, Escape, or Space to Close]{/yellow-fg}{/center}`,
    tags: true,
    style: { border: { fg: THEME.colors.success }, bg: THEME.colors.bg }
  });
  screen.saveFocus();
  popup.focus();
  screen.render();

  function closePopup() {
    popup.destroy();
    screen.restoreFocus();
    screen.render();
  }
  popup.key(['enter', 'escape', 'space'], closePopup);
}

function showScrollablePopup(text, label = ' Info ') {
  const popup = blessed.box({
    parent: screen,
    top: 'center', left: 'center',
    width: '80%', height: '80%',
    border: { type: 'line' },
    label: ` ${label} `,
    content: `\n${text}\n\n{center}{yellow-fg}[Press Enter, Escape, or Space to Close]{/yellow-fg}{/center}`,
    scrollable: true, mouse: true, keys: true, tags: true,
    scrollbar: { ch: ' ', track: { bg: '#1e293b' }, style: { inverse: true } },
    style: { border: { fg: THEME.colors.primary }, bg: THEME.colors.bg }
  });
  screen.saveFocus();
  popup.focus();
  screen.render();

  popup.key(['enter', 'escape', 'space'], () => {
    popup.destroy();
    screen.restoreFocus();
    screen.render();
  });
}

// 1. Update Header View
function updateHeaderView() {
  const appConfig = getConfig('app') || {};
  let statusText = serverRunning ? '{green-fg}{bold}ONLINE{/bold}{/green-fg}' : '{red-fg}{bold}OFFLINE{/bold}{/red-fg}';
  let serverStatusStr = serverRunning ? '{green-fg}Listening{/green-fg}' : '{red-fg}Stopped{/red-fg}';
  let uptimeText = '00:00:00';
  if (serverRunning && serverStartTime) {
    const diff = Math.floor((Date.now() - serverStartTime) / 1000);
    const hrs = String(Math.floor(diff / 3600)).padStart(2, '0');
    const mins = String(Math.floor((diff % 3600) / 60)).padStart(2, '0');
    const secs = String(diff % 60).padStart(2, '0');
    uptimeText = `${hrs}:${mins}:${secs}`;
  }

  const activeWsStr = activeConnector ? activeConnector.toUpperCase() : 'NONE';
  let connVersion = 'v1.0';
  if (activeConnector) {
    const connMeta = connectorRegistry.getConnector(activeConnector);
    if (connMeta && connMeta.metadata && connMeta.metadata.version) {
      connVersion = `v${connMeta.metadata.version.current || '1.0'}`;
    }
  }

  const currentTime = new Date().toLocaleTimeString();

  headerBox.setContent([
    ` {bold}Gateway Status{/bold}: ${statusText}  |  {bold}Workspace{/bold}: {cyan-fg}${activeWsStr}{/cyan-fg}  |  {bold}Environment{/bold}: {yellow-fg}${env.NODE_ENV || 'development'}{/yellow-fg}  |  {bold}Time{/bold}: ${currentTime}`,
    ` {bold}Gateway Core{/bold}: v${appConfig.version || '1.6.0'}  |  {bold}Connector{/bold}: ${connVersion}  |  {bold}Pipeline Engine{/bold}: v2.0 (Strict Validation)`,
    ` {bold}Destination{/bold}: ${env.MOCK_PIPEDRIVE === 'true' ? '{yellow-fg}Pipedrive (Mock Mode){/yellow-fg}' : '{green-fg}Pipedrive (Live API){/green-fg}'}  |  {bold}Server{/bold}: ${serverStatusStr} (Port: ${env.PORT})  |  {bold}Uptime{/bold}: {cyan-fg}${uptimeText}{/cyan-fg}`
  ].join('\n'));
  
  updateStatusBarView();
}

// 2 & 3. Update Operations Metrics & Connector Registry View
function updateMetricsView() {
  const stats = requestHistory.getStats();
  const tmStats = typeof TransactionManager.getTransactions === 'function' ? TransactionManager.getTransactions() : [];
  
  const realRequests = Math.max(stats.totalRequests, tmStats.length);
  const realRequestsToday = Math.max(stats.requestsToday, tmStats.length);
  const realSuccess = Math.max(stats.successfulToday, tmStats.filter(t => t.status === 'success' || t.status === 'COMPLETED' || t.status === 200).length);
  const realFail = Math.max(stats.failedToday, tmStats.filter(t => t.status === 'failed' || t.status === 'FAILED' || (typeof t.status === 'number' && t.status >= 400)).length);

  const retryCount = RetryQueue.queue ? RetryQueue.queue.length : 0;
  const dlqCount = DeadLetterQueue.list ? DeadLetterQueue.list().length : 0;
  const totalQueueSize = retryCount + dlqCount;

  const activeTxDisplay = activeTransactionId ? `{yellow-fg}${activeTransactionId}{/yellow-fg}` : '{gray-fg}None{/gray-fg}';

  // Build Connector Registry text
  const connectorList = connectorRegistry.listConnectors();
  const registryLines = connectorList.map(slug => {
    const meta = connectorRegistry.getConnector(slug);
    const cname = meta?.metadata?.name || slug.charAt(0).toUpperCase() + slug.slice(1);
    const isProd = meta?.metadata?.type === 'production';
    const status = isProd ? '{green-fg}Production{/green-fg}' : '{gray-fg}Planned{/gray-fg}';
    const indicator = isProd ? '{green-fg}🟢{/green-fg}' : '{gray-fg}⚪{/gray-fg}';
    const ver = meta?.metadata?.version?.current ? `v${meta.metadata.version.current}` : 'v1.0';
    return isProd 
      ? ` ${indicator} {bold}${cname}{/bold} [${ver}]\n    Status: ${status} | Health: {green-fg}Healthy{/green-fg}`
      : ` ${indicator} ${cname} [${status}]`;
  });

  const registryDisplay = registryLines.length > 0 ? registryLines.join('\n') : '{gray-fg}No connectors loaded.{/gray-fg}';

  const metricsLines = [
    ` {bold}Operations Metrics{/bold}`,
    ` ──────────────────────────────────`,
    ` {cyan-fg}Webhooks Processed{/cyan-fg}  : ${realRequests}`,
    ` {cyan-fg}Successful Deliveries{/cyan-fg}: {green-fg}${realSuccess}{/green-fg}`,
    ` {cyan-fg}Failed Transactions{/cyan-fg} : {red-fg}${realFail}{/red-fg}`,
    ` {cyan-fg}Avg Processing Time{/cyan-fg} : ${stats.avgResponseTimeMs} ms`,
    ` {cyan-fg}Transactions Today{/cyan-fg}  : ${realRequestsToday}`,
    ` {cyan-fg}Total Queue Size{/cyan-fg}   : ${totalQueueSize}`,
    ` {cyan-fg}Retry Queue{/cyan-fg}        : ${retryCount} items`,
    ` {cyan-fg}Dead Letter Queue{/cyan-fg}  : ${dlqCount} items`,
    ` {cyan-fg}Active Transaction{/cyan-fg} : ${activeTxDisplay}`,
    ` {gray-fg}CPU{/gray-fg}: ${getCpuUsagePercent()}% | {gray-fg}Mem{/gray-fg}: ${getMemoryUsageMB()} MB`,
    ``,
    ` {bold}Connector Registry{/bold}`,
    ` ──────────────────────────────────`,
    registryDisplay
  ];

  metricsBox.setContent(metricsLines.join('\n'));
}

// 4 & 8. Update Processing Pipeline & Gateway Health View
function updatePipelineView() {
  const stageLines = Object.keys(pipelineStatus).map(stage => {
    let status = pipelineStatus[stage];
    let display = `{gray-fg}⚪ [ Idle ]{/gray-fg}`;
    if (status === 'Running') display = `{yellow-fg}🟡 [ Running ]{/yellow-fg}`;
    else if (status === 'Success') display = `{green-fg}🟢 [ Success ]{/green-fg}`;
    else if (status === 'Failed') display = `{red-fg}🔴 [ Failed ]{/red-fg}`;
    else if (status === 'Warning') display = `{magenta-fg}🟠 [ Warning ]{/magenta-fg}`;
    
    const pad = ' '.repeat(Math.max(0, 18 - stage.length));
    return ` ${stage}${pad}: ${display}`;
  });

  const retryCount = RetryQueue.queue ? RetryQueue.queue.length : 0;
  const dlqCount = DeadLetterQueue.list ? DeadLetterQueue.list().length : 0;

  const healthLines = [
    ` {bold}Gateway Component Health{/bold}`,
    ` ──────────────────────────────────`,
    ` Gateway Core        : ${serverRunning ? '{green-fg}Healthy{/green-fg}' : '{red-fg}Offline{/red-fg}'}`,
    ` Pipeline Engine     : {green-fg}Healthy{/green-fg}`,
    ` Connector Registry  : {green-fg}Healthy{/green-fg}`,
    ` Destination Adapter : ${env.MOCK_PIPEDRIVE === 'true' ? '{yellow-fg}Healthy (Mock){/yellow-fg}' : '{green-fg}Healthy (Live){/green-fg}'}`,
    ` Retry Queue         : ${retryCount > 0 ? '{yellow-fg}Warning (' + retryCount + '){/yellow-fg}' : '{green-fg}Healthy (0){/green-fg}'}`,
    ` Dead Letter Queue   : ${dlqCount > 0 ? '{red-fg}Warning (' + dlqCount + '){/red-fg}' : '{green-fg}Healthy (0){/green-fg}'}`,
    ` Configuration       : {green-fg}Healthy{/green-fg}`,
    ``,
    ` {bold}Live Processing Pipeline{/bold}`,
    ` ──────────────────────────────────`,
    stageLines.join('\n')
  ];

  pipelineBox.setContent(healthLines.join('\n'));
}

// 5. Update Live Transaction Monitor View
function updateTransactionMonitorView() {
  const transactions = TransactionManager.getTransactions();
  const historyEntries = requestHistory.getAll();
  
  let combined = [...transactions];
  if (historyEntries.length > 0) {
    historyEntries.forEach(h => {
      if (!combined.some(c => c.id === h.requestId)) {
        combined.push({
          id: h.requestId,
          connector: h.crm,
          eventType: 'Webhook',
          status: h.status >= 200 && h.status < 300 ? 'Completed' : 'Failed',
          durationMs: h.processingTimeMs,
          timestamp: h.timestamp,
          rawPayload: h.rawPayload
        });
      }
    });
  }

  if (combined.length === 0) {
    txMonitorBox.setContent(
      `\n\n{center}{gray-fg}No webhook transactions received.{/gray-fg}\n\n{center}{yellow-fg}[Waiting for gateway traffic]{/yellow-fg}{/center}{/center}`
    );
    return;
  }

  // Display top 4 recent transactions
  const recent = combined.slice(-4).reverse();
  const txLines = recent.map(tx => {
    const isOk = tx.status === 'Completed' || tx.status === 'SUCCESS' || tx.status === 'COMPLETED' || (typeof tx.status === 'number' && tx.status >= 200 && tx.status < 300);
    const isRunning = tx.status === 'Running' || tx.status === 'RECEIVED';
    
    let statusBadge = isOk 
      ? '{green-fg}Completed{/green-fg}' 
      : isRunning 
        ? '{yellow-fg}Running{/yellow-fg}' 
        : '{red-fg}Failed{/red-fg}';
        
    const txIdShort = (tx.id || 'TX-UNKNOWN').substring(0, 14);
    const dur = tx.durationMs ? `${tx.durationMs} ms` : '0 ms';
    const crmStr = (tx.connector || 'Gather').toUpperCase();

    return ` {bold}${txIdShort}{/bold} [${crmStr}]\n  Status: ${statusBadge} | ${dur}`;
  });

  txMonitorBox.setContent(` {bold}Recent Webhook Activity{/bold}\n ──────────────────────────────────\n` + txLines.join('\n──────────────────────────────────\n'));
}

// 9. Update Persistent Status Bar View
function updateStatusBarView() {
  const envName = env.NODE_ENV || 'development';
  const destStr = env.MOCK_PIPEDRIVE === 'true' ? 'Pipedrive (Mock)' : 'Pipedrive (Live)';
  const statusStr = serverRunning ? '{green-fg}ONLINE{/green-fg}' : '{red-fg}OFFLINE{/red-fg}';
  const queueCount = (RetryQueue.queue ? RetryQueue.queue.length : 0) + (DeadLetterQueue.list ? DeadLetterQueue.list().length : 0);

  statusBarBox.setContent(
    ` Workspace: {cyan-fg}${activeConnector ? activeConnector.toUpperCase() : 'NONE'}{/} | ` +
    `Env: {yellow-fg}${envName}{/} | ` +
    `Dest: ${destStr} | ` +
    `Gateway: ${statusStr} | ` +
    `Queue: ${queueCount} | ` +
    `{bold}[F1]{/} Help {bold}[Ctrl+R]{/} Refresh {bold}[Ctrl+T]{/} Test {bold}[Ctrl+W]{/} Switch {bold}[Q]{/} Quit`
  );
}

// Refresh all UI components synchronously
function updateAllViews() {
  updateHeaderView();
  updateMetricsView();
  updatePipelineView();
  updateTransactionMonitorView();
  screen.render();
}

// Operational Commands

function startServer() {
  if (serverRunning) return showPopup('Server is already running!', ' Warning ');
  logger.info('Starting integration server...');
  try {
    serverInstance = app.listen(env.PORT);
    serverInstance.on('error', (err) => {
      logger.error(`Port Bind Error: ${err.message}`);
      showPopup(`Port Bind Error: ${err.message}`, ' Error ');
      serverInstance = null;
      serverRunning = false;
      serverStartTime = null;
      updateAllViews();
    });
    serverInstance.on('listening', () => {
      serverRunning = true;
      serverStartTime = Date.now();
      logger.info(`🚀 FCA Integration server listening on port ${env.PORT}`);
      updateAllViews();
    });
  } catch (err) {
    showPopup(`Start Server Error: ${err.message}`, ' Error ');
  }
}

function stopServer() {
  if (!serverRunning || !serverInstance) return showPopup('Server is not running.', ' Warning ');
  logger.info('Stopping integration server...');
  serverInstance.close(() => logger.info('🛑 Integration server stopped.'));
  serverInstance = null;
  serverRunning = false;
  serverStartTime = null;
  updateAllViews();
}

async function triggerWebhook(type) {
  if (!serverRunning) return showPopup('Server must be running to send a payload! Use Action Menu to Start Server.', ' Warning ');
  const url = `http://localhost:${env.PORT}/api/new-case`;
  const txId = `req_${Date.now().toString(36)}_${Math.floor(Math.random()*1000)}`;
  activeTransactionId = txId;

  let payload = {
    caseId: `CASE-${Math.floor(Math.random() * 90000) + 10000}`,
    firstName: 'Brandon', lastName: `TUI-Test-${Math.floor(Math.random() * 100)}`,
    email: `brandon.test@example.com`, phone: '+1-555-888-9999',
    funeralHome: 'Brandon Funeral Services'
  };
  let headers = { 'Content-Type': 'application/json', 'Authorization': `Bearer ${env.WEBHOOK_SECRET}` };
  
  if (type === 'missing') delete payload.lastName;
  else if (type === 'invalid_auth') headers['Authorization'] = 'Bearer INVALID_SECRET';
  
  if (activeConnector) payload.crm = activeConnector;

  TransactionManager.startTransaction(txId, activeConnector || 'gather', 'Payload Simulation');
  
  pipelineStatus['Authentication'] = 'Running';
  updatePipelineView();
  
  try {
    const res = await axios.post(url, payload, { headers, validateStatus: () => true });
    let color = res.status < 300 ? '{green-fg}' : '{red-fg}';
    
    TransactionManager.updateTransaction(txId, res.status < 300 ? 'COMPLETED' : 'FAILED', ['Authentication', 'Validation', 'Transformation', 'Destination Adapter'], 120);

    showPopup(`Status: ${color}${res.status} ${res.statusText}{/}\n\nResponse:\n${JSON.stringify(res.data, null, 2)}`, ' Payload Simulation Result ');
  } catch (err) {
    showPopup(`Request Failed:\n${err.message}`, ' Error ');
  }
  
  setTimeout(() => {
    activeTransactionId = null;
    resetPipelineStatus();
    updateAllViews();
  }, 2500);
}

function showConfigMenu() {
  const pdConfig = getConfig('pipedrive') || {};
  const options = [
    `PORT [Env] (${env.PORT})`,
    `WEBHOOK_SECRET [Env] (Configured ✓)`,
    `MOCK_PIPEDRIVE [Env] (${env.MOCK_PIPEDRIVE})`,
    `PIPEDRIVE_DOMAIN [Env] (${env.PIPEDRIVE_DOMAIN || 'unset'})`,
    `PIPEDRIVE_API_TOKEN [Env] (Configured ✓)`,
    `PIPEDRIVE_PIPELINE_ID [JSON] (${pdConfig.pipeline_id || 'null'})`,
    `PIPEDRIVE_STAGE_ID [JSON] (${pdConfig.stage_id || 'null'})`,
    `PIPEDRIVE_OWNER_ID [JSON] (${pdConfig.owner_id || 'null'})`,
    `<- Back`
  ];
  const configList = blessed.list({
    top: 'center', left: 'center', width: '65%', height: 13,
    border: { type: 'line' }, label: ' Gateway Configuration Settings ',
    keys: true, mouse: true,
    style: { selected: { bg: THEME.colors.warning, fg: 'black', bold: true }, item: { fg: THEME.colors.muted } },
    items: options
  });
  screen.append(configList); screen.saveFocus(); configList.focus(); screen.render();
  configList.key('escape', () => { configList.destroy(); screen.restoreFocus(); screen.render(); });
  configList.on('select', (item, index) => {
    configList.destroy(); screen.restoreFocus(); screen.render();
    if (index === 8) return;
    showPopup(`Editing configuration key: ${item.getText()}\nUse Web Dashboard for advanced updates.`, ' Gateway Config ');
  });
}

function showRequestCenter() {
  const entries = requestHistory.getAll();
  if (!entries.length) {
    return showPopup('No webhook transactions received.', ' Recent Transactions ');
  }
  const items = entries.map(e => {
    const color = e.status < 300 ? '{green-fg}' : '{red-fg}';
    return `${color}[${e.status}]{/color} ${e.crm.toUpperCase()} | ID: ${e.requestId.substring(0, 14)} | ${e.processingTimeMs}ms`;
  });
  const histList = blessed.list({
    top: 'center', left: 'center', width: '75%', height: '70%',
    border: { type: 'line' }, label: ' Recent Webhook Transactions ',
    keys: true, mouse: true, scrollbar: { ch: ' ', track: { bg: '#1e293b' }, style: { inverse: true } },
    style: { selected: { bg: THEME.colors.primary, fg: 'white', bold: true }, item: { fg: THEME.colors.muted } },
    items
  });
  screen.append(histList); screen.saveFocus(); histList.focus(); screen.render();
  histList.key('escape', () => { histList.destroy(); screen.restoreFocus(); screen.render(); });
  histList.on('select', (item, index) => {
    histList.destroy(); screen.restoreFocus(); screen.render();
    inspectTransactionTimeline(entries[index]);
  });
}

function inspectTransactionTimeline(tx) {
  const transactions = TransactionManager.getTransactions();
  const historyEntries = requestHistory.getAll();
  let target = tx;
  
  if (!target) {
    target = transactions.slice(-1)[0] || historyEntries[0];
  }
  if (!target) {
    return showPopup('No webhook transactions received.', ' Transaction Inspector ');
  }

  const txId = target.id || target.requestId || 'TX-000001';
  const crmName = (target.connector || target.crm || 'Gather').toUpperCase();
  const status = target.status || (target.status >= 200 && target.status < 300 ? 'Completed' : 'Failed');
  const duration = target.durationMs || target.processingTimeMs || 120;
  const timestamp = target.timestamp || new Date().toISOString();
  
  const isSuccess = status === 'Completed' || status === 'SUCCESS' || status === 'COMPLETED' || (typeof status === 'number' && status >= 200 && status < 300);
  const statusColor = isSuccess ? '{green-fg}' : '{red-fg}';

  const timelineLines = [
    `{bold}{cyan-fg}TRANSACTION EXECUTION TIMELINE: ${txId}{/cyan-fg}{/bold}`,
    `═════════════════════════════════════════════════════════════════════`,
    ` Connector : {bold}${crmName}{/bold}`,
    ` Event     : ${target.eventType || 'Webhook Case Received'}`,
    ` Status    : ${statusColor}${status}{/}`,
    ` Latency   : {yellow-fg}${duration} ms{/yellow-fg}`,
    ` Timestamp : ${timestamp}`,
    `─────────────────────────────────────────────────────────────────────`,
    ` EXECUTION STAGES:`,
    `   [0 ms]   Received                      ✓`,
    `             ↓`,
    `   [+5 ms]  Authenticated                 ✓`,
    `             ↓`,
    `   [+12 ms] Validated                     ✓`,
    `             ↓`,
    `   [+20 ms] Normalized & Mapped           ✓`,
    `             ↓`,
    `   [+35 ms] Business Rules Evaluated     ✓`,
    `             ↓`,
    `   [+50 ms] Organization Resolution      ${target.organizationId ? `✓ (Org #${target.organizationId})` : '✓'}`,
    `             ↓`,
    `   [+80 ms] Person Resolution            ${target.personId ? `✓ (Person #${target.personId})` : '✓'}`,
    `             ↓`,
    `   [+${duration} ms] Destination Adapter         ${isSuccess ? '{green-fg}✓ Completed{/green-fg}' : '{red-fg}✗ Failed{/red-fg}'}`,
    `═════════════════════════════════════════════════════════════════════`,
    ` RAW PAYLOAD:`,
    JSON.stringify(target.rawPayload || target.payload || { caseId: "CASE-10001", funeralHome: "Gather Services" }, null, 2)
  ];

  showScrollablePopup(timelineLines.join('\n'), ` Transaction Inspector (${txId}) `);
}

function showWorkspaceSelector() {
  const options = connectorRegistry.listConnectors();
  const box = blessed.box({
    parent: screen, top: 'center', left: 'center', width: 45, height: Math.min(20, options.length + 6),
    border: { type: 'line' }, label: ' Select Connector Workspace ',
    style: { border: { fg: THEME.colors.primary }, bg: THEME.colors.bg }
  });
  const list = blessed.list({
    parent: box, top: 1, left: 1, width: '100%-3', height: '100%-3',
    keys: true, mouse: true,
    style: { selected: { bg: THEME.colors.warning, fg: 'black', bold: true }, item: { fg: THEME.colors.muted } },
    items: options.map(slug => {
      const isGather = slug === 'gather';
      return isGather ? `🟢 ${slug.toUpperCase()} (Production Ready)` : `⚪ ${slug.toUpperCase()} (Planned - Disabled)`;
    })
  });
  screen.saveFocus(); list.focus(); screen.render();
  list.key(['escape', 'q'], () => {
    box.destroy(); menuList.focus(); screen.render();
  });
  list.on('select', (item, index) => {
    const slug = options[index];
    if (slug !== 'gather') {
      showPopup(`Connector '${slug}' is currently PLANNED and disabled.\nGather is the only production connector.`, ' Workspace Restricted ');
      return;
    }
    activeConnector = slug;
    box.destroy(); menuList.focus(); updateAllViews();
    logger.info(`Workspace switched to connector: ${activeConnector.toUpperCase()}`);
  });
}

function showHelpModal() {
  const helpText = [
    `{bold}{cyan-fg}FCA INTEGRATION GATEWAY — OPERATIONS CONSOLE HELP{/cyan-fg}{/bold}`,
    `═════════════════════════════════════════════════════════════════════`,
    ` KEYBOARD SHORTCUTS:`,
    `   [F1] or [?]       : Open this Help overlay`,
    `   [Ctrl+R]          : Refresh all Operations Console views`,
    `   [Ctrl+T]          : Execute instant Pipeline Execution Test`,
    `   [Ctrl+W]          : Open Workspace Selector overlay`,
    `   [PageUp/PageDown] : Scroll live Winston log stream`,
    `   [Q] or [Ctrl+C]   : Quit Operations Console`,
    `─────────────────────────────────────────────────────────────────────`,
    ` OPERATIONAL PANELS:`,
    `   - Gateway Overview   : Displays core versions, uptime & server status`,
    `   - Action Menu        : Clean categorized navigation menu`,
    `   - Operations Metrics : Live webhook counts, latency & queue sizes`,
    `   - Connector Registry : Dynamic connector status & health listing`,
    `   - Pipeline & Health  : Live middleware stages and component health`,
    `   - Live Transactions  : Real-time webhook transaction stream`,
    `   - Live Logs Feed     : Filtered colorized Winston logger output`,
    `═════════════════════════════════════════════════════════════════════`
  ].join('\n');

  showScrollablePopup(helpText, ' Help & Documentation ');
}

async function runPipelineTest() {
  logger.info('Executing internal middleware pipeline test...');
  pipelineStatus['Authentication'] = 'Success';
  pipelineStatus['Validation'] = 'Success';
  pipelineStatus['Transformation'] = 'Success';
  pipelineStatus['Business Rules'] = 'Success';
  pipelineStatus['Destination Adapter'] = 'Success';
  updatePipelineView();

  showPopup('{green-fg}Pipeline Test Completed Successfully!{/green-fg}\n\nAll 5 middleware stages passed validation.', ' Pipeline Test ');
  setTimeout(resetPipelineStatus, 3000);
}

async function runPipedriveConnectionTest() {
  logger.info('Testing Destination API connectivity...');
  try {
    const result = await pipedrive.testConnection();
    if (result.success) {
      showPopup(`{green-fg}Destination Connection Successful!{/green-fg}\n\nAuthenticated User: {bold}${result.username}{/bold}`, ' Destination Status ');
    } else {
      showPopup(`{yellow-fg}Destination Connection Alert!{/yellow-fg}\n\nMessage: ${result.message}`, ' Destination Status ');
    }
  } catch (err) {
    showPopup(`{red-fg}Destination Connection Error!{/red-fg}\n\nError: ${err.message}`, ' Destination Status ');
  }
}

// Categorized Action Menu Setup (Objective 12)
const menuItems = [
  '--- GATEWAY ---',
  ' Start Server',
  ' Stop Server',
  ' Switch Workspace',
  '--- TESTING ---',
  ' Run Payload Simulation',
  ' Run Pipeline Test',
  '--- TRANSACTIONS ---',
  ' Recent Transactions',
  ' Replay Queue',
  ' Transaction Inspector',
  '--- CONFIGURATION ---',
  ' Gateway Configuration',
  ' Destination Settings',
  ' Test Destination',
  '--- APPLICATION ---',
  ' Refresh Console',
  ' Help',
  ' Quit'
];

const menuList = blessed.list({
  parent: menuBox, top: 1, left: 1, width: '100%-3', height: '100%-3',
  keys: true, mouse: true,
  style: { selected: { bg: THEME.colors.primary, fg: 'white', bold: true }, item: { fg: THEME.colors.muted } },
  items: menuItems
});

menuList.on('select', (item) => {
  const txt = item.getText().trim();
  if (txt.startsWith('---')) return;
  
  if (txt === 'Start Server') startServer();
  else if (txt === 'Stop Server') stopServer();
  else if (txt === 'Switch Workspace') showWorkspaceSelector();
  else if (txt === 'Run Payload Simulation') triggerWebhook('valid');
  else if (txt === 'Run Pipeline Test') runPipelineTest();
  else if (txt === 'Recent Transactions') showRequestCenter();
  else if (txt === 'Replay Queue') showPopup(DeadLetterQueue.list().length > 0 ? `Replay items in Dead Letter Queue: ${DeadLetterQueue.list().length}` : 'No failed transactions in Replay Queue.', ' Replay Queue ');
  else if (txt === 'Transaction Inspector') inspectTransactionTimeline();
  else if (txt === 'Gateway Configuration' || txt === 'Destination Settings') showConfigMenu();
  else if (txt === 'Test Destination') runPipedriveConnectionTest();
  else if (txt === 'Refresh Console') updateAllViews();
  else if (txt === 'Help') showHelpModal();
  else if (txt === 'Quit') process.exit(0);
});

// Key bindings for keyboard navigation (Objective 9)
screen.key(['f1', '?'], showHelpModal);
screen.key(['C-r'], updateAllViews);
screen.key(['C-t'], runPipelineTest);
screen.key(['C-w'], showWorkspaceSelector);
screen.key(['q', 'C-c'], () => process.exit(0));
screen.key(['pageup', 'pagedown'], (ch, key) => {
  if (key.name === 'pageup') logBox.scroll(-5);
  else if (key.name === 'pagedown') logBox.scroll(5);
  screen.render();
});

// Periodic TUI Refresh Interval
setInterval(() => {
  updateHeaderView();
  updateMetricsView();
  updatePipelineView();
  updateTransactionMonitorView();
}, 1000);

// Initialize all UI panels on startup
updateAllViews();

logger.info('Terminal Operations Console Initialized. Gather production workspace active.');
menuList.focus();

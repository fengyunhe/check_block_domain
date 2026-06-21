const ERROR_LABELS = {
  'net::ERR_CONNECTION_RESET': '连接重置 (RESET)',
  'net::ERR_TIMED_OUT': '连接超时',
  'net::ERR_CONNECTION_REFUSED': '连接被拒绝',
  'net::ERR_CONNECTION_CLOSED': '连接已关闭',
  'net::ERR_CONNECTION_FAILED': '连接失败',
  'net::ERR_NAME_NOT_RESOLVED': 'DNS解析失败',
  'net::ERR_NAME_RESOLUTION_FAILED': 'DNS解析失败',
  'net::ERR_ABORTED': '请求被中止',
  'net::ERR_FAILED': '请求失败',
  'net::ERR_PROXY_CONNECTION_FAILED': '代理连接失败',
  'net::ERR_PROXY_CONNECTION_REFUSED': '代理被拒绝',
  'net::ERR_SSL_PROTOCOL_ERROR': 'SSL协议错误',
  'net::ERR_CERT_AUTHORITY_INVALID': '证书不可信',
  'net::ERR_CERT_COMMON_NAME_INVALID': '证书域名不匹配',
  'net::ERR_CERT_DATE_INVALID': '证书已过期',
  'net::ERR_CERT_REVOKED': '证书已吊销',
  'net::ERR_CERT_INVALID': '证书无效',
  'net::ERR_INTERNET_DISCONNECTED': '网络已断开',
  'net::ERR_BLOCKED_BY_CLIENT': '被客户端阻止',
  'net::ERR_BLOCKED_BY_ADMINISTRATOR': '被管理员阻止',
  'net::ERR_EMPTY_RESPONSE': '空响应',
  'net::ERR_QUIC_PROTOCOL_ERROR': 'QUIC协议错误',
  'net::ERR_BLOCKED_BY_RESPONSE': '被响应阻止',
  'net::ERR_ADDRESS_UNREACHABLE': '地址不可达',
  'net::ERR_NETWORK_ACCESS_DENIED': '网络访问被拒绝'
};

function getStatusLabel(error, statusCode) {
  if (error && ERROR_LABELS[error]) {
    return ERROR_LABELS[error];
  }
  if (error) {
    return error.replace('net::', '');
  }
  if (statusCode >= 400) {
    return `HTTP ${statusCode}`;
  }
  return '未知错误';
}

function extractDomain(url) {
  try {
    const parsedUrl = new URL(url);
    return parsedUrl.hostname;
  } catch {
    return null;
  }
}

function showToast(message) {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 2000);
}

async function copyToClipboard(text) {
  try {
    await navigator.clipboard.writeText(text);
    showToast('已复制到剪贴板');
    return true;
  } catch {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand('copy');
    document.body.removeChild(textarea);
    showToast('已复制到剪贴板');
    return true;
  }
}

async function loadDomains() {
  const statusEl = document.getElementById('status');
  const statusText = document.getElementById('statusText');
  const domainList = document.getElementById('domainList');
  const currentTab = document.getElementById('currentTab');
  const copyAllBtn = document.getElementById('copyAllBtn');
  const clearBtn = document.getElementById('clearBtn');

  statusEl.className = 'status';
  statusText.textContent = '正在检测...';
  domainList.innerHTML = '';

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

  if (!tab || !tab.url) {
    statusEl.className = 'status error';
    statusText.textContent = '无法获取当前标签页信息';
    return;
  }

  if (tab.url.startsWith('chrome://') || tab.url.startsWith('chrome-extension://')) {
    statusEl.className = 'status error';
    statusText.textContent = '无法检测系统页面';
    currentTab.textContent = tab.url;
    return;
  }

  currentTab.textContent = `当前页面: ${tab.url}`;

  const domain = extractDomain(tab.url);
  if (!domain) {
    statusEl.className = 'status error';
    statusText.textContent = '无法解析页面域名';
    return;
  }

  const key = `tab_${tab.id}`;
  const result = await chrome.storage.local.get(key);
  const data = result[key] || { failedDomains: [], requestDetails: [] };

  if (data.failedDomains.length === 0) {
    statusEl.className = 'status success';
    statusText.textContent = '未检测到无法访问的域名';
    copyAllBtn.disabled = true;
    clearBtn.disabled = true;
    domainList.innerHTML = `
      <div class="empty-state">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <circle cx="12" cy="12" r="10"></circle>
          <path d="M8 14s1.5 2 4 2 4-2 4-2"></path>
          <line x1="9" y1="9" x2="9.01" y2="9"></line>
          <line x1="15" y1="9" x2="15.01" y2="9"></line>
        </svg>
        <p>当前页面未检测到无法访问的域名</p>
      </div>
    `;
    return;
  }

  statusEl.className = 'status error';
  statusText.textContent = `检测到 ${data.failedDomains.length} 个无法访问的域名`;
  copyAllBtn.disabled = false;
  clearBtn.disabled = false;

  domainList.innerHTML = '';

  data.failedDomains.forEach(domain => {
    const domainErrors = data.requestDetails.filter(d => extractDomain(d.url) === domain);
    const latestError = domainErrors[domainErrors.length - 1];
    const errorLabel = getStatusLabel(latestError?.error, latestError?.status);

    const item = document.createElement('div');
    item.className = 'domain-item';
    item.innerHTML = `
      <div class="domain-info">
        <div class="domain-name">${domain}</div>
        <div class="domain-error">${errorLabel}</div>
      </div>
      <button class="copy-single-btn" title="复制域名">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
          <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
        </svg>
      </button>
    `;

    const copyBtn = item.querySelector('.copy-single-btn');
    copyBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      copyToClipboard(domain);
    });

    domainList.appendChild(item);
  });
}

document.addEventListener('DOMContentLoaded', loadDomains);

document.getElementById('refreshBtn').addEventListener('click', function () {
  this.classList.add('spinning');
  loadDomains().then(() => {
    setTimeout(() => this.classList.remove('spinning'), 500);
  });
});

document.getElementById('copyAllBtn').addEventListener('click', async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab) return;

  const key = `tab_${tab.id}`;
  const result = await chrome.storage.local.get(key);
  const data = result[key] || { failedDomains: [] };

  if (data.failedDomains.length === 0) return;

  const text = data.failedDomains.join('\n');
  await copyToClipboard(text);
});

document.getElementById('clearBtn').addEventListener('click', async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab) return;

  const key = `tab_${tab.id}`;
  await chrome.storage.local.set({
    [key]: { failedDomains: [], requestDetails: [] }
  });

  loadDomains();
});

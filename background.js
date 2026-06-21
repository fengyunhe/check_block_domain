const ERROR_PATTERNS = [
  'net::ERR_CONNECTION_RESET',
  'net::ERR_TIMED_OUT',
  'net::ERR_CONNECTION_REFUSED',
  'net::ERR_CONNECTION_CLOSED',
  'net::ERR_CONNECTION_FAILED',
  'net::ERR_NAME_NOT_RESOLVED',
  'net::ERR_NAME_RESOLUTION_FAILED',
  'net::ERR_ABORTED',
  'net::ERR_FAILED',
  'net::ERR_PROXY_CONNECTION_FAILED',
  'net::ERR_PROXY_CONNECTION_REFUSED',
  'net::ERR_SSL_PROTOCOL_ERROR',
  'net::ERR_CERT_AUTHORITY_INVALID',
  'net::ERR_CERT_COMMON_NAME_INVALID',
  'net::ERR_CERT_DATE_INVALID',
  'net::ERR_CERT_REVOKED',
  'net::ERR_CERT_INVALID',
  'net::ERR_CONNECTION_LIMIT_EXCEEDED',
  'net::ERR_INTERNET_DISCONNECTED',
  'net::ERR_BLOCKED_BY_CLIENT',
  'net::ERR_BLOCKED_BY_ADMINISTRATOR',
  'net::ERR_NETWORK_CHANGED',
  'net::ERR_EMPTY_RESPONSE',
  'net::ERR_TUNNEL_CONNECTION_FAILED',
  'net::ERR_SOCKET_NOT_CONNECTED',
  'net::ERR_FILE_NOT_FOUND',
  'net::ERR_FILE_ACCESS_DENIED',
  'net::ERR_UNEXPECTED',
  'net::ERR_CACHE_MISS',
  'net::ERR_QUIC_PROTOCOL_ERROR',
  'net::ERR_MSG_TOO_BIG',
  'net::ERR_BLOCKED_BY_RESPONSE',
  'net::ERR_CANNOT_CONNECT',
  'net::ERR_ADDRESS_UNREACHABLE',
  'net::ERR_NETWORK_ACCESS_DENIED',
  'net::ERR_NETWORK冰淇淋',
  'net::ERR_HTTP_RESPONSE_CODE_FAILURE',
  'net::ERR_HTTP2_PROTOCOL_ERROR',
  'net::ERR_HTTP2_PUSHED_STREAM_NOT_FOUND'
];

function extractDomain(url) {
  try {
    const parsedUrl = new URL(url);
    return parsedUrl.hostname;
  } catch {
    return null;
  }
}

function isErrorRequest(details) {
  return ERROR_PATTERNS.some(pattern => details.error && details.error.includes(pattern));
}

async function processTab(tabId) {
  const tab = await chrome.tabs.get(tabId);
  if (!tab.url || tab.url.startsWith('chrome://') || tab.url.startsWith('chrome-extension://')) {
    return;
  }
  const domain = extractDomain(tab.url);
  if (domain) {
    await addFailedDomain(tabId, domain);
  }
}

async function addFailedDomain(tabId, domain) {
  const key = `tab_${tabId}`;
  const result = await chrome.storage.local.get(key);
  const data = result[key] || { failedDomains: [], requestDetails: [] };

  if (!data.failedDomains.includes(domain)) {
    data.failedDomains.push(domain);
    await chrome.storage.local.set({ [key]: data });
  }
}

async function addRequestDetail(tabId, url, error, status) {
  const key = `tab_${tabId}`;
  const result = await chrome.storage.local.get(key);
  const data = result[key] || { failedDomains: [], requestDetails: [] };

  const detail = {
    url,
    error: error || '',
    status: status || 0,
    timestamp: Date.now()
  };

  data.requestDetails.push(detail);

  const domain = extractDomain(url);
  if (domain && !data.failedDomains.includes(domain)) {
    data.failedDomains.push(domain);
  }

  await chrome.storage.local.set({ [key]: data });
}

chrome.webRequest.onBeforeRequest.addListener(
  (details) => {
    if (details.tabId < 0) return;

    if (details.error) {
      processTab(details.tabId);
      addRequestDetail(details.tabId, details.url, details.error, 0);
    }
  },
  { urls: ['<all_urls>'] },
  ['blocking']
);

chrome.webRequest.onErrorOccurred.addListener(
  (details) => {
    if (details.tabId < 0) return;

    if (isErrorRequest(details)) {
      processTab(details.tabId);
      addRequestDetail(details.tabId, details.url, details.error, 0);
    }
  },
  { urls: ['<all_urls>'] }
);

chrome.webRequest.onCompleted.addListener(
  (details) => {
    if (details.tabId < 0) return;

    if (details.statusCode >= 400 && details.statusCode < 600) {
      processTab(details.tabId);
      addRequestDetail(details.tabId, details.url, '', details.statusCode);
    }
  },
  { urls: ['<all_urls>'] }
);

chrome.tabs.onRemoved.addListener(async (tabId) => {
  const key = `tab_${tabId}`;
  await chrome.storage.local.remove(key);
});

chrome.tabs.onUpdated.addListener(async (tabId, changeInfo) => {
  if (changeInfo.status === 'loading') {
    const key = `tab_${tabId}`;
    await chrome.storage.local.set({
      [key]: { failedDomains: [], requestDetails: [] }
    });
  }
});

chrome.action.onClicked.addListener(async (tab) => {
  if (tab.id) {
    await processTab(tab.id);
  }
});

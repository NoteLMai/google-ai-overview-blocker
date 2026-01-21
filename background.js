/**
 * Google AI Overview Blocker - Background Service Worker
 * 
 * Simple toggle-based blocking:
 * - Left-click icon: Toggle AI Overview blocking on/off
 * - Right-click menu: Option to also hide the "AI Mode" tab
 */

// ===========================================
// Settings
// ===========================================

const DEFAULT_SETTINGS = {
  enabled: true,           // AI Overview blocking enabled
  hideAIModeTab: false,    // Also hide the "AI Mode" tab in search navigation
};

// ===========================================
// Icon Management (Dynamic with red slash when blocking)
// ===========================================

// Cache for original icon image data
let originalIconCache = {};

async function loadOriginalIcon(size) {
  if (originalIconCache[size]) {
    return originalIconCache[size];
  }
  
  const response = await fetch(chrome.runtime.getURL(`icons/icon${size}.png`));
  const blob = await response.blob();
  const bitmap = await createImageBitmap(blob);
  
  const canvas = new OffscreenCanvas(size, size);
  const ctx = canvas.getContext('2d');
  ctx.drawImage(bitmap, 0, 0, size, size);
  
  originalIconCache[size] = ctx.getImageData(0, 0, size, size);
  return originalIconCache[size];
}

async function createIconWithSlash(size) {
  const canvas = new OffscreenCanvas(size, size);
  const ctx = canvas.getContext('2d');
  
  const originalData = await loadOriginalIcon(size);
  ctx.putImageData(originalData, 0, 0);
  
  const lineWidth = Math.max(2, Math.round(size * 0.12));
  const padding = Math.round(size * 0.1);
  const startX = padding;
  const startY = padding;
  const endX = size - padding;
  const endY = size - padding;
  
  // Draw dark border for visibility
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.3)';
  ctx.lineWidth = lineWidth + 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(startX, startY);
  ctx.lineTo(endX, endY);
  ctx.stroke();
  
  // Draw red line on top
  ctx.strokeStyle = '#ef4444';
  ctx.lineWidth = lineWidth;
  ctx.beginPath();
  ctx.moveTo(startX, startY);
  ctx.lineTo(endX, endY);
  ctx.stroke();
  
  return ctx.getImageData(0, 0, size, size);
}

async function updateIcon(enabled) {
  const sizes = [16, 48, 128];
  const imageData = {};
  
  for (const size of sizes) {
    imageData[size] = enabled 
      ? await createIconWithSlash(size)
      : await loadOriginalIcon(size);
  }
  
  chrome.action.setIcon({ imageData });
  chrome.action.setBadgeText({ text: '' });
  chrome.action.setTitle({ 
    title: enabled 
      ? 'AI Overview Blocker: ON (Blocking)\nClick to disable'
      : 'AI Overview Blocker: OFF\nClick to enable'
  });
}

// ===========================================
// Context Menu
// ===========================================

function createContextMenu() {
  // Remove existing menus first
  chrome.contextMenus.removeAll(() => {
    // Create menu item for AI Mode tab option
    chrome.contextMenus.create({
      id: 'toggle-aimode-tab',
      title: 'Also hide "AI Mode" tab',
      type: 'checkbox',
      checked: false,
      contexts: ['action']  // Only show on extension icon right-click
    });
  });
}

async function updateContextMenuState() {
  const { settings } = await chrome.storage.local.get('settings');
  if (settings) {
    chrome.contextMenus.update('toggle-aimode-tab', {
      checked: settings.hideAIModeTab
    });
  }
}

// ===========================================
// Event Handlers
// ===========================================

// Initialize on install
chrome.runtime.onInstalled.addListener(async () => {
  const { settings } = await chrome.storage.local.get('settings');
  
  if (!settings) {
    await chrome.storage.local.set({ settings: DEFAULT_SETTINGS });
  }
  
  // Create context menu
  createContextMenu();
  
  // Update icon
  const currentSettings = settings || DEFAULT_SETTINGS;
  updateIcon(currentSettings.enabled);
  
  console.log('[AI Blocker] Installed');
});

// On startup
chrome.runtime.onStartup.addListener(async () => {
  const { settings } = await chrome.storage.local.get('settings');
  if (settings) {
    updateIcon(settings.enabled);
    createContextMenu();
    updateContextMenuState();
  }
});

async function notifyContentScript(tabId, settings) {
  if (tabId) {
    chrome.tabs.sendMessage(tabId, {
      type: 'SETTINGS_CHANGED',
      settings
    }).catch(() => {});
  }
}

chrome.action.onClicked.addListener(async (tab) => {
  const { settings } = await chrome.storage.local.get('settings');
  const newSettings = {
    ...settings,
    enabled: !settings.enabled
  };
  
  await chrome.storage.local.set({ settings: newSettings });
  updateIcon(newSettings.enabled);
  notifyContentScript(tab?.id, newSettings);
  
  console.log(`[AI Blocker] Toggled: ${newSettings.enabled ? 'ON' : 'OFF'}`);
});

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId === 'toggle-aimode-tab') {
    const { settings } = await chrome.storage.local.get('settings');
    const newSettings = {
      ...settings,
      hideAIModeTab: info.checked
    };
    
    await chrome.storage.local.set({ settings: newSettings });
    notifyContentScript(tab?.id, newSettings);
    
    console.log(`[AI Blocker] Hide AI Mode tab: ${newSettings.hideAIModeTab ? 'ON' : 'OFF'}`);
  }
});

// Message handler for content script
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'GET_SETTINGS') {
    chrome.storage.local.get('settings').then(({ settings }) => {
      sendResponse(settings || DEFAULT_SETTINGS);
    });
    return true;
  }
});

// Initialize icon on load
(async () => {
  const { settings } = await chrome.storage.local.get('settings');
  if (settings) {
    updateIcon(settings.enabled);
  }
})();

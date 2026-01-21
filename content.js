/**
 * Google AI Overview Blocker - Content Script
 * 
 * Simple and focused:
 * - Hide AI Overview content in search results
 * - Optionally hide the "AI Mode" navigation tab
 */

(function() {
  'use strict';

  // ===========================================
  // Selectors
  // ===========================================

  // AI Overview inner content selectors (used to find and then traverse up to container)
  const AI_OVERVIEW_CONTENT_SELECTORS = [
    // Primary content containers
    '.mZJni.Dn7Fzd',
    '[data-container-id="main-col"]',
    '.pOOWX',
    
    // Attribute-based
    '[data-attrid="ai_overview"]',
    '[data-attrid^="ai_"]',
    '[data-sgrd]',
    '[data-async-type="aiOverview"]',
    
    // SGE containers
    '.M8OgIe',
    
    // AI Mode content (when on AI Mode page)
    '[data-scope-id="turn"]',
  ];

  // Selectors for the entire AI Overview block/wrapper
  const AI_OVERVIEW_BLOCK_SELECTORS = [
    // Block that contains "AI Overview" heading
    '.Wt5Tfe',                    // AI Overview wrapper
    '.xpdopen',                   // Expandable panel
    '[jscontroller="xQtZb"]',     // AI Overview controller
    '.g.Ww4FFb',                  // Search result block with AI
    '.hlcw0c',                    // Featured snippet / AI block
    '.ULSxyf',                    // Top result container
    '.MjjYud',                    // Result block
  ];


  // ===========================================
  // State
  // ===========================================

  let settings = {
    enabled: true,
    hideAIModeTab: false
  };

  let observer = null;
  let isProcessing = false;

  // ===========================================
  // Core Functions
  // ===========================================

  function hideElement(element) {
    if (!element.dataset.aiBlockerHidden) {
      element.style.setProperty('display', 'none', 'important');
      element.dataset.aiBlockerHidden = 'true';
    }
  }

  function hideAIOverview() {
    if (!settings.enabled || isProcessing) return;
    
    isProcessing = true;

    AI_OVERVIEW_CONTENT_SELECTORS.forEach(selector => {
      try {
        document.querySelectorAll(selector).forEach(el => {
          const blockToHide = findAIOverviewBlock(el);
          if (blockToHide) hideElement(blockToHide);
        });
      } catch (e) {}
    });

    findAndHideAIOverviewByText();

    AI_OVERVIEW_BLOCK_SELECTORS.forEach(selector => {
      try {
        document.querySelectorAll(selector).forEach(el => {
          if (isAIOverviewBlock(el)) hideElement(el);
        });
      } catch (e) {}
    });

    isProcessing = false;
  }

  function findAIOverviewBlock(element) {
    const blockClasses = ['g', 'hlcw0c', 'MjjYud', 'ULSxyf', 'xpdopen', 'Wt5Tfe'];
    let current = element;
    let bestCandidate = element;
    
    while (current && current !== document.body) {
      const isBlockBoundary = 
        blockClasses.some(cls => current.classList.contains(cls)) ||
        current.getAttribute('jscontroller') === 'xQtZb' ||
        current.getAttribute('data-hveid');
      
      if (isBlockBoundary) {
        bestCandidate = current;
        const parent = current.parentElement;
        if (parent && (parent.classList.contains('MjjYud') || parent.classList.contains('hlcw0c'))) {
          bestCandidate = parent;
        }
        break;
      }
      current = current.parentElement;
    }
    
    return bestCandidate;
  }

  /**
   * Check if an element is an AI Overview block
   */
  function isAIOverviewBlock(element) {
    const text = element.textContent || '';
    const hasAIIndicator = 
      text.includes('AI Overview') ||
      text.includes('AI 概览') ||
      element.querySelector('[data-attrid^="ai_"]') ||
      element.querySelector('[data-sgrd]') ||
      element.querySelector('.mZJni');
    
    return hasAIIndicator;
  }

  function findAndHideAIOverviewByText() {
    const aiOverviewTexts = ['AI Overview', 'AI 概览'];
    const allElements = document.querySelectorAll('span, div, h2, h3');
    
    allElements.forEach(el => {
      const text = el.textContent?.trim();
      if (!aiOverviewTexts.includes(text)) return;
      
      let block = el.closest('.MjjYud, .hlcw0c, .g, [data-hveid]');
      
      if (!block) {
        let current = el.parentElement;
        for (let i = 0; i < 10 && current; i++) {
          const rect = current.getBoundingClientRect();
          if (rect.height > 100 && current.getAttribute('data-hveid')) {
            block = current;
            break;
          }
          current = current.parentElement;
        }
      }
      
      if (block) hideElement(block);
    });
  }

  function showAIOverview() {
    document.querySelectorAll('[data-ai-blocker-hidden]').forEach(el => {
      el.style.display = '';
      delete el.dataset.aiBlockerHidden;
    });
  }

  function hideAIModeTab() {
    if (!settings.hideAIModeTab) return;

    const aiModeTexts = ['AI Mode', 'AI 模式'];
    const allLinks = document.querySelectorAll('a');
    
    allLinks.forEach(link => {
      const text = link.textContent?.trim();
      if (!aiModeTexts.includes(text)) return;
      
      const href = link.getAttribute('href') || '';
      const isAIModeLink = href.includes('udm=50') || href.includes('udm=2') || aiModeTexts.includes(text);
      
      if (!isAIModeLink || link.dataset.aiBlockerTabHidden) return;
      
      const listItem = link.closest('div[role="listitem"]');
      const elementToHide = listItem || (link.parentElement?.children.length === 1 ? link.parentElement : link);
      
      if (elementToHide) {
        elementToHide.style.setProperty('display', 'none', 'important');
        elementToHide.dataset.aiBlockerTabHidden = 'true';
      }
    });
  }

  function showAIModeTab() {
    document.querySelectorAll('[data-ai-blocker-tab-hidden]').forEach(el => {
      el.style.display = '';
      delete el.dataset.aiBlockerTabHidden;
    });
  }

  function applyBlocking() {
    if (settings.enabled) {
      hideAIOverview();
      hideAIModeTab();
    } else {
      showAIOverview();
      showAIModeTab();
    }
  }

  // ===========================================
  // DOM Observer
  // ===========================================

  function setupObserver() {
    if (observer) {
      observer.disconnect();
    }

    let timeout = null;

    observer = new MutationObserver(() => {
      if (timeout) clearTimeout(timeout);
      timeout = setTimeout(() => {
        if (settings.enabled) {
          hideAIOverview();
          hideAIModeTab();
        }
      }, 50);
    });

    observer.observe(document.documentElement, {
      childList: true,
      subtree: true
    });
  }

  // ===========================================
  // Settings
  // ===========================================

  async function loadSettings() {
    try {
      const response = await chrome.runtime.sendMessage({ type: 'GET_SETTINGS' });
      if (response) {
        settings = response;
      }
    } catch (e) {
      // Use defaults
    }
  }

  // Listen for settings changes
  chrome.runtime.onMessage.addListener((message) => {
    if (message.type === 'SETTINGS_CHANGED') {
      const oldEnabled = settings.enabled;
      const oldHideTab = settings.hideAIModeTab;
      settings = message.settings;
      
      // Apply changes immediately
      if (settings.enabled !== oldEnabled) {
        applyBlocking();
      } else if (settings.hideAIModeTab !== oldHideTab) {
        if (settings.hideAIModeTab) {
          hideAIModeTab();
        } else {
          showAIModeTab();
        }
      }
    }
  });

  // ===========================================
  // Initialization
  // ===========================================

  async function init() {
    await loadSettings();
    
    // Apply blocking immediately
    applyBlocking();
    
    // Setup observer for dynamic content
    if (document.body) {
      setupObserver();
    } else {
      document.addEventListener('DOMContentLoaded', setupObserver);
    }

    // Multiple passes for late-loading content
    [100, 500, 1000, 2000].forEach(delay => {
      setTimeout(applyBlocking, delay);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

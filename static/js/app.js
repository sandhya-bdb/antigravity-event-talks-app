document.addEventListener('DOMContentLoaded', () => {
  // --- DOM Elements ---
  const btnRefresh = document.getElementById('btn-refresh');
  const btnRetry = document.getElementById('btn-retry');
  const btnResetFilters = document.getElementById('btn-reset-filters');
  const btnClearSearch = document.getElementById('btn-clear-search');
  const inputSearch = document.getElementById('input-search');
  
  const feedLoading = document.getElementById('feed-loading');
  const feedError = document.getElementById('feed-error');
  const feedEmpty = document.getElementById('feed-empty');
  const feedTimeline = document.getElementById('feed-timeline');
  const errorMessage = document.getElementById('error-message');
  
  const filterBadges = document.querySelectorAll('.filter-badge');
  
  // Stats
  const statTotal = document.getElementById('stat-count-total');
  const statFeatures = document.getElementById('stat-count-features');
  const statBreaking = document.getElementById('stat-count-breaking');
  const statLastSynced = document.getElementById('stat-last-synced');
  
  // Selection banner
  const selectionBanner = document.getElementById('selection-banner');
  const selectionCountText = document.getElementById('selection-count');
  const btnClearSelection = document.getElementById('btn-clear-selection');
  const btnDraftSelected = document.getElementById('btn-draft-selected');
  
  // Dialog modal
  const tweetDialog = document.getElementById('tweet-dialog');
  const tweetTextarea = document.getElementById('tweet-textarea');
  const btnPublishTweet = document.getElementById('btn-publish-tweet');
  const charCount = document.getElementById('char-count');
  
  // --- State Variables ---
  let releaseNotes = [];
  let selectedIds = new Set();
  let currentFilter = 'all';
  let searchQuery = '';

  // --- Initialize App ---
  fetchFeed();

  // --- Event Listeners ---
  btnRefresh.addEventListener('click', () => fetchFeed(true));
  if (btnRetry) btnRetry.addEventListener('click', () => fetchFeed(true));
  if (btnResetFilters) btnResetFilters.addEventListener('click', resetSearchAndFilters);
  
  // Search box events
  inputSearch.addEventListener('input', (e) => {
    searchQuery = e.target.value.toLowerCase().trim();
    if (searchQuery) {
      btnClearSearch.style.display = 'block';
    } else {
      btnClearSearch.style.display = 'none';
    }
    filterAndRender();
  });
  
  btnClearSearch.addEventListener('click', () => {
    inputSearch.value = '';
    searchQuery = '';
    btnClearSearch.style.display = 'none';
    filterAndRender();
  });

  // Filter badge clicks
  filterBadges.forEach(badge => {
    badge.addEventListener('click', () => {
      filterBadges.forEach(b => b.classList.remove('active'));
      badge.classList.add('active');
      currentFilter = badge.getAttribute('data-filter');
      filterAndRender();
    });
  });

  // Floating Banner selection events
  btnClearSelection.addEventListener('click', clearAllSelection);
  btnDraftSelected.addEventListener('click', openDraftDialogFromSelection);

  // Dialog actions
  btnPublishTweet.addEventListener('click', publishTweet);
  tweetTextarea.addEventListener('input', updateCharCount);

  // Safari/Chrome/Firefox dialog Backdrop click light-dismiss fallback
  if (tweetDialog && !('closedBy' in HTMLDialogElement.prototype)) {
    tweetDialog.addEventListener('click', (event) => {
      if (event.target !== tweetDialog) return;
      
      const rect = tweetDialog.getBoundingClientRect();
      const isInsideContent = (
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width
      );
      
      if (!isInsideContent) {
        tweetDialog.close();
      }
    });
  }

  // --- API Integration: Fetch Feed ---
  async function fetchFeed(forceRefresh = false) {
    showLoadingState();
    const url = `/api/feed${forceRefresh ? '?refresh=true' : ''}`;
    
    try {
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`Server returned status ${response.status}`);
      }
      
      const data = await response.json();
      if (data.status === 'success') {
        releaseNotes = data.entries;
        
        // Update Stats UI
        updateStats(data.updated_at);
        
        // Render Feed
        filterAndRender();
        
        // Check Network Status
        document.getElementById('status-indicator').classList.remove('offline');
        document.getElementById('status-text').textContent = 'Connected';
      } else {
        throw new Error(data.message || 'Unknown server error');
      }
    } catch (err) {
      console.error('Fetch Error:', err);
      showErrorState(err.message);
      
      document.getElementById('status-indicator').classList.add('offline');
      document.getElementById('status-text').textContent = 'Sync Error';
    }
  }

  // --- UI State Toggling ---
  function showLoadingState() {
    btnRefresh.classList.add('loading');
    feedLoading.classList.remove('hidden');
    feedError.classList.add('hidden');
    feedEmpty.classList.add('hidden');
    feedTimeline.classList.add('hidden');
  }

  function showErrorState(message) {
    btnRefresh.classList.remove('loading');
    feedLoading.classList.add('hidden');
    feedError.classList.remove('hidden');
    errorMessage.textContent = message;
  }

  function showEmptyState() {
    btnRefresh.classList.remove('loading');
    feedLoading.classList.add('hidden');
    feedTimeline.classList.add('hidden');
    feedEmpty.classList.remove('hidden');
  }

  function showFeedState() {
    btnRefresh.classList.remove('loading');
    feedLoading.classList.add('hidden');
    feedError.classList.add('hidden');
    feedEmpty.classList.add('hidden');
    feedTimeline.classList.remove('hidden');
  }

  // --- Stats and Summary calculations ---
  function updateStats(updatedAt) {
    statLastSynced.textContent = updatedAt || 'Just Now';
    
    const totalCount = releaseNotes.length;
    const featuresCount = releaseNotes.filter(item => item.type.toLowerCase() === 'feature').length;
    const breakingCount = releaseNotes.filter(item => item.type.toLowerCase() === 'breaking').length;
    
    // Animate stats counter
    animateCount(statTotal, totalCount);
    animateCount(statFeatures, featuresCount);
    animateCount(statBreaking, breakingCount);
  }

  function animateCount(element, target) {
    let current = 0;
    const duration = 800; // ms
    const stepTime = Math.max(Math.floor(duration / (target || 1)), 15);
    
    if (target === 0) {
      element.textContent = '0';
      return;
    }

    const timer = setInterval(() => {
      current += Math.ceil(target / 15);
      if (current >= target) {
        element.textContent = target;
        clearInterval(timer);
      } else {
        element.textContent = current;
      }
    }, stepTime);
  }

  // --- Filtering and Rendering Logic ---
  function filterAndRender() {
    // 1. Filter by search query and type category
    const filtered = releaseNotes.filter(item => {
      const typeMatches = currentFilter === 'all' || item.type.toLowerCase() === currentFilter.toLowerCase();
      
      const text = `${item.date} ${item.type} ${item.plain_text}`.toLowerCase();
      const searchMatches = !searchQuery || text.includes(searchQuery);
      
      return typeMatches && searchMatches;
    });

    if (filtered.length === 0) {
      showEmptyState();
      return;
    }

    showFeedState();
    renderTimeline(filtered);
  }

  function renderTimeline(items) {
    feedTimeline.innerHTML = '';
    
    // Group updates by date for a nice chronological visual timeline
    const itemsByDate = {};
    items.forEach(item => {
      if (!itemsByDate[item.date]) {
        itemsByDate[item.date] = [];
      }
      itemsByDate[item.date].push(item);
    });

    // Generate timeline markup
    Object.keys(itemsByDate).forEach(date => {
      const dayWrapper = document.createElement('div');
      dayWrapper.className = 'timeline-day-group';
      
      const dayHeader = document.createElement('h2');
      dayHeader.className = 'timeline-day-title';
      dayHeader.textContent = date;
      dayWrapper.appendChild(dayHeader);
      
      const cardsWrapper = document.createElement('div');
      cardsWrapper.className = 'timeline-day-cards';
      
      itemsByDate[date].forEach(item => {
        const card = document.createElement('article');
        card.id = item.id;
        card.className = `update-card ${selectedIds.has(item.id) ? 'selected' : ''}`;
        card.setAttribute('tabindex', '0');
        card.setAttribute('aria-selected', selectedIds.has(item.id) ? 'true' : 'false');
        
        // Build card HTML
        const isFeature = item.type.toLowerCase();
        const badgeClass = `type-badge ${isFeature}`;
        
        card.innerHTML = `
          <div class="card-header-row">
            <div class="card-meta">
              <span class="${badgeClass}">${item.type}</span>
              <span class="card-date">${item.date}</span>
            </div>
            <div class="card-selector" aria-label="Select update for compilation" role="checkbox" aria-checked="${selectedIds.has(item.id)}"></div>
          </div>
          <div class="card-body">
            ${item.body_html}
          </div>
          <div class="card-actions-row">
            <button class="btn-card-action btn-original-link" data-url="${item.link}" aria-label="Open original Google Cloud release notes page">
              <!-- Link Icon -->
              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14L21 3"/>
              </svg>
              <span>Original Note</span>
            </button>
            <button class="btn-card-action btn-tweet" data-item-id="${item.id}" aria-label="Tweet this specific update">
              <!-- X Logo SVG -->
              <svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor">
                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
              </svg>
              <span>Tweet Update</span>
            </button>
          </div>
        `;
        
        // Card Selection click handlers
        card.addEventListener('click', (e) => {
          // Prevent click bubbling from buttons
          if (e.target.closest('.btn-card-action') || e.target.closest('a')) {
            return;
          }
          toggleCardSelection(item.id);
        });

        card.addEventListener('keydown', (e) => {
          if (e.key === ' ' || e.key === 'Enter') {
            e.preventDefault();
            toggleCardSelection(item.id);
          }
        });
        
        // Link action handler
        card.querySelector('.btn-original-link').addEventListener('click', (e) => {
          e.stopPropagation();
          const url = e.currentTarget.getAttribute('data-url');
          if (url) window.open(url, '_blank', 'noopener');
        });
        
        // Tweet action handler
        card.querySelector('.btn-tweet').addEventListener('click', (e) => {
          e.stopPropagation();
          openTweetDialogForSingleItem(item);
        });

        cardsWrapper.appendChild(card);
      });
      
      dayWrapper.appendChild(cardsWrapper);
      feedTimeline.appendChild(dayWrapper);
    });
  }

  function resetSearchAndFilters() {
    inputSearch.value = '';
    searchQuery = '';
    btnClearSearch.style.display = 'none';
    currentFilter = 'all';
    filterBadges.forEach(b => {
      if (b.getAttribute('data-filter') === 'all') {
        b.classList.add('active');
      } else {
        b.classList.remove('active');
      }
    });
    filterAndRender();
  }

  // --- Selection Banner Handlers ---
  function toggleCardSelection(id) {
    const card = document.getElementById(id);
    if (!card) return;

    if (selectedIds.has(id)) {
      selectedIds.delete(id);
      card.classList.remove('selected');
      card.setAttribute('aria-selected', 'false');
      card.querySelector('.card-selector').setAttribute('aria-checked', 'false');
    } else {
      selectedIds.add(id);
      card.classList.add('selected');
      card.setAttribute('aria-selected', 'true');
      card.querySelector('.card-selector').setAttribute('aria-checked', 'true');
    }

    updateSelectionBanner();
  }

  function updateSelectionBanner() {
    const count = selectedIds.size;
    if (count > 0) {
      selectionCountText.textContent = `${count} update${count > 1 ? 's' : ''} selected`;
      selectionBanner.classList.add('visible');
    } else {
      selectionBanner.classList.remove('visible');
    }
  }

  function clearAllSelection() {
    selectedIds.forEach(id => {
      const card = document.getElementById(id);
      if (card) {
        card.classList.remove('selected');
        card.setAttribute('aria-selected', 'false');
        card.querySelector('.card-selector').setAttribute('aria-checked', 'false');
      }
    });
    selectedIds.clear();
    updateSelectionBanner();
  }

  // --- Tweet Builder Dialog Logic ---
  function openTweetDialogForSingleItem(item) {
    // Generate clean text preview for Twitter (Max 280 limits warning)
    const dateTag = item.date.replace(/,\s*\d{4}/, ''); // Shorten date e.g. "June 15"
    let snippet = item.plain_text;
    
    // Shorten if snippet is too long to fit with tags
    if (snippet.length > 180) {
      snippet = snippet.substring(0, 177) + '...';
    }
    
    const draftText = `BigQuery Update [${dateTag}]: ${snippet}\n\nRead more: ${item.link || 'https://docs.cloud.google.com/bigquery'}\n#BigQuery #GoogleCloud`;
    
    tweetTextarea.value = draftText;
    updateCharCount();
    
    // Open native dialog modal
    tweetDialog.showModal();
  }

  function openDraftDialogFromSelection() {
    if (selectedIds.size === 0) return;
    
    // Get list of selected item objects
    const selectedItems = releaseNotes.filter(item => selectedIds.has(item.id));
    
    let draftText = '';
    
    if (selectedItems.length === 1) {
      // If only 1 item selected, treat as single share
      openTweetDialogForSingleItem(selectedItems[0]);
      return;
    } else {
      // Multiple items selected: create a digest compilation!
      const dateList = [...new Set(selectedItems.map(i => i.date.replace(/,\s*\d{4}/, '')))];
      const dateHeader = dateList.join(' & ');
      
      draftText = `BigQuery Release Digest [${dateHeader}]:\n`;
      
      selectedItems.forEach((item, index) => {
        let cleanText = item.plain_text;
        if (cleanText.length > 70) {
          cleanText = cleanText.substring(0, 67) + '...';
        }
        draftText += `\n${index + 1}. [${item.type}] ${cleanText}`;
      });
      
      draftText += `\n\n#BigQuery #GoogleCloud #DataEngineering`;
      
      // Auto-warn if character count exceeds standard limits, though user can edit
      tweetTextarea.value = draftText;
      updateCharCount();
      tweetDialog.showModal();
    }
  }

  function updateCharCount() {
    const textLength = tweetTextarea.value.length;
    charCount.textContent = textLength;
    
    // Visual indicators
    if (textLength > 280) {
      charCount.className = 'danger';
    } else if (textLength > 250) {
      charCount.className = 'warning';
    } else {
      charCount.className = '';
    }
  }

  function publishTweet() {
    const tweetText = tweetTextarea.value;
    const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(tweetText)}`;
    
    // Open sharing tab
    window.open(twitterUrl, '_blank', 'noopener');
    
    // Close modal and clear selection
    tweetDialog.close();
    clearAllSelection();
  }
});

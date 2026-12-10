/**
 * BitByteAnnouncer — UI widget + Socket.io adapter for OrderAnnouncer.
 * Plain vanilla JavaScript, zero dependencies.
 * Requires OrderAnnouncer (from announcer.js).
 *
 * Exposes global `BitByteAnnouncer` with `.init(config)`.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./announcer.js'));
  } else {
    root.BitByteAnnouncer = factory(root.OrderAnnouncer);
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (OrderAnnouncer) {
  'use strict';

  var STYLE_ID = 'bitbyte-announcer-styles';
  var instanceSeq = 0;

  /* ==========================================================================
     VARS — Rename these CSS variable names if BitByte uses different tokens.
     ========================================================================== */
  var CSS_VARS_BLOCK = [
    '.bb-announcer {',
    '  --bb-fg: var(--foreground, #111827);',
    '  --bb-card: var(--card, #ffffff);',
    '  --bb-muted: var(--muted, #6b7280);',
    '  --bb-border: var(--border, #e5e7eb);',
    '  --bb-primary: var(--primary, #15803d);',
    '  --bb-primary-fg: var(--primary-foreground, #ffffff);',
    '  --bb-radius: var(--radius, 8px);',
    '  --bb-surface-subtle: #f9fafb;',
    '  --bb-warn: #b45309;',
    '  --bb-warn-bg: #fef3c7;',
    '  --bb-danger: #b91c1c;',
    '}',
  ].join('\n');

  var WIDGET_CSS = [
    CSS_VARS_BLOCK,
    '.bb-announcer {',
    '  font: inherit;',
    '  color: var(--bb-fg);',
    '  background: var(--bb-card);',
    '  border: 1px solid var(--bb-border);',
    '  border-radius: var(--bb-radius);',
    '  padding-block: 16px 20px;',
    '  padding-inline: 20px;',
    '  box-sizing: border-box;',
    '  inline-size: 100%;',
    '}',
    '.bb-announcer *, .bb-announcer *::before, .bb-announcer *::after {',
    '  box-sizing: border-box;',
    '}',
    '.bb-ann-topbar {',
    '  display: flex;',
    '  justify-content: flex-end;',
    '  align-items: center;',
    '  margin-block-end: 12px;',
    '}',
    '.bb-ann-status {',
    '  display: inline-flex;',
    '  align-items: center;',
    '  gap: 6px;',
    '  font-size: 0.8125rem;',
    '  color: var(--bb-muted);',
    '  line-height: 1.3;',
    '}',
    '.bb-ann-status[data-state="warn"] {',
    '  color: var(--bb-warn);',
    '  font-weight: 500;',
    '}',
    '.bb-ann-status[data-state="error"] {',
    '  color: var(--bb-danger);',
    '  font-weight: 500;',
    '}',
    '.bb-ann-dot {',
    '  inline-size: 8px;',
    '  block-size: 8px;',
    '  border-radius: 999px;',
    '  background: var(--bb-primary);',
    '  flex-shrink: 0;',
    '}',
    '.bb-ann-status[data-state="warn"] .bb-ann-dot {',
    '  background: var(--bb-warn);',
    '}',
    '.bb-ann-status[data-state="error"] .bb-ann-dot {',
    '  background: var(--bb-danger);',
    '}',
    '.bb-ann-controls {',
    '  display: flex;',
    '  flex-wrap: wrap;',
    '  align-items: flex-end;',
    '  gap: 12px;',
    '  margin-block-end: 18px;',
    '}',
    '.bb-ann-field {',
    '  display: flex;',
    '  flex-direction: column;',
    '  gap: 6px;',
    '  min-inline-size: 0;',
    '}',
    '.bb-ann-field--lang {',
    '  flex: 1 1 175px;',
    '}',
    '.bb-ann-field--voice {',
    '  flex: 2 1 250px;',
    '}',
    '.bb-ann-field--repeat {',
    '  flex: 0 1 145px;',
    '}',
    '.bb-ann-label {',
    '  font-size: 0.8125rem;',
    '  color: var(--bb-muted);',
    '  line-height: 1.2;',
    '}',
    '.bb-ann-select, .bb-ann-input {',
    '  font: inherit;',
    '  font-size: 0.875rem;',
    '  color: var(--bb-fg);',
    '  background: var(--bb-card);',
    '  border: 1px solid var(--bb-border);',
    '  border-radius: var(--bb-radius);',
    '  min-block-size: 38px;',
    '  padding-block: 7px;',
    '  padding-inline: 10px;',
    '  inline-size: 100%;',
    '  min-inline-size: 0;',
    '}',
    '.bb-ann-select:focus-visible, .bb-ann-input:focus-visible, .bb-ann-btn:focus-visible {',
    '  outline: 2px solid var(--bb-primary);',
    '  outline-offset: 2px;',
    '}',
    '.bb-ann-btn {',
    '  font: inherit;',
    '  font-size: 0.875rem;',
    '  font-weight: 500;',
    '  line-height: 1.2;',
    '  min-block-size: 38px;',
    '  padding-block: 8px;',
    '  padding-inline: 14px;',
    '  border-radius: var(--bb-radius);',
    '  border: 1px solid var(--bb-border);',
    '  background: var(--bb-card);',
    '  color: var(--bb-fg);',
    '  cursor: pointer;',
    '  white-space: nowrap;',
    '  display: inline-flex;',
    '  align-items: center;',
    '  justify-content: center;',
    '}',
    '.bb-ann-btn:hover:not(:disabled) {',
    '  background: var(--bb-surface-subtle);',
    '}',
    '.bb-ann-btn--primary {',
    '  background: var(--bb-primary);',
    '  color: var(--bb-primary-fg);',
    '  border-color: var(--bb-primary);',
    '}',
    '.bb-ann-btn--primary:hover:not(:disabled) {',
    '  filter: brightness(0.94);',
    '  background: var(--bb-primary);',
    '}',
    '.bb-ann-btn--muted {',
    '  background: var(--bb-surface-subtle);',
    '  color: var(--bb-fg);',
    '  border-color: var(--bb-border);',
    '}',
    '.bb-ann-btn--sm {',
    '  min-block-size: 30px;',
    '  padding-block: 5px;',
    '  padding-inline: 10px;',
    '  font-size: 0.8125rem;',
    '}',
    '.bb-ann-stats {',
    '  display: grid;',
    '  grid-template-columns: repeat(3, minmax(0, 1fr));',
    '  gap: 12px;',
    '  margin-block-end: 16px;',
    '}',
    '.bb-ann-stat {',
    '  border: 1px solid var(--bb-border);',
    '  border-radius: var(--bb-radius);',
    '  background: var(--bb-card);',
    '  padding-block: 16px;',
    '  padding-inline: 12px;',
    '  text-align: center;',
    '}',
    '.bb-ann-stat-label {',
    '  font-size: 0.8125rem;',
    '  color: var(--bb-muted);',
    '  margin-block-end: 6px;',
    '}',
    '.bb-ann-stat-value {',
    '  font-size: 1.75rem;',
    '  font-weight: 700;',
    '  line-height: 1.15;',
    '  font-variant-numeric: tabular-nums;',
    '  color: var(--bb-fg);',
    '}',
    '.bb-ann-orders {',
    '  list-style: none;',
    '  margin: 0 0 16px 0;',
    '  padding: 0;',
    '  border: 1px solid var(--bb-border);',
    '  border-radius: var(--bb-radius);',
    '  max-block-size: 240px;',
    '  overflow-y: auto;',
    '  scrollbar-gutter: stable;',
    '  overscroll-behavior: contain;',
    '}',
    '.bb-ann-orders[hidden] {',
    '  display: none;',
    '}',
    '.bb-ann-order {',
    '  display: flex;',
    '  align-items: center;',
    '  justify-content: space-between;',
    '  gap: 12px;',
    '  padding-block: 9px;',
    '  padding-inline: 12px;',
    '  font-size: 0.875rem;',
    '}',
    '.bb-ann-order:not(:last-child) {',
    '  border-block-end: 1px solid var(--bb-border);',
    '}',
    '.bb-ann-order[data-speaking="true"] {',
    '  background: var(--bb-surface-subtle);',
    '}',
    '.bb-ann-order-info {',
    '  display: flex;',
    '  flex-wrap: wrap;',
    '  align-items: baseline;',
    '  gap: 6px 10px;',
    '  min-inline-size: 0;',
    '  flex: 1 1 auto;',
    '}',
    '.bb-ann-order-table {',
    '  font-weight: 600;',
    '  white-space: nowrap;',
    '}',
    '.bb-ann-order-items {',
    '  color: var(--bb-fg);',
    '  overflow-wrap: anywhere;',
    '}',
    '.bb-ann-order-time {',
    '  font-size: 0.75rem;',
    '  color: var(--bb-muted);',
    '  white-space: nowrap;',
    '}',
    '.bb-ann-order-badge {',
    '  font-size: 0.75rem;',
    '  font-weight: 500;',
    '  color: var(--bb-primary);',
    '  white-space: nowrap;',
    '}',
    '.bb-ann-order:not([data-speaking="true"]) .bb-ann-order-badge {',
    '  color: var(--bb-muted);',
    '  font-weight: 400;',
    '}',
    '.bb-ann-manual {',
    '  display: flex;',
    '  flex-wrap: wrap;',
    '  align-items: flex-end;',
    '  gap: 12px;',
    '}',
    '.bb-ann-manual[hidden] {',
    '  display: none;',
    '}',
    '.bb-ann-field--item {',
    '  flex: 2 1 240px;',
    '}',
    '.bb-ann-field--table {',
    '  flex: 1 1 160px;',
    '}',
    '.bb-ann-input[aria-invalid="true"] {',
    '  border-color: var(--bb-danger);',
    '}',
    '@media (max-width: 600px) {',
    '  .bb-ann-stats {',
    '    grid-template-columns: 1fr;',
    '  }',
    '}',
  ].join('\n');

  function injectStyles() {
    if (typeof document === 'undefined') return;
    if (document.getElementById(STYLE_ID)) return;
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = WIDGET_CSS;
    (document.head || document.documentElement).appendChild(style);
  }

  function toArray(val) {
    if (!val) return [];
    return Array.isArray(val) ? val : [val];
  }

  function extractOrderId(payload) {
    if (payload == null) return null;
    if (typeof payload === 'string' || typeof payload === 'number') {
      var s = String(payload).trim();
      return s || null;
    }
    if (typeof payload !== 'object') return null;
    var raw = payload.id != null ? payload.id
      : payload._id != null ? payload._id
      : payload.kotId != null ? payload.kotId
      : payload.orderId != null ? payload.orderId
      : payload.kot_id != null ? payload.kot_id
      : payload.order_id;
    if (raw == null || raw === '') return null;
    return String(raw);
  }

  function extractTable(payload) {
    if (!payload || typeof payload !== 'object') return null;
    var raw = payload.tableNumber != null ? payload.tableNumber
      : payload.table_number != null ? payload.table_number
      : payload.table != null ? payload.table
      : payload.tableNo != null ? payload.tableNo
      : payload.table_no;
    if (raw && typeof raw === 'object') {
      raw = raw.number != null ? raw.number : (raw.name != null ? raw.name : raw.id);
    }
    if (raw == null || String(raw).trim() === '') return null;
    return String(raw).trim();
  }

  function defaultMapOrder(payload) {
    if (!payload || typeof payload !== 'object') {
      return null;
    }
    var id = extractOrderId(payload);
    var table = extractTable(payload);
    var rawItems = payload.items || payload.orderItems || payload.order_items || payload.kotItems;

    if (!id || !table || !Array.isArray(rawItems) || rawItems.length === 0) {
      return null;
    }

    var items = [];
    for (var i = 0; i < rawItems.length; i++) {
      var it = rawItems[i];
      if (!it || typeof it !== 'object') continue;
      var name = it.name != null ? it.name
        : it.itemName != null ? it.itemName
        : it.item_name != null ? it.item_name
        : it.title;
      if (name == null || String(name).trim() === '') continue;
      var qty = Number(it.quantity != null ? it.quantity : (it.qty != null ? it.qty : (it.count != null ? it.count : 1)));
      items.push({
        name: String(name).trim(),
        qty: Number.isFinite(qty) && qty > 0 ? qty : 1,
        names: it.names && typeof it.names === 'object' ? it.names : undefined,
      });
    }

    if (items.length === 0) {
      return null;
    }

    var orderedAt = payload.createdAt || payload.created_at || payload.orderedAt || payload.ordered_at || payload.timestamp || Date.now();
    return {
      id: id,
      table: table,
      orderedAt: orderedAt,
      items: items,
    };
  }

  function parseManualItemsInput(text) {
    return String(text || '')
      .split(',')
      .map(function (chunk) { return chunk.trim(); })
      .filter(Boolean)
      .map(function (chunk) {
        var match = chunk.match(/^(\d+)\s*[x×*]?\s+(.+)$/i);
        if (match) {
          return { qty: Math.max(1, parseInt(match[1], 10)), name: match[2].trim() };
        }
        return { qty: 1, name: chunk };
      });
  }

  var REPEAT_PRESETS = [
    { ms: 10000, label: '10 seconds' },
    { ms: 15000, label: '15 seconds' },
    { ms: 30000, label: '30 seconds' },
    { ms: 60000, label: '60 seconds' },
    { ms: 90000, label: '90 seconds' },
    { ms: 120000, label: '2 minutes' },
    { ms: 180000, label: '3 minutes' },
    { ms: 300000, label: '5 minutes' },
  ];

  function formatDurationShort(ms) {
    var sec = Math.max(0, Math.ceil(ms / 1000));
    if (sec < 60) return sec + 's';
    var min = Math.floor(sec / 60);
    var rem = sec % 60;
    return rem > 0 ? min + 'm ' + rem + 's' : min + 'm';
  }

  function formatShortTime(ts) {
    var d = new Date(ts || Date.now());
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  }

  function resolveMount(mount) {
    if (typeof document === 'undefined') return null;
    if (!mount) return null;
    if (typeof mount === 'string') return document.querySelector(mount);
    if (mount && mount.nodeType === 1) return mount;
    return null;
  }

  /**
   * Initializes the BitByte Order Announcer widget and binds to Socket.io.
   * @param {Object} config
   */
  function init(config) {
    config = config || {};
    if (!OrderAnnouncer) {
      throw new Error('BitByteAnnouncer requires OrderAnnouncer (load announcer.js before bitbyte-announcer.js).');
    }

    injectStyles();

    var uid = 'bb-ann-' + (++instanceSeq);
    var mountEl = resolveMount(config.mount);
    var announcer = new OrderAnnouncer({
      restaurantId: config.restaurantId,
      repeatMs: config.repeatMs,
      lang: config.lang,
      rate: config.rate,
      preferredGender: config.preferredGender,
      autoStart: config.autoStart !== false,
    });

    var mapper = typeof config.map === 'function' ? config.map : defaultMapOrder;
    var manualAddEnabled = config.manualAdd !== false;

    // Socket.io bindings
    var socket = config.socket || null;
    var eventsCfg = config.events || {};
    var newEvents = toArray(eventsCfg.new != null ? eventsCfg.new : ['new_order', 'kot:new', 'order:new']);
    var servedEvents = toArray(eventsCfg.served != null ? eventsCfg.served : ['order_served', 'order_cancelled']);
    var boundHandlers = [];

    if (socket && typeof socket.on === 'function') {
      newEvents.forEach(function (evName) {
        var handler = function (payload) {
          var mapped = null;
          try {
            mapped = mapper(payload);
          } catch (err) {
            console.warn('[BitByteAnnouncer] Error mapping order payload:', err, payload);
            announcer._emit('warn', { message: 'Order mapper threw an error.', payload: payload });
            return;
          }
          if (!mapped || !announcer.addOrder(mapped)) {
            if (!mapped) {
              console.warn('[BitByteAnnouncer] Could not read incoming order payload:', payload);
              announcer._emit('warn', { message: 'Could not read incoming order payload.', payload: payload });
            }
          }
        };
        socket.on(evName, handler);
        boundHandlers.push({ event: evName, handler: handler });
      });

      servedEvents.forEach(function (evName) {
        var handler = function (payload) {
          var id = extractOrderId(payload);
          if (!id) {
            console.warn('[BitByteAnnouncer] Could not read order id from served event:', payload);
            return;
          }
          announcer.markServed(id);
        };
        socket.on(evName, handler);
        boundHandlers.push({ event: evName, handler: handler });
      });
    }

    // UI Construction (skipped only if no mount element provided)
    var rootEl = null;
    var statusEl = null;
    var statusTextEl = null;
    var langSelect = null;
    var voiceLabelEl = null;
    var voiceSelect = null;
    var repeatSelect = null;
    var testBtn = null;
    var toggleBtn = null;
    var pendingValEl = null;
    var completedValEl = null;
    var failedValEl = null;
    var ordersListEl = null;
    var manualForm = null;
    var itemInput = null;
    var tableInput = null;
    var speakingOrderIds = new Set();
    var renderQueued = false;
    var countdownTimer = null;
    var unsubs = [];

    function buildUI() {
      rootEl = document.createElement('section');
      rootEl.className = 'bb-announcer';
      rootEl.setAttribute('aria-label', 'Voice Order Announcer');

      // Top-right status
      var topbar = document.createElement('div');
      topbar.className = 'bb-ann-topbar';

      statusEl = document.createElement('div');
      statusEl.className = 'bb-ann-status';
      statusEl.setAttribute('role', 'status');
      statusEl.setAttribute('aria-live', 'polite');

      var dot = document.createElement('span');
      dot.className = 'bb-ann-dot';
      dot.setAttribute('aria-hidden', 'true');

      statusTextEl = document.createElement('span');
      statusTextEl.textContent = 'Voice ready';

      statusEl.appendChild(dot);
      statusEl.appendChild(statusTextEl);
      topbar.appendChild(statusEl);
      rootEl.appendChild(topbar);

      // Row 1: Language, Available <Language> voice, Test voice, Announcements enabled
      var controls = document.createElement('div');
      controls.className = 'bb-ann-controls';

      var langField = document.createElement('div');
      langField.className = 'bb-ann-field bb-ann-field--lang';
      var langLabel = document.createElement('label');
      langLabel.className = 'bb-ann-label';
      langLabel.setAttribute('for', uid + '-lang');
      langLabel.textContent = 'Language';
      langSelect = document.createElement('select');
      langSelect.className = 'bb-ann-select';
      langSelect.id = uid + '-lang';
      langField.appendChild(langLabel);
      langField.appendChild(langSelect);

      var voiceField = document.createElement('div');
      voiceField.className = 'bb-ann-field bb-ann-field--voice';
      voiceLabelEl = document.createElement('label');
      voiceLabelEl.className = 'bb-ann-label';
      voiceLabelEl.setAttribute('for', uid + '-voice');
      voiceLabelEl.textContent = 'Available English voice';
      voiceSelect = document.createElement('select');
      voiceSelect.className = 'bb-ann-select';
      voiceSelect.id = uid + '-voice';
      voiceField.appendChild(voiceLabelEl);
      voiceField.appendChild(voiceSelect);

      var repeatField = document.createElement('div');
      repeatField.className = 'bb-ann-field bb-ann-field--repeat';
      var repeatLabel = document.createElement('label');
      repeatLabel.className = 'bb-ann-label';
      repeatLabel.setAttribute('for', uid + '-repeat');
      repeatLabel.textContent = 'Repeat every';
      repeatSelect = document.createElement('select');
      repeatSelect.className = 'bb-ann-select';
      repeatSelect.id = uid + '-repeat';
      repeatField.appendChild(repeatLabel);
      repeatField.appendChild(repeatSelect);

      testBtn = document.createElement('button');
      testBtn.type = 'button';
      testBtn.className = 'bb-ann-btn';
      testBtn.textContent = 'Test voice';

      toggleBtn = document.createElement('button');
      toggleBtn.type = 'button';
      toggleBtn.className = 'bb-ann-btn bb-ann-btn--primary';
      toggleBtn.setAttribute('aria-pressed', 'true');
      toggleBtn.textContent = 'Announcements enabled';

      controls.appendChild(langField);
      controls.appendChild(voiceField);
      controls.appendChild(repeatField);
      controls.appendChild(testBtn);
      controls.appendChild(toggleBtn);
      rootEl.appendChild(controls);

      // Row 2: Three stat cards (Pending, Completed, Failed)
      var statsGrid = document.createElement('div');
      statsGrid.className = 'bb-ann-stats';

      function makeStatCard(labelText) {
        var card = document.createElement('div');
        card.className = 'bb-ann-stat';
        var lbl = document.createElement('div');
        lbl.className = 'bb-ann-stat-label';
        lbl.textContent = labelText;
        var val = document.createElement('div');
        val.className = 'bb-ann-stat-value';
        val.textContent = '0';
        card.appendChild(lbl);
        card.appendChild(val);
        statsGrid.appendChild(card);
        return val;
      }

      pendingValEl = makeStatCard('Pending');
      completedValEl = makeStatCard('Completed');
      failedValEl = makeStatCard('Failed');
      rootEl.appendChild(statsGrid);

      // Pending orders list
      ordersListEl = document.createElement('ul');
      ordersListEl.className = 'bb-ann-orders';
      ordersListEl.setAttribute('aria-label', 'Pending orders');
      ordersListEl.hidden = true;
      rootEl.appendChild(ordersListEl);

      // Bottom row: Food item, Table number, + Add order
      manualForm = document.createElement('form');
      manualForm.className = 'bb-ann-manual';
      manualForm.noValidate = true;
      manualForm.hidden = !manualAddEnabled;

      var itemField = document.createElement('div');
      itemField.className = 'bb-ann-field bb-ann-field--item';
      var itemLabel = document.createElement('label');
      itemLabel.className = 'bb-ann-label';
      itemLabel.setAttribute('for', uid + '-item');
      itemLabel.textContent = 'Food item';
      itemInput = document.createElement('input');
      itemInput.type = 'text';
      itemInput.className = 'bb-ann-input';
      itemInput.id = uid + '-item';
      itemInput.name = 'foodItem';
      itemInput.autocomplete = 'off';
      itemField.appendChild(itemLabel);
      itemField.appendChild(itemInput);

      var tableField = document.createElement('div');
      tableField.className = 'bb-ann-field bb-ann-field--table';
      var tableLabel = document.createElement('label');
      tableLabel.className = 'bb-ann-label';
      tableLabel.setAttribute('for', uid + '-table');
      tableLabel.textContent = 'Table number';
      tableInput = document.createElement('input');
      tableInput.type = 'text';
      tableInput.className = 'bb-ann-input';
      tableInput.id = uid + '-table';
      tableInput.name = 'tableNumber';
      tableInput.placeholder = 'e.g. 4';
      tableInput.autocomplete = 'off';
      tableField.appendChild(tableLabel);
      tableField.appendChild(tableInput);

      var addBtn = document.createElement('button');
      addBtn.type = 'submit';
      addBtn.className = 'bb-ann-btn bb-ann-btn--primary';
      addBtn.textContent = '+ Add order';

      manualForm.appendChild(itemField);
      manualForm.appendChild(tableField);
      manualForm.appendChild(addBtn);
      rootEl.appendChild(manualForm);

      // Event Listeners
      langSelect.addEventListener('change', function () {
        announcer.setLang(langSelect.value);
      });

      voiceSelect.addEventListener('change', function () {
        announcer.setVoice(voiceSelect.value);
      });

      repeatSelect.addEventListener('change', function () {
        announcer.setRepeatMs(Number(repeatSelect.value));
      });

      testBtn.addEventListener('click', function () {
        announcer.test();
      });

      toggleBtn.addEventListener('click', function () {
        if (announcer._running) {
          announcer.stop();
        } else {
          announcer.start();
          // Provide user-gesture audio feedback when enabling
          if (!announcer._isSpeaking && announcer._orders.size === 0) {
            var meta = OrderAnnouncer.LANG_META[announcer.lang];
            announcer.test(
              announcer.lang === 'en' ? 'Announcements enabled.' : undefined
            );
            void meta;
          }
        }
      });

      itemInput.addEventListener('input', function () {
        itemInput.removeAttribute('aria-invalid');
      });
      tableInput.addEventListener('input', function () {
        tableInput.removeAttribute('aria-invalid');
      });

      manualForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var itemText = itemInput.value.trim();
        var tableText = tableInput.value.trim();
        var bad = false;

        if (!itemText) {
          itemInput.setAttribute('aria-invalid', 'true');
          bad = true;
        }
        if (!tableText) {
          tableInput.setAttribute('aria-invalid', 'true');
          bad = true;
        }
        if (bad) {
          ( !itemText ? itemInput : tableInput ).focus();
          return;
        }

        var items = parseManualItemsInput(itemText);
        var added = announcer.addOrder({
          id: 'manual-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
          table: tableText,
          orderedAt: Date.now(),
          items: items,
        });
        if (added) {
          itemInput.value = '';
          tableInput.value = '';
          itemInput.removeAttribute('aria-invalid');
          tableInput.removeAttribute('aria-invalid');
        }
      });

      mountEl.replaceChildren(rootEl);
    }

    function renderLanguageOptions(snap) {
      if (!langSelect) return;
      var langs = OrderAnnouncer.SUPPORTED_LANGS;
      var opts = [];
      for (var i = 0; i < langs.length; i++) {
        var code = langs[i];
        var label = OrderAnnouncer.LANG_META[code].label;
        var st = snap.statusByLang[code];
        var suffix = st === 'ready' ? 'ready' : (st === 'checking' ? 'checking…' : 'no voice installed');
        var opt = document.createElement('option');
        opt.value = code;
        opt.textContent = label + ' — ' + suffix;
        if (code === snap.lang) opt.selected = true;
        opts.push(opt);
      }
      langSelect.replaceChildren.apply(langSelect, opts);
      langSelect.value = snap.lang;
    }

    function renderVoiceOptions(snap) {
      if (!voiceSelect || !voiceLabelEl) return;
      var langLabel = OrderAnnouncer.LANG_META[snap.lang].label;
      voiceLabelEl.textContent = 'Available ' + langLabel + ' voice';

      var voices = announcer.voices(snap.lang);
      var selected = snap.voice;
      var opts = [];

      if (voices.length === 0) {
        var emptyOpt = document.createElement('option');
        emptyOpt.value = '';
        emptyOpt.textContent = 'No ' + langLabel + ' voice installed';
        emptyOpt.disabled = true;
        emptyOpt.selected = true;
        opts.push(emptyOpt);
        voiceSelect.disabled = true;
      } else {
        voiceSelect.disabled = false;
        for (var i = 0; i < voices.length; i++) {
          var v = voices[i];
          var gender = announcer.genderOf(v);
          var genderSuffix = gender !== 'Unknown' ? ' · ' + gender : '';
          var opt = document.createElement('option');
          opt.value = v.voiceURI || v.name;
          opt.textContent = v.name + ' (' + v.lang + ')' + genderSuffix;
          if (selected && (v.voiceURI === selected.voiceURI || v.name === selected.name)) {
            opt.selected = true;
          }
          opts.push(opt);
        }
      }
      voiceSelect.replaceChildren.apply(voiceSelect, opts);
    }

    function renderRepeatOptions(snap) {
      if (!repeatSelect) return;
      var currentMs = snap.repeatMs || 60000;
      var effectiveMs = snap.effectiveRepeatMs || currentMs;
      var stretched = effectiveMs > currentMs;

      var presets = REPEAT_PRESETS.slice();
      if (!presets.some(function (p) { return p.ms === currentMs; })) {
        presets.push({ ms: currentMs, label: Math.round(currentMs / 1000) + ' seconds' });
        presets.sort(function (a, b) { return a.ms - b.ms; });
      }

      var opts = presets.map(function (p) {
        var opt = document.createElement('option');
        opt.value = String(p.ms);
        opt.textContent = p.ms === currentMs && stretched
          ? p.label + ' (auto ' + formatDurationShort(effectiveMs) + ')'
          : p.label;
        if (p.ms === currentMs) opt.selected = true;
        return opt;
      });

      repeatSelect.replaceChildren.apply(repeatSelect, opts);
      repeatSelect.value = String(currentMs);
    }

    function renderStatus(snap) {
      if (!rootEl) return;
      var langLabel = OrderAnnouncer.LANG_META[snap.lang].label;

      if (snap.needsUserGesture) {
        statusEl.setAttribute('data-state', 'warn');
        statusTextEl.textContent = 'Click "Test voice" or "Announcements enabled" to allow audio';
      } else if (!snap.online && snap.voice && snap.voice.localService === false && announcer.voices(snap.lang).every(function (v) { return !v.localService; })) {
        statusEl.setAttribute('data-state', 'warn');
        statusTextEl.textContent = 'Offline — waiting for connection or on-device voice';
      } else if (snap.voiceStatus === 'no-voice') {
        statusEl.setAttribute('data-state', 'warn');
        statusTextEl.textContent = 'No ' + langLabel + ' voice installed on this browser/device';
      } else if (snap.voiceStatus === 'checking') {
        statusEl.setAttribute('data-state', 'ok');
        statusTextEl.textContent = 'Checking voices…';
      } else if (!snap.online) {
        statusEl.setAttribute('data-state', 'ok');
        statusTextEl.textContent = 'Voice ready (offline device voice)';
      } else {
        statusEl.setAttribute('data-state', 'ok');
        statusTextEl.textContent = 'Voice ready';
      }

      if (snap.running) {
        toggleBtn.className = 'bb-ann-btn bb-ann-btn--primary';
        toggleBtn.setAttribute('aria-pressed', 'true');
        toggleBtn.textContent = 'Announcements enabled';
      } else {
        toggleBtn.className = 'bb-ann-btn bb-ann-btn--muted';
        toggleBtn.setAttribute('aria-pressed', 'false');
        toggleBtn.textContent = 'Enable announcements';
      }

      pendingValEl.textContent = String(snap.pendingCount);
      completedValEl.textContent = String(snap.completedCount);
      failedValEl.textContent = String(snap.failedCount);

      renderLanguageOptions(snap);
      renderVoiceOptions(snap);
      renderRepeatOptions(snap);
    }

    function syncCountdownTimer(hasOrders) {
      if (hasOrders && !countdownTimer) {
        countdownTimer = setInterval(function () {
          scheduleOrdersRender();
        }, 1000);
      } else if (!hasOrders && countdownTimer) {
        clearInterval(countdownTimer);
        countdownTimer = null;
      }
    }

    function renderOrdersListNow() {
      renderQueued = false;
      if (!ordersListEl) return;
      var orders = announcer.list();
      syncCountdownTimer(orders.length > 0);

      if (orders.length === 0) {
        ordersListEl.hidden = true;
        ordersListEl.replaceChildren();
        return;
      }

      var now = Date.now();
      ordersListEl.hidden = false;
      var fragment = document.createDocumentFragment();
      for (var i = 0; i < orders.length; i++) {
        (function (order) {
          var li = document.createElement('li');
          li.className = 'bb-ann-order';
          if (speakingOrderIds.has(order.id)) {
            li.setAttribute('data-speaking', 'true');
          }

          var info = document.createElement('div');
          info.className = 'bb-ann-order-info';

          var tbl = document.createElement('span');
          tbl.className = 'bb-ann-order-table';
          tbl.textContent = 'Table ' + order.table;

          var itemsSpan = document.createElement('span');
          itemsSpan.className = 'bb-ann-order-items';
          itemsSpan.textContent = order.items.map(function (it) {
            return it.qty > 1 ? it.qty + '× ' + it.name : it.name;
          }).join(', ');

          var timeSpan = document.createElement('span');
          timeSpan.className = 'bb-ann-order-time';
          timeSpan.textContent = formatShortTime(order.orderedAt);

          info.appendChild(tbl);
          info.appendChild(itemsSpan);
          info.appendChild(timeSpan);

          var badge = document.createElement('span');
          badge.className = 'bb-ann-order-badge';
          if (speakingOrderIds.has(order.id)) {
            badge.textContent = 'Announcing…';
          } else if (order.announcedCount > 0) {
            var remainingMs = order.nextAnnounceAt - now;
            badge.textContent = remainingMs > 0
              ? 'Next repeat in ' + formatDurationShort(remainingMs)
              : 'Repeat due';
          } else {
            badge.textContent = 'Queued';
          }
          info.appendChild(badge);

          var serveBtn = document.createElement('button');
          serveBtn.type = 'button';
          serveBtn.className = 'bb-ann-btn bb-ann-btn--sm';
          serveBtn.textContent = 'Mark served';
          serveBtn.setAttribute('aria-label', 'Mark Table ' + order.table + ' order served');
          serveBtn.addEventListener('click', function () {
            announcer.markServed(order.id);
          });

          li.appendChild(info);
          li.appendChild(serveBtn);
          fragment.appendChild(li);
        })(orders[i]);
      }

      ordersListEl.replaceChildren(fragment);
    }

    function scheduleOrdersRender() {
      if (renderQueued || !ordersListEl) return;
      renderQueued = true;
      if (typeof requestAnimationFrame === 'function') {
        requestAnimationFrame(renderOrdersListNow);
      } else {
        setTimeout(renderOrdersListNow, 16);
      }
    }

    if (mountEl) {
      buildUI();

      unsubs.push(announcer.on('status', function (snap) {
        if (!snap.speaking) {
          speakingOrderIds.clear();
        }
        renderStatus(snap);
      }));

      unsubs.push(announcer.on('orders', function () {
        scheduleOrdersRender();
      }));

      unsubs.push(announcer.on('speaking', function (info) {
        speakingOrderIds.clear();
        if (info && Array.isArray(info.orders)) {
          for (var i = 0; i < info.orders.length; i++) {
            speakingOrderIds.add(info.orders[i].id);
          }
        }
        scheduleOrdersRender();
      }));

      unsubs.push(announcer.on('announced', function () {
        speakingOrderIds.clear();
        scheduleOrdersRender();
      }));

      renderStatus(announcer._getStatusSnapshot());
      renderOrdersListNow();
    }

    return {
      announcer: announcer,
      destroy: function () {
        if (countdownTimer) {
          clearInterval(countdownTimer);
          countdownTimer = null;
        }
        for (var i = 0; i < unsubs.length; i++) {
          unsubs[i]();
        }
        unsubs = [];
        if (socket && typeof socket.off === 'function') {
          for (var j = 0; j < boundHandlers.length; j++) {
            socket.off(boundHandlers[j].event, boundHandlers[j].handler);
          }
        }
        boundHandlers = [];
        announcer.destroy();
        if (mountEl && rootEl && rootEl.parentNode === mountEl) {
          mountEl.removeChild(rootEl);
        }
      },
    };
  }

  return {
    init: init,
    defaultMapOrder: defaultMapOrder,
  };
});

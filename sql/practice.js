'use strict';

(() => {
  const { datasets, tasks, checkRows } = sqlCatalog;
  let activeDataset;

  const assetDirectory = new URL('.', document.currentScript.src);
  const $ = id => document.getElementById(id);
  const query = $('sql-query');
  const lines = $('sql-lines');
  const highlight = $('sql-highlight');
  const run = $('sql-run');
  const tabs = Array.from(document.querySelectorAll('.sql-tabs [role="tab"]'));
  const taskStates = tasks.map(task => ({ draft: task.initial, output: null, solved: false }));
  let current = 0;
  let levelTasks = [];
  const lastTaskByLevel = new Map();
  let engine;
  let running = false;

  const tokens = /(--[^\n]*|\/\*[\s\S]*?(?:\*\/|$))|('(?:''|[^'])*(?:'|$)|"(?:""|[^"])*(?:"|$))|\b(SELECT|FROM|AS|WHERE|AND|OR|NOT|IN|LIKE|IS|NULL|BETWEEN|ORDER|BY|ASC|DESC|GROUP|HAVING|JOIN|INNER|LEFT|OUTER|CROSS|ON|USING|LIMIT|OFFSET|DISTINCT|COUNT|SUM|AVG|MIN|MAX|CASE|WHEN|THEN|ELSE|END|WITH|RECURSIVE|UNION|ALL|EXISTS)\b|\b(\d+(?:\.\d+)?)\b/gi;
  const tokenClasses = ['sql-comment', 'sql-string', 'sql-keyword', 'sql-number'];

  function syncScroll() {
    highlight.scrollTop = lines.scrollTop = query.scrollTop;
    highlight.scrollLeft = query.scrollLeft;
  }

  function paintEditor() {
    const code = query.value;
    const content = document.createDocumentFragment();
    let end = 0;
    for (const match of code.matchAll(tokens)) {
      content.append(code.slice(end, match.index));
      const token = document.createElement('span');
      token.className = tokenClasses[match.slice(1).findIndex(value => value !== undefined)];
      token.textContent = match[0];
      content.append(token);
      end = match.index + match[0].length;
    }
    content.append(code.slice(end), '\n');
    highlight.replaceChildren(content);
    lines.textContent = code.split('\n').map((_, index) => index + 1).join('\n') + '\n';
    syncScroll();
  }

  function insertSQL(value) {
    const { selectionStart, selectionEnd } = query;
    const left = query.value[selectionStart - 1] || '';
    const right = query.value[selectionEnd] || '';
    const needsSpace = character => /[\p{L}\p{N}_]/u.test(character);
    const insertion = (needsSpace(left) ? ' ' : '') + value + (needsSpace(right) ? ' ' : '');
    query.focus();
    query.setRangeText(insertion, selectionStart, selectionEnd, 'end');
    taskStates[current].draft = query.value;
    paintEditor();
  }

  function schemaButton(label) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    return button;
  }

  function renderSchema(tables) {
    const world = $('sql-schema-world');
    world.replaceChildren();
    for (const [name, { fields }] of Object.entries(tables)) {
      const card = document.createElement('article');
      card.className = 'sql-schema-card';
      card.dataset.table = name;
      const heading = document.createElement('h4');
      const tableButton = schemaButton(name);
      tableButton.setAttribute('aria-label', `Вставить таблицу ${name}`);
      tableButton.addEventListener('click', () => insertSchemaName(name));
      heading.append(tableButton);
      card.append(heading);
      for (const field of fields) {
        const qualifiedName = `${name}.${field.name}`;
        const fieldButton = schemaButton(field.name);
        fieldButton.dataset.field = field.name;
        fieldButton.setAttribute('aria-label', `Вставить поле ${qualifiedName}`);
        if (field.key) {
          const key = document.createElement('span');
          key.className = 'sql-key';
          key.textContent = field.key;
          key.title = field.key === 'PK' ? 'Первичный ключ' : 'Внешний ключ';
          fieldButton.append(key);
        }
        const type = document.createElement('span');
        type.className = 'sql-field-type';
        type.textContent = field.type;
        fieldButton.append(type);
        fieldButton.addEventListener('click', () => insertSchemaName(qualifiedName));
        card.append(fieldButton);
      }
      world.append(card);
    }
  }

  const schemaDialog = $('sql-schema-dialog');
  const schemaContent = $('sql-schema-content');
  const schemaExpand = $('sql-schema-expand');
  const schemaHome = schemaContent.parentElement;

  function toggleSchema(open, restoreFocus = true) {
    if (open) {
      schemaDialog.append(schemaContent);
      schemaDialog.showModal();
    } else {
      schemaDialog.close();
      schemaHome.append(schemaContent);
    }
    const label = open ? 'Свернуть схему' : 'Развернуть схему';
    schemaExpand.textContent = open ? '×' : '⤢';
    schemaExpand.setAttribute('aria-label', label);
    schemaExpand.title = label;
    if (restoreFocus) schemaExpand.focus({ preventScroll: true });
  }

  function insertSchemaName(name) {
    if (schemaDialog.open) toggleSchema(false, false);
    insertSQL(name);
  }

  function setupSchema() {
    const map = $('sql-schema-map');
    const world = $('sql-schema-world');
    const links = $('sql-schema-links');
    const drawing = links.getContext('2d');
    let cards = [];
    let connections = [];
    const zoomIn = $('sql-schema-zoom-in');
    const zoomOut = $('sql-schema-zoom-out');
    const fit = $('sql-schema-fit');
    const minScale = .45;
    const maxScale = 2.5;
    const positions = new Map();
    let x = 0;
    let y = 0;
    let scale = 1;
    let drag;
    let frame;

    function drawLink() {
      const bounds = map.getBoundingClientRect();
      if (!bounds.width || !bounds.height || !drawing) return;
      const dpr = window.devicePixelRatio || 1;
      const width = Math.round(bounds.width * dpr);
      const height = Math.round(bounds.height * dpr);
      if (links.width !== width || links.height !== height) {
        links.width = width;
        links.height = height;
      }
      drawing.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawing.clearRect(0, 0, bounds.width, bounds.height);

      for (const { source, target } of connections) {
        drawCable(bounds, source.getBoundingClientRect(), target.getBoundingClientRect());
      }
    }

    function drawCable(bounds, from, to) {
      const leftRoom = Math.min(from.left, to.left) - bounds.left;
      const rightRoom = bounds.right - Math.max(from.right, to.right);
      const separation = 26 * scale;
      const side = rightRoom >= leftRoom ? 1 : -1;
      let fromSide = side;
      let toSide = side;
      if (to.left >= from.right + separation) {
        fromSide = 1;
        toSide = -1;
      } else if (from.left >= to.right + separation) {
        fromSide = -1;
        toSide = 1;
      }

      const edge = (rect, direction) => (direction > 0 ? rect.right : rect.left) - bounds.left;
      const start = { x: edge(from, fromSide), y: from.top + from.height / 2 - bounds.top };
      const end = { x: edge(to, toSide), y: to.top + to.height / 2 - bounds.top };
      const plugLength = 7 * scale;
      const startX = start.x + fromSide * plugLength;
      const endX = end.x + toSide * plugLength;

      const cable = new Path2D();
      cable.moveTo(startX, start.y);
      if (fromSide !== toSide) {
        const span = endX - startX;
        const reach = span * .21;
        const distance = Math.hypot(span, end.y - start.y);
        const slack = Math.max(6 * scale, 29 * scale - distance * .055);
        const sag = Math.min(Math.abs(span) * .25, slack);
        const middleX = (startX + endX) / 2;
        const middleY = (start.y + end.y) / 2 + sag;
        const rise = (end.y - start.y) * .16;
        cable.bezierCurveTo(startX + reach, start.y, middleX - reach, middleY - rise, middleX, middleY);
        cable.bezierCurveTo(middleX + reach, middleY + rise, endX - reach, end.y, endX, end.y);
      } else {
        const room = side > 0 ? rightRoom : leftRoom;
        const loop = Math.min(45 * scale, Math.max(5 * scale, room - plugLength - 5 * scale));
        const outsideX = (side > 0 ? Math.max(startX, endX) : Math.min(startX, endX)) + side * loop;
        cable.bezierCurveTo(outsideX, start.y, outsideX, end.y + 5 * scale, endX, end.y);
      }

      const thickness = Math.max(2.5, 5.5 * scale);
      drawing.lineCap = 'round';
      drawing.strokeStyle = '#101018';
      drawing.lineWidth = thickness + 2 * scale;
      drawing.stroke(cable);
      drawing.strokeStyle = '#625379';
      drawing.lineWidth = thickness;
      drawing.stroke(cable);
      drawing.save();
      drawing.translate(0, -.9 * scale);
      drawing.strokeStyle = '#ab9aaf';
      drawing.lineWidth = Math.max(.7, 1.15 * scale);
      drawing.stroke(cable);
      drawing.restore();

      for (const [point, direction] of [[start, fromSide], [end, toSide]]) {
        drawing.fillStyle = '#252032';
        drawing.fillRect(point.x, point.y - 4.5 * scale, direction * plugLength, 9 * scale);
        drawing.fillStyle = '#8b789e';
        drawing.fillRect(point.x, point.y - 3.5 * scale, direction * 3 * scale, 7 * scale);
      }
    }

    function redraw() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(drawLink);
    }

    function updateView() {
      map.style.setProperty('--map-x', `${x}px`);
      map.style.setProperty('--map-y', `${y}px`);
      map.style.setProperty('--map-scale', scale);
      $('sql-schema-scale').textContent = `${Math.round(scale * 100)}%`;
      zoomOut.disabled = scale <= minScale;
      zoomIn.disabled = scale >= maxScale;
      redraw();
    }

    function zoomTo(next, pivotX = 0, pivotY = 0) {
      const previous = scale;
      scale = Math.min(maxScale, Math.max(minScale, next));
      const ratio = scale / previous;
      x = pivotX + (x - pivotX) * ratio;
      y = pivotY + (y - pivotY) * ratio;
      updateView();
    }

    function fitCards() {
      const viewport = map.getBoundingClientRect();
      if (!viewport.width || !viewport.height) return;
      const bounds = cards.map(card => card.getBoundingClientRect());
      const left = Math.min(...bounds.map(rect => rect.left));
      const right = Math.max(...bounds.map(rect => rect.right));
      const top = Math.min(...bounds.map(rect => rect.top));
      const bottom = Math.max(...bounds.map(rect => rect.bottom));
      const next = Math.min(1, scale * (viewport.width - 34) / (right - left), scale * (viewport.height - 30) / (bottom - top));
      const nextScale = Math.max(minScale, next);
      const ratio = nextScale / scale;
      x = (x + viewport.left + viewport.width / 2 - (left + right) / 2) * ratio;
      y = (y + viewport.top + viewport.height / 2 - (top + bottom) / 2) * ratio;
      scale = nextScale;
      updateView();
    }

    schemaExpand.addEventListener('click', () => {
      toggleSchema(!schemaDialog.open);
      if (schemaDialog.open) fitCards();
    });
    schemaDialog.addEventListener('cancel', event => {
      event.preventDefault();
      toggleSchema(false);
    });
    schemaDialog.addEventListener('close', () => {
      if (!schemaDialog.open) fitCards();
    });
    zoomIn.addEventListener('click', () => zoomTo(scale * 1.2));
    zoomOut.addEventListener('click', () => zoomTo(scale / 1.2));
    fit.addEventListener('click', fitCards);

    map.addEventListener('pointerdown', event => {
      if (!event.isPrimary || event.button !== 0) return;
      const handle = event.target.closest('.sql-schema-card h4');
      if (!handle && event.target.closest('button')) return;
      const card = handle?.closest('.sql-schema-card');
      const origin = card ? positions.get(card) : { x, y };
      drag = { id: event.pointerId, card, origin, startX: event.clientX, startY: event.clientY, moved: false };
    });
    map.addEventListener('pointermove', event => {
      if (drag?.id !== event.pointerId) return;
      const dx = event.clientX - drag.startX;
      const dy = event.clientY - drag.startY;
      if (!drag.moved) {
        if (Math.hypot(dx, dy) < 5) return;
        drag.moved = true;
        map.setPointerCapture(event.pointerId);
        map.dataset.dragging = '';
      }
      if (drag.card) {
        const position = { x: drag.origin.x + dx / scale, y: drag.origin.y + dy / scale };
        positions.set(drag.card, position);
        drag.card.style.setProperty('--card-x', `${position.x}px`);
        drag.card.style.setProperty('--card-y', `${position.y}px`);
        redraw();
      } else {
        x = drag.origin.x + dx;
        y = drag.origin.y + dy;
        updateView();
      }
    });
    const endDrag = event => {
      if (drag?.id !== event.pointerId) return;
      drag = undefined;
      delete map.dataset.dragging;
    };
    map.addEventListener('pointerup', endDrag);
    map.addEventListener('pointercancel', endDrag);
    map.addEventListener('lostpointercapture', endDrag);

    map.addEventListener('wheel', event => {
      if (!schemaDialog.open && !event.ctrlKey && !event.metaKey) return;
      if (!event.deltaY) return;
      event.preventDefault();
      const rect = map.getBoundingClientRect();
      zoomTo(scale * (event.deltaY < 0 ? 1.1 : 1 / 1.1),
        event.clientX - rect.left - rect.width / 2,
        event.clientY - rect.top - rect.height / 2);
    }, { passive: false });
    map.addEventListener('keydown', event => {
      if (event.target !== map) return;
      const offset = { ArrowLeft: [-28, 0], ArrowRight: [28, 0], ArrowUp: [0, -28], ArrowDown: [0, 28] }[event.key];
      if (!offset) return;
      event.preventDefault();
      x += offset[0];
      y += offset[1];
      updateView();
    });

    new ResizeObserver(redraw).observe(map);
    return tables => {
      renderSchema(tables);
      cards = Array.from(world.querySelectorAll('.sql-schema-card'));
      connections = [];
      const labels = [];
      for (const [name, { fields }] of Object.entries(tables)) {
        for (const field of fields.filter(field => field.references)) {
          const [parent, key] = field.references.slice(0, -1).split('(');
          const anchor = (table, column) => world.querySelector(`[data-table="${table}"] [data-field="${column}"]`);
          connections.push({ source: anchor(parent, key), target: anchor(name, field.name) });
          labels.push(`${parent}.${key} → ${name}.${field.name}`);
        }
      }
      document.querySelector('.sql-schema-relation').textContent = labels.join(' · ');
      positions.clear();
      for (const card of cards) positions.set(card, { x: 0, y: 0 });
      x = y = 0;
      scale = 1;
      updateView();
      fitCards();
    };
  }

  function setupSchemaDivider() {
    const workspace = $('sql-workspace');
    const divider = $('sql-schema-divider');
    let drag;

    const currentWidth = () => Math.round(schemaHome.getBoundingClientRect().width);
    const maxWidth = () => Math.max(220, Math.min(Math.round(workspace.clientWidth * .46), workspace.clientWidth - 520));

    function resize(width) {
      workspace.style.setProperty('--sql-schema-width', `${Math.min(maxWidth(), Math.max(220, width))}px`);
      divider.setAttribute('aria-valuemax', maxWidth());
      divider.setAttribute('aria-valuenow', currentWidth());
    }

    divider.addEventListener('pointerdown', event => {
      if (event.button !== 0 || !event.isPrimary) return;
      drag = { id: event.pointerId, x: event.clientX, width: currentWidth() };
      divider.setPointerCapture(event.pointerId);
      divider.dataset.dragging = '';
    });
    divider.addEventListener('pointermove', event => {
      if (drag?.id === event.pointerId) resize(drag.width + drag.x - event.clientX);
    });
    divider.addEventListener('lostpointercapture', () => {
      drag = undefined;
      delete divider.dataset.dragging;
    });
    divider.addEventListener('keydown', event => {
      const direction = { ArrowLeft: 1, ArrowRight: -1 }[event.key];
      if (!direction) return;
      event.preventDefault();
      resize(currentWidth() + direction * 24);
    });
    new ResizeObserver(() => {
      if (!workspace.clientWidth || !divider.getClientRects().length) return;
      divider.setAttribute('aria-valuemax', maxWidth());
      divider.setAttribute('aria-valuenow', currentWidth());
      if (currentWidth() > maxWidth()) resize(maxWidth());
    }).observe(workspace);
  }

  function renderTable(container, columns, rows, caption) {
    const table = document.createElement('table');
    if (caption) table.createCaption().textContent = caption;
    const heading = table.createTHead().insertRow();
    for (const column of ['#', ...columns]) {
      const cell = document.createElement('th');
      cell.scope = 'col';
      cell.textContent = column;
      heading.append(cell);
    }
    const body = table.createTBody();
    rows.forEach((values, index) => {
      const row = body.insertRow();
      const number = document.createElement('th');
      number.scope = 'row';
      number.textContent = index + 1;
      row.append(number);
      for (const value of values) {
        const cell = row.insertCell();
        cell.dataset.kind = value === null ? 'null' : typeof value;
        cell.textContent = value === null ? 'NULL' : String(value);
      }
    });
    container.replaceChildren(table);
  }

  function showTab(view) {
    for (const tab of tabs) {
      const selected = tab.dataset.view === view;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      $(tab.getAttribute('aria-controls')).hidden = !selected;
    }
  }

  function renderOutput(output) {
    const { state, message, detail, result } = output || {
      state: 'idle',
      message: 'Здесь появится результат',
      detail: 'Запусти запрос, чтобы увидеть ответ SQLite.',
    };
    const icons = { idle: '>_', pending: '…', correct: '✓', error: '!', review: '↳' };
    const feedback = $('sql-feedback');
    feedback.dataset.state = state;
    feedback.querySelector('.sql-feedback-icon').textContent = icons[state];
    $('sql-message').textContent = message;
    $('sql-detail').textContent = detail;
    if (result) {
      renderTable($('sql-result'), result.columns, result.rows);
    } else {
      $('sql-result').replaceChildren();
    }
  }

  function renderSteps() {
    const picker = $('task-picker');
    for (const option of picker.options) {
      const index = Number(option.value);
      const label = `${option.index + 1}. ${tasks[index].title}`;
      option.textContent = taskStates[index].solved ? `✓ ${label}` : label;
    }
    picker.value = current;
  }

  function showTask(index) {
    current = index;
    const task = tasks[index];
    if (activeDataset !== task.dataset) {
      const tables = datasets[task.dataset];
      Object.entries(tables).forEach(([name, { fields, rows }], position) => {
        const tab = tabs[position + 1];
        tab.textContent = name;
        renderTable($(`sql-${tab.dataset.view}-data`), fields.map(field => field.name), rows,
          `${name} · Строк: ${rows.length}`);
      });
      refreshSchema(tables);
      activeDataset = task.dataset;
    }
    const position = levelTasks.indexOf(index);
    lastTaskByLevel.set(task.level, index);
    const state = taskStates[index];
    $('task-number').textContent = `Задание ${String(position + 1).padStart(2, '0')} / ${String(levelTasks.length).padStart(2, '0')}`;
    $('task-topic').textContent = task.topic;
    $('task-title').textContent = task.title;
    $('task-description').textContent = task.description;
    $('hint-text').textContent = task.hint;
    $('sql-hint').open = false;
    $('task-columns').replaceChildren(...task.columns.map(column => {
      const code = document.createElement('code');
      code.textContent = column;
      return code;
    }));
    $('task-prev').disabled = position === 0;
    $('task-next').disabled = position === levelTasks.length - 1;
    query.value = state.draft;
    query.setSelectionRange(query.value.length, query.value.length);
    query.scrollTop = query.scrollLeft = 0;
    paintEditor();
    renderSteps();
    showTab('result');
    renderOutput(state.output);
  }

  function loadScript(name) {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = new URL(name, assetDirectory).href;
      script.onload = resolve;
      script.onerror = reject;
      document.head.append(script);
    });
  }

  async function loadEngine() {
    try {
      await Promise.all([loadScript('sql-wasm.js'), loadScript('sqlite-bytes.js')]);
      const wasmBinary = window.pupsiksSqliteBytes();
      delete window.pupsiksSqliteBytes;
      return await window.initSqlJs({ wasmBinary });
    } catch {
      throw new Error('Не удалось загрузить SQLite. Обнови страницу и попробуй снова.');
    }
  }

  function createDatabase(SQL, tables, additionalRows = {}) {
    const db = new SQL.Database();
    for (const [name, { fields, rows }] of Object.entries(tables)) {
      const definition = fields.map(field => {
        const constraints = { PK: ' PRIMARY KEY', FK: ` REFERENCES ${field.references}` };
        return `${field.name} ${field.type}${constraints[field.key] || ''}`;
      });
      db.run(`CREATE TABLE ${name} (${definition.join(', ')});`);
      const placeholders = fields.map(() => '?').join(', ');
      for (const row of [...rows, ...(additionalRows[name] || [])]) db.run(`INSERT INTO ${name} VALUES (${placeholders});`, row);
    }
    db.run('PRAGMA query_only = ON;');
    return db;
  }

  function select(db, source) {
    const stripTrivia = text => text.replace(/^(?:[;\s]|--[^\n]*(?:\n|$)|\/\*[\s\S]*?(?:\*\/|$))+/, '');
    if (!/^(select|with)\b/i.test(stripTrivia(source))) {
      throw new Error('Начни запрос с SELECT или WITH.');
    }
    const statements = db.iterateStatements(source);
    const statement = statements.next().value;
    try {
      if (stripTrivia(statements.getRemainingSQL())) throw new Error('Выполни один запрос за раз.');
      const columns = statement.getColumnNames();
      if (!columns.length) throw new Error('Запрос должен возвращать таблицу.');
      const rows = [];
      while (rows.length < 101 && statement.step()) rows.push(statement.get());
      return { columns, rows: rows.slice(0, 100), limited: rows.length > 100 };
    } finally {
      statement.free();
    }
  }

  function matchesAnswer(result, expected, ordered) {
    if (result.limited || expected.limited || result.columns.length !== expected.columns.length) return false;
    const names = result.columns.map(column => column.toLowerCase());
    const columnOrder = expected.columns.map(column => names.indexOf(column.toLowerCase()));
    if (columnOrder.includes(-1) || new Set(columnOrder).size !== names.length) return false;

    function pack(rows, projection) {
      const values = rows.map(row => JSON.stringify(projection(row), (_, value) =>
        typeof value === 'number' && !Number.isFinite(value) ? { number: String(value) } : value));
      return JSON.stringify(ordered ? values : values.sort());
    }
    return pack(result.rows, row => columnOrder.map(index => row[index])) === pack(expected.rows, row => row);
  }

  async function runQuery() {
    if (running) return;
    const index = current;
    const source = query.value;
    const state = taskStates[index];
    running = true;
    run.disabled = true;
    state.output = { state: 'pending', message: 'Выполняю запрос…', detail: '' };
    showTab('result');
    renderOutput(state.output);
    try {
      engine ||= loadEngine();
      const SQL = await engine;
      const db = createDatabase(SQL, datasets[tasks[index].dataset]);
      try {
        const result = select(db, source);
        const task = tasks[index];
        const expected = select(db, task.answer);
        const sampleMatches = matchesAnswer(result, expected, task.ordered);
        let correct = sampleMatches;
        if (sampleMatches) {
          const check = createDatabase(SQL, datasets[task.dataset], checkRows[task.dataset]);
          try {
            correct = matchesAnswer(select(check, source), select(check, task.answer), task.ordered);
          } catch {
            correct = false;
          } finally {
            check.close();
          }
        }
        state.solved ||= correct;
        state.output = {
          state: correct ? 'correct' : 'review',
          message: correct ? 'Задание решено' : 'Запрос выполнен',
          detail: result.limited
            ? 'Показаны первые 100 строк. Уточни запрос по условию задания.'
            : sampleMatches && !correct ? 'На примере ответ верный. На дополнительных данных результат отличается. Проверь граничные случаи.'
            : `Строк: ${result.rows.length}${correct ? '' : ' · Сверь результат с условием.'}`,
          result,
        };
      } finally {
        db.close();
      }
    } catch (error) {
      state.output = { state: 'error', message: 'Не удалось выполнить запрос', detail: error.message };
    } finally {
      running = false;
      run.disabled = false;
      renderSteps();
      if (current === index) renderOutput(state.output);
    }
  }

  const levelButtons = Array.from(document.querySelectorAll('[data-sql-level]'));

  function showLevel(level) {
    for (const button of levelButtons) {
      button.setAttribute('aria-pressed', String(button.dataset.sqlLevel === level));
    }
    levelTasks = tasks.map((task, index) => task.level === level ? index : -1).filter(index => index !== -1);
    $('task-picker').replaceChildren(...levelTasks.map(index => new Option(tasks[index].title, index)));
    $('sql-workspace').hidden = levelTasks.length === 0;
    $('sql-level-empty').hidden = levelTasks.length !== 0;
    if (levelTasks.length) {
      showTask(lastTaskByLevel.get(level) ?? levelTasks[0]);
    }
  }

  $('task-picker').addEventListener('change', event => showTask(Number(event.target.value)));
  for (const button of levelButtons) {
    button.addEventListener('click', () => {
      if (button.getAttribute('aria-pressed') === 'false') showLevel(button.dataset.sqlLevel);
    });
  }
  $('task-prev').addEventListener('click', () => showTask(levelTasks[levelTasks.indexOf(current) - 1]));
  $('task-next').addEventListener('click', () => showTask(levelTasks[levelTasks.indexOf(current) + 1]));
  $('sql-shortcut').textContent = /Mac/.test(navigator.platform) ? '⌘ ↵' : 'Ctrl ↵';
  $('sql-reset').addEventListener('click', () => {
    query.value = taskStates[current].draft = tasks[current].initial;
    query.focus();
    query.setSelectionRange(query.value.length, query.value.length);
    paintEditor();
  });
  query.addEventListener('input', () => {
    taskStates[current].draft = query.value;
    paintEditor();
  });
  query.addEventListener('scroll', syncScroll);
  query.addEventListener('keydown', event => {
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      runQuery();
    }
  });
  run.addEventListener('click', runQuery);

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => showTab(tab.dataset.view));
    tab.addEventListener('keydown', event => {
      const nextIndex = {
        ArrowLeft: (index + tabs.length - 1) % tabs.length,
        ArrowRight: (index + 1) % tabs.length,
        Home: 0,
        End: tabs.length - 1,
      }[event.key];
      if (nextIndex === undefined) return;
      event.preventDefault();
      showTab(tabs[nextIndex].dataset.view);
      tabs[nextIndex].focus();
    });
  });
  const refreshSchema = setupSchema();
  setupSchemaDivider();
  showLevel('easy');
})();

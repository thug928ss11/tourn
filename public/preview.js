(() => {
  const root = document.querySelector('#gui-preview');
  const data = window.IVERA_PREVIEW_DATA;
  if (!root || !data) return;
  const values = new Map();
  const selectedPages = new Map();
  let currentCategory = data.categories[0];
  let pendingKey = null;
  let renderedControls = [];
  const sourceDefaults = new Map();
  for (const category of data.categories) for (const page of category.pages) for (const section of page.sections) for (const control of section.controls) if (control.flag) sourceDefaults.set(control.flag, control.default);
  const state = flag => values.has(flag) ? values.get(flag) : sourceDefaults.get(flag);
  function refreshVisibility() {
    const gates = {
      HvHAimMouseSens: () => state('CompactAimType') === 'Mouse',
      HvHAimStickyWall: () => state('HvHAimSticky'),
      HvHStayTime: () => state('HvHStayOnDeath'),
      HvHLockInSpeed: () => state('HvHLockIn'), HvHLockInTime: () => state('HvHLockIn'),
      HvHLockOutSpeed: () => state('HvHLockOut'), HvHLockOutTime: () => state('HvHLockOut'),
      HvHSwitchStyle: () => state('HvHSwitch'), HvHSwitchTime: () => state('HvHSwitch'), HvHSwitchDelay: () => state('HvHSwitch'),
      AimFOVRadius: () => state('AimFOVVisible'), AimFOVSides: () => state('AimFOVVisible'),
      AimFOVSpinSpeed: () => state('AimFOVVisible') && state('AimFOVSpin'),
      AimFOVColor: () => state('AimFOVOutline'), AimFOVThickness: () => state('AimFOVOutline'), AimFOVEdgeOpacity: () => state('AimFOVOutline'),
      AimFOVFillColor: () => state('AimFOVFilled'), AimFOVFillOpacity: () => state('AimFOVFilled'),
      HvHAntiBobAmount: () => state('HvHAntiBob'), HvHAntiSnapStrength: () => state('HvHAntiSnap'),
      HvHSnapAmount: () => state('HvHSnapToAir'), HvHSnapSpeed: () => state('HvHSnapToAir'), HvHSnapDelay: () => state('HvHSnapToAir')
    };
    for (const {row, control} of renderedControls) {
      const gate = gates[control.flag];
      row.hidden = gate ? !gate() : false;
    }
  }
  const make = (tag, className, text) => {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  };
  const brand = make('div', 'gui-brand', 'ivera');
  const pages = make('nav', 'gui-pages');
  pages.setAttribute('role', 'tablist');
  pages.setAttribute('aria-label', 'Ivera pages');
  const sidebar = make('nav', 'gui-sidebar');
  sidebar.setAttribute('aria-label', 'Ivera categories');
  const content = make('div', 'gui-content');
  content.id = 'gui-preview-content';
  content.setAttribute('role', 'tabpanel');
  const status = make('div', 'gui-status');
  const statusMessage = make('span', '', 'Menu preview');
  statusMessage.setAttribute('role', 'status');
  statusMessage.setAttribute('aria-live', 'polite');
  status.append(statusMessage, make('span', '', '820 × 540'));
  root.append(brand, pages, sidebar, content, status);
  function notify(text) { statusMessage.textContent = text; }
  function update(key, value, label) {
    values.set(key, value);
    refreshVisibility();
    notify(`${label}: ${typeof value === 'boolean' ? (value ? 'On' : 'Off') : value}`);
  }
  function valueFor(key, fallback) {
    if (!values.has(key)) values.set(key, fallback);
    return values.get(key);
  }
  function cancelKey() {
    if (!pendingKey) return;
    pendingKey.button.textContent = `[${pendingKey.previous}]`;
    pendingKey.button.setAttribute('aria-pressed', 'false');
    pendingKey = null;
  }
  document.addEventListener('keydown', event => {
    if (!pendingKey) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    const item = pendingKey;
    const chosen = event.key === 'Backspace' || event.key === 'Delete' ? 'None' : event.key === ' ' ? 'Space' : event.key.length === 1 ? event.key.toUpperCase() : event.key;
    if (event.key === 'Escape') { cancelKey(); return; }
    update(item.key, chosen, item.label);
    item.button.textContent = `[${chosen}]`;
    item.button.setAttribute('aria-pressed', 'false');
    pendingKey = null;
  }, true);

  function controlRow(control, section, index) {
    const key = control.flag || `${currentCategory.name}/${section.name}/${index}`;
    const id = `preview-${key.replace(/[^a-zA-Z0-9_-]/g, '-')}`;
    const row = make('div', 'gui-control');
    renderedControls.push({row, control});
    if (control.hint) row.title = control.hint;
    if (control.type === 'toggle') {
      const label = make('label', 'gui-toggle');
      const input = make('input');
      input.type = 'checkbox';
      input.checked = Boolean(valueFor(key, control.default === true));
      input.addEventListener('change', () => update(key, input.checked, control.label));
      label.append(input, make('span', '', control.label));
      row.append(label);
    } else if (control.type === 'slider') {
      const min = Number.isFinite(control.min) ? control.min : 0;
      const max = Number.isFinite(control.max) && control.max > min ? control.max : 100;
      const decimals = Math.max(0, Math.min(3, control.decimals || 0));
      const fallback = Number.isFinite(control.default) ? control.default : Math.max(min, Math.min(max, 0));
      const label = make('label', 'gui-range-label');
      label.htmlFor = id;
      const output = make('output');
      output.htmlFor = id;
      label.append(make('span', '', control.label), output);
      const input = make('input', 'gui-range');
      Object.assign(input, {type: 'range', id, min, max, step: 10 ** -decimals, value: Math.max(min, Math.min(max, valueFor(key, fallback)))});
      function paint() {
        output.value = `${Number(input.value).toFixed(decimals)}${control.suffix || ''}`;
        input.style.setProperty('--range-fill', `${(Number(input.value) - min) / (max - min) * 100}%`);
      }
      input.addEventListener('input', () => { update(key, Number(input.value), control.label); paint(); });
      paint(); row.append(label, input);
    } else if (control.type === 'dropdown') {
      const select = make('select', 'gui-select');
      select.id = id;
      select.setAttribute('aria-label', control.label);
      const options = [...(control.options || [])];
      if (typeof control.default === 'string' && !options.includes(control.default)) options.unshift(control.default);
      if (!options.length) { options.push('—'); select.disabled = true; }
      for (const option of options) {
        const element = make('option', '', `${control.label}: ${option}`);
        element.value = option; select.append(element);
      }
      select.value = valueFor(key, control.default ?? options[0]);
      if (select.selectedIndex < 0) select.selectedIndex = 0;
      select.addEventListener('change', () => {
        update(key, select.value, control.label);
        if (control.flag === 'setting_theme') {
          const colors = {'Midnight':'#84aeff','Graphite':'#c7cdd8','Rose Quartz':'#f1acc5','Lavender':'#beaaff','Mint':'#8be0c1','Arctic':'#8fd6f0','Amber':'#efc787','Cherry':'#ef8da0','Pink & Black':'#e9a8be'};
          root.style.setProperty('--gui-accent', colors[select.value] || '#a463d6');
        }
      });
      row.append(select);
    } else if (control.type === 'keybind') {
      row.classList.add('gui-key-row');
      const match = String(control.default || '').match(/Enum\.(?:KeyCode|UserInputType)\.(\w+)/);
      const fallback = match ? match[1] : /^\w+$/.test(String(control.default || '')) ? control.default : 'None';
      const current = valueFor(key, fallback);
      const button = make('button', 'gui-key', `[${current}]`);
      button.type = 'button';
      button.setAttribute('aria-label', `Change ${control.label}`);
      button.addEventListener('click', () => {
        cancelKey(); pendingKey = {button, key, previous: values.get(key), label: control.label};
        button.textContent = '[...]';button.setAttribute('aria-pressed', 'true');
        notify('Press a key. Escape cancels; Backspace clears.');
      });
      const mode = make('select', 'gui-mode');
      mode.setAttribute('aria-label', `${control.label} mode`);
      for (const name of ['Toggle','Hold','Always']) { const option = make('option', '', name); mode.append(option); }
      mode.value = valueFor(`${key}/mode`, ['Toggle','Hold','Always'].includes(control.mode) ? control.mode : 'Toggle');
      mode.addEventListener('change', () => update(`${key}/mode`, mode.value, `${control.label} mode`));
      const controls = make('div', 'gui-key-controls');controls.append(button, mode);
      row.append(make('span', '', control.label), controls);
    } else if (control.type === 'colorpicker') {
      row.classList.add('gui-color-row');
      const label = make('label', '', control.label); label.htmlFor = id;
      const input = make('input', 'gui-color');
      input.type = 'color';input.id = id;input.value = valueFor(key, /^#[0-9a-f]{6}$/i.test(control.default || '') ? control.default : '#a463d6');
      input.addEventListener('input', () => {
        update(key, input.value, control.label);
        if (control.label === 'Accent') root.style.setProperty('--gui-accent', input.value);
      });
      row.append(label,input);
    } else if (['textbox','input'].includes(control.type)) {
      const label = make('label', 'gui-select-label', control.label);label.htmlFor = id;
      const input = make('input', 'gui-text');input.id = id;input.type = 'text';
      input.value = valueFor(key, typeof control.default === 'string' ? control.default : '');
      input.addEventListener('input', () => update(key, input.value, control.label));
      row.append(label,input);
    } else if (control.type === 'button') {
      const button = make('button', 'gui-action', control.label);
      button.type = 'button';
      button.addEventListener('click', () => notify(`${control.label} — preview only`));
      row.append(button);
    } else if (control.type === 'list') {
      row.append(make('p', 'gui-note', control.label), make('div', 'gui-empty', '—'));
    } else row.append(make('p', 'gui-note', control.label));
    return row;
  }

  function selectPage(page, focus = false) {
    cancelKey();
    selectedPages.set(currentCategory.name, page.name);
    pages.replaceChildren();
    currentCategory.pages.forEach((item, index) => {
      const button = make('button', '', item.name);
      button.type = 'button';button.id = `gui-page-${currentCategory.name}-${index}`;
      button.setAttribute('role','tab');button.setAttribute('aria-controls','gui-preview-content');
      button.setAttribute('aria-selected',String(item === page));button.tabIndex = item === page ? 0 : -1;
      if (item.conditional) button.title = item.conditional;
      button.addEventListener('click', () => selectPage(item));
      button.addEventListener('keydown', event => {
        let next;
        if (event.key === 'ArrowRight') next = (index + 1) % currentCategory.pages.length;
        if (event.key === 'ArrowLeft') next = (index + currentCategory.pages.length - 1) % currentCategory.pages.length;
        if (next !== undefined) { event.preventDefault();event.stopPropagation();selectPage(currentCategory.pages[next],true); }
      });
      pages.append(button);
      if (item === page) content.setAttribute('aria-labelledby',button.id);
    });
    content.replaceChildren();
    renderedControls = [];
    for (const side of [1,2]) {
      const column = make('div', 'gui-column');
      column.tabIndex = 0;column.setAttribute('aria-label', `${page.name} ${side === 1 ? 'left' : 'right'} settings`);
      for (const section of page.sections.filter(group => group.side === side)) {
        const box = make('section', 'gui-section');
        box.append(make('h3','',section.name));
        for (const [index, control] of section.controls.entries()) box.append(controlRow(control,section,index));
        column.append(box);
      }
      content.append(column);
    }
    refreshVisibility();
    notify(`${currentCategory.name} / ${page.name}${page.conditional ? ' · ' + page.conditional : ''}`);
    if (focus) pages.querySelector('[aria-selected="true"]').focus();
  }
  function selectCategory(category) {
    currentCategory = category;
    for (const button of sidebar.querySelectorAll('.gui-category')) button.setAttribute('aria-pressed',String(button.textContent === category.name));
    selectPage(category.pages.find(page => page.name === selectedPages.get(category.name)) || category.pages[0]);
  }
  for (const category of data.categories) {
    const button = make('button','gui-category',category.name);button.type = 'button';
    button.addEventListener('click',() => selectCategory(category));sidebar.append(button);
  }
  const account = make('div','gui-account');
  const identity = make('span','','Guest');identity.append(make('small','','Menu preview'));
  account.append(make('span','gui-account-mark','i'),identity);sidebar.append(account);
  selectCategory(currentCategory);
})();

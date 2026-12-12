(() => {
  'use strict';

  const REPO = 'XodeonLabsBE/XOS';
  const BRANCH = 'Website';
  const API = `https://api.github.com/repos/${REPO}/contents/content.json`;
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const state = { config: null, token: null, contentSha: null, editing: false, selectedId: null, dirty: false, dragging: null, toastTimer: null };

  const defaults = {
    announcement: 'Un espace de travail. Trois plateformes. Gratuit et en évolution.', brand: 'XOS',
    blocks: [{ id: 'welcome', type: 'hero', eyebrow: 'TON ESPACE, À TA FAÇON', title: 'Tout ton univers.\nUn seul espace.', body: 'XOS réunit tes outils du quotidien dans une interface claire et personnalisable — sur ordinateur, téléphone et tablette.', primaryLabel: 'Découvrir les versions', primaryUrl: '#platforms', secondaryLabel: 'Explorer le projet', secondaryUrl: 'https://github.com/XodeonLabsBE/XOS', badge: 'Un projet libre, pensé pour toi' }]
  };

  const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const safeUrl = (value) => {
    const url = String(value ?? '').trim();
    if (url.startsWith('#')) return url;
    try { const parsed = new URL(url, location.href); return ['http:', 'https:'].includes(parsed.protocol) ? parsed.href : '#'; } catch { return '#'; }
  };
  const blockTypeNames = { hero: 'Bannière', platforms: 'Plateformes', features: 'Fonctionnalités', callout: 'Appel à l’action', text: 'Texte libre' };
  const fieldLabels = { eyebrow: 'Petit titre', title: 'Titre', body: 'Texte descriptif', primaryLabel: 'Bouton principal', primaryUrl: 'Lien principal', secondaryLabel: 'Lien secondaire', secondaryUrl: 'URL secondaire', badge: 'Étiquette', subtitle: 'Sous-titre', button: 'Texte du bouton', url: 'Adresse du bouton', name: 'Nom', tag: 'Étiquette', description: 'Description', repo: 'Lien du projet', icon: 'Icône', tone: 'Couleur (blue, green, violet)', note: 'Compatibilité', title: 'Titre', icon: 'Icône' };

  function showToast(message) {
    const toast = $('#toast'); toast.textContent = message; toast.classList.add('show');
    clearTimeout(state.toastTimer); state.toastTimer = setTimeout(() => toast.classList.remove('show'), 2600);
  }

  function setDirty(value = true) {
    state.dirty = value;
    const indicator = $('#saveIndicator');
    if (indicator) { indicator.classList.toggle('saved', !value); indicator.innerHTML = value ? '<i></i> Modifications locales' : '<i></i> Tout est publié'; }
  }

  function toolsMarkup(block) {
    if (!state.editing) return '';
    return `<div class="block-tools"><button class="drag-handle" type="button" title="Déplacer le bloc" aria-label="Déplacer le bloc" draggable="true">⠿</button><button type="button" data-action="edit" title="Modifier le bloc" aria-label="Modifier le bloc">✎</button><button class="delete-block" type="button" data-action="delete" title="Supprimer le bloc" aria-label="Supprimer le bloc">×</button></div>`;
  }

  function renderBlock(block) {
    const selected = state.selectedId === block.id ? ' selected' : '';
    const wrapper = (content, extra = '') => `<section class="content-block ${extra}${selected}" id="block-${escapeHtml(block.id)}" data-block-id="${escapeHtml(block.id)}">${toolsMarkup(block)}${content}</section>`;
    if (block.type === 'hero') return wrapper(`<div class="hero"><div class="hero-copy-wrap"><span class="eyebrow">${escapeHtml(block.eyebrow)}</span><h1>${escapeHtml(block.title)}</h1><p class="hero-copy">${escapeHtml(block.body)}</p><div class="hero-actions"><a class="primary-button" href="${escapeHtml(safeUrl(block.primaryUrl))}">${escapeHtml(block.primaryLabel)} <span>→</span></a><a class="text-link" href="${escapeHtml(safeUrl(block.secondaryUrl))}">${escapeHtml(block.secondaryLabel)} ↗</a></div><div class="hero-badge">${escapeHtml(block.badge)}</div></div><div class="hero-visual" aria-hidden="true"><div class="orbit"></div><div class="floating-tag one">✦ Ton espace, tes règles</div><div class="visual-window"><div class="window-top"><i></i><i></i><i></i><span>Mon espace XOS</span></div><div class="window-inner"><div class="window-label">ESPACE DE TRAVAIL</div><div class="window-title">Bonjour 👋</div><div class="window-cards"><div class="window-card">▣</div><div class="window-card">✎</div><div class="window-card">⌘</div></div></div><div class="window-dock"><b></b><b></b><b></b><b></b></div></div><div class="floating-tag two">◉ Personnalisé pour toi</div></div></div>`, 'hero-block');
    if (block.type === 'platforms') {
      const cards = (block.items || []).map((item) => `<article class="platform-card ${escapeHtml(item.tone || 'blue')}"><div class="platform-icon">${escapeHtml(item.icon || '◫')}</div><span class="platform-tag">${escapeHtml(item.tag)}</span><h3>${escapeHtml(item.name)}</h3><p>${escapeHtml(item.description)}</p><div class="platform-meta"><span class="platform-note">${escapeHtml(item.note)}</span><a class="repo-link" href="${escapeHtml(safeUrl(item.repo))}" target="_blank" rel="noreferrer">Code ↗</a></div><a class="card-link" href="${escapeHtml(safeUrl(item.url))}">${escapeHtml(item.button)} <span>↗</span></a></article>`).join('');
      return wrapper(`<div class="section" id="${block.id === 'platforms' ? 'platforms' : `platforms-${escapeHtml(block.id)}`}"><div class="section-head"><div><span class="eyebrow">TROIS FAÇONS DE COMMENCER</span><h2>${escapeHtml(block.title)}</h2></div><p class="section-lead">${escapeHtml(block.subtitle)}</p></div><div class="platform-grid">${cards || '<p class="section-lead">Ajoute des cartes de plateforme depuis le panneau Propriétés.</p>'}</div></div>`, 'platforms-block');
    }
    if (block.type === 'features') {
      const items = (block.items || []).map((item) => `<article class="feature-item"><span class="feature-icon">${escapeHtml(item.icon || '✦')}</span><h3>${escapeHtml(item.title)}</h3><p>${escapeHtml(item.description)}</p></article>`).join('');
      return wrapper(`<div class="features-section"><div class="features-inner"><span class="eyebrow">SIMPLE ET PERSONNEL</span><div class="section-head"><div><h2>${escapeHtml(block.title)}</h2></div><p class="section-lead">${escapeHtml(block.subtitle)}</p></div><div class="features-grid">${items}</div></div></div>`, 'features-block');
    }
    if (block.type === 'callout') return wrapper(`<div class="callout"><div><span class="eyebrow">${escapeHtml(block.eyebrow)}</span><h2>${escapeHtml(block.title)}</h2><p>${escapeHtml(block.body)}</p></div><a class="primary-button" href="${escapeHtml(safeUrl(block.url))}">${escapeHtml(block.button)} <span>↗</span></a></div>`, 'callout-block');
    return wrapper(`<div class="section text-section"><span class="eyebrow">${escapeHtml(block.eyebrow || 'À PROPOS')}</span><h2>${escapeHtml(block.title || 'Nouvelle section')}</h2><p class="section-lead">${escapeHtml(block.body || 'Ajoute ton contenu dans le panneau Propriétés.')}</p></div>`, 'text-block');
  }

  function render() {
    if (!state.config) return;
    $('#announcement').textContent = state.config.announcement || '';
    $('.brand span:last-child').textContent = state.config.brand || 'XOS';
    const platforms = state.config.blocks.find((block) => block.type === 'platforms');
    const navItems = platforms?.items || [];
    $('#mainNav').innerHTML = `${navItems.map((item) => `<a href="#platforms">${escapeHtml(item.name)}</a>`).join('')}<a href="https://github.com/XodeonLabsBE/XOS/wiki">Guides</a>`;
    $('#siteContent').innerHTML = state.config.blocks.map(renderBlock).join('');
    $('#siteFooter').innerHTML = `<span>© ${new Date().getFullYear()} ${escapeHtml(state.config.brand || 'XOS')} · Un projet ouvert et gratuit.</span><nav><a href="https://github.com/XodeonLabsBE/XOS">GitHub</a><a href="https://github.com/XodeonLabsBE/XOS/wiki">Documentation</a><a href="https://github.com/XodeonLabsBE/XOS/releases">Téléchargements</a></nav>`;
    $('#workspace').classList.toggle('editing', state.editing);
    $('#workspace').classList.toggle('logged-in', Boolean(state.token));
    $('#palette').hidden = !state.editing; $('#inspector').hidden = !state.editing;
    $('#loginButton').textContent = state.token ? (state.editing ? 'Éditeur actif' : 'Connecté · Éditer') : 'Connexion éditeur';
    $('#publishButton').disabled = !state.token || !state.dirty;
    $('#dropHint').hidden = !state.editing;
    if (state.editing && state.selectedId) renderInspector();
  }

  function selectedBlock() { return state.config?.blocks.find((block) => block.id === state.selectedId); }

  function inspectorFields(block) {
    const fields = Object.keys(block).filter((key) => key !== 'id' && key !== 'type' && key !== 'items');
    const html = fields.map((key) => {
      const value = block[key] ?? '';
      const multiline = ['title', 'body', 'subtitle'].includes(key) || String(value).length > 68;
      return `<label class="field"><span>${escapeHtml(fieldLabels[key] || key)}</span>${multiline ? `<textarea data-field="${escapeHtml(key)}">${escapeHtml(value)}</textarea>` : `<input data-field="${escapeHtml(key)}" value="${escapeHtml(value)}">`}</label>`;
    }).join('');
    const itemFields = (block.items || []).map((item, index) => `<div class="item-editor"><div class="item-editor-heading"><b>Élément ${index + 1}</b><button type="button" data-action="remove-item" data-index="${index}" aria-label="Supprimer cet élément">×</button></div>${Object.keys(item).map((key) => `<label class="field"><span>${escapeHtml(fieldLabels[key] || key)}</span>${key === 'description' ? `<textarea data-item="${index}" data-field="${escapeHtml(key)}">${escapeHtml(item[key] || '')}</textarea>` : `<input data-item="${index}" data-field="${escapeHtml(key)}" value="${escapeHtml(item[key] || '')}">`}</label>`).join('')}</div>`).join('');
    return `${html}${block.items ? `${itemFields}<button class="add-item" type="button" data-action="add-item">＋ Ajouter un élément</button>` : ''}<p class="field-note">Modifie les champs ici ; l’aperçu se met à jour immédiatement. Les adresses acceptent les liens web et les ancres comme #platforms.</p>`;
  }

  function renderInspector() {
    const block = selectedBlock();
    const inspector = $('#inspectorContent');
    if (!block) { inspector.innerHTML = '<div class="empty-inspector"><span>✦</span><b>Sélectionne un bloc</b><p>Clique sur une section pour modifier son contenu et ses liens.</p></div>'; return; }
    inspector.innerHTML = `<div class="selected-type"><span>${block.type === 'hero' ? '✳' : block.type === 'platforms' ? '▦' : block.type === 'features' ? '✧' : block.type === 'callout' ? '↗' : 'T'}</span><div><b>${blockTypeNames[block.type] || 'Section'}</b><small>Bloc sélectionné</small></div></div>${inspectorFields(block)}`;
  }

  function markBlockChanged(block, field, value, itemIndex = null) {
    if (itemIndex === null) block[field] = value; else block.items[itemIndex][field] = value;
    setDirty(true);
    const page = $('#siteContent');
    page.innerHTML = state.config.blocks.map(renderBlock).join('');
  }

  function newBlock(type) {
    const id = `${type}-${Date.now().toString(36)}`;
    const templates = {
      hero: { id, type, eyebrow: 'UNE NOUVELLE IDÉE', title: 'Écris un grand titre.', body: 'Présente ton projet ou partage une information importante.', primaryLabel: 'En savoir plus', primaryUrl: '#platforms', secondaryLabel: 'Explorer le projet', secondaryUrl: 'https://github.com/XodeonLabsBE/XOS', badge: 'Personnalise cette bannière' },
      platforms: { id, type, title: 'Choisis ton espace', subtitle: 'Présente tes versions et leurs points forts.', items: [] },
      features: { id, type, title: 'Ce qui rend XOS unique', subtitle: 'Ajoute les détails que tu veux partager.', items: [{ icon: '✦', title: 'Une fonctionnalité', description: 'Décris brièvement ce que cette fonction apporte.' }] },
      callout: { id, type, eyebrow: 'À DÉCOUVRIR', title: 'Invite les visiteurs à passer à l’action.', body: 'Ajoute quelques mots pour donner envie d’en savoir plus.', button: 'Découvrir', url: 'https://github.com/XodeonLabsBE/XOS' },
      text: { id, type, eyebrow: 'À PROPOS', title: 'Nouvelle section', body: 'Écris ici le contenu de ta section personnalisée.' }
    };
    return templates[type];
  }

  function addBlock(type, beforeId = null) {
    const block = newBlock(type); if (!block) return;
    const beforeIndex = beforeId ? state.config.blocks.findIndex((entry) => entry.id === beforeId) : -1;
    if (beforeIndex < 0) state.config.blocks.push(block); else state.config.blocks.splice(beforeIndex, 0, block);
    state.selectedId = block.id; setDirty(true); render(); renderInspector();
    requestAnimationFrame(() => $(`#block-${CSS.escape(block.id)}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }));
  }

  function reorderBlock(sourceId, targetId, after = false) {
    if (!sourceId || sourceId === targetId) return;
    const from = state.config.blocks.findIndex((block) => block.id === sourceId);
    if (from < 0) return;
    const [block] = state.config.blocks.splice(from, 1);
    let to = targetId ? state.config.blocks.findIndex((entry) => entry.id === targetId) : state.config.blocks.length;
    if (to < 0) to = state.config.blocks.length;
    if (after && targetId) to++;
    state.config.blocks.splice(Math.min(to, state.config.blocks.length), 0, block);
    state.selectedId = block.id; setDirty(true); render(); renderInspector();
  }

  function editFieldTarget(target) {
    if (!target.matches('[data-field]')) return;
    const block = selectedBlock(); if (!block) return;
    markBlockChanged(block, target.dataset.field, target.value, target.dataset.item === undefined ? null : Number(target.dataset.item));
  }

  function removeBlock(id) {
    const index = state.config.blocks.findIndex((block) => block.id === id); if (index < 0) return;
    state.config.blocks.splice(index, 1); state.selectedId = null; setDirty(true); render(); renderInspector(); showToast('Bloc supprimé · tu peux publier pour appliquer ce changement.');
  }

  function base64FromUtf8(text) {
    const bytes = new TextEncoder().encode(text); let binary = '';
    for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return btoa(binary);
  }
  function utf8FromBase64(text) {
    const clean = text.replace(/\s/g, ''); const binary = atob(clean); const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0)); return new TextDecoder().decode(bytes);
  }
  async function githubRequest(url, options = {}) {
    const response = await fetch(url, { ...options, headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${state.token}`, 'X-GitHub-Api-Version': '2022-11-28', ...(options.headers || {}) } });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.message || `GitHub a répondu avec le code ${response.status}.`);
    return data;
  }

  async function connect() {
    const token = $('#githubToken').value.trim(); const status = $('#dialogStatus');
    if (!token) { status.textContent = 'Colle ton jeton finement limité pour continuer.'; status.classList.add('error'); return; }
    $('#connectButton').disabled = true; status.classList.remove('error'); status.textContent = 'Vérification des accès au dépôt…'; state.token = token;
    try {
      const result = await githubRequest(`${API}?ref=${encodeURIComponent(BRANCH)}`);
      if (result.encoding !== 'base64' || !result.content) throw new Error('GitHub n’a pas renvoyé le contenu attendu. Vérifie l’accès Contents en lecture.');
      const remote = JSON.parse(utf8FromBase64(result.content));
      if (!Array.isArray(remote.blocks)) throw new Error('Le fichier de contenu du site est invalide.');
      state.config = remote; state.contentSha = result.sha; setDirty(false); state.editing = true; state.selectedId = null; render();
      $('#authDialog').close(); $('#githubToken').value = ''; status.textContent = ''; showToast('Connecté. Tu peux modifier et publier le site.');
    } catch (error) {
      state.token = null; status.textContent = error.message || 'Connexion impossible.'; status.classList.add('error');
      if (String(error.message).includes('404')) status.textContent = 'Accès refusé ou fichier introuvable. Vérifie le dépôt, la branche Website et Contents en lecture.';
    } finally { $('#connectButton').disabled = false; }
  }

  async function publish() {
    if (!state.token || !state.dirty) return;
    const button = $('#publishButton'); button.disabled = true; button.innerHTML = 'Publication… <span>◌</span>';
    try {
      const latest = await githubRequest(`${API}?ref=${encodeURIComponent(BRANCH)}`);
      if (state.contentSha && latest.sha !== state.contentSha) throw new Error('Le contenu a changé sur GitHub depuis la connexion. Actualise la page puis reconnecte-toi avant de publier, afin de ne pas écraser les changements récents.');
      const message = `Update website content (${new Date().toISOString().slice(0, 10)})`;
      const updated = await githubRequest(API, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ message, content: base64FromUtf8(`${JSON.stringify(state.config, null, 2)}\n`), sha: latest.sha, branch: BRANCH }) });
      state.contentSha = updated.content?.sha || null; setDirty(false); showToast('Site publié sur la branche Website.');
    } catch (error) { showToast(error.message || 'La publication a échoué.'); }
    finally { button.innerHTML = 'Publier sur le site <span>↑</span>'; button.disabled = !state.token || !state.dirty; }
  }

  function bindEvents() {
    $('#loginButton').addEventListener('click', () => {
      if (state.token) { state.editing = !state.editing; state.selectedId = null; render(); if (!state.editing) showToast('Aperçu du site.'); return; }
      $('#dialogStatus').textContent = ''; $('#dialogStatus').classList.remove('error'); $('#authDialog').showModal();
    });
    $('#connectButton').addEventListener('click', connect); $('#githubToken').addEventListener('keydown', (event) => { if (event.key === 'Enter') { event.preventDefault(); connect(); } });
    $('#publishButton').addEventListener('click', publish);
    $('#exitEdit').addEventListener('click', () => { state.editing = false; state.selectedId = null; render(); });
    $('#clearSelection').addEventListener('click', () => { state.selectedId = null; render(); });
    $('#siteContent').addEventListener('click', (event) => {
      const blockElement = event.target.closest('.content-block'); if (!blockElement) return;
      const action = event.target.closest('[data-action]')?.dataset.action;
      if (action === 'delete') { event.preventDefault(); event.stopPropagation(); removeBlock(blockElement.dataset.blockId); return; }
      if (action === 'edit' || state.editing) { event.preventDefault(); state.selectedId = blockElement.dataset.blockId; render(); renderInspector(); }
    });
    $('#inspectorContent').addEventListener('input', (event) => editFieldTarget(event.target));
    $('#inspectorContent').addEventListener('click', (event) => {
      const action = event.target.closest('[data-action]')?.dataset.action; if (!action) return;
      const block = selectedBlock(); if (!block) return;
      if (action === 'add-item') {
        if (block.type === 'platforms') block.items.push({ name: 'Nouvelle plateforme', tag: 'À DÉCOUVRIR', description: 'Décris cette version de XOS.', button: 'En savoir plus', url: 'https://github.com/XodeonLabsBE/XOS', repo: 'https://github.com/XodeonLabsBE/XOS', icon: '◫', tone: 'blue', note: 'Compatibilité' });
        else block.items.push({ icon: '✦', title: 'Nouvelle fonctionnalité', description: 'Décris ce point fort.' });
      } else if (action === 'remove-item') block.items.splice(Number(event.target.closest('[data-index]').dataset.index), 1);
      setDirty(true); render(); renderInspector();
    });
    $$('.palette-item').forEach((item) => {
      item.addEventListener('click', () => addBlock(item.dataset.new));
      item.addEventListener('dragstart', (event) => { state.dragging = { type: 'new', blockType: item.dataset.new }; event.dataTransfer.setData('text/plain', JSON.stringify(state.dragging)); event.dataTransfer.effectAllowed = 'copy'; $('#dropHint').classList.add('show'); });
      item.addEventListener('dragend', () => $('#dropHint').classList.remove('show'));
    });
    $('#siteContent').addEventListener('dragstart', (event) => {
      if (!state.editing || !event.target.closest('.drag-handle')) { event.preventDefault(); return; }
      const blockElement = event.target.closest('.content-block'); state.dragging = { type: 'move', id: blockElement.dataset.blockId };
      blockElement.classList.add('dragging'); event.dataTransfer.setData('text/plain', JSON.stringify(state.dragging)); event.dataTransfer.effectAllowed = 'move';
    });
    $('#siteContent').addEventListener('dragend', (event) => { event.target.closest('.content-block')?.classList.remove('dragging'); $('.page').classList.remove('drag-over'); $('#dropHint').classList.remove('show'); });
    $('.page').addEventListener('dragover', (event) => { if (!state.editing) return; event.preventDefault(); $('.page').classList.add('drag-over'); });
    $('.page').addEventListener('dragleave', (event) => { if (!$('.page').contains(event.relatedTarget)) $('.page').classList.remove('drag-over'); });
    $('.page').addEventListener('drop', (event) => {
      if (!state.editing) return; event.preventDefault(); $('.page').classList.remove('drag-over'); $('#dropHint').classList.remove('show');
      let payload = state.dragging; try { payload = JSON.parse(event.dataTransfer.getData('text/plain')) || payload; } catch { /* use current drag */ }
      const target = event.target.closest('.content-block');
      if (payload?.type === 'new') addBlock(payload.blockType, target?.dataset.blockId || null);
      else if (payload?.type === 'move') { const rect = target?.getBoundingClientRect(); reorderBlock(payload.id, target?.dataset.blockId || null, Boolean(rect && event.clientY > rect.top + rect.height / 2)); }
      state.dragging = null;
    });
    $('#mobileMenu').addEventListener('click', () => { $('#mainNav').classList.toggle('mobile-nav'); });
    $('#mainNav').addEventListener('click', (event) => { if (event.target.closest('a')) $('#mainNav').classList.remove('mobile-nav'); });
    window.addEventListener('beforeunload', (event) => { if (state.dirty) { event.preventDefault(); event.returnValue = ''; } });
  }

  async function init() {
    try {
      const response = await fetch(`content.json?v=${Date.now()}`, { cache: 'no-store' });
      if (!response.ok) throw new Error('content.json indisponible');
      state.config = await response.json();
    } catch (error) { state.config = structuredClone(defaults); console.error(error); showToast('Le contenu de démonstration est affiché.'); }
    bindEvents(); setDirty(false); render();
  }

  init();
})();

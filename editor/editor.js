const $ = selector => document.querySelector(selector);
let content;
let busy = false;
let dirty = false;
let exportUrl;

function element(tag, text) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  return node;
}

function status(message) {
  $('#status').textContent = message;
}

function changed() {
  dirty = true;
  if (exportUrl) {
    URL.revokeObjectURL(exportUrl);
    exportUrl = undefined;
    $('#file-link').removeAttribute('href');
    $('#export-text').value = '';
    $('#export').hidden = true;
  }
}

function action(text, handler) {
  const button = element('button', text);
  button.type = 'button';
  button.onclick = () => { if (!busy) handler(); };
  return button;
}

function field(parent, label, value, update, multiline = false) {
  const wrapper = element('label', label);
  const input = element(multiline ? 'textarea' : 'input');
  input.value = value || '';
  input.oninput = () => { update(input.value); changed(); };
  wrapper.append(input);
  parent.append(wrapper);
}

function translations(parent, label, model, key, multiline = false) {
  const row = element('div');
  row.className = 'grid';
  model[key] ??= { ru: '', en: '' };
  for (const language of ['ru', 'en']) {
    field(row, label + ' ' + language.toUpperCase(), model[key][language],
      value => { model[key][language] = value; }, multiline);
  }
  parent.append(row);
}

async function encodeImage(file, allowTall = false) {
  const bitmap = await createImageBitmap(file);
  try {
    const isTall = allowTall && bitmap.height >= bitmap.width * 2;
    const scale = isTall
      ? Math.min(1, 1080 / bitmap.width, 8192 / bitmap.height)
      : Math.min(1, 2048 / Math.max(bitmap.width, bitmap.height));
    const canvas = element('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/webp', 0.9);
  } finally {
    bitmap.close();
  }
}

function images(parent, title, values, update, multiple = false, fallback = '', coverProject) {
  const wrapper = element('label', title);
  const input = element('input');
  input.type = 'file';
  input.accept = 'image/jpeg,image/png,image/webp';
  input.multiple = multiple;
  wrapper.append(input);
  parent.append(wrapper);
  const previews = element('div');
  previews.className = coverProject ? 'cover-editor' : 'images';
  parent.append(previews);
  function show() {
    previews.replaceChildren();
    (values.length ? values : fallback ? [fallback] : []).forEach((value, index) => {
      const figure = element('figure');
      const img = element('img');
      img.alt = title;
      img.src = value.startsWith('assets/') ? '../' + value : value;
      if (coverProject) {
        const frame = element('div');
        const label = element('label');
        const caption = element('span');
        const slider = element('input');
        slider.type = 'range';
        slider.min = '100';
        slider.max = '250';
        slider.step = '1';
        slider.value = normalizeCoverZoom(coverProject.coverZoom);
        function updatePreview() {
          frame.style.setProperty('--cover-scale', slider.valueAsNumber / 100);
          caption.textContent = 'Масштаб обложки — ' + slider.value + '%';
        }
        slider.oninput = () => {
          coverProject.coverZoom = slider.valueAsNumber;
          updatePreview();
          changed();
        };
        updatePreview();
        frame.append(img);
        label.append(caption, slider);
        figure.append(frame, label);
      } else {
        figure.append(img);
      }
      if (values.length) figure.append(action('Убрать', () => {
        values.splice(index, 1);
        update(values);
        changed();
        show();
      }));
      previews.append(figure);
    });
  }
  input.onchange = async () => {
    const files = [...input.files];
    if (busy || !files.length) { input.value = ''; return; }
    busy = true;
    $('#download').disabled = true;
    try {
      const converted = [];
      for (const file of files) converted.push(await encodeImage(file, multiple));
      values = multiple ? values.concat(converted) : converted;
      update(values);
      changed();
      show();
      status('');
    } catch {
      status('Не удалось открыть изображение. Попробуй PNG, JPEG или WebP.');
    } finally {
      input.value = '';
      busy = false;
      $('#download').disabled = false;
    }
  };
  show();
}

function render() {
  const profile = $('#profile');
  profile.replaceChildren();
  translations(profile, 'Обо мне', content.profile, 'about', true);
  for (const [key, label] of [['linkedin','LinkedIn'], ['behance','Behance'], ['email','Email'], ['cv','Ссылка на резюме (HTTPS)']]) {
    const value = content.profile[key];
    field(profile, label, value === true ? '' : value, next => { content.profile[key] = next.trim(); });
  }
  images(profile, 'Портрет', content.profile.portrait ? [content.profile.portrait] : [],
    values => { content.profile.portrait = values[0] || ''; }, false, 'assets/head-turn-00-start.webp');
  renderProjects();
}

function renderProjects(openId) {
  const container = $('#projects');
  const opened = new Set([...container.querySelectorAll('details[open]')].map(node => node.dataset.id));
  container.replaceChildren();
  content.projects.forEach((project, index) => {
    const card = element('article');
    const details = element('details');
    details.dataset.id = project.id;
    details.open = opened.has(project.id) || openId === project.id;
    const heading = element('summary', project.title.ru || project.title.en || 'Новый проект');
    details.append(heading);
    translations(details, 'Название', project, 'title');
    details.addEventListener('input', () => {
      heading.textContent = project.title.ru || project.title.en || 'Новый проект';
    });
    translations(details, 'Описание', project, 'description', true);
    translations(details, 'Моя роль', project, 'role', true);
    const categories = element('fieldset');
    categories.append(element('legend', 'Категории'));
    for (const category of PROJECT_CATEGORIES) {
      const label = element('label');
      const checkbox = element('input');
      checkbox.type = 'checkbox';
      checkbox.checked = project.categories.includes(category);
      checkbox.onchange = () => {
        project.categories = checkbox.checked
          ? [...project.categories, category] : project.categories.filter(item => item !== category);
        changed();
      };
      label.append(checkbox, category);
      categories.append(label);
    }
    details.append(categories);
    images(details, 'Обложка', project.cover ? [project.cover] : [], values => {
      project.cover = values[0] || '';
      project.coverZoom = 100;
    }, false, '', project);
    images(details, 'Скриншоты галереи', [...(project.gallery || [])], values => { project.gallery = values; }, true);
    field(details, 'Ссылки на видео MP4 / WebM, по одной на строку', (project.videos || []).join('\n'),
      value => { project.videos = value.split(/\r?\n/).map(line => line.trim()).filter(Boolean); }, true);
    const actions = element('div');
    actions.className = 'actions';
    for (const [label, direction] of [['↑ Выше', -1], ['↓ Ниже', 1]]) {
      const target = index + direction;
      const button = action(label, () => {
        [content.projects[index], content.projects[target]] = [content.projects[target], project];
        changed();
        renderProjects(project.id);
      });
      button.disabled = target < 0 || target >= content.projects.length;
      actions.append(button);
    }
    actions.append(action('Удалить проект', () => {
      if (!confirm('Удалить этот проект из настроек?')) return;
      content.projects.splice(index, 1);
      changed();
      renderProjects();
    }));
    details.append(actions);
    card.append(details);
    container.append(card);
  });
}

$('#add').onclick = () => {
  if (busy) return;
  const id = 'project-' + crypto.randomUUID();
  content.projects.push({ id, title: { ru: '', en: '' }, categories: [] });
  changed();
  renderProjects(id);
  $('#projects').lastElementChild.scrollIntoView({ block: 'nearest' });
};

$('#download').onclick = () => {
  try {
    if (content.projects.some(project => !project.title.ru.trim() && !project.title.en.trim())) {
      throw new Error('Введи название каждого проекта хотя бы на одном языке.');
    }
    for (const key of ['linkedin', 'behance', 'cv']) {
      const value = content.profile[key];
      if (value && value !== true && !externalLink(value)) throw new Error('Ссылки профиля должны начинаться с https://.');
    }
    const normalized = validateContent(content);
    if (content.profile.email && !normalized.profile.email) throw new Error('Проверь адрес email.');
    if (content.projects.some(project => (project.videos || []).some(url => !externalLink(url)))) {
      throw new Error('Ссылки на видео должны начинаться с https://.');
    }
    const json = JSON.stringify(normalized, null, 2);
    const file = new Blob([json], { type: 'application/json' });
    if (file.size > 24 * 1024 * 1024) throw new Error('Файл слишком большой для загрузки через GitHub. Уменьши число изображений или используй HTTPS-ссылки в импортируемом файле.');
    if (exportUrl) URL.revokeObjectURL(exportUrl);
    exportUrl = URL.createObjectURL(file);
    $('#file-link').href = exportUrl;
    $('#export-text').value = json;
    $('#export').hidden = false;
    status('Настройки готовы. Можно скачать файл или скопировать его содержимое.');
    $('#file-link').focus();
  } catch (error) {
    status(error.message);
  }
};

$('#copy').onclick = async () => {
  const field = $('#export-text');
  try {
    await navigator.clipboard.writeText(field.value);
    status('Настройки скопированы.');
  } catch {
    $('#manual-copy').open = true;
    field.focus();
    field.select();
    status('Скопируй выделенный текст через Ctrl+C или ⌘C.');
  }
};

$('#import').onchange = async event => {
  const file = event.target.files[0];
  event.target.value = '';
  if (!file || busy || (dirty && !confirm('Заменить текущие правки настройками из файла?'))) return;
  try {
    content = validateContent(JSON.parse(await file.text()));
    changed();
    render();
    $('#download').disabled = $('#add').disabled = false;
    status('Настройки открыты.');
  } catch (error) {
    status('Не удалось открыть настройки. ' + error.message);
  }
};

window.addEventListener('beforeunload', event => {
  if (dirty || busy) event.preventDefault();
});

(async () => {
  try {
    content = await loadContent('../', true);
    render();
    $('#download').disabled = $('#add').disabled = false;
  } catch {
    status('Не удалось загрузить настройки сайта. Обнови страницу или открой скачанный ранее portfolio.json.');
  }
  $('#import').disabled = false;
})();

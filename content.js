const PROJECT_CATEGORIES = ['Game Projects', '2D Art', '3D Art', 'UI/UX', 'Art Direction', 'AI Art'];
const externalLink = value => /^https:\/\/[^\s]+$/i.test(value || '') ? value : '';
const imagePath = value => /^(?:https:\/\/[^\s]+|assets\/[\w./%-]+|data:image\/(?:webp|png|jpeg);base64,[a-z0-9+/=]+)$/i.test(value || '') ? value : '';

const normalizeCoverZoom = value => Math.min(250, Math.max(100, Math.round(Number(value) || 100)));

function validateContent(data) {
  if (!data || !Array.isArray(data.projects) || !data.profile) {
    throw new Error('В файле нужны разделы profile и projects.');
  }
  const bilingual = value => ({ ru: String(value?.ru ?? ''), en: String(value?.en ?? '') });
  const profile = data.profile;
  const ids = new Set();
  return {
    profile: {
      about: bilingual(profile.about), portrait: imagePath(profile.portrait),
      linkedin: externalLink(profile.linkedin), behance: externalLink(profile.behance),
      email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.email || '') ? profile.email : '',
      cv: profile.cv === true || externalLink(profile.cv),
    },
    projects: data.projects.map(project => {
      if (!/^[\w-]+$/.test(project.id || '') || ids.has(project.id)) {
        throw new Error('У каждого проекта должен быть уникальный идентификатор.');
      }
      ids.add(project.id);
      return {
        id: project.id, title: bilingual(project.title), description: bilingual(project.description),
        role: project.role?.ru || project.role?.en ? bilingual(project.role) : undefined,
        categories: PROJECT_CATEGORIES.filter(category => project.categories?.includes(category)),
        cover: imagePath(project.cover), coverZoom: normalizeCoverZoom(project.coverZoom), gallery: (project.gallery || []).map(imagePath).filter(Boolean),
        videos: (project.videos || []).map(externalLink).filter(Boolean),
        previewHue: Number(project.previewHue) || undefined,
      };
    }),
  };
}

async function loadContent(base, strict = false, allowMissing = true) {
  try {
    const response = await fetch(base + 'portfolio.json', { cache: 'no-store', signal: AbortSignal.timeout(30000) });
    if (response.ok) return validateContent(await response.json());
    if (response.status !== 404 || !allowMissing) throw new Error('Сайт не смог загрузить portfolio.json.');
  } catch (error) {
    if (strict) throw error;
  }
  return structuredClone({ profile: DEFAULT_PROFILE, projects: DEFAULT_PROJECTS });
}

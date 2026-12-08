// Demo entries. Real projects can supply a cover, gallery and bilingual copy.
const PROJECTS = [28, 196, 274, 145].map((previewHue, index) => {
  const number = String(index + 1).padStart(2, '0');
  return {
    id: 'demo-' + (index + 1),
    title: { en: 'Demo project ' + number, ru: 'Демо-проект ' + number },
    description: { en: 'Demonstration project', ru: 'Демонстрационный проект' },
    categories: ['Game Projects', '2D Art', '3D Art', 'UI/UX', 'Art Direction', 'AI Art'],
    previewHue,
  };
});

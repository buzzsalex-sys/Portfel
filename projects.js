// Demo entries. Real projects can supply a cover, gallery and bilingual copy.
const DEFAULT_PROJECTS = [28, 196, 274, 145].map((previewHue, index) => {
  const number = String(index + 1).padStart(2, '0');
  return {
    id: 'demo-' + (index + 1),
    title: { en: 'Demo project ' + number, ru: 'Демо-проект ' + number },
    description: { en: 'Demonstration project', ru: 'Демонстрационный проект' },
    categories: ['Game Projects', '2D Art', '3D Art', 'UI/UX', 'Art Direction', 'AI Art'],
    previewHue,
  };
});

const DEFAULT_PROFILE = {about:{en:'I’m Aleksandr Buzanovskiu, a Lead Game Artist with 14 years in game development, primarily in mobile games. I combine hands-on work in 2D, 3D and UI/UX with art direction and team leadership. I also use AI to prototype visual ideas and explore art directions.',ru:'Я Александр Бузановский, Lead Game Artist с 14-летним опытом в разработке игр, преимущественно мобильных. Работаю с 2D, 3D и UI/UX, задаю визуальное направление и руковожу арт-командой. Использую AI для быстрого прототипирования и поиска визуальных решений.'},linkedin:'https://www.linkedin.com/in/aleksandr-buzanovskiu-654a6061/',behance:'',email:'',cv:false};

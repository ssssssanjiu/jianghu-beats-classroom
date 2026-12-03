// Resolve all scene art relative to the game entry, including on GitHub Pages.
(() => {
  const scenery = {
    '--scene-art': 'assets/scene/opening.jpg',
    '--stage-art': 'assets/scene/arena.jpg',
    '--brand-emblem': 'assets/scene/emblem.webp'
  };
  for (const [variable,path] of Object.entries(scenery)) {
    const url = window.ClassroomAssets?.[path] || new URL(path,document.baseURI).href;
    document.documentElement.style.setProperty(variable,'url('+JSON.stringify(url)+')');
  }
})();

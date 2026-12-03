(() => {
  const entry = document.getElementById('entry');
  const studio = document.getElementById('studio');
  const launch = document.getElementById('launch');
  const loading = document.getElementById('loading');
  const errorLabel = document.getElementById('load-error');
  const progress = document.getElementById('load-bar');
  const count = document.getElementById('load-label');
  let starting = false;
  launch.addEventListener('click', async () => {
    if (starting) return;
    starting = true;
    launch.hidden = true;
    loading.hidden = false;
    errorLabel.hidden = true;
    count.textContent = '正在加载声音…';
    entry.setAttribute('aria-busy', 'true');
    try {
      await Promise.all([window.loadDefaultFigures(), window.MixerAudio.start(8, (loaded, total) => {
        progress.value = loaded;
        progress.max = total;
        count.textContent = '正在加载声音 · ' + loaded + ' / ' + total;
      })]);
      studio.hidden = false;
      window.StageMixer.mount();
      window.ArenaRoleTooltip.mount();
      entry.hidden = true;
      studio.focus({preventScroll:true});
    } catch (error) {
      studio.hidden = true;
      errorLabel.textContent = location.protocol === 'file:' && !window.ClassroomAssets ? '开发版请使用 start.command 或 start.bat 启动，离线试玩请打开 play.html。' : (error.message || '声音或角色载入失败，请检查配置后重试。');
      errorLabel.hidden = false;
      loading.hidden = true;
      launch.hidden = false;
      launch.querySelector('span').textContent = '重新加载';
      launch.focus();
    } finally {
      entry.removeAttribute('aria-busy');
      starting = false;
    }
  });
})();

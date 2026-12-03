// Character artwork is loaded from the paths in the classroom role list.
(() => {
  'use strict';
  const original = window.JianghuArt;
  const config = window.ClassroomConfig;
  const recordingSources = new Set();
  const assets = window.ClassroomAssets || {};
  function source(path) {
    return Object.hasOwn(assets,path) ? assets[path] : path;
  }
  function attr(value) {
    return String(value).replace(/[&<>"']/g, ch => ({
      '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
    })[ch]);
  }
  function imageTag(path,width,height) {
    const url = source(path);
    recordingSources.add(url);
    return '<image width="'+width+'" height="'+height+'" preserveAspectRatio="xMidYMax meet" href="'+attr(url)+'"></image>';
  }
  function artwork(def) {
    if (!def.image) throw new Error('角色配置缺少 figure.image。');
    const width = Number(def.width || 320), height = Number(def.height || 320);
    if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
      throw new Error('figure.width 和 figure.height 应为正数。');
    }
    let body = '<g data-part="body">'+imageTag(def.image,width,height)+'</g>';
    for (const layer of def.layers || []) {
      if (!layer.image || !layer.part) throw new Error('每个动作图层需要 part 和 image。');
      let art = imageTag(layer.image,width,height);
      if (layer.eye === 'left' || layer.eye === 'right') {
        const p = layer.pivot;
        if (!Array.isArray(p) || p.length !== 2 || !p.every(Number.isFinite)) {
          throw new Error('眼睛图层需要 pivot: [x, y]。');
        }
        art = '<g data-eye="'+layer.eye+'" data-pivot="'+p.join(' ')+'">'+art+'</g>';
      }
      body += '<g data-part="'+attr(layer.part)+'">'+art+'</g>';
    }
    const scale = Math.min(.96/width,.86/height);
    const wide = width*scale;
    const geometry = '--art-left:'+((1-wide)*50)+'%;--art-top:'+((.86-height*scale)*100)+'%;--art-width:'+(wide*100)+'%';
    const rig = '<svg viewBox="0 0 '+width+' '+height+'" preserveAspectRatio="xMidYMax meet" aria-hidden="true" focusable="false">'+body+'</svg>';
    return {rig, geometry};
  }

  const roles = original.roles.map((base,index) => {
    const spec = config.roles[index];
    if (spec?.id !== index+1) throw new Error('角色配置应按 1 到 20 排列。');
    const role = {...base,character:spec.character || base.character,object:spec.object || base.object};
    if (spec.itemImage) role.itemImage = source(spec.itemImage);
    if (spec.figure) Object.assign(role,artwork(spec.figure));
    return role;
  });
  const idle = config.idleImage ? '<span class="figure-frame"><svg class="empty-face" viewBox="0 0 100 100" aria-hidden="true">'+imageTag(config.idleImage,100,100)+'</svg></span>' : null;

  function item(id) {
    return '<img class="object-image" draggable="false" alt="" src="'+attr(roles[id].itemImage)+'">';
  }
  function figure(id) {
    if (id === null) return idle || original.figure(null);
    if (!config.roles[id].figure) return original.figure(id);
    const role = roles[id];
    return '<span class="figure-frame"><span class="figure-motion"><span class="figure-image rig-frame" style="'+role.geometry+'">'+role.rig+'</span></span></span>';
  }
  for (const img of document.querySelectorAll('img[data-cover-role]')) {
    const id = Number(img.dataset.coverRole);
    if (config.roles[id].figure) img.outerHTML = roles[id].rig;
  }
  window.JianghuArt = Object.freeze({roles,item,figure,recordingSources});
})();

(() => {
  'use strict';
  const pathFor = (path) => window.ClassroomAssets?.[path] || path;
  const geometry = [
  "--art-left:4.091%;--art-top:2.711%;--art-width:85.798%",
  "--art-left:4.851%;--art-top:7.109%;--art-width:90.772%",
  "--art-left:1.200%;--art-top:13.273%;--art-width:96.000%",
  "--art-left:1.200%;--art-top:10.089%;--art-width:91.093%",
  "--art-left:1.200%;--art-top:8.570%;--art-width:93.954%",
  "--art-left:8.194%;--art-top:15.900%;--art-width:79.812%",
  "--art-left:9.709%;--art-top:7.801%;--art-width:83.921%",
  "--art-left:1.200%;--art-top:0.932%;--art-width:90.705%",
  "--art-left:7.556%;--art-top:12.222%;--art-width:85.333%",
  "--art-left:1.200%;--art-top:16.530%;--art-width:91.553%",
  "--art-left:1.200%;--art-top:25.698%;--art-width:96.000%",
  "--art-left:2.800%;--art-top:12.191%;--art-width:96.000%",
  "--art-left:3.730%;--art-top:11.066%;--art-width:85.768%",
  "--art-left:1.200%;--art-top:14.227%;--art-width:90.397%",
  "--art-left:13.349%;--art-top:14.000%;--art-width:77.639%",
  "--art-left:1.200%;--art-top:13.638%;--art-width:96.000%",
  "--art-left:1.200%;--art-top:1.745%;--art-width:94.979%",
  "--art-left:10.276%;--art-top:11.517%;--art-width:79.900%",
  "--art-left:2.800%;--art-top:26.663%;--art-width:96.000%",
  "--art-left:9.529%;--art-top:18.710%;--art-width:89.271%"
];
  const roles = window.ClassroomConfig.roles.map((spec,i) => {
    const number = String(i+1).padStart(2,'0');
    return {object:spec.object,character:spec.character,itemImage:pathFor(spec.itemImage),
      characterImage:pathFor('assets/portraits/'+number+'.svg'),geometry:geometry[i], rig:'',
      rigFile:'assets/rigs/'+number+'.svg'};
  });
  // Keep the authored SVG files editable and read their current contents on launch.
  window.loadDefaultFigures = () => Promise.all(roles.map(async (role,i) => {
    if (role.rig || window.ClassroomConfig.roles[i].figure) return;
    const response = await fetch(pathFor(role.rigFile), {cache:'no-cache'});
    if (!response.ok) throw new Error('无法读取角色图形 '+role.rigFile);
    role.rig = await response.text();
  }));
  const emptyFace = '<svg class="empty-face" viewBox="0 0 130 130" aria-hidden="true">'+
    '<circle cx="65" cy="65" r="64.7" fill="#000"/>'+
    '<g data-eye="left" data-pivot="71.1 43.9"><path d="M65.1 35.6 77.1 52.2" fill="none" stroke="#fff" stroke-width="15.6" stroke-linecap="round"/></g>'+
    '<g data-eye="right" data-pivot="101 30"><path d="M89.8 16.2c2.1-2.2 5.1-.9 8.2 1.7 6.2 5.2 12.8 15.2 15.1 21.2 1.7 4.6-2.4 7.2-6.8 4.7-6-3.6-13.2-16-16.4-22.5-.9-2-.9-3.8-.1-5.1Z" fill="#fff"/></g></svg>';

  function item(id) {
    return '<img class="object-image" draggable="false" alt="" src="'+roles[id].itemImage+'">';
  }

  function figure(id) {
    if (id === null) return '<span class="figure-frame">'+emptyFace+'</span>';
    const role = roles[id];
    return '<span class="figure-frame"><span class="figure-motion"><span class="figure-image rig-frame" style="'+role.geometry+'">'+role.rig+'</span></span></span>';
  }

  for (const img of document.querySelectorAll('img[data-cover-role]')) {
    img.src = roles[Number(img.dataset.coverRole)].characterImage;
  }
  window.JianghuArt = Object.freeze({roles,item,figure});
})();

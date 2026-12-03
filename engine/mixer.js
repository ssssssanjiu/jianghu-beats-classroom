(() => {
  'use strict';
  const roles = window.JianghuArt.roles;
  const names = roles.map(role => role.character);
  const families = ['节奏', '音效', '旋律', '人声'];
  const highlights = ['#9252ef', '#e9563f', '#62bf44', '#518ae9', '#f0c445'];
  const colors = [0,1,2,3,2, 3,2,4,3,1, 3,2,3,2,0, 1,3,4,2,3];
  const actions = [['mute','mute','静音'], ['solo','solo','独奏'], ['remove','close','移除']];
  const count = 7;
  const dragFormat = 'application/x-arena-sound';
  const tracks = Array(count).fill(null);
  const mutes = Array(count).fill(false);
  let solo = -1;
  let selected = null;
  let touchSlot = -1;
  let studio, board, stage, slots, figures, tiles, bars, cycleIndicator, rosterCount, assignmentHint;
  let pauseButton, clearButton;
  let gesture = null;
  let nativeDrag = null;
  const itemMasks = new WeakMap();
  let highlighted = -1;
  let quietClickUntil = 0;
  let animation = 0;
  let idleBeatOrigin = 0;
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)');

  function characterMarkup(index) {
    const controls = actions.map(([action, icon, label]) =>
      '<button type="button" class="slot-action" data-action="'+action+'" aria-label="角色 '+(index+1)+' '+label+'" title="'+label+'">'+StageIcon(icon)+'</button>'
    ).join('');
    return '<div class="mix-slot empty" data-slot="'+index+'"><button type="button" class="slot-target"><span class="ground-shadow" aria-hidden="true"></span><span class="slot-figure"></span></button><i class="queue-for-slot" aria-hidden="true" hidden></i><div class="slot-actions">'+controls+'</div></div>';
  }

  function tileMarkup(name, id) {
    const title = families[Math.floor(id/5)]+' · '+roles[id].object+' → '+name;
    const label = title.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    return '<button type="button" class="mix-tile pad-'+colors[id]+'" draggable="true" data-id="'+id+'" aria-label="'+label+'" title="'+label+'">'+JianghuArt.item(id)+'</button>';
  }

  function showQueue(index, queued, phase) {
    const bar = bars[index];
    const hidden = !queued;
    if (bar.hidden !== hidden) {
      slots[index].classList.toggle('waiting',queued);
      bar.hidden = hidden;
    }
    if (queued) bar.style.setProperty('--loop-fill',(phase * 100).toFixed(1)+'%');
  }

  function render() {
    const paused = MixerAudio.isPaused();
    const waiting = paused ? MixerAudio.pendingSlots() : null;
    const phase = paused ? MixerAudio.cycleProgress() : 0;
    slots.forEach((element,index) => {
      const id = tracks[index];
      const empty = id === null;
      const muted = mutes[index] || (solo !== -1 && solo !== index);
      if (element.dataset.shown !== String(id)) {
        const figure = figures[index];
        figure.innerHTML = JianghuArt.figure(id);
        window.ArenaStageMotion?.resetShadow(figure);
        window.ArenaExpressions?.bind(figure);
        if (!empty) {
          window.ArenaStageMotion?.bind(figure, id);
          bars[index].style.setProperty('--queue-color',highlights[colors[id]]);
        }
        element.dataset.shown = String(id);
      }
      element.classList.toggle('empty',empty);
      element.classList.toggle('muted',muted);
      element.classList.toggle('touch-active',touchSlot===index);
      const target = element.querySelector('.slot-target');
      const status = empty ? '空位' : names[id]+(solo===index?'，独奏':muted?'，静音':'');
      target.setAttribute('aria-label','第 '+(index+1)+' 个角色，'+status);
      target.title = empty ? '把物件拖到黑球边缘，松手穿戴' : selected !== null ? '换成'+roles[selected].character : names[id]+' · 点按静音，长按独奏，向下拖动移除';
      element.querySelector('[data-action=mute]').setAttribute('aria-pressed',String(mutes[index]));
      element.querySelector('[data-action=solo]').setAttribute('aria-pressed',String(solo===index));
      if (empty) {
        element.classList.remove('waiting');
        bars[index].hidden = true;
      } else if (paused) {
        showQueue(index,waiting[index],phase);
        if (muted) window.ArenaStageMotion?.draw(figures[index],id,0,0,false,performance.now());
      }
    });
    tiles.forEach((element,id) => {
      element.disabled = tracks.includes(id);
      element.classList.toggle('selected',selected === id);
      element.setAttribute('aria-pressed',String(selected === id));
    });
    const full = !tracks.includes(null);
    const hint = selected !== null ? '已选'+roles[selected].object+'，点一位侠客替换，再点物件可取消'
      : full ? '席位已满，拖到侠客身上松手替换' : '点击直接上擂，或拖到角色亮起后松手';
    if (assignmentHint.textContent !== hint) assignmentHint.textContent = hint;
    const occupied = tracks.filter(id => id !== null).length;
    rosterCount.textContent = String(occupied);
    pauseButton.disabled = clearButton.disabled = occupied === 0;
    pauseButton.setAttribute('aria-pressed',String(paused));
    const playLabel = paused ? '继续合奏' : '暂停合奏';
    pauseButton.querySelector('.control-label').textContent = playLabel;
    pauseButton.setAttribute('aria-label',playLabel);
    pauseButton.title = playLabel;
    board.classList.toggle('has-music', occupied > 0);
    board.classList.toggle('selecting',selected !== null);
    board.classList.toggle('replacing',selected !== null);
  }

  function drawMotion(now) {
    animation = 0;
    if (document.hidden || MixerAudio.isPaused()) return;
    const playing = tracks.some(id => id !== null);
    if (!playing && (reducedMotion?.matches || !window.ArenaExpressions)) return;
    const waiting = playing ? MixerAudio.pendingSlots() : null;
    const amplitudes = playing ? MixerAudio.levels() : null;
    const phase = MixerAudio.cycleProgress();
    const beat = playing ? phase * 8 : Math.max(0,now-idleBeatOrigin)/MixerAudio.beatMs;
    if (playing) cycleIndicator.style.transform = 'scaleX('+phase.toFixed(5)+')';
    slots.forEach((element,i) => {
      const id = tracks[i];
      const audible = id !== null && !waiting[i] && !mutes[i] && (solo === -1 || solo === i);
      if (id !== null) {
        showQueue(i,waiting[i],phase);
        const strength = audible ? Math.min(1, amplitudes[i] * 2.1) : 0;
        window.ArenaStageMotion?.draw(figures[i], id, beat, strength, audible, now);
      }
      if (!reducedMotion?.matches) window.ArenaExpressions?.draw(figures[i],id,i,beat,audible);
    });
    animation = requestAnimationFrame(drawMotion);
  }

  function startMotion() {
    if (!animation && !document.hidden && !MixerAudio.isPaused()) animation = requestAnimationFrame(drawMotion);
  }

  function stopMotion() {
    cancelAnimationFrame(animation);
    animation = 0;
  }

  function changePause(paused) {
    if (paused) stopMotion();
    MixerAudio.setPaused(paused).catch(() => {
      render();
      startMotion();
    });
  }

  function sync() {
    const silent = mutes.map((mute,i) => mute || (solo !== -1 && solo !== i));
    const empty = tracks.every(id => id === null);
    // Keep the empty stage blinking on the same beat when the last performer leaves.
    if (empty) idleBeatOrigin = performance.now() - MixerAudio.cycleProgress()*8*MixerAudio.beatMs;
    MixerAudio.setTracks([...tracks],silent);
    if (empty) {
      if (MixerAudio.isPaused()) changePause(false);
      cycleIndicator.style.transform = 'scaleX(0)';
    }
    render();
    startMotion();
  }

  function equip(id,index) {
    if (tracks.includes(id)) return;
    selected = null;
    touchSlot = -1;
    if (solo === index) solo = -1;
    tracks[index] = id;
    mutes[index] = false;
    sync();
  }

  function act(action,index) {
    if (tracks[index] === null) return;
    selected = null;
    if (action === 'solo') {
      solo = solo === index ? -1 : index;
      if (solo === index) mutes[index] = false;
    } else {
      if (solo === index) solo = -1;
      if (action === 'mute') mutes[index] = !mutes[index];
      if (action === 'remove') {
        tracks[index] = null;
        mutes[index] = false;
        touchSlot = -1;
      }
    }
    sync();
  }

  function choose(index, touch=false) {
    if (selected !== null) { equip(selected,index); return; }
    if (tracks[index] === null) return;
    if (touch) touchSlot = index;
    act('mute',index);
  }

  function highlight(index) {
    if (index === highlighted) return;
    if (highlighted !== -1) slots[highlighted].classList.remove('drop','drop-replace');
    if (index !== -1) {
      slots[index].classList.add('drop');
      slots[index].classList.toggle('drop-replace',tracks[index] !== null);
    }
    highlighted = index;
  }

  // Keep the opaque runs of each icon. Transparent padding and holes in a pair
  // of glasses should not catch a nearer seat while aiming past it.
  function itemMask(image) {
    if (!image?.naturalWidth || !image.naturalHeight) return null;
    if (itemMasks.has(image)) return itemMasks.get(image);
    let mask = null;
    try {
      const surface = document.createElement('canvas');
      const scale = 64/Math.max(image.naturalWidth,image.naturalHeight);
      surface.width = Math.max(1,Math.round(image.naturalWidth*scale));
      surface.height = Math.max(1,Math.round(image.naturalHeight*scale));
      const context = surface.getContext('2d',{willReadFrequently:true});
      context.drawImage(image,0,0,surface.width,surface.height);
      const {data} = context.getImageData(0,0,surface.width,surface.height);
      const rows = [];
      for (let y=0; y<surface.height; y++) {
        let start = -1;
        for (let x=0; x<=surface.width; x++) {
          const opaque = x<surface.width && data[4*(y*surface.width+x)+3]>=32;
          if (opaque && start === -1) start=x;
          if (!opaque && start !== -1) { rows.push([start,x,y]); start=-1; }
        }
      }
      if (rows.length) mask = {width:surface.width,height:surface.height,rows};
    } catch { /* Use the fitted artwork bounds when image pixels are unavailable. */ }
    itemMasks.set(image,mask);
    return mask;
  }

  function carriedItem(image,box) {
    const ratio = image?.naturalWidth/image?.naturalHeight || box.width/box.height || 1;
    const width = Math.min(box.width,box.height*ratio);
    return {width,height:width/ratio,mask:itemMask(image)};
  }

  function itemTouchesCircle(item,localX,localY,radius) {
    const dx = Math.max(0,-localX,localX-item.width);
    const dy = Math.max(0,-localY,localY-item.height);
    if (dx*dx+dy*dy > radius*radius) return false;
    const mask = item.mask;
    if (!mask) return true;
    const w = item.width/mask.width, h = item.height/mask.height;
    return mask.rows.some(([start,end,row]) => {
      const dx = Math.max(0,start*w-localX,localX-end*w);
      const dy = Math.max(0,row*h-localY,localY-(row+1)*h);
      return dx*dx+dy*dy <= radius*radius;
    });
  }

  // Only the current position counts, for both the preview and the release.
  // A player can carry an item through the front row to reach the back row.
  function dropSeat(x,y,lift=0,item=null) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return -1;
    const arena = stage.getBoundingClientRect();
    if (x < arena.left || x > arena.right || y < arena.top || y > arena.bottom) return -1;
    if (document.elementFromPoint?.(x,y)?.closest('.mix-rack,.arena-toolbar,.slot-actions')) return -1;
    let match = -1, best = Infinity;
    for (let i=0; i<count; i++) {
      const empty = tracks[i] === null;
      const target = empty ? figures[i].querySelector('.empty-face') : slots[i];
      const rect = target?.getBoundingClientRect();
      if (!rect?.width || !rect.height) continue;
      const cx = rect.left+rect.width/2, cy = rect.top+rect.height/2;
      // A few pixels cover a shaky release. Replacing a dancing performer uses
      // the stationary seat so its own movement cannot change the selection.
      const radius = empty ? Math.min(rect.width,rect.height)/2+2
        : Math.min(rect.width,rect.height)*.48+(i===highlighted ? 4 : 0);
      const pointerDistance = Math.hypot(cx-x,cy-y);
      let score = pointerDistance/radius;
      if (score > 1) {
        const iconDistance = Math.hypot(cx-x,cy-y+lift);
        if (empty) {
          if (!item || !itemTouchesCircle(item,cx-x+item.width/2,cy-y+lift+item.height/2,radius)) continue;
        } else if (iconDistance > radius) continue;
        score = 1+iconDistance/radius;
      }
      if (score < best) { best=score; match=i; }
    }
    return match;
  }

  function clearGesture() {
    if (gesture) {
      clearTimeout(gesture.timer);
      clearTimeout(gesture.releaseTimer);
      gesture.ghost?.remove();
      if (gesture.id !== null) gesture.element.draggable = true;
      gesture = null;
    }
    board.classList.remove('is-dragging');
    highlight(-1);
  }

  function cancelGesture() {
    if (gesture) quietClickUntil = performance.now()+350;
    clearGesture();
  }

  function resumeAudio() {
    MixerAudio.resume?.().catch(() => {});
  }

  function begin(element,x,y,type,pointer,touch) {
    const tile = element.closest('.mix-tile');
    const target = element.closest('.slot-target');
    if ((!tile && !target) || tile?.disabled) return;
    const g = gesture = {
      element:tile || target, x,y,type,pointer,touch,
      id:tile ? Number(tile.dataset.id) : null,
      slot:target ? Number(target.parentElement.dataset.slot) : -1,
      lift:tile ? tile.getBoundingClientRect().height * (type === 'touch' ? .65 : .30) : 0
    };
    // A pointer stream and the browser's native drag cannot own the same press.
    // Native drag remains available on browsers that initiate it without a pointer gesture.
    if (tile) tile.draggable = false;
    if (target && selected === null && tracks[g.slot] !== null) {
      g.timer = setTimeout(() => {
        if (gesture !== g || g.dragging) return;
        g.held = true;
        touchSlot = g.slot;
        act('solo',g.slot);
      },470);
    }
  }

  function down(event) {
    if (event.button !== 0 || event.isPrimary === false) return;
    quietClickUntil = 0;
    resumeAudio();
    if (gesture && gesture.type==='touch' && gesture.pointer == null && event.pointerType==='touch') {
      gesture.pointer = event.pointerId;
    } else {
      clearGesture();
      begin(event.target,event.clientX,event.clientY,event.pointerType,event.pointerId,null);
    }
    if (gesture) {
      try { gesture.element.setPointerCapture?.(event.pointerId); } catch {}
    }
  }

  function touchStart(event) {
    if (event.touches.length !== 1) return;
    const touch = event.changedTouches[0];
    if (gesture) {
      if (gesture.type === 'touch' && gesture.touch == null) gesture.touch = touch.identifier;
      return;
    }
    quietClickUntil = 0;
    resumeAudio();
    begin(event.target,touch.clientX,touch.clientY,'touch',null,touch.identifier);
  }

  function travelled(g,x,y) {
    return Math.hypot(x-g.x,y-g.y) >= (g.type === 'touch' ? 9 : 4);
  }

  function moveTo(x,y,event) {
    const g = gesture;
    if (!g || g.held || (!g.dragging && !travelled(g,x,y))) return;
    clearTimeout(g.timer);
    if (g.id === null && tracks[g.slot] === null) return;
    if (g.id !== null && !g.ghost) {
      const rect = g.element.getBoundingClientRect();
      g.item = carriedItem(g.element.querySelector('img'),rect);
      g.ghost = g.element.cloneNode(true);
      g.ghost.className = 'mix-ghost';
      g.ghost.removeAttribute('data-id');
      g.ghost.draggable = false;
      g.ghost.tabIndex = -1;
      g.ghost.setAttribute('aria-hidden','true');
      Object.assign(g.ghost.style,{width:rect.width+'px', height:rect.height+'px',pointerEvents:'none',transform:'translate(-50%,-50%)'});
      document.body.append(g.ghost);
    }
    g.dragging = true;
    if (g.type !== 'mouse' && event.cancelable) event.preventDefault();
    if (g.ghost) {
      board.classList.add('is-dragging');
      g.ghost.style.left = x+'px';
      g.ghost.style.top = (y-g.lift)+'px';
      highlight(dropSeat(x,y,g.lift,g.item));
    }
  }

  function move(event) {
    if (!gesture || gesture.pointer !== event.pointerId) return;
    if (gesture.type === 'mouse' && event.buttons === 0) {
      // Some hosts deliver a final hover move before the actual up event.
      // Let up supply its final coordinates. Expire an abandoned drag if it never arrives.
      const g = gesture;
      if (g.releaseTimer == null) g.releaseTimer = setTimeout(() => {
        if (gesture === g) cancelGesture();
      },350);
      return;
    }
    if (gesture.releaseTimer != null) {
      clearTimeout(gesture.releaseTimer);
      gesture.releaseTimer = null;
    }
    moveTo(event.clientX,event.clientY,event);
  }

  function selectTile(id) {
    if (tracks.includes(id)) return;
    const available = tracks.indexOf(null);
    if (available !== -1) { equip(id,available); return; }
    selected = selected === id ? null : id;
    touchSlot = -1;
    render();
  }

  function finishAt(x,y,event) {
    const g = gesture;
    if (!g) return;
    const dragged = g.dragging || travelled(g,x,y);
    const consumed = dragged || g.held || g.type === 'touch';
    let landing = -1;
    if (dragged && !g.held && g.id !== null) {
      g.item ||= carriedItem(g.element.querySelector('img'),g.element.getBoundingClientRect());
      landing = dropSeat(x,y,g.lift,g.item);
    }
    if (consumed) quietClickUntil = performance.now()+350;
    clearGesture();
    if (g.held) {
      if (event.type === 'touchend' && event.cancelable) event.preventDefault();
      return;
    }
    if (dragged) {
      if (g.id !== null) {
        if (landing !== -1) equip(g.id,landing);
      } else if (y-g.y > 35) act('remove',g.slot);
    } else if (g.type==='touch') {
      if (g.id !== null) selectTile(g.id);
      else choose(g.slot,true);
    }
    if (consumed && event.type === 'touchend' && event.cancelable) event.preventDefault();
  }

  function up(event) {
    if (gesture && gesture.pointer === event.pointerId) finishAt(event.clientX,event.clientY,event);
  }

  function mouseUp(event) {
    if (event.button === 0 && gesture?.type === 'mouse') finishAt(event.clientX,event.clientY,event);
  }

  function cancelPointer(event) {
    if (gesture && gesture.pointer === event.pointerId) cancelGesture();
  }

  function touchChange(event) {
    if (!gesture || gesture.type !== 'touch') return;
    const touch = Array.from(event.changedTouches).find(t => t.identifier === gesture.touch);
    if (!touch) return;
    if (event.type === 'touchmove') moveTo(touch.clientX,touch.clientY,event);
    else if (event.type === 'touchend') finishAt(touch.clientX,touch.clientY,event);
    else cancelGesture();
  }

  function startNative(event) {
    const tile = event.target.closest('.mix-tile');
    if (!tile || tile.disabled || !event.dataTransfer || gesture?.type === 'touch') {
      event.preventDefault();
      return;
    }
    const id = Number(tile.dataset.id);
    const image = tile.querySelector('img');
    const imageBox = image?.getBoundingClientRect();
    const box = imageBox?.width ? imageBox : tile.getBoundingClientRect();
    nativeDrag = {id,item:carriedItem(image,box)};
    clearGesture();
    board.classList.add('is-dragging');
    event.dataTransfer.effectAllowed = 'copy';
    event.dataTransfer.setData('text/plain',String(id));
    try { event.dataTransfer.setData(dragFormat,String(id)); } catch {}
    if (imageBox?.width) event.dataTransfer.setDragImage?.(image,box.width/2,box.height/2);
  }

  function endNative() {
    if (nativeDrag) quietClickUntil = performance.now()+350;
    nativeDrag = null;
    board.classList.remove('is-dragging');
    highlight(-1);
  }

  function nativeAt(event) {
    const transfer = event.dataTransfer;
    if (!nativeDrag && !Array.from(transfer?.types || []).includes(dragFormat)) return;
    board.classList.add('is-dragging');
    // A few native drop events omit the position even though the stage received the drop.
    let index;
    if (event.type === 'drop' && !event.clientX && !event.clientY) {
      index = stage.contains(event.target) ? highlighted : -1;
    } else {
      index = dropSeat(event.clientX,event.clientY,0,nativeDrag?.item);
    }
    highlight(index);
    if (transfer) transfer.dropEffect = index === -1 ? 'none' : 'copy';
    if (index !== -1) {
      event.preventDefault();
      if (event.type === 'drop') {
        // After the drag leaves and re-enters the window, recover its sound from the browser.
        const value = nativeDrag ? String(nativeDrag.id) : transfer.getData(dragFormat);
        if (/^\d{1,2}$/.test(value) && Number(value) < roles.length) {
          equip(Number(value),index);
          quietClickUntil = performance.now()+350;
        }
      }
    }
    if (event.type === 'drop') endNative();
  }

  function click(event) {
    if (performance.now() < quietClickUntil && event.detail !== 0) return;
    const transport = event.target.closest('.mix-pause,.mix-clear');
    if (transport) {
      if (transport.disabled) return;
      if (transport === clearButton) {
        clearGesture();
        endNative();
        quietClickUntil = 0;
        selected = null;
        touchSlot = solo = -1;
        tracks.fill(null);
        mutes.fill(false);
        sync();
      } else {
        changePause(!MixerAudio.isPaused());
        render();
        startMotion();
      }
      return;
    }
    const action = event.target.closest('[data-action]');
    const slot = event.target.closest('.mix-slot');
    const tile = event.target.closest('.mix-tile');
    if (action && slot) { act(action.dataset.action,Number(slot.dataset.slot)); return; }
    if (tile && !tile.disabled) {
      selectTile(Number(tile.dataset.id));
    } else if (slot) {
      choose(Number(slot.dataset.slot));
    } else if (selected !== null && stage.contains(event.target)) {
      const index = dropSeat(event.clientX,event.clientY);
      if (index !== -1) equip(selected,index);
    } else {
      selected = null;
      touchSlot = -1;
      render();
    }
  }

  function keyboard(event) {
    if (studio.hidden || event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
    if (document.querySelector('dialog[open]')) return;
    if (['Enter',' '].includes(event.key) || /^[1-7]$/.test(event.key)) resumeAudio();
    if (/^[1-7]$/.test(event.key)) {
      event.preventDefault();
      if (!event.repeat) choose(Number(event.key)-1);
      return;
    }
    if (event.key === 'Escape') {
      cancelGesture();
      endNative();
      selected = null;
      touchSlot = -1;
      render();
    }
    const slot = event.target.closest?.('.mix-slot');
    if (slot && (event.key==='Delete' || event.key==='Backspace')) {
      event.preventDefault();
      act('remove',Number(slot.dataset.slot));
    }
  }

  // Measured playable ellipse in the full-bleed mountain painting.
  const scenery = {width:1536, height:1024, left:202, right:1319, back:474, front:638};

  function projectPainting(surface, width, scaleX, scaleY, offsetY, floorWidth) {
    const center = width / 2 + ((scenery.left + scenery.right - scenery.width) / 2) * scaleX;
    const positions = {
      '--painting-width':scenery.width * scaleX, '--painting-height':scenery.height * scaleY, '--painting-top':offsetY,
      '--floor-width':floorWidth, '--floor-center':center, '--floor-depth':(scenery.front - scenery.back) * scaleY,
      '--floor-back':offsetY + scenery.back * scaleY,
    };
    for (const [property, value] of Object.entries(positions)) {
      surface.style.setProperty(property, value + 'px');
    }
  }

  function frameLandscape(surface, rackTop) {
    const {width, height} = surface.getBoundingClientRect();
    if (!width || !height) return;
    const stoneWidth = scenery.right - scenery.left;
    const stoneDepth = scenery.front - scenery.back;
    const frontSeat = scenery.back + .84 * stoneDepth;
    const controlRoom = Math.max(46, Math.min(76, height * .075));
    const footY = Math.min(height * .665, rackTop - controlRoom);
    const portrait = width < height;
    const projectedWidth = width * (portrait ? .95 : .842);
    const baseScale = projectedWidth / stoneWidth;
    const desiredDepth = portrait ? Math.min(height * .24, width * .28) : height * .26;
    // Leave the complete rim visible on desktop; crop the scenery laterally on a phone.
    const scaleY = Math.max(
      footY / frontSeat, (height - footY) / (scenery.height - frontSeat),
      Math.min(baseScale * 1.36, Math.max(baseScale * .80, desiredDepth / stoneDepth))
    );
    const scaleX = Math.max(baseScale, scaleY * .64);
    const offsetY = footY - frontSeat * scaleY;
    const floorWidth = Math.min(stoneWidth * scaleX, width * .968);
    projectPainting(surface, width, scaleX, scaleY, offsetY, floorWidth);
  }

  function frameScene() {
    const {width, height} = stage.getBoundingClientRect();
    if (!width || !height) return;
    const stoneWidth = scenery.right - scenery.left;
    const stoneDepth = scenery.front - scenery.back;
    const floorWidth = width * (width / height < 1.5 ? .94 : .885);
    const scaleX = floorWidth / stoneWidth;
    const scaleY = Math.max(height / scenery.height,
      Math.min(scaleX * 1.45, Math.max(scaleX * .86, height * .315 / stoneDepth)));
    const frontSeat = scenery.back + .84 * stoneDepth;
    // Keep the foremost performer above the steps and the entire stage filled with the painting.
    const offsetY = Math.max(height - scenery.height * scaleY, Math.min(0, height * .725 - frontSeat * scaleY));
    projectPainting(stage, width, scaleX, scaleY, offsetY, floorWidth);
    stage.style.setProperty('--seat-limit', height * .35 + 'px');
  }

  const invitation = document.querySelector('#entry .invitation-card');
  if (invitation) {
    const frameInvitation = () => frameLandscape(invitation, invitation.clientHeight);
    frameInvitation();
    if (window.ResizeObserver) new ResizeObserver(frameInvitation).observe(invitation);
    window.addEventListener('resize',frameInvitation);
  }

  function mount() {
    if (board) { startMotion(); return; }
    studio = document.getElementById('studio');
    const characters = Array.from({length:count},(_,i)=>characterMarkup(i)).join('');
    const badges = names.map(tileMarkup);
    const groups = families.map((name,i) =>
      '<div class="rack-family family-'+i+'" role="group" aria-label="'+name+'"><span class="family-name">'+name+'</span>'+
      badges.slice(i*5,(i+1)*5).join('')+'</div>'
    );
    studio.innerHTML =
      '<div class="mix-board"><header class="arena-bar"><h1 class="jianghu-brand" aria-label="江湖有拍 · 擂台赛"><span class="brand-emblem" aria-hidden="true"></span>'+
      '<svg class="brand-type" viewBox="0 0 764 216" aria-hidden="true" focusable="false"><use href="#jianghu-lettering"></use></svg>'+
      '<svg class="tournament-plaque" viewBox="0 0 190 68" aria-hidden="true" focusable="false"><use href="#tournament-plaque"></use></svg></h1>'+
      '<div class="roster-status"><span>已上擂</span><span class="roster-number"><b>0</b> / 7</span></div></header>'+
      '<div class="mix-stage"><div class="mix-slots" role="group" aria-label="七个角色">'+characters+'</div></div>'+
      '<div class="mix-rack" role="group" aria-label="二十件上擂物件">'+
      '<div class="rack-head"><h2>上擂物件</h2>'+
      '<div class="ensemble-controls" role="group" aria-label="合奏控制">'+
      '<button type="button" class="ensemble-control mix-pause" disabled aria-pressed="false" title="暂停合奏">'+
      '<span class="pause-glyph" aria-hidden="true">'+StageIcon('pause')+'</span><span class="play-glyph" aria-hidden="true">'+StageIcon('play')+'</span><span class="control-label">暂停合奏</span></button>'+
      '<button type="button" class="ensemble-control mix-clear" disabled title="清空所有上擂物件">'+
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m4.8 12.2 8.6-8.6a1.6 1.6 0 0 1 2.3 0l4.7 4.7a1.6 1.6 0 0 1 0 2.3L11 20H8l-3.2-3.2a3.2 3.2 0 0 1 0-4.6ZM8.5 8.5l7 7M11 20h9"/></svg>'+
      '<span class="control-label">一键清空</span></button></div>'+
      '<p class="mix-assignment-hint" role="status" aria-live="polite"></p></div>'+
      '<div class="mix-rack-row">'+groups.slice(0,2).join('')+'</div><div class="mix-rack-row">'+groups.slice(2).join('')+'</div><div class="cycle-track" aria-hidden="true"><i></i></div></div></div>';
    board = studio.querySelector('.mix-board');
    stage = board.querySelector('.mix-stage');
    slots = [...board.querySelectorAll('.mix-slot')];
    figures = slots.map(slot => slot.querySelector('.slot-figure'));
    tiles = [...board.querySelectorAll('.mix-tile')];
    bars = slots.map(slot => slot.querySelector('.queue-for-slot'));
    cycleIndicator = board.querySelector('.cycle-track i');
    pauseButton = board.querySelector('.mix-pause');
    clearButton = board.querySelector('.mix-clear');
    rosterCount = board.querySelector('.roster-status b');
    assignmentHint = board.querySelector('.mix-assignment-hint');
    window.ArenaRecording?.mount(studio,stage);
    if (window.ResizeObserver) {
      const camera = new ResizeObserver(frameScene);
      camera.observe(stage);
    }
    window.addEventListener('resize',frameScene);
    requestAnimationFrame(frameScene);
    studio.addEventListener('pointerdown',down);
    document.addEventListener('pointermove',move);
    document.addEventListener('pointerup',up,true);
    document.addEventListener('pointercancel',cancelPointer);
    window.addEventListener('pointermove',event => { if (event.target === window) move(event); });
    window.addEventListener('pointerup',up,true);
    window.addEventListener('mouseup',mouseUp,true);
    window.addEventListener('blur',() => { cancelGesture(); endNative(); });
    studio.addEventListener('touchstart',touchStart,{passive:true});
    document.addEventListener('touchmove',touchChange,{passive:false});
    document.addEventListener('touchend',touchChange,{passive:false,capture:true});
    document.addEventListener('touchcancel',touchChange);
    studio.addEventListener('dragstart',startNative);
    document.addEventListener('dragover',nativeAt);
    document.addEventListener('drop',nativeAt);
    document.addEventListener('dragend',endNative);
    stage.addEventListener('dragleave',event => {
      if (!event.relatedTarget?.nodeType || !stage.contains(event.relatedTarget)) highlight(-1);
    });
    studio.addEventListener('contextmenu',event=>{ if (event.target.closest('.slot-target,.mix-tile')) event.preventDefault(); });
    studio.addEventListener('click',click);
    window.addEventListener('keydown',keyboard);
    document.addEventListener('visibilitychange',() => {
      if (document.hidden) {
        stopMotion();
      } else {
        startMotion();
      }
    });
    reducedMotion?.addEventListener?.('change',() => {
      if (reducedMotion.matches) {
        figures.forEach((figure,i) => {
          window.ArenaExpressions?.reset(figure);
          if (tracks[i] !== null) window.ArenaStageMotion?.draw(figure,tracks[i],0,0,false,performance.now());
        });
      }
      startMotion();
    });
    render();
    idleBeatOrigin = performance.now();
    startMotion();
  }
  window.StageMixer = Object.freeze({
    mount, sync,
    getState: () => ({tracks:[...tracks],mutes:[...mutes],solo,paused:MixerAudio.isPaused()})
  });
})();

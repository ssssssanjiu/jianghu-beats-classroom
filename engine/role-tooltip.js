(() => {
  'use strict';
  let mounted = false;
  function mount() {
    if (mounted) return true;
    const rack = document.querySelector('#studio .mix-rack');
    if (!rack) return false;
    mounted = true;
    const board = rack.closest('.mix-board');
    rack.querySelectorAll('.mix-tile').forEach(tile => tile.removeAttribute('title'));
    const tip = document.createElement('div');
    tip.id = 'arena-role-tip';
    tip.hidden = true;
    tip.setAttribute('role','tooltip');
    const name = document.createElement('strong'), item = document.createElement('span');
    tip.append(name,item);
    document.body.append(tip);
    let current = null, blocked = null, tap = null, timer = 0, dragging = false, keyboard = true;
    function hide() {
      clearTimeout(timer);
      if (current) current.removeAttribute('aria-describedby');
      current = null;
      tip.hidden = true;
    }
    function show(tile) {
      if (!tile || tile === blocked) { hide(); return; }
      if (tile === current) return;
      hide();
      const role = window.JianghuArt.roles[Number(tile.dataset.id)];
      if (!role) return;
      current = tile;
      name.textContent = role.character;
      item.textContent = role.object;
      tip.hidden = false;
      const r = tile.getBoundingClientRect(), box = tip.getBoundingClientRect(), v = window.visualViewport;
      const x = v?.offsetLeft || 0, y = v?.offsetTop || 0;
      const right = x + (v?.width || document.documentElement.clientWidth);
      const bottom = y + (v?.height || document.documentElement.clientHeight);
      const top = r.top - box.height - 7;
      tip.style.left = Math.round(Math.max(x+8,Math.min(right-box.width-8,r.left+(r.width-box.width)/2)))+'px';
      tip.style.top = Math.round(Math.max(y+8,top>=y+8?top:Math.min(r.bottom+7,bottom-box.height-8)))+'px';
      tile.setAttribute('aria-describedby',tip.id);
    }
    function hit(e) {
      const group = e.target.closest?.('.rack-family');
      if (!group || !rack.contains(group)) return null;
      const tile = e.target.closest('.mix-tile');
      if (tile) return tile;
      // Disabled controls pass pointer events to their row. Hit-test the whole card.
      for (const used of group.querySelectorAll('.mix-tile:disabled')) {
        const r = used.getBoundingClientRect();
        if (e.clientX >= r.left && e.clientX < r.right && e.clientY >= r.top && e.clientY < r.bottom) return used;
      }
      return null;
    }
    function hover(e) {
      if (e.pointerType === 'touch') {
        if (tap && Math.hypot(e.clientX-tap.x,e.clientY-tap.y)>5) tap=null;
        return;
      }
      if (dragging || e.buttons || board?.classList.contains('is-dragging')) { hide(); return; }
      keyboard=false;
      const tile=hit(e);
      if (tile!==blocked) blocked=null;
      show(tile);
    }
    document.addEventListener('pointerover',hover,true);
    document.addEventListener('pointermove',hover,true);
    document.addEventListener('pointerout',e=>{ if (!e.relatedTarget && e.pointerType!=='touch') hide(); },true);
    document.addEventListener('pointerdown',e=>{
      hide(); blocked=null; keyboard=false;
      const tile=hit(e);
      tap=e.pointerType==='touch' && e.isPrimary!==false && tile ? {tile,id:e.pointerId,x:e.clientX,y:e.clientY} : null;
      if (tile?.disabled) e.stopPropagation();
    },true);
    document.addEventListener('pointerup',e=>{
      const t=tap; tap=null;
      if (t && t.id===e.pointerId && !dragging && !board?.classList.contains('is-dragging') && Math.hypot(e.clientX-t.x,e.clientY-t.y)<=5 && hit(e)===t.tile) {
        show(t.tile); timer=setTimeout(hide,1500);
      }
    },true);
    rack.addEventListener('click',e=>{ if (hit(e)?.disabled && !e.target.closest('.mix-tile')) e.stopPropagation(); },true);
    function cancel(){ tap=null; hide(); }
    document.addEventListener('pointercancel',cancel,true);
    document.addEventListener('dragstart',()=>{dragging=true;cancel();},true);
    for(const type of ['dragend','drop']) document.addEventListener(type,()=>{dragging=false;cancel();},true);
    document.addEventListener('keydown',e=>{keyboard=true;if(e.key==='Escape'){blocked=current;cancel();}},true);
    rack.addEventListener('focusin',e=>{if(keyboard){blocked=null;show(e.target.closest('.mix-tile'));}});
    rack.addEventListener('focusout',hide);
    document.addEventListener('scroll',cancel,{capture:true,passive:true});
    window.addEventListener('resize',cancel);
    window.addEventListener('blur',()=>{dragging=false;cancel();});
    window.visualViewport?.addEventListener('resize',cancel);
    window.visualViewport?.addEventListener('scroll',cancel);
    document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel();});
    return true;
  }
  window.ArenaRoleTooltip=Object.freeze({mount});
  function watch(){
    const studio=document.getElementById('studio');
    if(!studio || mount() || typeof MutationObserver!=='function')return;
    const observer=new MutationObserver(()=>{if(mount())observer.disconnect();});
    observer.observe(studio,{childList:true});
  }
  if(document.getElementById('studio'))watch();else document.addEventListener('DOMContentLoaded',watch,{once:true});
})();

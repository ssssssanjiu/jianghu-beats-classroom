(() => {
  'use strict';

  // The rigs use solid SVG paths, group transforms, clips and black/white masks.
  // Cache their vector geometry once and read the live transforms of moving parts.
  function outline(el) {
    if (el.localName === 'path') return new Path2D(el.getAttribute('d'));
    const path = new Path2D();
    if (el.localName === 'circle') {
      path.arc(el.cx.baseVal.value, el.cy.baseVal.value, el.r.baseVal.value, 0, 2*Math.PI);
    } else if (el.localName === 'rect') {
      const rect = [el.x.baseVal.value, el.y.baseVal.value, el.width.baseVal.value, el.height.baseVal.value];
      if (el.rx.baseVal.value) path.roundRect(...rect, el.rx.baseVal.value);
      else path.rect(...rect);
    }
    return path;
  }

  function localMatrix(el) {
    let matrix = new DOMMatrix();
    const transforms = el.transform.baseVal;
    for (let i=0; i<transforms.numberOfItems; i++) matrix = matrix.multiply(transforms.getItem(i).matrix);
    return matrix;
  }

  function compileClip(definition) {
    const positive = new Path2D();
    const holes = [];
    for (const el of definition.children) {
      const transformed = new Path2D();
      transformed.addPath(outline(el), localMatrix(el));
      if (definition.localName === 'mask' && ['black','#000'].includes(el.getAttribute('fill'))) {
        const outside = new Path2D();
        outside.rect(-4096,-4096,8192,8192);
        outside.addPath(transformed);
        holes.push(outside);
      } else positive.addPath(transformed);
    }
    return ctx => {
      ctx.clip(positive, 'evenodd');
      for (const outside of holes) ctx.clip(outside, 'evenodd');
    };
  }

  function palette(color) {
    let hex = color.replace('#','');
    if (color === 'white') hex = 'ffffff';
    if (color === 'black') hex = '000000';
    if (hex.length === 3) hex = hex.replace(/./g, c=>c+c);
    const rgb = [0,2,4].map(i=>parseInt(hex.slice(i,i+2),16));
    const gray = rgb[0]*.2126 + rgb[1]*.7152 + rgb[2]*.0722;
    const saturated = amount=>'rgb('+rgb.map(v=>Math.round(gray+(v-gray)*amount)).join(',')+')';
    return [color, saturated(.65), saturated(.12)];
  }

  function compileRig(svg,images) {
    const clips = new Map();
    for (const definition of svg.querySelectorAll('defs > *')) {
      clips.set('url(#'+definition.id+')', compileClip(definition));
    }
    function compile(el) {
      if (el.localName === 'image') {
        const image = images.get(el.getAttribute('href'));
        const width = el.width.baseVal.value, height = el.height.baseVal.value;
        const scale = Math.min(width/image.naturalWidth,height/image.naturalHeight);
        const w = image.naturalWidth*scale, h = image.naturalHeight*scale;
        return (ctx,mode) => {
          ctx.save();
          if (mode) ctx.filter = mode === 1 ? 'saturate(.65)' : 'grayscale(.88)';
          ctx.drawImage(image,(width-w)/2,height-h,w,h);
          ctx.restore();
        };
      }
      const children = Array.from(el.children).filter(child=>child.localName!=='defs').map(compile);
      const shape = el.localName === 'g' ? null : outline(el);
      const fill = el.getAttribute('fill') || '#000';
      const colors = fill !== 'none' && palette(fill);
      const stroke = el.getAttribute('stroke');
      const strokeColors = stroke && stroke !== 'none' && palette(stroke);
      const width = +(el.getAttribute('stroke-width') || 1);
      const cap = el.getAttribute('stroke-linecap') || 'butt';
      const rule = el.getAttribute('fill-rule') || 'nonzero';
      const clip = clips.get(el.getAttribute('clip-path'));
      const mask = clips.get(el.getAttribute('mask'));
      const moving = el.hasAttribute('data-part') || el.hasAttribute('data-eye');
      const fixed = !moving && el.hasAttribute('transform') ? localMatrix(el) : null;
      const isolated = moving || fixed || clip || mask;
      return (ctx,mode) => {
        if (isolated) ctx.save();
        if (moving) {
          const live = el.transform.baseVal;
          for (let i=0; i<live.numberOfItems; i++) {
            const m = live.getItem(i).matrix;
            ctx.transform(m.a,m.b,m.c,m.d,m.e,m.f);
          }
        } else if (fixed) ctx.transform(fixed.a,fixed.b,fixed.c,fixed.d,fixed.e,fixed.f);
        if (clip) clip(ctx);
        if (mask) mask(ctx);
        if (shape && colors) { ctx.fillStyle=colors[mode]; ctx.fill(shape,rule); }
        if (shape && strokeColors) {
          ctx.strokeStyle=strokeColors[mode]; ctx.lineWidth=width; ctx.lineCap=cap; ctx.stroke(shape);
        }
        for (const draw of children) draw(ctx,mode);
        if (isolated) ctx.restore();
      };
    }
    const parts = Array.from(svg.children).filter(el=>el.localName!=='defs').map(compile);
    const {x,y,width,height} = svg.viewBox.baseVal;
    return (ctx,mode,left,top,w,h) => {
      ctx.save();
      ctx.translate(left,top);
      ctx.scale(w/width,h/height);
      ctx.translate(-x,-y);
      for (const draw of parts) draw(ctx,mode);
      ctx.restore();
    };
  }

  function loadArtwork(element) {
    const url = getComputedStyle(element).backgroundImage.match(/^url\((["']?)(.*)\1\)$/);
    if (!url) throw new Error('擂台画面尚未加载。');
    return loadImage(url[2]);
  }

  function loadImage(url) {
    return new Promise((resolve,reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('录像素材加载失败。'));
      image.src = url;
    });
  }

  async function create(stage) {
    const initial = stage.getBoundingClientRect();
    if (!initial.width || !initial.height) throw new Error('请先进入擂台再开始录像。');
    const canvas = document.createElement('canvas');
    const targetWidth = initial.width >= 800 ? 1600 : 1280;
    const scale = Math.min(1920/initial.width,1080/initial.height,Math.max(targetWidth/initial.width,window.devicePixelRatio || 1));
    canvas.width = Math.max(2,2*Math.round(initial.width*scale/2));
    canvas.height = Math.max(2,2*Math.round(initial.height*scale/2));
    const ctx = canvas.getContext('2d',{alpha:false});
    if (!ctx) throw new Error('浏览器无法绘制录像画面。');
    const background = document.createElement('canvas');
    background.width=canvas.width; background.height=canvas.height;
    const backdrop = background.getContext('2d',{alpha:false});
    const seats = Array.from(stage.querySelectorAll('.mix-slot')).sort((a,b)=>
      +getComputedStyle(a).getPropertyValue('--layer') - +getComputedStyle(b).getPropertyValue('--layer'));
    const shadows = seats.map(seat => seat.querySelector('.ground-shadow'));
    // Start with every declared character image, including those that might
    // enter the stage halfway through a take.
    const images = new Map();
    const prepareImages = Array.from(window.JianghuArt.recordingSources, async url => {
      images.set(url,await loadImage(url));
    });
    const [painting,shadowInk] = await Promise.all([loadArtwork(stage),loadArtwork(shadows[0]),...prepareImages]);
    const rigs = new WeakMap();
    const sprite = document.createElement('canvas');
    sprite.width=sprite.height=1;
    const spriteCtx = sprite.getContext('2d');
    let previousWidth, previousHeight, pixelScale, offsetX, offsetY;
    let disposed=false;

    function paintBackground(bounds) {
      const {width,height}=bounds;
      previousWidth=width; previousHeight=height;
      pixelScale=Math.min(canvas.width/width,canvas.height/height);
      offsetX=(canvas.width-width*pixelScale)/2;
      offsetY=(canvas.height-height*pixelScale)/2;
      backdrop.fillStyle='#24362e'; backdrop.fillRect(0,0,canvas.width,canvas.height);
      backdrop.save();
      backdrop.translate(offsetX,offsetY); backdrop.scale(pixelScale,pixelScale);
      backdrop.beginPath(); backdrop.rect(0,0,width,height); backdrop.clip();
      const css=stage.style;
      const w=parseFloat(css.getPropertyValue('--painting-width')) || width;
      const h=parseFloat(css.getPropertyValue('--painting-height')) || height;
      const y=parseFloat(css.getPropertyValue('--painting-top')) || 0;
      backdrop.imageSmoothingQuality='high';
      backdrop.drawImage(painting,(width-w)/2,y,w,h);
      backdrop.restore();
    }

    function draw() {
      if (disposed) return;
      const bounds=stage.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      if (bounds.width!==previousWidth || bounds.height!==previousHeight) paintBackground(bounds);
      ctx.drawImage(background,0,0);
      ctx.save();
      ctx.beginPath(); ctx.rect(offsetX,offsetY,bounds.width*pixelScale,bounds.height*pixelScale); ctx.clip();
      for (const [i,seat] of seats.entries()) {
        // Use the same translucent artwork, footprint and contact opacity as the live seat.
        const shadow=shadows[i], foot=shadow.getBoundingClientRect();
        ctx.globalAlpha=Number(shadow.style.opacity || 1);
        ctx.drawImage(shadowInk,offsetX+(foot.left-bounds.left)*pixelScale,
          offsetY+(foot.top-bounds.top)*pixelScale,foot.width*pixelScale,foot.height*pixelScale);
        ctx.globalAlpha=1;
        const svg=seat.querySelector('.slot-figure svg');
        if (!svg) continue;
        let rig=rigs.get(svg);
        if (!rig) { rig=compileRig(svg,images); rigs.set(svg,rig); }
        // Includes the same CSS bob, perspective scale and art placement as the live performer.
        const box=svg.getBoundingClientRect();
        const left=offsetX+(box.left-bounds.left)*pixelScale, top=offsetY+(box.top-bounds.top)*pixelScale;
        const w=box.width*pixelScale, h=box.height*pixelScale;
        if (w<=0 || h<=0) continue;
        const waiting=seat.classList.contains('waiting');
        if (!waiting && seat.classList.contains('muted')) {
          // Apply opacity to the whole figure once, preserving opaque overlaps between body and prop.
          const margin=Math.ceil(Math.max(w,h)*.5);
          const sw=Math.ceil(w)+margin*2, sh=Math.ceil(h)+margin*2;
          if (sprite.width<sw) sprite.width=sw;
          if (sprite.height<sh) sprite.height=sh;
          spriteCtx.clearRect(0,0,sw,sh);
          rig(spriteCtx,2,margin,margin,w,h);
          ctx.globalAlpha=.64;
          ctx.drawImage(sprite,0,0,sw,sh,left-margin,top-margin,sw,sh);
          ctx.globalAlpha=1;
        } else rig(ctx,waiting ? 1 : 0,left,top,w,h);
      }
      ctx.restore();
    }

    draw();
    return {canvas,draw,dispose() {
      if (disposed) return;
      disposed=true;
      // The controller stops its capture track before releasing these pixel buffers.
      background.width=sprite.width=canvas.width=1;
      background.height=sprite.height=canvas.height=1;
    }};
  }

  window.ArenaRecordingScene=Object.freeze({create});
})();

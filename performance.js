(() => {
  'use strict';
  const figures = new WeakMap();
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  // The meter captures only a few milliseconds. Smooth its influence on the
  // size of a gesture while keeping the gesture itself on the audio beat.
  const levelResponseMs = 80;

  function bobOnBeat(beat,level,put,bob) {
    const rise = (1-Math.cos(beat*2*Math.PI))/2;
    bob(-5*rise*(.8+.2*level));
  }

  function ribbonDance(beat,level,put,bob,spec) {
    const swing = Math.sin(beat*Math.PI);
    const strength = .8+.2*level;
    const [x,y] = spec.figure?.layers?.find(layer => layer.part==='sleeve')?.pivot || [82,138];
    put('sleeve','rotate('+(12*swing*strength).toFixed(2)+' '+x+' '+y+')');
    bob(-4*(1-Math.cos(beat*Math.PI))*strength);
  }

  function motionFor(id) {
    const spec = window.ClassroomConfig.roles[id];
    if (typeof spec.motion === 'function') return spec.motion;
    if (window.ClassroomMotions && Object.hasOwn(window.ClassroomMotions,spec.motion)) return window.ClassroomMotions[spec.motion];
    if (spec.motion === 'ribbon') return ribbonDance;
    if (spec.motion === 'bob' || spec.figure) return bobOnBeat;
    return window.ArenaMotions[id+1];
  }

  function resetShadow(figure) {
    const shadow = figure.previousElementSibling;
    if (!shadow?.classList.contains('ground-shadow')) return;
    shadow.style.removeProperty('transform');
    shadow.style.removeProperty('opacity');
  }

  function bind(figure, id) {
    const dancer = figure.querySelector('.figure-motion');
    const shadow = figure.parentElement?.querySelector('.ground-shadow');
    const parts = new Map();
    for (const node of figure.querySelectorAll('[data-part]')) {
      const key = node.dataset.part;
      if (!parts.has(key)) parts.set(key, []);
      parts.get(key).push({node, rest:node.getAttribute('transform') || '', last:''});
    }
    let lastHeight = '';
    const pose = {
      id,
      perform:motionFor(id),
      moving:false,
      level:0,
      lastTime:undefined,
      put(key, value) {
        const group = parts.get(key);
        if (!group) return;
        for (const part of group) {
          if (part.last === value) continue;
          part.last = value;
          const transform = value && part.rest ? value + ' ' + part.rest : value || part.rest;
          if (transform) part.node.setAttribute('transform', transform);
          else part.node.removeAttribute('transform');
        }
      },
      bob(height) {
        const next = height.toFixed(2);
        if (next === lastHeight) return;
        lastHeight = next;
        dancer.style.transform = 'translateY(' + next + '%)';
        if (shadow) {
          // The seven spots stay on the stone. Use this performer's actual lift
          // (percent of its own frame) so a small nod casts less change than a leap.
          const lift = Math.max(-.20,Math.min(1,-height/12));
          shadow.style.transform = 'scale('+(1-.33*lift).toFixed(3)+','+(1-.24*lift).toFixed(3)+')';
          shadow.style.opacity = Math.min(1,1-.54*lift).toFixed(3);
        }
      },
      rest() {
        for (const key of parts.keys()) pose.put(key, '');
        dancer.style.removeProperty('transform');
        resetShadow(figure);
        lastHeight = '';
        pose.moving = false;
      }
    };
    figures.set(figure, pose);
    return pose;
  }

  // All performers sample the same audio transport. Each item's gesture has its own beat pattern and pivot.
  function draw(figure, id, beat, level, audible, now) {
    const pose = figures.get(figure);
    const current = pose && pose.id === id ? pose : bind(figure, id);
    if (!audible || reduced?.matches) {
      if (current.moving) current.rest();
      return;
    }
    const perform = current.perform;
    if (!perform) return;
    const elapsed = now - current.lastTime;
    if (current.moving && elapsed >= 0) {
      current.level += (level - current.level) * -Math.expm1(-elapsed / levelResponseMs);
    } else {
      current.level = level;
    }
    current.lastTime = now;
    perform(beat,current.level,current.put,current.bob,window.ClassroomConfig.roles[id]);
    current.moving = true;
  }

  window.ArenaStageMotion = Object.freeze({draw,bind,resetShadow});
})();

(() => {
  'use strict';

  const faces = new WeakMap();
  // Seven different beats in the two-bar phrase. Each eye closes slightly
  // faster than it opens; the two eyes are just a few milliseconds apart.
  const idleBeats = [.5, 3.5, 2.25, 6.5, 5.5, 4.5, 1.5];

  // Approach and release times are measured in beats on the prop's own clock.
  const strike = [.15, .32], nod = [.23, .43], sweep = [.33, .56], hold = [.42, .72];
  function cue(every, peak, timing, leftHeight, rightHeight, glance = 0, tilt = 0) {
    return {every, peak, approach:timing[0], release:timing[1], leftHeight, rightHeight, glance, tilt};
  }
  // Height is relative to the drawn eye. A value over one widens an eye;
  // unequal heights wink or squint. Peaks follow the gestures in the two choreographies.
  const cues = [
    cue(2, .18, nod,    .16, .70, -.7),         // Tip of the straw hat
    cue(2, .09, strike, .22, .29,  0, -.08),   // Drum strike
    cue(2, .25, nod,    .45, .64,  1.1, -.11), // Headband changes direction
    cue(2, .59, strike, .68, .14, -.8),         // Second clack of the woodblocks
    cue(2, .50, sweep, 1.13, .55,  1.5),        // Flag reaches the end of its swing
    cue(2, .88, nod,    .13, .41, -.7, .09),    // Fan folds shut
    cue(2, .70, sweep,  .72, .24,  1.2),        // Satchel swings out
    cue(2, .18, strike, .16, .18,  0, .06),     // Gong impact
    cue(2, .09, nod,    .43, .43,  0, -.14),   // Mechanism locks in place
    cue(2, 1,   hold,   .15, .38, -.8, .08),    // Gourd raised to drink
    cue(2, .15, nod,    .48, .26,  1.2),        // Scarf catches the wind
    cue(2, .31, strike,1.14, .40,  1.5),        // Joystick snaps across
    cue(4, .86, sweep,  .51, .16, -.6, -.08),   // Fox mask nod
    cue(2, 1.70,strike, .23, .33,  0, -.11),   // Seal lands
    cue(2, .50, nod,    .20,1.07, -.7, .09),    // Round spectacles twist
    cue(2, .43, strike, .12, .63,  1.1),        // Cap flick
    cue(4, 1.10,sweep,  .63,1.16,  1.3, -.07),  // Banner lifts
    cue(4, 2.50,hold,  1.14, .33, -.6),         // Eyes peer over slipping spectacles
    cue(4, 2,   hold,   .26, .32, -.7, .10),    // Cape opens on a held note
    cue(2, .50, nod,    .65, .22,  1.1)         // Sunglasses tip to the echo
  ];

  function pulse(beat, every, peak, approach, release) {
    const offset = beat-peak;
    const age = offset-every*Math.floor(offset/every);
    const u = age < release ? 1 - age/release : 1 - (every-age)/approach;
    return u > 0 ? u*u*(3-2*u) : 0;
  }

  function bind(figure) {
    const eyes = Array.from(figure.querySelectorAll('[data-eye]'), node => {
      const [x,y] = node.getAttribute('data-pivot').trim().split(/[ ,]+/).map(Number);
      return {node, x, y, right:node.getAttribute('data-eye')==='right',
        rest:node.getAttribute('transform') || '', last:''};
    });
    faces.set(figure,eyes);
    return eyes;
  }

  function put(eye, transform) {
    if (eye.last === transform) return;
    eye.last = transform;
    if (transform) {
      // A rest transform, if supplied by the artwork, owns the local coordinate system.
      eye.node.setAttribute('transform',eye.rest ? eye.rest+' '+transform : transform);
    } else if (eye.rest) eye.node.setAttribute('transform',eye.rest);
    else eye.node.removeAttribute('transform');
  }

  function reset(figure) {
    const eyes = faces.get(figure);
    if (eyes) for (const eye of eyes) put(eye,'');
  }

  function draw(figure,id,seatIndex,beat,audible) {
    const eyes = faces.get(figure) || bind(figure);
    const expression = audible && id !== null ? cues[id] : null;
    const peak = idleBeats[seatIndex];
    const emphasis = expression ?
      pulse(beat,expression.every,expression.peak,expression.approach,expression.release) : 0;
    for (const eye of eyes) {
      const blinkBeat = beat - (eye.right ? .018 : 0);
      let blink = pulse(blinkBeat,8,peak,.14,.24);
      if (seatIndex === 5) blink = Math.max(blink,.85*pulse(blinkBeat,8,peak+.57,.11,.20));
      if (!emphasis && !blink) { put(eye,''); continue; }
      const posedHeight = expression ? (eye.right ? expression.rightHeight : expression.leftHeight) : 1;
      const height = (1+(posedHeight-1)*emphasis)*(1-.925*blink);
      const width = 1+(1-height)*.05;
      const tilt = (expression?.tilt || 0)*emphasis*(eye.right ? -1 : 1);
      const dx = eye.x*(1-width)+(expression?.glance || 0)*emphasis;
      const dy = eye.y*(1-height)-eye.x*tilt;
      put(eye,'matrix('+width.toFixed(3)+' '+tilt.toFixed(3)+' 0 '+height.toFixed(3)+' '+dx.toFixed(2)+' '+dy.toFixed(2)+')');
    }
  }

  window.ArenaExpressions = Object.freeze({bind,draw,reset});
})();

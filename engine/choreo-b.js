(() => {
  'use strict';
  const motions = window.ArenaMotions || (window.ArenaMotions = {});
  const round = n => Math.round(n * 100) / 100;
  const wave = (beat, span = 1, phase = 0) => Math.sin(Math.PI * 2 * (beat / span + phase));
  const swell = (beat, span, phase = 0) => (1 - Math.cos(Math.PI * 2 * (beat / span + phase))) / 2;
  const energy = level => .72 + .28 * Math.max(0, Math.min(1, level));
  const t = (x, y) => 'translate(' + round(x) + ' ' + round(y) + ')';
  const r = (a, x, y) => 'rotate(' + round(a) + ' ' + x + ' ' + y + ')';
  const scaleValue = value => Math.round(value * 10000) / 10000;
  const scaleAt = (sx, sy, x, y) => t(x, y) + ' scale(' + scaleValue(sx) + ' ' + scaleValue(sy) + ') ' + t(-x, -y);

  // Keep the same velocity on both sides of a passing pose, including at the loop seam.
  // Holds and reversals still ease to rest. Compute the tangents once at startup.
  function loopPose(keys) {
    const count = keys.length - 1;
    const span = keys[count][0];
    const slopes = keys.slice(0, count).map(([time, value], i) =>
      (keys[i + 1][1] - value) / (keys[i + 1][0] - time));
    const tangents = slopes.map((next, i) => {
      const prev = slopes[(i + count - 1) % count];
      return prev * next > 0 ? 2 * prev * next / (prev + next) : 0;
    });
    return beat => {
      let phase = beat % span;
      if (phase < 0) phase += span;
      let i = 0;
      while (i < count - 1 && phase > keys[i + 1][0]) i++;
      const [start, from] = keys[i], [end, to] = keys[i + 1];
      const width = end - start;
      const f = (phase - start) / width, inv = 1 - f;
      return from + (to - from) * f * f * (3 - 2 * f)
        + width * f * inv * (inv * tangents[i] - f * tangents[(i + 1) % count]);
    };
  }

  const joystick = loopPose([[0,-1],[.31,1],[.62,.84],[1.02,-.6],[1.42,-1],[2,-1]]);
  const maskNod = loopPose([[0,0],[.52,-.35],[.86,1],[1.22,.82],[1.68,-.48],[2.15,0],[2.85,.27],[3.43,-.16],[4,0]]);
  const charmLift = loopPose([[0,0],[.17,0],[.65,.82],[1.24,1],[1.49,1],[1.69,0],[1.80,.13],[2,0]]);
  const charmImpact = loopPose([[0,0],[1.51,0],[1.70,1],[1.92,.1],[2,0]]);
  const capSnap = loopPose([[0,0],[.24,.19],[.43,1],[.76,.73],[1.09,0],[1.29,-.18],[2,0]]);
  const flagLift = loopPose([[0,0],[.7,-.33],[1.10,1],[1.5,.76],[2.0,.5],[2.5,.57],[3.25,-.12],[4,0]]);
  const glassesSlip = loopPose([[0,0],[.9,.40],[1.9,1],[2.55,1],[2.84,-.16],[3.2,0],[4,0]]);
  const glassesTip = loopPose([[0,0],[.27,.85],[.50,1],[.75,.20],[1,.06],[1.48,.30],[2,0]]);

  motions[11] = (beat, level, set, bob) => {
    const a = energy(level), wind = wave(beat, 2), flick = wave(beat, 1, .1) * a;
    bob(-12*swell(beat,2)*a);
    set('detail',r(23*flick+5*wind,69,48));
  };
  motions[12] = (beat, level, set, bob) => {
    const a=energy(level), lean=wave(beat,2), toggle=joystick(beat);
    bob(-6.8*swell(beat,1,.16)*a);
    set('prop',t(-1.6*lean,2*swell(beat,1))+' '+r(-2.2*lean,149,139));
    set('detail',r(32*toggle*a,121,108));
    const screen = .7 + 1.1*swell(beat,.5);
    set('accent',scaleAt(screen,screen,139,65));
  };
  motions[13] = (beat, level, set, bob) => {
    const a = energy(level);
    const nod = maskNod(beat);
    bob((-4*swell(beat,2)-3.5*swell(beat,1))*a);
    // The temple stays attached to the left cheek as the fox mask nods.
    set('prop',r(7*nod*a,71,68));
  };
  motions[14] = (beat, level, set, bob) => {
    const a=energy(level), lift=charmLift(beat);
    const impact=charmImpact(beat);
    // The body keeps breathing through the two holds and settles as the seal lands.
    const breath = 3 * swell(beat,2,.135);
    bob((-8.3*lift+1.6*impact-breath)*a);
    set('prop',t(-4*lift*a,-31*lift*a)+' '+r(-20*lift*a,54,133)+' '+scaleAt(1+.095*impact,1-.12*impact,58,153));
  };
  motions[15] = (beat, level, set, bob) => {
    const a=energy(level), twist=wave(beat,2)*a, pop=swell(beat,1);
    bob(-8.4*pop*a);
    set('prop',t(2.2*twist,-4.3*pop*a)+' '+r(13.5*twist,104,86));
  };
  motions[16] = (beat, level, set, bob) => {
    const a=energy(level), snap=capSnap(beat)*a;
    bob(-8*swell(beat,1)*a-2*snap);
    set('prop',t(2.5*snap,-8*snap)+' '+r(13*snap,133,53));
  };
  motions[17] = (beat, level, set, bob) => {
    const a=energy(level), lift=flagLift(beat)*a;
    const step=swell(beat,1);
    const march=wave(beat,2)*a;
    bob(-5.3*step*a-4*lift);
    set('prop',t(2*lift,-4*lift-2*step)+' '+r(2*lift-5*march,47,139)+' '+scaleAt(.98-.08*lift,.83+.14*lift,47,139));
    set('detail',t(1.3*lift,-1.8*step)+' '+r(3*lift,41,27));
  };
  motions[18] = (beat, level, set, bob) => {
    const a=energy(level), slip=glassesSlip(beat)*a;
    bob(-6.5*swell(beat,4)*a-2.1*swell(beat,1)*a);
    set('prop',t(1.1*slip,15.5*slip)+' '+r(6.2*slip,109,53));
  };
  motions[19] = (beat, level, set, bob) => {
    const flare=swell(beat,4)*energy(level);
    bob(-9*flare);
    set('detail',r(-29*flare,115,61)+' '+scaleAt(1+.13*flare,1-.14*flare,115,61));
  };
  motions[20] = (beat, level, set, bob) => {
    const a=energy(level), tip=glassesTip(beat)*a;
    const echo=swell(beat,1,.03)*a;
    bob(-5.7*echo-2.4*tip);
    set('prop',t(1.8*tip,-7*tip)+' '+r(-10*tip,57,84));
    set('accent',t(10*echo,-2.4*tip)+' '+scaleAt(.78+.43*echo,.76+.48*echo,160,38));
  };
})();

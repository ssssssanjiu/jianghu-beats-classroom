(() => {
  'use strict';
  const motions = window.ArenaMotions ||= {};
  const wave = t => Math.sin(t * Math.PI * 2);
  const kick = t => {
    // Anticipate contact, then let the prop rebound over the rest of the beat.
    // The two strokes meet with zero velocity and acceleration, including at wrap.
    const phase = t + .14 - Math.floor(t + .14);
    const stroke = phase < .32 ? phase / .32 : (1 - phase) / .68;
    return stroke ** 3 * (10 + stroke * (6 * stroke - 15));
  };
  const n = value => Number(value.toFixed(3));
  const rotate = (degrees,x,y) => 'rotate('+n(degrees)+' '+x+' '+y+')';
  const shift = (x,y) => 'translate('+n(x)+' '+n(y)+')';
  const scaleAt = (sx,sy,x,y) => 'translate('+x+' '+y+') scale('+n(sx)+' '+n(sy)+') translate('+(-x)+' '+(-y)+')';
  const gain = level => .72 + .28*Math.sqrt(Math.min(1, Math.max(0, level)));
  const swell = t => (1 - Math.cos(2 * Math.PI * t)) / 2;

  motions[1] = (beat,level,set,bob) => {
    const a=gain(level), bounce=kick(beat), step=wave(beat/2);
    bob(-11*swell(beat)*a);
    set('prop',shift(0,-12*a*bounce)+' '+rotate((-4+12*step)*a,105,58));
  };
  motions[2] = (beat,level,set,bob) => {
    const a=gain(level), hit=kick(beat*2);
    bob((-6*swell(beat)+2*hit)*a);
    set('prop',rotate((-7+20*hit)*a,104,111));
    set('detail',scaleAt(1+.075*a*hit,1-.28*a*hit,132,101));
  };
  motions[3] = (beat,level,set,bob) => {
    const a=gain(level);
    bob(-6*swell(beat)*a);
    set('prop',shift(0,2.2*a*wave(beat))+' '+rotate(3.5*a*wave(beat/2),112,58));
    set('detail',rotate(28*a*wave(beat),52,61));
  };
  motions[4] = (beat,level,set,bob) => {
    const a=gain(level), clack=kick(beat*2);
    bob(-6.8*swell(beat)*a);
    set('prop',rotate((-7+24*clack)*a,78,133));
    set('detail',rotate((6-23*clack)*a,78,133));
  };
  motions[5] = (beat,level,set,bob) => {
    const a=gain(level), swing=wave(beat/2);
    bob(-6*swell(beat/2+.14)*a);
    set('prop',rotate(17*a*swing,56,123));
    set('detail','translate(20 37) skewY('+n(16*a*wave(beat/2+.15))+') scale('+n(1-.10*a*(1+swing))+' 1) translate(-20 -37)');
  };
  motions[6] = (beat,level,set,bob) => {
    const a=gain(level), fold=a*(1-swell(beat+.12));
    const pinX=62.25, pinY=149.15;
    bob(-7.5*swell(beat/2-.08)*a);
    set('prop',rotate(16*a*wave(beat/2-.08),pinX,pinY));
    set('detail',scaleAt(1-.34*fold,1+.045*fold,pinX,pinY));
  };
  motions[7] = (beat,level,set,bob) => {
    const a=gain(level);
    bob(-8*swell(beat)*a);
    set('prop',rotate(18*a*wave(beat/2-.10),122,106));
  };
  motions[8] = (beat,level,set,bob) => {
    const a=gain(level), hit=kick(beat), ring=wave(3*beat)*hit;
    bob(-8*swell(beat)*a);
    set('prop',rotate((15*wave(beat/2)+9*ring)*a,41,49));
    set('detail',scaleAt(1-.17*a*hit,1+.07*a*hit,42,121));
  };
  motions[9] = (beat,level,set,bob) => {
    const a=gain(level), lock=kick(beat*2), turn=Math.tanh(2.7*wave(beat/2));
    bob((-4.7*swell(beat)-2*lock)*a);
    set('prop',shift(0,-5*a*lock)+' '+rotate(5*a*turn,103,56));
    set('detail',rotate((-6+19*lock)*a,102,53));
  };
  motions[10] = (beat,level,set,bob) => {
    const a=gain(level), lift=swell(beat/2);
    bob(-6.4*swell(beat/2+.14)*a);
    const tilt=shift(4*a*lift,-8*a*lift)+' '+rotate(-33*a*lift,52,38);
    set('prop',tilt); set('detail',tilt);
  };
})();

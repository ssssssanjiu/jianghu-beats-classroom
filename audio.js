/* Shared eight-beat transport for the classroom sound collection. */
(() => {
  'use strict';

  const partCount = 20;
  const slotCount = 7;
  const beatMs = 60000 / 95;
  const cycleSeconds = 8 * beatMs / 1000;
  const parts = new Map();
  const slots = Array(slotCount).fill(null);
  let context, master, output, monitor, preload;
  let monitorMuted = false;
  let origin = null;
  let paused = false;
  let stateChange = null;

  function makeGraph() {
    if (context) return;
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) throw new Error('浏览器未提供 Web Audio');
    context = new Audio();
    master = context.createGain();
    master.gain.value = .85;
    const compressor = context.createDynamicsCompressor();
    compressor.threshold.value = -15;
    compressor.knee.value = 9;
    compressor.ratio.value = 3.6;
    compressor.attack.value = .005;
    compressor.release.value = .16;
    output = context.createGain();
    output.gain.value = .94;
    monitor = context.createGain();
    monitor.gain.value = monitorMuted ? 0 : 1;
    master.connect(compressor);
    compressor.connect(output);
    output.connect(monitor);
    monitor.connect(context.destination);
  }

  function setMonitorMuted(value) {
    monitorMuted = Boolean(value);
    if (monitor) monitor.gain.setTargetAtTime(monitorMuted ? 0 : 1, context.currentTime, .008);
  }

  async function createRecordingAudio() {
    makeGraph();
    const Audio = window.AudioContext || window.webkitAudioContext;
    // Transport pauses by suspending the game clock. A separate running context
    // keeps the recorder supplied with stereo silence for that part of the video.
    const recording = new Audio({sampleRate:context.sampleRate});
    let tap, input, destination, silence;
    let connected = false;
    let disposed = false;
    function dispose() {
      if (disposed) return;
      disposed = true;
      if (connected) output.disconnect(tap);
      input?.disconnect();
      silence?.disconnect();
      for (const node of [tap,destination]) {
        node?.stream.getTracks().forEach(track => track.stop());
      }
      recording.close().catch(() => {});
    }
    try {
      tap = context.createMediaStreamDestination();
      input = recording.createMediaStreamSource(tap.stream);
      destination = recording.createMediaStreamDestination();
      silence = recording.createConstantSource();
      silence.offset.value = 0;
      silence.connect(destination);
      silence.start();
      input.connect(destination);
      output.connect(tap);
      connected = true;
      await recording.resume();
      return {stream:destination.stream,dispose};
    } catch (error) {
      dispose();
      throw error;
    }
  }

  async function readAudio(path) {
    if (typeof path !== 'string' || !path.trim()) throw new Error('声音素材路径为空。');
    const url = window.ClassroomAssets?.[path] || path;
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error('HTTP ' + response.status);
      return await context.decodeAudioData(await response.arrayBuffer());
    } catch (error) {
      throw new Error('无法读取声音素材 ' + path + '。请检查路径和音频格式。', {cause:error});
    }
  }

  async function loadPart(id) {
    const audio = window.ClassroomConfig.roles[id].audio;
    const paths = Array.isArray(audio) ? audio : [audio];
    if (!paths.length) throw new Error('第 ' + (id+1) + ' 个角色缺少声音素材。');
    const takes = await Promise.all(paths.map(readAudio));
    // Each file occupies eight beats. Short takes leave silence; long takes end at beat eight.
    const frames = Math.round(context.sampleRate * cycleSeconds);
    const channels = Math.min(2,Math.max(...takes.map(take => take.numberOfChannels)));
    const buffer = context.createBuffer(channels, frames * takes.length, context.sampleRate);
    takes.forEach((take, index) => {
      for (let channel = 0; channel < channels; channel++) {
        const input = take.getChannelData(Math.min(channel, take.numberOfChannels - 1));
        const start = frames * index;
        const output = buffer.getChannelData(channel);
        const length = Math.min(input.length, frames);
        output.set(input.subarray(0, length), start);
        // A tiny fade also keeps a cut or untrimmed classroom recording from clicking at the seam.
        const fade = Math.min(Math.round(context.sampleRate * .002), Math.floor(length/2));
        for (let n=0; n<fade; n++) {
          output[start+n] *= n/fade;
          output[start+length-1-n] *= n/fade;
        }
      }
    });
    parts.set(id, {buffer, duration: takes.length * cycleSeconds});
  }

  // Suspend the audio clock itself: active sources keep their playheads and
  // queued sources keep their scheduled entrances. Serialize quick reversals.
  function applyTransport() {
    if (stateChange) return stateChange;
    if (!context) return Promise.resolve();
    const desired = paused;
    if (context.state === (desired ? 'suspended' : 'running')) return Promise.resolve();
    const pending = desired ? context.suspend() : context.resume();
    stateChange = pending.then(() => {
      stateChange = null;
      if (paused !== desired) return applyTransport();
    }, error => {
      stateChange = null;
      if (paused !== desired) return applyTransport();
      paused = slots.some(Boolean) && context.state !== 'running';
      throw error;
    });
    return stateChange;
  }

  function resume() {
    return paused ? Promise.resolve() : applyTransport();
  }

  function setPaused(value) {
    paused = value;
    return applyTransport();
  }

  async function start(version = 8, onProgress) {
    if (version !== 8) throw new RangeError('此课堂版使用八拍循环。');
    makeGraph();
    // Resume synchronously from the user's activation before starting asynchronous decoding.
    const resumed = resume();
    onProgress?.(parts.size, partCount);
    if (!preload) {
      preload = (async () => {
        for (let id = 0; id < partCount; id++) {
          if (parts.has(id)) continue;
          await loadPart(id);
          onProgress?.(parts.size, partCount);
        }
      })().catch(error => {
        preload = null;
        throw error;
      });
    }
    await Promise.all([resumed, preload]);
    return true;
  }

  function retire(strip, now) {
    if (!strip) return;
    strip.gain.gain.cancelScheduledValues(now);
    if (paused) {
      strip.gain.gain.setValueAtTime(0, now);
      strip.source.stop(now);
      return;
    }
    strip.gain.gain.setTargetAtTime(0, now, .006);
    strip.source.stop(now + .036);
  }

  function startPart(id, muted, when, first) {
    const {buffer, duration} = parts.get(id);
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.loopEnd = buffer.duration;
    // Account for the fractional sample at the exact 95 BPM loop length.
    source.playbackRate.value = buffer.duration / duration;
    const gain = context.createGain();
    gain.gain.value = muted ? 0 : 1;
    const meter = context.createAnalyser();
    meter.fftSize = 256;
    const waveform = new Float32Array(meter.fftSize);
    source.connect(gain);
    gain.connect(meter);
    meter.connect(master);
    source.onended = () => { source.disconnect(); gain.disconnect(); meter.disconnect(); };
    // Joining on the second two-bar cycle enters the B take of an alternating phrase.
    const offset = ((when - origin) % duration + duration) % duration;
    source.start(when, offset * source.playbackRate.value);
    return {id, source, gain, meter, waveform, muted, queued: first ? 0 : when};
  }

  function setTracks(ids, mutes = []) {
    if (parts.size !== partCount) return;
    const now = context.currentTime;
    const first = origin === null;
    if (first) origin = now + .012;
    const turn = now < origin ? 0 : Math.floor((now - origin) / cycleSeconds) + 1;
    const when = origin + turn * cycleSeconds;
    for (let i = 0; i < slotCount; i++) {
      const id = parts.has(ids[i]) ? ids[i] : null;
      const muted = Boolean(mutes[i]);
      const strip = slots[i];
      if ((strip?.id ?? null) !== id) {
        retire(strip, now);
        slots[i] = id === null ? null : startPart(id, muted, when, first);
      } else if (strip && strip.muted !== muted) {
        strip.muted = muted;
        strip.gain.gain.cancelScheduledValues(now);
        strip.gain.gain.setTargetAtTime(muted ? 0 : 1, now, .01);
      }
    }
    if (!slots.some(Boolean)) origin = null;
  }

  function pendingSlots() {
    return slots.map(strip => Boolean(strip && strip.queued > context.currentTime + .002));
  }

  function levels() {
    return slots.map(strip => {
      if (!strip || strip.muted || context.state !== 'running' || strip.queued > context.currentTime) return 0;
      strip.meter.getFloatTimeDomainData(strip.waveform);
      let power = 0;
      for (const sample of strip.waveform) power += sample * sample;
      return Math.min(1, Math.sqrt(power / strip.waveform.length) * 5.4);
    });
  }

  function cycleProgress() {
    return origin === null ? 0 : (Math.max(0, context.currentTime - origin) / cycleSeconds) % 1;
  }

  window.MixerAudio = Object.freeze({start, resume, setPaused, isPaused:() => paused, setTracks, pendingSlots, levels, cycleProgress, beatMs, createRecordingAudio, setMonitorMuted});
})();

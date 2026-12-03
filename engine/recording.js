(() => {
  'use strict';
  const fps = 30;
  const formats = ['video/mp4;codecs=avc1,mp4a.40.2','video/webm;codecs=vp8,opus','video/mp4','video/webm'];

  function makeRecorder(stream) {
    for (const mimeType of formats) {
      if (!MediaRecorder.isTypeSupported(mimeType)) continue;
      try {
        return new MediaRecorder(stream,{mimeType,videoBitsPerSecond:6000000,audioBitsPerSecond:160000});
      } catch { /* An installed encoder may not accept this combination of tracks. */ }
    }
    return new MediaRecorder(stream);
  }

  function recordingName(date,type) {
    const pad = value => String(value).padStart(2,'0');
    const day = [date.getFullYear(),pad(date.getMonth()+1),pad(date.getDate())].join('-');
    const time = [date.getHours(),date.getMinutes(),date.getSeconds()].map(pad).join('-');
    return '江湖有拍_'+day+'_'+time+(type.includes('mp4') ? '.mp4' : '.webm');
  }

  function mount(studio,stage) {
    let take = null, lastURL = '';
    const ui = ArenaRecordingUI.mount(studio,{
      start, stop, previewAudible: value => MixerAudio.setMonitorMuted(value)
    });
    if (!window.MediaRecorder || !window.HTMLCanvasElement?.prototype.captureStream ||
        !window.MediaStream || !MixerAudio.createRecordingAudio) {
      ui.setState('unsupported','当前浏览器无法录制擂台，可用新版 Safari、Chrome 或 Edge 打开。');
      return;
    }

    function release(t) {
      cancelAnimationFrame(t.frame);
      t.video?.getTracks().forEach(track => track.stop());
      t.audio?.dispose();
      t.scene?.dispose();
    }

    function frame(t,now) {
      if (take !== t || t.stopping) return;
      try {
        if (now >= t.nextFrame) {
          t.scene.draw(now);
          t.nextFrame = now + 1000/fps - (now-t.nextFrame) % (1000/fps);
        }
        const seconds = Math.floor((now-t.started)/1000);
        if (seconds !== t.seconds) {
          t.seconds = seconds;
          ui.setElapsed(seconds);
        }
        t.frame = requestAnimationFrame(time => frame(t,time));
      } catch {
        t.error = '录制画面中断，请重新录制。';
        stop();
      }
    }

    async function finish(t) {
      if (take !== t || t.finishing) return;
      t.finishing = true;
      const elapsed = (t.ended ?? performance.now())-t.started;
      release(t);
      ui.setElapsed(Math.floor(elapsed/1000));
      ui.setState('stopping');
      try {
        if (t.error || !t.chunks.length) throw new Error();
        const type = t.chunks[0].type || t.recorder.mimeType;
        const raw = new Blob(t.chunks,{type});
        t.chunks.length = 0;
        const video = await ArenaRecordingFile.finalize(raw,elapsed);
        const url = URL.createObjectURL(video);
        const previous = lastURL;
        lastURL = url;
        ui.showResult({url,filename:recordingName(t.date,type)});
        if (previous) URL.revokeObjectURL(previous);
      } catch {
        ui.showError(t.error || '这次未能生成视频，请重新录制。');
      } finally {
        take = null;
      }
    }

    async function start() {
      if (take) return;
      const t = take = {chunks:[],frame:0,seconds:0,date:new Date()};
      ui.setState('starting');
      try {
        // Start the audio branch within the user's click, before waiting for artwork.
        const [audio,scene] = await Promise.allSettled([
          MixerAudio.createRecordingAudio(),ArenaRecordingScene.create(stage)
        ]);
        t.audio = audio.value;
        t.scene = scene.value;
        if (audio.status === 'rejected') throw audio.reason;
        if (scene.status === 'rejected') throw scene.reason;
        if (document.hidden) throw new Error();
        t.video = t.scene.canvas.captureStream(fps);
        const [picture] = t.video.getVideoTracks(), [sound] = t.audio.stream.getAudioTracks();
        if (!picture || !sound) throw new Error();
        t.recorder = makeRecorder(new MediaStream([picture,sound]));
        t.recorder.ondataavailable = event => { if (event.data.size) t.chunks.push(event.data); };
        t.recorder.onstop = () => finish(t);
        t.recorder.onerror = () => {
          t.error = '浏览器未能完成这次录像，请重新录制。';
          stop();
        };
        t.recorder.start(1000);
        t.started = t.nextFrame = performance.now();
        ui.setState('recording');
        ui.setElapsed(0);
        frame(t,t.started);
      } catch {
        release(t);
        take = null;
        ui.showError('录像未能开始。请再试一次，或用新版 Safari、Chrome 或 Edge 打开。');
      }
    }

    function stop() {
      const t = take;
      if (!t?.recorder || t.stopping || t.finishing) return;
      t.stopping = true;
      t.ended = performance.now();
      cancelAnimationFrame(t.frame);
      ui.setState('stopping');
      if (t.recorder.state !== 'inactive') t.recorder.stop();
      // When the encoder stops itself, its final dataavailable precedes onstop.
    }

    // Hidden tabs throttle animation frames. Finish this take while it still has picture and sound.
    document.addEventListener('visibilitychange',() => { if (document.hidden) stop(); });
    window.addEventListener('pagehide',() => {
      stop();
      MixerAudio.setMonitorMuted(false);
    });
  }

  window.ArenaRecording = Object.freeze({mount});
})();

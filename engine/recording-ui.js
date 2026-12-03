(() => {
  'use strict';

  const replayIcon = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="m10 9 5 3-5 3z" fill="currentColor" stroke="none"/></svg>';
  const closeIcon = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="m6 6 12 12M18 6 6 18"/></svg>';
  const saveIcon = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12m-4-4 4 4 4-4M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/></svg>';

  function mount(studio,callbacks) {
    const controls = studio.querySelector('.ensemble-controls');
    const record = document.createElement('button');
    record.type = 'button';
    record.className = 'ensemble-control mix-record';
    record.innerHTML = '<span class="recording-mark" aria-hidden="true"></span><span class="recording-label">录制视频</span><time class="mix-record-time" aria-hidden="true" hidden>00:00</time>';
    controls.insertBefore(record,controls.querySelector('.mix-clear'));
    const label = record.querySelector('.recording-label');
    const clock = record.querySelector('time');

    const replay = document.createElement('button');
    replay.type = 'button';
    replay.className = 'ensemble-control mix-record-replay';
    replay.innerHTML = replayIcon+'<span>回看</span>';
    replay.setAttribute('aria-label','回看上次录像');
    replay.title = '回看上次录像';
    replay.hidden = true;
    controls.append(replay);

    const notice = document.createElement('div');
    notice.className = 'recording-error';
    notice.hidden = true;
    notice.innerHTML = '<span role="status" aria-live="polite" id="arena-recording-error"></span><button type="button" class="recording-dismiss" aria-label="关闭录像提示">'+closeIcon+'</button>';
    controls.closest('.rack-head').after(notice);
    const noticeText = notice.querySelector('span');
    const dismiss = notice.querySelector('button');

    const dialog = document.createElement('dialog');
    dialog.className = 'recording-dialog';
    dialog.setAttribute('aria-labelledby','arena-recording-title');
    dialog.setAttribute('aria-modal','true');
    dialog.innerHTML = '<header class="recording-dialog-head"><h2 id="arena-recording-title">演奏回看</h2><button type="button" class="recording-close" aria-label="关闭回看" autofocus>'+closeIcon+'</button></header>'+
      '<video class="recording-preview" aria-label="本场演奏录像" controls playsinline preload="auto"></video>'+
      '<p class="recording-preview-error" role="status" hidden>当前浏览器无法回放这段录像，可保存后播放。</p>'+
      '<footer class="recording-dialog-foot"><span class="recording-duration"></span><a class="recording-save" download>'+saveIcon+'保存视频</a></footer>';
    document.body.append(dialog);
    const video = dialog.querySelector('video');
    const save = dialog.querySelector('.recording-save');
    const duration = dialog.querySelector('.recording-duration');
    const previewError = dialog.querySelector('.recording-preview-error');
    const closeButton = dialog.querySelector('.recording-close');
    let state = 'idle', elapsed = 0, returnFocus = record, previewPlaying = false, audible = false;

    function formatTime(seconds) {
      const total = Math.max(0,Math.floor(seconds));
      return String(Math.floor(total/60)).padStart(2,'0')+':'+String(total%60).padStart(2,'0');
    }

    function setElapsed(seconds) {
      if (!Number.isFinite(seconds)) return;
      elapsed = seconds;
      clock.textContent = formatTime(seconds);
    }

    function setState(next,message) {
      state = next;
      const busy = next === 'starting' || next === 'stopping';
      const recording = next === 'recording';
      record.dataset.state = next;
      record.disabled = busy || next === 'unsupported';
      record.setAttribute('aria-busy',String(busy));
      clock.hidden = !recording;
      replay.disabled = next !== 'idle' && next !== 'unsupported';
      if (next === 'starting') setElapsed(0);
      label.textContent = ({starting:'准备中',recording:'停止录制',stopping:'生成视频中'})[next] || '录制视频';
      record.setAttribute('aria-label',label.textContent);
      record.title = recording ? '停止录制并回看' : '录下擂台画面与合奏声';
      notice.hidden = next !== 'unsupported';
      dismiss.hidden = next === 'unsupported';
      if (next === 'unsupported') {
        noticeText.textContent = message || '当前浏览器无法录制视频。';
        record.setAttribute('aria-describedby',noticeText.id);
      } else {
        record.removeAttribute('aria-describedby');
      }
    }

    function showError(message) {
      setState('idle');
      notice.hidden = false;
      noticeText.textContent = message || '录像未能完成，请再试一次。';
    }

    function syncAudible() {
      const next = previewPlaying && dialog.hasAttribute('open') && !video.paused && !video.muted && video.volume > 0;
      if (next !== audible) {
        audible = next;
        callbacks.previewAudible?.(next);
      }
    }

    function showReplay(trigger) {
      if (dialog.hasAttribute('open') || replay.hidden) return;
      returnFocus = trigger;
      if (video.readyState > 0) video.currentTime = 0;
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else {
        dialog.classList.add('recording-fallback');
        dialog.setAttribute('open','');
        studio.setAttribute('inert','');
      }
      closeButton.focus({preventScroll:true});
    }

    function onClose() {
      video.pause();
      previewPlaying = false;
      syncAudible();
      if (dialog.classList.contains('recording-fallback')) studio.removeAttribute('inert');
      returnFocus.focus({preventScroll:true});
    }

    function closeReplay() {
      if (typeof dialog.close === 'function') dialog.close();
      else {
        dialog.removeAttribute('open');
        onClose();
      }
    }

    function showResult({url,filename,poster}) {
      setState('idle');
      previewError.hidden = true;
      video.pause();
      previewPlaying = false;
      syncAudible();
      if (poster) video.poster = poster;
      else video.removeAttribute('poster');
      video.src = url;
      save.href = url;
      save.setAttribute('download',filename);
      duration.textContent = '时长 '+formatTime(elapsed);
      replay.hidden = false;
      controls.classList.add('has-recording');
      showReplay(record);
    }

    record.addEventListener('click',event => {
      event.stopPropagation();
      if (state === 'idle') callbacks.start();
      else if (state === 'recording') callbacks.stop();
    });
    replay.addEventListener('click',event => { event.stopPropagation(); showReplay(replay); });
    dismiss.addEventListener('click',event => { event.stopPropagation(); notice.hidden = true; record.focus(); });

    // Do not pass recorder controls to the game's drag and keyboard handlers.
    for (const control of [record,replay,dismiss]) {
      for (const type of ['pointerdown','touchstart','keydown']) control.addEventListener(type,event=>event.stopPropagation());
    }
    closeButton.addEventListener('click',closeReplay);
    dialog.addEventListener('close',onClose);
    dialog.addEventListener('keydown',event => {
      event.stopPropagation();
      if (event.key === 'Escape' && typeof dialog.showModal !== 'function') closeReplay();
    });
    video.addEventListener('playing',() => { previewPlaying = true; syncAudible(); });
    for (const type of ['pause','ended','waiting','emptied','error']) {
      video.addEventListener(type,() => { previewPlaying = false; syncAudible(); });
    }
    video.addEventListener('error',() => { previewError.hidden = false; });
    video.addEventListener('volumechange',syncAudible);
    setState('idle');
    return {setState,setElapsed,showResult,showError};
  }

  window.ArenaRecordingUI = Object.freeze({mount});
})();

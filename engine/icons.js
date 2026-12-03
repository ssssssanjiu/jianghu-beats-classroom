(() => {
  const paths = {
    menu:'M5 6h14M5 12h14M5 18h14', back:'m15 3-9 9 9 9',
    reset:'M15 4a8 8 0 1 1-8-1M7 2v5h5', auto:'M3 8c2-5 10-6 14-1l3 3m0-5v5h-5M21 16c-2 5-10 6-14 1l-3-3m0 5v-5h5',
    record:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z M12 11v2',
    help:'M7 8a5 5 0 1 1 8 4c-2 1-3 2-3 4m0 3v.2',
    versions:'M3 7h17m-4-4 4 4-4 4M21 17H4m4 4-4-4 4-4',
    home:'M2 11 12 2l10 9h-3v10h-5v-7h-4v7H5V11Z',
    pause:'M8.7 5v14m6.6-14v14', play:'m7 4 13 8-13 8Z',
    lock:'M8 11V8a4 4 0 1 1 8 0v3 M5 11h14v10H5Z',
    mic:'M11.8 12.2 6 18.5c-2 2-5-.5-3.1-2.5l6.3-6.8m3.3-5.6a4.6 4.6 0 1 1-1.8 3.8m2.6-4.3 6 6M3.7 18.7c-1.6 5.1 4.9 4 8.4 1.4s7.3-3.6 9.3.1',
    ufo:'M6 10c1-8 11-8 12 0 M2 12q10-6 20 0-9 10-20 0ZM7 19l-2 2m7-2v3m5-3 2 2',
    radio:'M3 9h18v11H3Z M5 8l12-6 M7 14v2m10-2v2m-7-2h4',
    mute:'M3 9h4l5-4v14l-5-4H3ZM16 9l5 6m0-6-5 6',
    volume:'M3 9h4l5-4v14l-5-4H3ZM16 8q4 4 0 8m3-11q7 7 0 14',
    solo:'M4 13V11a8 8 0 0 1 16 0v2M3 12h4v8H3Zm14 0h4v8h-4Z',
    close:'m6 6 12 12M18 6 6 18', stop:'M6 6h12v12H6Z',
    hand:'M8 12V5a1.3 1.3 0 0 1 2.6 0v6-7a1.3 1.3 0 0 1 2.6 0v7-5a1.3 1.3 0 0 1 2.6 0v6-3a1.3 1.3 0 0 1 2.6 0v6q0 7-6 7c-3 0-5-2-6-4l-3-5c-1-2 1-3 3-1l2 2Z',
    tick:'m4 12 5 5L20 6'
  };
  window.StageIcon = name => '<svg viewBox="0 0 24 24" aria-hidden="true" fill="' +
    (['play','home','stop'].includes(name)?'currentColor':'none') +
    '" stroke="currentColor" stroke-width="' + (name==='pause'?'3.7':'2.1') +
    '" stroke-linecap="round" stroke-linejoin="round"><path d="' + paths[name] + '"/></svg>';
})();

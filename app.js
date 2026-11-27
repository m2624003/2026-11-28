(() => {
  'use strict';

  const $ = (selector) => document.querySelector(selector);
  const select = $('#exerciseSelect');
  const panels = {
    problem: $('#problemText'),
    answer: $('#answerText'),
    difficulty: $('#difficultyText'),
    hint: $('#hintText'),
  };
  const tabs = [...document.querySelectorAll('[data-hint]')];
  const languages = [...document.querySelectorAll('[data-language]')];
  const audioButton = $('#audioButton');
  const audioLabel = $('#audioLabel');
  const audioMessage = $('#audioMessage');
  const audioPlayer = $('#audioPlayer');
  const markdownRenderer = window.markdownit({ html: true, breaks: true, linkify: false });
  let exercises = [];
  let selected = 0;
  let currentTab = 'Point';
  let language = 'standard';

  // 見出し構造に従い原文を切り出す。本文は変更しない。
  function sectionsIn(text, level) {
    const re = new RegExp('^#{' + level + '}[ \\t]+(.+?)\\s*$', 'gm');
    const matches = [...text.matchAll(re)];
    return matches.map((match, i) => ({
      heading: match[1].trim(),
      text: text.slice(match.index + match[0].length, i + 1 < matches.length ? matches[i + 1].index : text.length).trim(),
    }));
  }

  function parseMarkdown(source) {
    const normalized = source.replace(/\r\n?/g, '\n');
    return sectionsIn(normalized, 2).map((item) => {
      const parts = Object.fromEntries(sectionsIn(item.text, 3).map(({ heading, text }) => [heading, text]));
      const hints = {};
      const languageKeys = { '標準語': 'standard', '関西弁': 'kansai' };
      sectionsIn(parts['ヒント'] || '', 4).forEach(({ heading, text }) => {
        const key = languageKeys[heading];
        if (key) hints[key] = Object.fromEntries(sectionsIn(text, 5).map(({ heading, text }) => [heading, text]));
      });
      return { title: item.heading, problem: parts['問題'] || '', answer: parts['解答'] || '', difficulty: parts['難所'] || '', hints };
    }).filter((item) => item.problem && item.answer);
  }

  // Markdown変換時に数式のバックスラッシュや不等号が壊れないよう保護する。
  function renderMarkdown(source) {
    const math = [];
    const tokenized = source.replace(/\$\$([\s\S]*?)\$\$|\\\[([\s\S]*?)\\\]|\\\(([\s\S]*?)\\\)|(?<!\\)\$(?!\$)([^$\n]+?)\$/g, (full, displayDollar, displayBracket, inlineBracket, inlineDollar) => {
      const display = displayDollar !== undefined || displayBracket !== undefined;
      const tex = displayDollar ?? displayBracket ?? inlineBracket ?? inlineDollar;
      const rendered = window.katex.renderToString(tex.trim(), { displayMode: display, throwOnError: false, strict: 'ignore' });
      const marker = `ZZXMATH${math.length}XZ`;
      math.push(rendered);
      return marker;
    });
    return markdownRenderer.render(tokenized).replace(/ZZXMATH(\d+)XZ/g, (_, index) => math[Number(index)]);
  }

  function stopAudio() {
    audioPlayer.pause();
    audioPlayer.removeAttribute('src');
    audioPlayer.replaceChildren();
    audioPlayer.load();
    audioLabel.textContent = '音声を再生';
    audioMessage.textContent = '';
  }

  function showHint() {
    const item = exercises[selected];
    panels.hint.innerHTML = renderMarkdown(item.hints[language]?.[currentTab] || '');
    tabs.forEach((button) => {
      const active = button.dataset.hint === currentTab;
      button.setAttribute('aria-selected', String(active));
      button.tabIndex = active ? 0 : -1;
    });
    languages.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.language === language)));
    stopAudio();
  }

  function showExercise() {
    const item = exercises[selected];
    panels.problem.innerHTML = renderMarkdown(item.problem);
    panels.answer.innerHTML = renderMarkdown(item.answer);
    panels.difficulty.innerHTML = renderMarkdown(item.difficulty);
    // 未提供の画像は空白の壊れた画像として表示しない。
    panels.answer.querySelectorAll('img').forEach((image) => { image.addEventListener('error', () => { image.hidden = true; }); });
    showHint();
    document.querySelectorAll('.column').forEach((column) => { column.scrollTop = 0; });
  }

  // 問題ID・話し方・段階から音声ファイル名を一意に決める。
  // 例: audio/例題002-1-standard-Point.mp3
  function audioPath() {
    const problemId = exercises[selected].title.trim();
    return `audio/${problemId}-${language}-${currentTab}.mp3`;
  }

  function toggleAudio() {
    if (!audioPlayer.paused) {
      audioPlayer.pause();
      audioLabel.textContent = '音声を再生';
      return;
    }
    if (audioPlayer.currentSrc && audioPlayer.currentTime > 0 && audioPlayer.ended === false) {
      audioPlayer.play().then(() => { audioLabel.textContent = '一時停止'; })
        .catch(() => { audioMessage.textContent = '音声を再生できません。'; });
      return;
    }
    audioMessage.textContent = '';
    audioPlayer.src = audioPath();
    audioPlayer.load();
    const playing = audioPlayer.play();
    if (playing) playing.then(() => { audioLabel.textContent = '一時停止'; })
      .catch(() => { audioLabel.textContent = '音声を再生'; audioMessage.textContent = '音声ファイルが見つかりません。'; });
  }

  function init(source) {
    exercises = parseMarkdown(source);
    if (!exercises.length) throw new Error('「問題集.md」から問題を読み取れませんでした。');
    select.replaceChildren();
    exercises.forEach((item, index) => {
      const option = document.createElement('option');
      option.value = String(index);
      option.textContent = item.title;
      select.append(option);
    });
    select.addEventListener('change', () => { selected = Number(select.value); showExercise(); });
    tabs.forEach((button) => button.addEventListener('click', () => { currentTab = button.dataset.hint; showHint(); }));
    languages.forEach((button) => button.addEventListener('click', () => { language = button.dataset.language; showHint(); }));
    audioButton.addEventListener('click', toggleAudio);
    audioPlayer.addEventListener('ended', () => { audioLabel.textContent = '音声を再生'; });
    showExercise();
  }

  async function loadSource() {
    // GitHub Pagesなどで公開した場合は、常に問題集.mdそのものを読む。
    // HTMLを直接開く場合だけ、初期同梱した原文を使う。
    const embedded = $('#embeddedMarkdown').textContent;
    if (location.protocol === 'file:') return embedded;
    try {
      const response = await fetch('./問題集.md', { cache: 'no-store' });
      if (!response.ok) throw new Error('Markdown unavailable');
      return await response.text();
    } catch (e) { return embedded; }
  }

  loadSource().then(init).catch((error) => {
    $('#app').innerHTML = `<p class="error">${error.message}</p>`;
  });
})();

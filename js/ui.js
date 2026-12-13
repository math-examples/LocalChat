/* js/ui.js
 * Screen logic: buttons, status messages, chat log, language refresh,
 * and keeping the screen awake while a chat is open.
 */
(() => {
  'use strict';

  const { i18n, rtc } = window.LocalChat;
  const t = (key, vars) => i18n.t(key, vars);
  const $ = id => document.getElementById(id);

  const IDS = [
    'status', 'statusText', 'langToggle',
    'makeInvite', 'invite', 'copyInvite',
    'inviteIn', 'makeReply', 'reply', 'copyReply',
    'replyIn', 'connect',
    'setup', 'chat', 'log', 'composer', 'msg', 'send', 'leave'
  ];
  const els = {};

  // Known error codes from rtc.js -> status message keys
  const ERROR_KEYS = {
    ERR_INVALID_CODE: 'stInvalidCode',
    ERR_NO_INVITE: 'stNeedInvite'
  };

  // Connection states from WebRTC -> status message keys
  const STATE_STATUS = {
    connecting: ['stConnecting', 'busy'],
    disconnected: ['stDisconnected', 'error'],
    failed: ['stFailed', 'error'],
    closed: ['stClosed', 'error']
  };

  let statusState = { key: 'stIdle', vars: null, tone: 'idle' };
  let messages = [];
  let wakeLock = null;

  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  // Status line (stored as a key, so it re-translates when the language changes)
  function setStatus(key, vars = null, tone = 'idle') {
    statusState = { key, vars, tone };
    renderStatus();
  }

  function renderStatus() {
    els.statusText.textContent = t(statusState.key, statusState.vars);
    els.status.dataset.tone = statusState.tone;
  }

  function showError(e) {
    const message = e && e.message ? e.message : String(e);
    const key = ERROR_KEYS[message];
    if (key) return setStatus(key, null, 'error');
    setStatus('stError', { message }, 'error');
  }

  // Wraps async handlers so any error is shown on screen
  function guard(fn) {
    return async (...args) => {
      try {
        await fn(...args);
      } catch (e) {
        showError(e);
      }
    };
  }

  // ---- Screen wake lock: keeps the phone screen on during a chat ----

  async function requestWakeLock() {
    if (!('wakeLock' in navigator)) return;
    if (wakeLock || document.visibilityState !== 'visible' || !rtc.isOpen()) return;
    try {
      const lock = await navigator.wakeLock.request('screen');
      wakeLock = lock;
      lock.addEventListener('release', () => {
        // The system can release the lock (for example when the page is hidden)
        if (wakeLock === lock) wakeLock = null;
      });
    } catch (e) {
      wakeLock = null; // not allowed or not supported; the chat still works
    }
  }

  function releaseWakeLock() {
    if (!wakeLock) return;
    const lock = wakeLock;
    wakeLock = null;
    lock.release().catch(() => {});
  }

  // ---- Messages and chat log ----

  function addMessage(who, text) {
    messages.push({ type: 'msg', who, text, time: new Date() });
    renderLog();
  }

  function addSystem(key) {
    messages.push({ type: 'sys', key });
    renderLog();
  }

  // Re-renders the whole log, so system text and times follow the language
  function renderLog() {
    const log = els.log;
    log.textContent = '';

    if (messages.length === 0) {
      log.appendChild(el('p', 'log-empty', t('emptyChat')));
      return;
    }

    const locale = i18n.getLang() === 'zh' ? 'zh-CN' : 'en-US';
    messages.forEach(m => {
      if (m.type === 'sys') {
        log.appendChild(el('div', 'sys', t(m.key)));
        return;
      }
      const row = el('div', 'bubble-row ' + (m.who === 'me' ? 'me' : 'peer'));
      const bubble = el('div', 'bubble');
      const text = el('p', 'bubble-text', m.text);
      const time = el('time', 'bubble-time',
        m.time.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' }));
      time.dateTime = m.time.toISOString();
      bubble.append(text, time);
      row.appendChild(bubble);
      log.appendChild(row);
    });
    log.scrollTop = log.scrollHeight;
  }

  function showChat(show) {
    els.chat.classList.toggle('hidden', !show);
    els.setup.classList.toggle('hidden', show);
  }

  function setComposerEnabled(on) {
    els.msg.disabled = !on;
    els.send.disabled = !on;
  }

  function resetUi() {
    releaseWakeLock();
    els.invite.value = '';
    els.inviteIn.value = '';
    els.reply.value = '';
    els.replyIn.value = '';
    els.msg.value = '';
    messages = [];
    setComposerEnabled(true);
    showChat(false);
    renderLog();
  }

  // Clipboard API first, then a selection-based fallback for older browsers
  async function copyField(field) {
    const text = field.value;
    if (!text) return setStatus('stNothingToCopy', null, 'error');
    try {
      await navigator.clipboard.writeText(text);
      return setStatus('stCopied', { n: text.length }, 'ok');
    } catch (e) {
      field.focus();
      field.select();
      field.setSelectionRange(0, text.length);
      if (document.execCommand('copy')) {
        return setStatus('stCopied', { n: text.length }, 'ok');
      }
      return setStatus('stCopyFailed', null, 'error');
    }
  }

  // ---- Button handlers ----

  const onMakeInvite = guard(async () => {
    els.invite.value = '';
    setStatus('stCreating', null, 'busy');
    const code = await rtc.createInvite();
    els.invite.value = code;
    setStatus('stInviteReady', { n: code.length }, 'ok');
  });

  const onMakeReply = guard(async () => {
    const inviteCode = els.inviteIn.value.trim();
    if (!inviteCode) return setStatus('stNeedInvitePaste', null, 'error');
    els.reply.value = '';
    setStatus('stReplying', null, 'busy');
    const code = await rtc.createReply(inviteCode);
    els.reply.value = code;
    setStatus('stReplyReady', { n: code.length }, 'ok');
  });

  const onConnect = guard(async () => {
    const replyCode = els.replyIn.value.trim();
    if (!replyCode) return setStatus('stNeedReplyPaste', null, 'error');
    await rtc.connect(replyCode);
    setStatus('stConnecting', null, 'busy');
  });

  function onSend(event) {
    event.preventDefault();
    const text = els.msg.value.trim();
    if (!text) return;
    if (!rtc.send(text)) return setStatus('stNotOpen', null, 'error');
    addMessage('me', text);
    els.msg.value = '';
    els.msg.focus();
  }

  function onLeave() {
    if (!window.confirm(t('confirmLeave'))) return;
    rtc.close();
    resetUi();
    setStatus('stLeft', null, 'idle');
  }

  function onRtcState(state) {
    if (rtc.isOpen() && state === 'connecting') return;
    const entry = STATE_STATUS[state];
    if (entry) setStatus(entry[0], null, entry[1]);
    if (state === 'disconnected' || state === 'failed' || state === 'closed') {
      releaseWakeLock();
    }
  }

  function bindEvents() {
    els.langToggle.addEventListener('click', () => i18n.toggle());
    els.makeInvite.addEventListener('click', onMakeInvite);
    els.copyInvite.addEventListener('click', () => copyField(els.invite));
    els.makeReply.addEventListener('click', onMakeReply);
    els.copyReply.addEventListener('click', () => copyField(els.reply));
    els.connect.addEventListener('click', onConnect);
    els.composer.addEventListener('submit', onSend);
    els.leave.addEventListener('click', onLeave);

    // Tell the other person when this page is closing or refreshing
    window.addEventListener('pagehide', () => rtc.sendLeave());
    window.addEventListener('beforeunload', e => {
      if (rtc.isOpen()) {
        e.preventDefault();
        e.returnValue = '';
      }
    });

    // The system drops the wake lock when the page is hidden, so request it again on return
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') requestWakeLock();
    });
  }

  function init() {
    IDS.forEach(id => { els[id] = $(id); });

    rtc.setCallbacks({
      onState: onRtcState,
      onOpen: () => {
        setComposerEnabled(true);
        showChat(true);
        setStatus('stConnected', null, 'ok');
        addSystem('sysConnected');
        requestWakeLock();
      },
      onClose: () => {
        releaseWakeLock();
        setComposerEnabled(false);
        setStatus('stClosed', null, 'error');
        addSystem('sysDisconnected');
      },
      onPeerLeft: () => {
        rtc.close();
        releaseWakeLock();
        setComposerEnabled(false);
        setStatus('stPeerLeft', null, 'error');
        addSystem('sysPeerLeft');
      },
      onMessage: text => addMessage('peer', text)
    });

    i18n.onChange(() => {
      renderStatus();
      renderLog();
    });

    bindEvents();

    if (!rtc.isSupported()) {
      els.makeInvite.disabled = true;
      els.makeReply.disabled = true;
      els.connect.disabled = true;
      setStatus('stUnsupported', null, 'error');
    } else {
      setStatus('stIdle');
    }

    showChat(false);
    renderLog();
  }

  window.LocalChat = window.LocalChat || {};
  window.LocalChat.ui = { init };
})();

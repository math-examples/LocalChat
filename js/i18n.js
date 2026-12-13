/* js/i18n.js
 * English (en) and Simplified Chinese (zh) strings, language detection and toggle.
 * First visit: Chinese browser -> zh, anything else -> en.
 * After that, the user's choice is remembered on this device.
 */
(() => {
  'use strict';

  const STORAGE_KEY = 'localchat.lang';
  const SUPPORTED = ['en', 'zh'];

  const dict = {
    en: {
      pageTitle: 'LocalChat · Private Chat',
      appName: 'LocalChat',
      logo: 'LC',
      langToggle: '中文',
      tagline: 'Private chat on your local network',
      intro: 'Connect two phones on the same Wi-Fi. Messages travel directly between your devices, with no server and no account.',
      step1Title: 'Create an invite',
      step1Desc: 'You start. Copy the code and send it to your friend.',
      step2Title: 'Join and reply',
      step2Desc: 'Your friend pastes the invite and sends back a reply code.',
      step3Title: 'Connect',
      step3Desc: 'Paste the reply code here to start chatting.',
      createInvite: 'Create invite code',
      createReply: 'Create reply code',
      connect: 'Connect',
      copy: 'Copy code',
      invitePh: 'Your invite code will appear here',
      pasteInvitePh: 'Paste the invite code here',
      replyPh: 'Your reply code will appear here',
      pasteReplyPh: 'Paste the reply code here',
      chatTitle: 'Chat',
      chatSub: 'Messages stay between your two devices.',
      leave: 'Leave',
      confirmLeave: 'Leave this chat? The connection will close.',
      messagePh: 'Type a message',
      send: 'Send',
      emptyChat: 'No messages yet. Say hello!',
      sysConnected: 'Connected. You can start chatting.',
      sysDisconnected: 'The connection was lost.',
      stIdle: 'Not connected yet',
      stCreating: 'Creating invite…',
      stInviteReady: 'Invite ready ({n} characters). Send it to your friend.',
      stReplying: 'Creating reply…',
      stReplyReady: 'Reply ready ({n} characters). Send it back to the host.',
      stNeedInvite: 'Create an invite code first.',
      stNeedInvitePaste: 'Paste the invite code first.',
      stNeedReplyPaste: 'Paste the reply code first.',
      stNothingToCopy: 'Nothing to copy yet.',
      stCopied: 'Copied ({n} characters).',
      stCopyFailed: 'Copy failed. Long-press the code to copy it.',
      stConnecting: 'Connecting…',
      stConnected: 'Connected',
      stDisconnected: 'Connection lost.',
      stFailed: 'Connection failed. Try again with new codes.',
      stClosed: 'Connection closed.',
      stNotOpen: 'Not connected yet. Wait until the status says Connected.',
      stInvalidCode: 'That code is not valid. Check it and try again.',
      stUnsupported: 'This browser does not support the required features. Please update it.',
      stError: 'Error: {message}',
      stLeft: 'You left the chat.',
      stPeerLeft: 'The other person left the chat.',
sysPeerLeft: 'The other person left. Tap Leave to start a new connection.'
    },
    zh: {
      pageTitle: '近语 · 私密聊天',
      appName: '近语',
      logo: '近',
      langToggle: 'English',
      tagline: '同一局域网内的私密聊天',
      intro: '让两部手机连接同一 Wi-Fi，消息直接在设备之间传递，无需服务器，也无需注册账号。',
      step1Title: '创建邀请码',
      step1Desc: '由你发起，复制代码并发给对方。',
      step2Title: '加入并回复',
      step2Desc: '对方粘贴邀请码，并把回复码发回给你。',
      step3Title: '建立连接',
      step3Desc: '在这里粘贴对方的回复码，即可开始聊天。',
      createInvite: '生成邀请码',
      createReply: '生成回复码',
      connect: '连接',
      copy: '复制代码',
      invitePh: '邀请码会显示在这里',
      pasteInvitePh: '在这里粘贴邀请码',
      replyPh: '回复码会显示在这里',
      pasteReplyPh: '在这里粘贴回复码',
      chatTitle: '聊天',
      chatSub: '消息只在你们两台设备之间传递。',
      leave: '离开',
      confirmLeave: '确定离开此聊天吗？连接将会断开。',
      messagePh: '输入消息',
      send: '发送',
      emptyChat: '还没有消息，打个招呼吧！',
      sysConnected: '已连接，可以开始聊天了。',
      sysDisconnected: '连接已断开。',
      stIdle: '尚未连接',
      stCreating: '正在生成邀请码…',
      stInviteReady: '邀请码已生成（{n} 个字符），请发送给对方。',
      stReplying: '正在生成回复码…',
      stReplyReady: '回复码已生成（{n} 个字符），请发回给对方。',
      stNeedInvite: '请先生成邀请码。',
      stNeedInvitePaste: '请先粘贴邀请码。',
      stNeedReplyPaste: '请先粘贴回复码。',
      stNothingToCopy: '暂无可复制的内容。',
      stCopied: '已复制（{n} 个字符）。',
      stCopyFailed: '复制失败，请长按代码手动复制。',
      stConnecting: '正在连接…',
      stConnected: '已连接',
      stDisconnected: '连接已断开。',
      stFailed: '连接失败，请使用新的代码重试。',
      stClosed: '连接已关闭。',
      stNotOpen: '尚未连接，请等待状态显示“已连接”。',
      stInvalidCode: '代码无效，请检查后重试。',
      stUnsupported: '当前浏览器不支持所需功能，请更新浏览器。',
      stError: '出错：{message}',
      stLeft: '你已离开聊天。',
      stPeerLeft: '对方已离开聊天。',
sysPeerLeft: '对方已离开，请点击“离开”重新建立连接。'
    }
  };

  let current = 'en';
  const listeners = [];

  function detect() {
    const lang = (navigator.languages && navigator.languages[0]) || navigator.language || '';
    return String(lang).toLowerCase().startsWith('zh') ? 'zh' : 'en';
  }

  function init() {
    let saved = null;
    try { saved = localStorage.getItem(STORAGE_KEY); } catch (e) { /* storage blocked */ }
    current = SUPPORTED.includes(saved) ? saved : detect();
  }

  function t(key, vars) {
    const table = dict[current] || dict.en;
    let text = table[key] !== undefined ? table[key] : (dict.en[key] !== undefined ? dict.en[key] : key);
    if (vars) {
      text = text.replace(/\{(\w+)\}/g, (match, name) => (name in vars ? String(vars[name]) : match));
    }
    return text;
  }

  function apply() {
    document.documentElement.lang = current === 'zh' ? 'zh-CN' : 'en';
    document.title = t('pageTitle');
    document.querySelectorAll('[data-i18n]').forEach(node => {
      node.textContent = t(node.dataset.i18n);
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach(node => {
      node.placeholder = t(node.dataset.i18nPlaceholder);
    });
    listeners.forEach(fn => fn(current));
  }

  function setLang(lang) {
    if (!SUPPORTED.includes(lang)) return;
    current = lang;
    try { localStorage.setItem(STORAGE_KEY, lang); } catch (e) { /* storage blocked */ }
    apply();
  }

  function toggle() {
    setLang(current === 'zh' ? 'en' : 'zh');
  }

  function getLang() {
    return current;
  }

  function onChange(fn) {
    listeners.push(fn);
  }

  window.LocalChat = window.LocalChat || {};
  window.LocalChat.i18n = { init, apply, t, setLang, toggle, getLang, onChange };
})();

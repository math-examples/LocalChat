/* js/rtc.js
 * Two-person WebRTC connection on the local network.
 * Codes are deflate-compressed, base64 text that can be copied and pasted.
 */
(() => {
  'use strict';

  const ICE_TIMEOUT_MS = 8000;
  const RTC_CONFIG = { iceServers: [] }; // local network only, no STUN/TURN
  const LEAVE_SIGNAL = '\u0001LOCALCHAT_LEAVE'; // control text users cannot type


  let pc = null;
  let channel = null;
  let callbacks = {
    onState: () => {},
    onOpen: () => {},
    onClose: () => {},
    onMessage: () => {},
    onPeerLeft: () => {}
  };

  function setCallbacks(cb) {
    callbacks = { ...callbacks, ...cb };
  }

  function isSupported() {
    return typeof RTCPeerConnection !== 'undefined' &&
      typeof CompressionStream !== 'undefined' &&
      typeof DecompressionStream !== 'undefined';
  }

  // Compress or decompress bytes with the browser's built-in deflate
  async function transform(bytes, compress) {
    const Stream = compress ? CompressionStream : DecompressionStream;
    const stream = new Blob([bytes]).stream().pipeThrough(new Stream('deflate-raw'));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  }

  // Connection description -> short text code
  async function encode(desc) {
    const payload = JSON.stringify({ type: desc.type, sdp: desc.sdp });
    const packed = await transform(new TextEncoder().encode(payload), true);
    let binary = '';
    packed.forEach(b => { binary += String.fromCharCode(b); });
    return btoa(binary);
  }

  // Text code -> connection description (throws ERR_INVALID_CODE if it is wrong)
  async function decode(code, expectedType) {
    try {
      const binary = atob(code.replace(/\s/g, ''));
      const bytes = Uint8Array.from(binary, c => c.charCodeAt(0));
      const raw = await transform(bytes, false);
      const desc = JSON.parse(new TextDecoder().decode(raw));
      if (!desc || desc.type !== expectedType || typeof desc.sdp !== 'string') {
        throw new Error('bad description');
      }
      return desc;
    } catch (e) {
      throw new Error('ERR_INVALID_CODE');
    }
  }

  function closeConnection() {
    if (channel) {
      channel.onopen = null;
      channel.onclose = null;
      channel.onmessage = null;
      try { channel.close(); } catch (e) { /* already closed */ }
      channel = null;
    }
    if (pc) {
      const old = pc;
      pc = null; // set first, so late events from the old connection are ignored
      old.onconnectionstatechange = null;
      old.ondatachannel = null;
      try { old.close(); } catch (e) { /* already closed */ }
    }
  }

  function attachChannel(ch) {
    channel = ch;
    ch.onopen = () => callbacks.onOpen();
    ch.onclose = () => {
      if (channel === ch) callbacks.onClose();
    };
    ch.onmessage = e => {
  const data = String(e.data);
  if (data === LEAVE_SIGNAL) return callbacks.onPeerLeft();
  callbacks.onMessage(data);
};

  }

  function createConnection() {
    closeConnection();
    const conn = new RTCPeerConnection(RTC_CONFIG);
    pc = conn;
    conn.onconnectionstatechange = () => {
      if (conn === pc) callbacks.onState(conn.connectionState);
    };
    conn.ondatachannel = e => attachChannel(e.channel);
    return conn;
  }

  // Wait until all local network addresses are collected, so the code is complete.
  // The timeout stops the UI from hanging if the browser never reports "complete".
  function waitForIce(conn) {
    return new Promise(resolve => {
      if (conn.iceGatheringState === 'complete') return resolve();
      let timer = null;
      const finish = () => {
        clearTimeout(timer);
        conn.removeEventListener('icegatheringstatechange', onChange);
        resolve();
      };
      const onChange = () => {
        if (conn.iceGatheringState === 'complete') finish();
      };
      timer = setTimeout(finish, ICE_TIMEOUT_MS);
      conn.addEventListener('icegatheringstatechange', onChange);
    });
  }

  // Host: create an invite (offer) code
  async function createInvite() {
    const conn = createConnection();
    attachChannel(conn.createDataChannel('chat'));
    await conn.setLocalDescription(await conn.createOffer());
    await waitForIce(conn);
    return encode(conn.localDescription);
  }

  // Guest: turn an invite code into a reply (answer) code
  async function createReply(inviteCode) {
    const offer = await decode(inviteCode, 'offer');
    const conn = createConnection();
    await conn.setRemoteDescription(offer);
    await conn.setLocalDescription(await conn.createAnswer());
    await waitForIce(conn);
    return encode(conn.localDescription);
  }

  // Host: apply the reply code to finish the connection
  async function connect(replyCode) {
    if (!pc) throw new Error('ERR_NO_INVITE');
    const answer = await decode(replyCode, 'answer');
    await pc.setRemoteDescription(answer);
  }

  function send(text) {
    if (!channel || channel.readyState !== 'open') return false;
    channel.send(text);
    return true;
  }
  function sendLeave() {
  if (!isOpen()) return;
  try { channel.send(LEAVE_SIGNAL); } catch (e) { /* channel already closing */ }
}


  function isOpen() {
    return !!channel && channel.readyState === 'open';
  }

  window.LocalChat = window.LocalChat || {};
  window.LocalChat.rtc = {
    setCallbacks,
    isSupported,
    createInvite,
    createReply,
    connect,
    send,
    isOpen,
    sendLeave,
    close: closeConnection
  };
})();

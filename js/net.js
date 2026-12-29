// 기기끼리 직접 연결(WebRTC). PeerJS 공개 서버는 서로를 찾을 때만 쓴다. 다른 와이파이끼리도 공유기가 허락하면 이어지지만, 통신사 데이터처럼 막힌 망에는 중계(TURN) 서버가 따로 있어야 한다.
const PREFIX = 'furball-drift-kart-';
const q = new URLSearchParams(location.search);
const OPT = q.get('peer') ? { host: q.get('peer').split(':')[0], port: +q.get('peer').split(':')[1] || 9000, path: '/' } : {};
export const supported = () => !!window.RTCPeerConnection && !!window.Peer && !/claude/.test(location.hostname);
const ERR = {
  'peer-unavailable': '그 코드의 방을 찾지 못했어요. 코드를 다시 확인해 주세요.',
  'browser-incompatible': '이 브라우저는 같이 하기를 지원하지 않아요.',
};
const why = e => ERR[e?.type] || '연결하지 못했어요. 두 기기 모두 인터넷이 되는지 확인하고 다시 해 주세요. 계속 안 되면 같은 와이파이로 바꿔 보세요.';
const later = (ms, f) => setTimeout(f, ms);

class Link { // 10초 넘게(트랙을 새로 만드는 시간 포함) 소식이 없으면 끊긴 것으로 본다
  constructor(conn, on) {
    this.conn = conn; this.seen = Date.now(); this.dead = false;
    conn.on('data', d => { this.seen = Date.now(); if (d && typeof d === 'object' && d.a !== 'ping') on.msg(d, this); });
    const end = () => { if (this.dead) return; this.dead = true; clearInterval(this.iv); try { conn.close(); } catch {} on.close(this); };
    conn.on('close', end); conn.on('error', end); this.end = end;
    this.iv = setInterval(() => { if (Date.now() - this.seen > 10000) end(); else this.send({ a: 'ping' }); }, 1000);
  }
  // 위치 정보는 밀려 있으면 건너뛴다
  send(d, skippable = false) {
    if (this.dead || !this.conn.open) return;
    if (skippable && this.conn.dataChannel?.bufferedAmount > 20000) return;
    try { this.conn.send(d); } catch {}
  }
}
export function host(on, max = 3) {
  const links = []; let peer, closed = false, ready = false, tries = 0;
  const open = () => {
    const code = String(Math.floor(1000 + Math.random() * 9000));
    peer = new window.Peer(PREFIX + code, OPT);
    peer.on('open', () => { ready = true; on.ready(code); });
    peer.on('connection', c => c.on('open', () => {
      if (closed || links.length >= max || !on.canJoin()) { c.send({ a: 'full' }); later(500, () => c.close()); return; }
      const l = new Link(c, { msg: on.msg, close: x => { links.splice(links.indexOf(x), 1); if (!closed) on.leave(x); } });
      links.push(l); on.join(l);
    }));
    peer.on('disconnected', () => { if (!closed && ready) later(1500, () => { if (!closed && !peer.destroyed && peer.disconnected) peer.reconnect(); }); });
    peer.on('error', e => {
      if (closed) return;
      if (e.type === 'unavailable-id' && tries++ < 6) { peer.destroy(); open(); } else if (!ready) { api.close(); on.fail(why(e)); }
    });
  };
  const api = {
    links, all: (d, s) => links.forEach(l => l.send(d, s)),
    close() { closed = true; [...links].forEach(l => { l.send({ a: 'bye' }); l.dead = true; clearInterval(l.iv); }); later(200, () => peer.destroy()); },
  };
  open(); return api;
}
export function join(code, on) {
  let closed = false, link; const peer = new window.Peer(OPT);
  const fail = m => { if (closed) return; closed = true; clearTimeout(limit); peer.destroy(); on.fail(m); };
  const limit = later(15000, () => fail(why()));
  peer.on('open', () => {
    if (closed) return;
    const c = peer.connect(PREFIX + code, { reliable: true, serialization: 'json' });
    c.on('open', () => {
      if (closed) return;
      clearTimeout(limit);
      link = new Link(c, {
        msg: d => { if (closed) return; if (d.a === 'full') fail('방이 꽉 찼거나 이미 달리는 중이에요.'); else if (d.a === 'bye') fail('방장이 방을 닫았어요.'); else on.msg(d); },
        close: () => fail('방장과 연결이 끊겼어요.'),
      });
      on.open();
    });
  });
  peer.on('error', e => { if (!link) fail(why(e)); });
  return { send: (d, s) => link?.send(d, s), close() { closed = true; clearTimeout(limit); if (link) { link.dead = true; clearInterval(link.iv); } peer.destroy(); } };
}

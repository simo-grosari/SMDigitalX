// Reads a TikTok LIVE chat (read-only, no login) with TikTok-Live-Connector by zerodytrash.
// It never posts anything in the chat.

import { TikTokLiveConnection, WebcastEvent, ControlEvent } from 'tiktok-live-connector';

export async function connectTikTok(username, onEvent, log = console.log) {
  const conn = new TikTokLiveConnection(username, { enableExtendedGiftInfo: true, processInitialData: false });

  conn.on(WebcastEvent.MEMBER, (d) => onEvent({ type: 'join', user: d.user }));
  conn.on(WebcastEvent.CHAT, (d) => onEvent({ type: 'chat', user: d.user, text: d.comment }));
  conn.on(WebcastEvent.GIFT, (d) => {
    const giftType = d.giftDetails?.giftType;
    if (giftType === 1 && !d.repeatEnd) return;           // streak still running, wait for the end
    onEvent({
      type: 'gift',
      user: d.user,
      giftName: d.giftDetails?.giftName || d.extendedGiftInfo?.name || 'gift',
      diamonds: d.giftDetails?.diamondCount || d.extendedGiftInfo?.diamond_count || 1,
      count: d.repeatCount || 1,
    });
  });
  conn.on(WebcastEvent.STREAM_END, () => log('[tiktok] The LIVE has ended.'));
  conn.on(ControlEvent.DISCONNECTED, () => log('[tiktok] Disconnected from the LIVE chat.'));

  const state = await conn.connect();
  log(`[tiktok] Connected to @${username} (room ${state.roomId}) - read-only`);
  return conn;
}

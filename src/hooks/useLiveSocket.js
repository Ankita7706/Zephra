import { useEffect, useRef, useState } from 'react';
import { liveSocketUrl } from '../services/hardwareService';

/**
 * Native WebSocket to /ws/live with exponential-backoff reconnection.
 * status: 'unconfigured' | 'connecting' | 'open' | 'closed'.
 * Messages are envelopes {type, seq, data}. A sequence jump is exposed as `gaps` so the UI can say data was missed.
 */
/** @param {(message:any)=>void} onMessage @param {{enabled?:boolean, socketFactory?:(url:string)=>any}} [options] */
export default function useLiveSocket(onMessage, { enabled = true, socketFactory } = {}) {
  const url = liveSocketUrl();
  const [state, setState] = useState('connecting');
  const setStatus = setState; // stable setter
  const [stats, setStats] = useState({ messages: 0, gaps: 0, reconnects: 0, lastAt: null });
  const handler = useRef(onMessage);
  useEffect(() => {
    handler.current = onMessage;
  });

  useEffect(() => {
    if (!enabled || !url) return undefined;
    let socket;
    let closed = false;
    let retry = 500;
    let timer;
    let lastSeq = null;
    let streamId = null;
    const connect = () => {
      setStatus('connecting');
      socket = socketFactory ? socketFactory(url) : new WebSocket(url);
      socket.onopen = () => {
        retry = 500;
        setStatus('open');
      };
      socket.onmessage = (event) => {
        let message;
        try {
          message = JSON.parse(event.data);
        } catch {
          return;
        }
        let gap = 0;
        if (message.stream_id !== streamId) {
          streamId = message.stream_id;
        } else if (lastSeq !== null && message.seq > lastSeq + 1) {
          gap = 1;
        }
        lastSeq = message.seq;
        setStats((s) => ({ ...s, messages: s.messages + 1, gaps: s.gaps + gap, lastAt: Date.now() }));
        handler.current?.(message);
      };
      socket.onclose = () => {
        if (closed) return;
        setStatus('closed');
        setStats((s) => ({ ...s, reconnects: s.reconnects + 1 }));
        timer = setTimeout(connect, retry);
        retry = Math.min(retry * 2, 15000);
      };
      socket.onerror = () => socket.close();
    };
    connect();
    return () => {
      closed = true;
      clearTimeout(timer);
      socket?.close();
    };
  }, [enabled, socketFactory, url, setStatus]);

  return { status: enabled && url ? state : 'unconfigured', ...stats };
}

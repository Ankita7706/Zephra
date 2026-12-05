import React from 'react';
import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import useLiveSocket from '../hooks/useLiveSocket';

class FakeSocket {
  static instances = [];
  constructor(url) { this.url = url; FakeSocket.instances.push(this); }
  close() { this.closed = true; this.onclose?.(); }
}
const factory = (url) => new FakeSocket(url);

function Probe({ onMessage }) {
  const s = useLiveSocket(onMessage, { socketFactory: factory });
  return <p data-testid="s">{`${s.status}|${s.messages}|${s.gaps}|${s.reconnects}`}</p>;
}
const send = (socket, seq, stream = 'a') => act(() => socket.onmessage({ data: JSON.stringify({ type: 'telemetry', seq, stream_id: stream, data: {} }) }));

beforeEach(() => { FakeSocket.instances = []; vi.useFakeTimers(); });
afterEach(() => vi.useRealTimers());

describe('useLiveSocket', () => {
  it('connects, counts messages, flags sequence gaps and reconnects with backoff', () => {
    const got = vi.fn();
    render(<Probe onMessage={got} />);
    const first = FakeSocket.instances[0];
    expect(first.url).toBe('ws://api.test/ws/live');
    act(() => first.onopen());
    send(first, 1); send(first, 2); send(first, 5);
    expect(got).toHaveBeenCalledTimes(3);
    expect(screen.getByTestId('s')).toHaveTextContent('open|3|1|0');
    send(first, 1, 'new-stream'); // a new stream id resets the sequence without reporting a gap
    expect(screen.getByTestId('s')).toHaveTextContent('open|4|1|0');
    act(() => first.onclose());
    expect(screen.getByTestId('s')).toHaveTextContent('closed|4|1|1');
    act(() => vi.advanceTimersByTime(600));
    expect(FakeSocket.instances).toHaveLength(2);
    act(() => FakeSocket.instances[1].onclose());
    act(() => vi.advanceTimersByTime(600));
    expect(FakeSocket.instances).toHaveLength(2); // backoff doubled to 1 s
    act(() => vi.advanceTimersByTime(600));
    expect(FakeSocket.instances).toHaveLength(3);
  });
});

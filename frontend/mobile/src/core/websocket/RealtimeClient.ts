import { env } from '@core/config/env';
import { ClientEvent, ServerEvent } from '@core/websocket/types';

type Listener = (event: ServerEvent) => void;

const RECONNECT_DELAY = 3000;

export class RealtimeClient {
  private ws?: WebSocket;
  private token: string | null = null;
  private manualClose = false;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private listeners = new Map<string, Set<Listener>>();

  connect(token: string) {
    this.token = token;
    this.manualClose = false;
    this.openConnection();
  }

  disconnect() {
    this.manualClose = true;
    this.clearReconnect();
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.close();
    }
    this.ws = undefined;
  }

  on(type: string, handler: Listener) {
    const set = this.listeners.get(type) ?? new Set();
    set.add(handler);
    this.listeners.set(type, set);
    return () => {
      const existing = this.listeners.get(type);
      existing?.delete(handler);
      if (existing && existing.size === 0) {
        this.listeners.delete(type);
      }
    };
  }

  send(event: ClientEvent) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      return;
    }
    this.ws.send(JSON.stringify(event));
  }

  private openConnection() {
    if (!this.token) {
      return;
    }
    this.clearReconnect();
    try {
      const url = new URL(env.wsBaseUrl);
      url.searchParams.set('access_token', this.token);
      this.ws = new WebSocket(url.toString());
    } catch (err) {
      console.warn('Failed to open websocket:', err);
      this.scheduleReconnect();
      return;
    }

    this.ws.onopen = () => {
      // no-op, connection ack will arrive as event
    };

    this.ws.onerror = () => {
      // Errors will trigger close handler
    };

    this.ws.onclose = () => {
      this.ws = undefined;
      if (!this.manualClose) {
        this.scheduleReconnect();
      }
    };

    this.ws.onmessage = event => {
      try {
        const data: ServerEvent = JSON.parse(event.data);
        this.emit(data.type, data);
      } catch (err) {
        console.warn('Failed to parse websocket message', err);
      }
    };
  }

  private emit(type: string, event: ServerEvent) {
    const listeners = this.listeners.get(type);
    if (!listeners) {
      return;
    }
    listeners.forEach(listener => {
      try {
        listener(event);
      } catch (err) {
        console.warn('Realtime listener error', err);
      }
    });
  }

  private scheduleReconnect() {
    if (this.reconnectTimer || this.manualClose) {
      return;
    }
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.openConnection();
    }, RECONNECT_DELAY);
  }

  private clearReconnect() {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }
}

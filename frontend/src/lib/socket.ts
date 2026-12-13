type EventCallback = (data: any) => void;

class SocketService {
  private socket: any = null;
  private listeners: Map<string, Set<EventCallback>> = new Map();
  public isConnected = false;

  async connect(token?: string | null) {
    if (typeof window === 'undefined') return;
    if (this.socket) {
      if (this.socket.connected) return;
      this.socket.disconnect();
      this.socket = null;
    }
    if (!token || token.startsWith('demo_jwt_token_')) {
      this.isConnected = false;
      return;
    }

    const socketUrl = process.env.NEXT_PUBLIC_WS_URL || 'http://localhost:4000/realtime';
    try {
      const { io } = await import('socket.io-client');
      this.socket = io(socketUrl, {
        auth: { token },
        transports: ['websocket', 'polling'],
        reconnection: true,
        reconnectionAttempts: 5,
        reconnectionDelay: 3000,
        timeout: 5000,
      });

      this.socket.on('connect', () => {
        this.isConnected = true;
        this.dispatch('realtime:connected', { connected: true, socketId: this.socket?.id });
      });
      this.socket.on('disconnect', (reason: any) => {
        this.isConnected = false;
        this.dispatch('disconnect', { reason });
      });
      this.socket.on('connect_error', () => { this.isConnected = false; });

      const events = [
        'sales:created',
        'purchases:created',
        'inventory:updated',
        'notifications:created',
        'dashboard:refresh',
      ];
      events.forEach((event) => {
        this.socket?.on(event, (data: any) => this.dispatch(event, data));
      });
    } catch {
      this.isConnected = false;
    }
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.isConnected = false;
    }
  }

  on(event: string, callback: EventCallback) {
    if (!this.listeners.has(event)) this.listeners.set(event, new Set());
    this.listeners.get(event)?.add(callback);
    return () => this.listeners.get(event)?.delete(callback);
  }

  emit(event: string, data?: any) {
    if (this.socket?.connected) this.socket.emit(event, data);
    this.dispatch(event, data);
  }

  private dispatch(event: string, data: any) {
    this.listeners.get(event)?.forEach((callback) => callback(data));
  }
}

export const socketService = new SocketService();

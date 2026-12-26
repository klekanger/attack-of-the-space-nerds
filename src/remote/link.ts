import { type Role, roomPath } from './room-code';

// The connection between the game and the phone.
//
// Both open a WebSocket to the same room on the server (see worker/index.ts), which passes messages
// between them. That works at once, but every message goes by way of the server. So they also use the
// room to set up a direct connection (a WebRTC data channel), and send on that as soon as it is open.
// If it never opens, or closes, the messages go through the room.

export type LinkStatus =
  // No connection to the room (yet)
  | 'connecting'
  // In the room, but the other side is not there
  | 'waiting'
  // The other side is there
  | 'connected'
  // Another page took this one's place in the room. The link does not try again.
  | 'replaced';

export type LinkOptions = {
  role: Role;
  code: string;
  onMessage: (message: unknown) => void;
  onStatus: (status: LinkStatus) => void;
  // Called every time the room says that the other side is there, also when it already was
  onPeer?: () => void;
};

type Signal =
  | { type: 'peer'; connected: boolean }
  | { type: 'offer'; sdp: string }
  | { type: 'answer'; sdp: string }
  | { type: 'ice'; candidate: RTCIceCandidateInit };

const ICE_SERVERS = [{ urls: 'stun:stun.cloudflare.com:3478' }];
const CLOSE_REPLACED = 4000;
const FIRST_RETRY = 500;
const LONGEST_RETRY = 8000;

// The messages that the link handles itself. They come from the network, so their content is checked.
function isSignal(message: unknown): message is Signal {
  if (typeof message !== 'object' || message === null) return false;

  const { type, connected, sdp, candidate } = message as Record<
    string,
    unknown
  >;

  if (type === 'peer') return typeof connected === 'boolean';
  if (type === 'offer' || type === 'answer') return typeof sdp === 'string';
  if (type === 'ice')
    return typeof candidate === 'object' && candidate !== null;

  return false;
}

function parse(data: unknown): unknown {
  if (typeof data !== 'string') return undefined;

  try {
    return JSON.parse(data) as unknown;
  } catch {
    return undefined;
  }
}

export class Link {
  status: LinkStatus = 'connecting';
  private socket: WebSocket | undefined;
  private peer: RTCPeerConnection | undefined;
  private channel: RTCDataChannel | undefined;
  private retryDelay = FIRST_RETRY;
  private retryTimer: number | undefined;
  private closed = false;

  constructor(private readonly options: LinkOptions) {
    this.connect();
  }

  // True when messages go straight between the two devices, and not through the server
  get isDirect(): boolean {
    return this.channel?.readyState === 'open';
  }

  send(message: unknown) {
    const data = JSON.stringify(message);

    if (this.channel?.readyState === 'open') this.channel.send(data);
    else this.sendToRoom(data);
  }

  close() {
    this.closed = true;
    window.clearTimeout(this.retryTimer);
    this.closePeer();
    this.socket?.close();
  }

  private connect() {
    const { role, code } = this.options;
    const url = new URL(roomPath(code, role), window.location.href);
    url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';

    const socket = new WebSocket(url);
    this.socket = socket;

    socket.addEventListener('open', () => {
      this.retryDelay = FIRST_RETRY;
    });

    socket.addEventListener('message', (event) => {
      this.receive(parse(event.data), true);
    });

    socket.addEventListener('close', (event) => {
      if (this.socket !== socket) return;

      this.socket = undefined;
      this.closePeer();

      if (event.code === CLOSE_REPLACED) {
        this.closed = true;
        this.setStatus('replaced');
        return;
      }

      if (this.closed) return;

      // Try again, and wait longer each time
      this.setStatus('connecting');
      this.retryTimer = window.setTimeout(() => {
        this.connect();
      }, this.retryDelay);
      this.retryDelay = Math.min(this.retryDelay * 2, LONGEST_RETRY);
    });
  }

  private setStatus(status: LinkStatus) {
    if (this.status === status) return;

    this.status = status;
    this.options.onStatus(status);
  }

  private sendToRoom(data: string) {
    if (this.socket?.readyState === WebSocket.OPEN) this.socket.send(data);
  }

  private signal(signal: Signal) {
    this.sendToRoom(JSON.stringify(signal));
  }

  private receive(message: unknown, fromRoom: boolean) {
    if (message === undefined) return;

    if (!isSignal(message)) {
      this.options.onMessage(message);
      return;
    }

    // The messages that set up the direct connection only come through the room
    if (!fromRoom) return;

    if (message.type === 'peer') {
      this.closePeer();
      // Also when the other side was there already: a new device may have taken its place
      if (message.connected) this.options.onPeer?.();

      this.setStatus(message.connected ? 'connected' : 'waiting');

      // The game is the one that asks for the direct connection
      if (message.connected && this.options.role === 'host') {
        void this.offer().catch(() => {
          this.closePeer();
        });
      }

      return;
    }

    void this.handleSignal(message).catch(() => {
      // Without a direct connection the messages keep going through the room
      this.closePeer();
    });
  }

  private createPeer(): RTCPeerConnection {
    this.closePeer();

    const peer = new RTCPeerConnection({ iceServers: ICE_SERVERS });
    this.peer = peer;

    peer.addEventListener('icecandidate', (event) => {
      if (event.candidate) {
        this.signal({ type: 'ice', candidate: event.candidate.toJSON() });
      }
    });

    peer.addEventListener('connectionstatechange', () => {
      if (this.peer === peer && peer.connectionState === 'failed') {
        this.closePeer();
      }
    });

    peer.addEventListener('datachannel', (event) => {
      if (this.peer === peer) this.useChannel(event.channel);
    });

    return peer;
  }

  private useChannel(channel: RTCDataChannel) {
    this.channel = channel;

    channel.addEventListener('message', (event) => {
      this.receive(parse(event.data), false);
    });
  }

  private closePeer() {
    this.channel?.close();
    this.channel = undefined;
    this.peer?.close();
    this.peer = undefined;
  }

  private async offer() {
    const peer = this.createPeer();
    this.useChannel(peer.createDataChannel('input'));

    await peer.setLocalDescription();
    const sdp = peer.localDescription?.sdp;
    if (sdp && this.peer === peer) this.signal({ type: 'offer', sdp });
  }

  private async handleSignal(signal: Exclude<Signal, { type: 'peer' }>) {
    if (signal.type === 'offer') {
      const peer = this.createPeer();
      await peer.setRemoteDescription({ type: 'offer', sdp: signal.sdp });
      await peer.setLocalDescription();

      const sdp = peer.localDescription?.sdp;
      if (sdp && this.peer === peer) this.signal({ type: 'answer', sdp });
    } else if (signal.type === 'answer') {
      await this.peer?.setRemoteDescription({
        type: 'answer',
        sdp: signal.sdp,
      });
    } else {
      await this.peer?.addIceCandidate(signal.candidate);
    }
  }
}

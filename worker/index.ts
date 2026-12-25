import { DurableObject } from 'cloudflare:workers';
import { isRole, isRoomCode, otherRole } from '../src/remote/room-code';

// Connects a phone to the game it controls. The game ("host") and the phone ("controller") each open
// a WebSocket to the same room, and the room passes everything one of them sends on to the other.
// They use that to set up a direct connection (WebRTC), and as the way around when that is not possible.

// Longest message that is passed on. The largest ones are the WebRTC connection descriptions.
const MAX_MESSAGE_LENGTH = 16_384;
// Close code for a connection that another one with the same role took the place of
const CLOSE_REPLACED = 4000;

function peerMessage(connected: boolean): string {
  return JSON.stringify({ type: 'peer', connected });
}

export default {
  async fetch(request, env): Promise<Response> {
    const url = new URL(request.url);
    const [, api, room, code, ...rest] = url.pathname.split('/');

    if (api !== 'api' || room !== 'room' || rest.length > 0) {
      return new Response('Not found', { status: 404 });
    }

    if (!isRoomCode(code) || !isRole(url.searchParams.get('role'))) {
      return new Response('Bad request', { status: 400 });
    }

    if (request.headers.get('Upgrade') !== 'websocket') {
      return new Response('Expected a WebSocket', { status: 426 });
    }

    // Browsers always send Origin with a WebSocket. Only our own pages may use the rooms.
    const origin = request.headers.get('Origin');
    if (origin && new URL(origin).host !== url.host) {
      return new Response('Forbidden', { status: 403 });
    }

    return env.ROOMS.getByName(code).fetch(request);
  },
} satisfies ExportedHandler<Env>;

export class Room extends DurableObject<Env> {
  async fetch(request: Request): Promise<Response> {
    const role = new URL(request.url).searchParams.get('role');
    if (!isRole(role)) return new Response('Bad request', { status: 400 });

    // A room has one game and one phone. A new connection takes the place of an old one (a reloaded page).
    for (const old of this.ctx.getWebSockets(role)) {
      old.close(CLOSE_REPLACED, 'Replaced');
    }

    const { 0: client, 1: server } = new WebSocketPair();
    // The room can sleep between messages without losing the connections
    this.ctx.acceptWebSocket(server, [role]);

    const others = this.ctx.getWebSockets(otherRole(role));
    server.send(peerMessage(others.length > 0));
    for (const other of others) other.send(peerMessage(true));

    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(socket: WebSocket, message: string | ArrayBuffer) {
    if (typeof message !== 'string' || message.length > MAX_MESSAGE_LENGTH) {
      return;
    }

    for (const other of this.others(socket)) other.send(message);
  }

  async webSocketClose(socket: WebSocket) {
    this.left(socket);
    socket.close();
  }

  async webSocketError(socket: WebSocket) {
    this.left(socket);
  }

  private role(socket: WebSocket) {
    const [role] = this.ctx.getTags(socket);
    return isRole(role) ? role : undefined;
  }

  private others(socket: WebSocket): WebSocket[] {
    const role = this.role(socket);
    return role ? this.ctx.getWebSockets(otherRole(role)) : [];
  }

  // Tells the other side that it is alone, unless a new connection has already taken this one's place
  private left(socket: WebSocket) {
    const role = this.role(socket);
    if (!role) return;

    const replaced = this.ctx
      .getWebSockets(role)
      .some((other) => other !== socket);
    if (replaced) return;

    for (const other of this.others(socket)) other.send(peerMessage(false));
  }
}

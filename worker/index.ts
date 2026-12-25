import { DurableObject } from 'cloudflare:workers';
import {
  KEPT_SCORES,
  LIST_LENGTH,
  parseSubmission,
  SCORES_PATH,
  type ScoreEntry,
  type ScoreResult,
  type ScoreSubmission,
} from '../src/lib/leaderboard';
import { isRole, isRoomCode, otherRole } from '../src/remote/room-code';

// The Worker does two things: it keeps the global high score list, and it connects
// a phone to the game it controls.

// Longest body of a new score that is read
const MAX_SCORE_BODY_LENGTH = 512;
// Shortest time between two scores with the same name from the same address, in milliseconds.
// No game is that short. Others on the same network have other names.
const TIME_BETWEEN_SCORES = 10_000;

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

// True when the request comes from one of our own pages. Browsers send Origin with a WebSocket
// and with a POST, so this keeps other websites out. It does not stop a program that makes its own requests.
function isOwnOrigin(request: Request, isRequired: boolean): boolean {
  const origin = request.headers.get('Origin');
  if (!origin) return !isRequired;

  return URL.parse(origin)?.host === new URL(request.url).host;
}

async function scores(request: Request, env: Env): Promise<Response> {
  const board = env.SCORES.getByName('global');

  if (request.method === 'GET') {
    return Response.json(await board.top(), {
      headers: { 'Cache-Control': 'no-store' },
    });
  }

  if (request.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 });
  }

  if (!isOwnOrigin(request, true)) {
    return new Response('Forbidden', { status: 403 });
  }

  // Do not read a body that is far too long to be a score
  if (Number(request.headers.get('Content-Length')) > MAX_SCORE_BODY_LENGTH) {
    return new Response('Bad request', { status: 400 });
  }

  const body = await request.text();
  let submission: ScoreSubmission | undefined;

  try {
    if (body.length <= MAX_SCORE_BODY_LENGTH) {
      submission = parseSubmission(JSON.parse(body));
    }
  } catch {
    // Not JSON
  }

  if (!submission) return new Response('Bad request', { status: 400 });

  const address = request.headers.get('CF-Connecting-IP') ?? '';
  const result = await board.add(submission, address);

  return result
    ? Response.json(result)
    : new Response('Too many requests', { status: 429 });
}

export default {
  async fetch(request, env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === SCORES_PATH) return scores(request, env);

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

    // Only our own pages may use the rooms
    if (!isOwnOrigin(request, false)) {
      return new Response('Forbidden', { status: 403 });
    }

    return env.ROOMS.getByName(code).fetch(request);
  },
} satisfies ExportedHandler<Env>;

type ScoreRow = {
  name: string;
  score: number;
  skill: ScoreEntry['skill'];
  level: number;
  won: number;
  time: number;
};

// The global high score list. There is one of these for the whole game, with the scores in its own database.
export class Leaderboard extends DurableObject<Env> {
  // When each player (address and name) last sent a score. Forgotten when the object goes to sleep, which is fine.
  private readonly lastScoreFrom = new Map<string, number>();

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);

    ctx.storage.sql.exec(`
      CREATE TABLE IF NOT EXISTS scores (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        score INTEGER NOT NULL,
        skill TEXT NOT NULL,
        level INTEGER NOT NULL,
        won INTEGER NOT NULL,
        time INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS scores_by_score ON scores (score DESC, id);
    `);
  }

  // The best scores, best first. Of two equal scores, the one that was set first is ahead.
  top(): ScoreEntry[] {
    const rows = this.ctx.storage.sql.exec<ScoreRow>(
      'SELECT name, score, skill, level, won, time FROM scores ORDER BY score DESC, id LIMIT ?',
      LIST_LENGTH
    );

    return Array.from(rows, ({ won, ...row }) => ({
      ...row,
      hasWon: won === 1,
    }));
  }

  /**
   * Saves a new score. Returns its place and the new list, or nothing when the same
   * address sends scores faster than anyone can play.
   */
  add(submission: ScoreSubmission, address: string): ScoreResult | undefined {
    const now = Date.now();

    if (address) {
      const player = `${address} ${submission.name}`;
      const last = this.lastScoreFrom.get(player);
      if (last && now - last < TIME_BETWEEN_SCORES) return undefined;

      // Do not let the list of addresses grow without end
      if (this.lastScoreFrom.size > 1000) this.lastScoreFrom.clear();
      this.lastScoreFrom.set(player, now);
    }

    const { name, score, skill, level, hasWon } = submission;
    const { sql } = this.ctx.storage;

    sql.exec(
      'INSERT INTO scores (name, score, skill, level, won, time) VALUES (?, ?, ?, ?, ?, ?)',
      name,
      score,
      skill,
      level,
      hasWon ? 1 : 0,
      now
    );

    // The new score is the last of those with the same score, and is counted itself
    const { rank } = sql
      .exec<{
        rank: number;
      }>('SELECT COUNT(*) AS rank FROM scores WHERE score >= ?', score)
      .one();

    sql.exec(
      'DELETE FROM scores WHERE id NOT IN (SELECT id FROM scores ORDER BY score DESC, id LIMIT ?)',
      KEPT_SCORES
    );

    return { rank, top: this.top() };
  }
}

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

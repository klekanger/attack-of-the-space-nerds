import { DurableObject } from 'cloudflare:workers';
import { WORLDS } from '../src/levels/worlds';
import {
  GAMES_PATH,
  isScoreSkill,
  KEPT_SCORES,
  LIST_LENGTH,
  parseSubmission,
  parseTicket,
  SCORES_PATH,
  type ScoreEntry,
  type ScoreResult,
  type ScoreSkill,
  type ScoreSubmission,
} from '../src/lib/leaderboard';
import {
  isPossibleResult,
  maxScore,
  shortestPlayTime,
} from '../src/lib/score-limits';
import { SKILLS } from '../src/lib/skills';
import { isRole, isRoomCode, otherRole } from '../src/remote/room-code';

// The Worker does two things: it keeps the global high score list, and it connects
// a phone to the game it controls.
//
// A score is only taken together with the ticket that its game got when it started, and when
// it is not higher or faster than the levels allow (src/lib/score-limits.ts). That makes cheating
// harder, not impossible: the game runs in the player's browser.

// Longest body of a new score that is read
const MAX_SCORE_BODY_LENGTH = 512;
// Shortest time between two scores with the same name from the same address, in milliseconds.
// No game is that short. Others on the same network have other names.
const TIME_BETWEEN_SCORES = 10_000;
// A ticket for a game is thrown away when it is this old, in milliseconds
const LONGEST_GAME_TIME = 12 * 60 * 60 * 1000;
// The most tickets that are kept. The oldest go first.
const KEPT_TICKETS = 5000;
// Where the owner of the game looks at and removes scores, with the key in the secret ADMIN_KEY
const ADMIN_PATH = '/api/admin/scores';

// The secret is set with `wrangler secret put ADMIN_KEY`, so it is not in the generated Env
type AdminEnv = Env & { ADMIN_KEY?: string };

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

// Reads a small JSON body from one of our own pages. Returns nothing for anything else.
async function readBody(request: Request): Promise<unknown> {
  // Do not read a body that is far too long to be a score
  if (
    !isOwnOrigin(request, true) ||
    Number(request.headers.get('Content-Length')) > MAX_SCORE_BODY_LENGTH
  ) {
    return undefined;
  }

  const body = await request.text();
  if (body.length > MAX_SCORE_BODY_LENGTH) return undefined;

  try {
    return JSON.parse(body) as unknown;
  } catch {
    return undefined;
  }
}

// A game has started: hand out the ticket that its score must be sent with
async function games(request: Request, env: Env): Promise<Response> {
  if (request.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 });
  }

  const body = await readBody(request);
  const skill =
    typeof body === 'object' && body !== null && 'skill' in body
      ? body.skill
      : undefined;

  if (!isScoreSkill(skill)) return new Response('Bad request', { status: 400 });

  const ticket = await env.SCORES.getByName('global').start(skill);

  return Response.json({ ticket });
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

  const body = await readBody(request);
  const submission = parseSubmission(body);
  const ticket = parseTicket(body);

  if (!submission || !ticket) {
    return new Response('Bad request', { status: 400 });
  }

  const address = request.headers.get('CF-Connecting-IP') ?? '';
  const result = await board.add(submission, ticket, address);

  if (typeof result !== 'string') return Response.json(result);

  // The reason is for the owner of the game (see it with `wrangler tail`), not for the sender
  console.warn(`Score rejected (${result}): ${JSON.stringify(submission)}`);

  return new Response('Rejected', { status: 403 });
}

// True when the request has the admin key. Without a key in the Worker's secrets, nobody has it.
async function isAdmin(request: Request, env: AdminEnv): Promise<boolean> {
  const key = env.ADMIN_KEY;
  const given = request.headers.get('Authorization');
  if (!key || !given) return false;

  // Compare digests, which are equally long and take equally long to compare
  const encoder = new TextEncoder();
  const [a, b] = await Promise.all(
    [`Bearer ${key}`, given].map(async (text) =>
      crypto.subtle.digest('SHA-256', encoder.encode(text))
    )
  );

  return crypto.subtle.timingSafeEqual(a, b);
}

// Lists all the scores that are kept, or removes those with a given id or name
async function admin(request: Request, env: Env): Promise<Response> {
  if (!(await isAdmin(request, env))) {
    return new Response('Forbidden', { status: 403 });
  }

  const board = env.SCORES.getByName('global');

  if (request.method === 'GET') return Response.json(await board.all());

  if (request.method !== 'DELETE') {
    return new Response('Method not allowed', { status: 405 });
  }

  const { searchParams } = new URL(request.url);
  const id = Number(searchParams.get('id') ?? NaN);
  const name = searchParams.get('name');

  if (!name && !Number.isSafeInteger(id)) {
    return new Response('Give an id or a name', { status: 400 });
  }

  const removed = await board.remove(
    Number.isSafeInteger(id) ? id : undefined,
    name ?? undefined
  );

  return Response.json({ removed });
}

export default {
  async fetch(request, env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === SCORES_PATH) return scores(request, env);

    if (url.pathname === GAMES_PATH) return games(request, env);

    if (url.pathname === ADMIN_PATH) return admin(request, env);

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
      CREATE TABLE IF NOT EXISTS games (
        ticket TEXT PRIMARY KEY,
        skill TEXT NOT NULL,
        started INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS games_by_start ON games (started);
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

  // All the scores that are kept, with the id that `remove` takes
  all(): Array<ScoreRow & { id: number }> {
    return this.ctx.storage.sql
      .exec<ScoreRow & { id: number }>(
        'SELECT id, name, score, skill, level, won, time FROM scores ORDER BY score DESC, id'
      )
      .toArray();
  }

  // Removes the score with the given id, or all scores with the given name. Returns how many.
  remove(id: number | undefined, name: string | undefined): number {
    const { sql } = this.ctx.storage;
    const cursor =
      id === undefined
        ? sql.exec('DELETE FROM scores WHERE name = ?', name ?? '')
        : sql.exec('DELETE FROM scores WHERE id = ?', id);

    return cursor.rowsWritten;
  }

  // A game has started. Returns the ticket that its score must be sent with.
  start(skill: ScoreSkill): string {
    const { sql } = this.ctx.storage;
    const now = Date.now();
    const ticket = crypto.randomUUID();

    sql.exec('DELETE FROM games WHERE started < ?', now - LONGEST_GAME_TIME);
    sql.exec(
      'DELETE FROM games WHERE ticket NOT IN (SELECT ticket FROM games ORDER BY started DESC LIMIT ?)',
      KEPT_TICKETS - 1
    );
    sql.exec(
      'INSERT INTO games (ticket, skill, started) VALUES (?, ?, ?)',
      ticket,
      skill,
      now
    );

    return ticket;
  }

  // Why a score can not come from the game with the given ticket, or nothing when it can
  private reasonToReject(
    submission: ScoreSubmission,
    ticket: string,
    now: number
  ): string | undefined {
    const [game] = this.ctx.storage.sql
      .exec<{
        skill: string;
        started: number;
      }>('SELECT skill, started FROM games WHERE ticket = ?', ticket)
      .toArray();

    if (!game) return 'no such ticket';

    if (now - game.started > LONGEST_GAME_TIME) return 'old ticket';

    if (game.skill !== submission.skill) return 'another difficulty';

    if (!isPossibleResult(WORLDS, submission)) return 'no such level';

    if (now - game.started < shortestPlayTime(submission)) return 'too fast';

    const limit = maxScore(WORLDS, SKILLS[submission.skill], submission);

    return submission.score > limit ? `above ${limit}` : undefined;
  }

  /**
   * Saves a new score, if it can come from the game with the given ticket. A ticket works once.
   * Returns the place of the score and the new list, or the reason that it was turned away.
   */
  add(
    submission: ScoreSubmission,
    ticket: string,
    address: string
  ): ScoreResult | string {
    const now = Date.now();
    const { sql } = this.ctx.storage;

    if (address) {
      const player = `${address} ${submission.name}`;
      const last = this.lastScoreFrom.get(player);
      if (last && now - last < TIME_BETWEEN_SCORES) return 'too many';

      // Do not let the list of addresses grow without end
      if (this.lastScoreFrom.size > 1000) this.lastScoreFrom.clear();
      this.lastScoreFrom.set(player, now);
    }

    const reason = this.reasonToReject(submission, ticket, now);
    sql.exec('DELETE FROM games WHERE ticket = ?', ticket);
    if (reason) return reason;

    const { name, score, skill, level, hasWon } = submission;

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

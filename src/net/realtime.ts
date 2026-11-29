/**
 * Supabase Realtime (Broadcast + Presence) 최소 클라이언트.
 * - 프로젝트의 공개 URL / publishable(anon) 키만 사용하며 DB 스키마나 액세스 토큰이 필요 없다.
 * - 부산 여행 사이트(Busan-trip)에서 이미 쓰고 있는 것과 같은 프로젝트를 공유한다.
 */
export const SUPA_URL = 'https://rxsxbmbpetdwbcehsnts.supabase.co'
export const SUPA_KEY = 'sb_publishable_Jpch9M3IzuKDsRLIRfu5Dw_dHD6KhHD'
export const CHANNEL_PREFIX = 'kitchen-fighter'

export interface PresenceMember {
  clientId: string
  nickname: string
  role: 'host' | 'guest'
  at: number
}

export type SocketStatus = 'connecting' | 'joined' | 'closed'

interface Opts {
  code: string
  clientId: string
  nickname: string
  role: 'host' | 'guest'
  onMessage: (msg: Record<string, unknown>, from: string) => void
  onPresence: (members: PresenceMember[]) => void
  onStatus: (status: SocketStatus) => void
}

export class RoomSocket {
  readonly topic: string
  private ws: WebSocket | null = null
  private ref = 0
  private joinRef = '1'
  private joined = false
  private disposed = false
  private heartbeat: ReturnType<typeof setInterval> | null = null
  private retry: ReturnType<typeof setTimeout> | null = null
  private members = new Map<string, PresenceMember>()

  constructor(private opts: Opts) {
    this.topic = `realtime:${CHANNEL_PREFIX}:${opts.code}`
  }

  connect() {
    if (this.disposed) return
    this.opts.onStatus('connecting')
    let ws: WebSocket
    try {
      ws = new WebSocket(
        `wss://${new URL(SUPA_URL).host}/realtime/v1/websocket?apikey=${encodeURIComponent(SUPA_KEY)}&vsn=1.0.0`,
      )
    } catch {
      this.scheduleRetry()
      return
    }
    this.ws = ws
    ws.onopen = () => this.join()
    ws.onmessage = (ev) => this.frame(String(ev.data))
    ws.onerror = () => {}
    ws.onclose = () => {
      this.ws = null
      this.joined = false
      if (this.heartbeat) {
        clearInterval(this.heartbeat)
        this.heartbeat = null
      }
      this.opts.onStatus('closed')
      this.scheduleRetry()
    }
  }

  private scheduleRetry() {
    if (this.disposed || this.retry) return
    this.retry = setTimeout(() => {
      this.retry = null
      this.connect()
    }, 3500)
  }

  private join() {
    if (!this.ws || this.ws.readyState !== 1) return
    this.ref += 1
    this.joinRef = String(this.ref)
    this.ws.send(
      JSON.stringify({
        topic: this.topic,
        event: 'phx_join',
        ref: this.joinRef,
        join_ref: this.joinRef,
        payload: {
          config: {
            broadcast: { self: true, ack: true },
            presence: { key: this.opts.clientId },
            postgres_changes: [],
          },
          access_token: SUPA_KEY,
        },
      }),
    )
  }

  private frame(raw: string) {
    let m: { event?: string; payload?: Record<string, unknown>; ref?: string }
    try {
      m = JSON.parse(raw)
    } catch {
      return
    }
    if (!m || !m.event) return
    if (typeof console !== 'undefined') console.debug('[kf]', m.event, JSON.stringify(m.payload ?? {}).slice(0, 120))

    if (m.event === 'phx_reply' && m.ref === this.joinRef) {
      const p = (m.payload ?? {}) as { status?: string }
      if (p.status === 'ok') {
        this.joined = true
        this.opts.onStatus('joined')
        this.trackPresence()
        if (!this.heartbeat) this.heartbeat = setInterval(() => this.ping(), 25000)
      }
      return
    }

    if (m.event === 'presence_state') {
      this.members.clear()
      this.applyPresence(m.payload as Record<string, { metas?: { phx_ref?: string }[] } & Record<string, unknown>>)
      this.emitPresence()
      return
    }

    if (m.event === 'presence_diff') {
      const diff = (m.payload ?? {}) as {
        joins?: Record<string, { metas?: (Record<string, unknown> & { phx_ref?: string })[] }>
        leaves?: Record<string, unknown>
      }
      Object.keys(diff.leaves ?? {}).forEach((k) => this.members.delete(k))
      this.applyPresence(diff.joins ?? {})
      this.emitPresence()
      return
    }

    if (m.event === 'broadcast') {
      const p = (m.payload ?? {}) as { event?: string; payload?: Record<string, unknown> }
      if (p.event !== 'kf' || !p.payload) return
      const from = String((p.payload.from as string) ?? '')
      if (from === this.opts.clientId) return
      this.opts.onMessage(p.payload, from)
    }
  }

  private applyPresence(map: Record<string, { metas?: (Record<string, unknown> & { phx_ref?: string })[] }>) {
    Object.keys(map).forEach((key) => {
      const metas = map[key]?.metas ?? []
      const meta = metas[0] as Record<string, unknown> | undefined
      if (!meta) return
      const member: PresenceMember = {
        clientId: String(meta.clientId ?? key),
        nickname: String(meta.nickname ?? '요리사'),
        role: (meta.role as 'host' | 'guest') ?? 'guest',
        at: Number(meta.at ?? 0),
      }
      this.members.set(member.clientId, member)
    })
  }

  private emitPresence() {
    const list = [...this.members.values()].sort((a, b) => a.at - b.at)
    this.opts.onPresence(list)
  }

  private trackPresence() {
    if (!this.ws || this.ws.readyState !== 1) return
    this.ref += 1
    this.ws.send(
      JSON.stringify({
        topic: this.topic,
        event: 'presence',
        ref: String(this.ref),
        join_ref: this.joinRef,
        payload: {
          type: 'presence',
          event: 'track',
          payload: {
            clientId: this.opts.clientId,
            nickname: this.opts.nickname,
            role: this.opts.role,
            at: Date.now(),
          },
        },
      }),
    )
  }

  private ping() {
    if (!this.ws || this.ws.readyState !== 1) return
    this.ref += 1
    try {
      this.ws.send(JSON.stringify({ topic: 'phoenix', event: 'heartbeat', payload: {}, ref: String(this.ref) }))
    } catch {
      /* noop */
    }
  }

  send(payload: Record<string, unknown>) {
    if (!this.ws || this.ws.readyState !== 1 || !this.joined) return false
    this.ref += 1
    try {
      this.ws.send(
        JSON.stringify({
          topic: this.topic,
          event: 'broadcast',
          ref: String(this.ref),
          join_ref: this.joinRef,
          payload: {
            type: 'broadcast',
            event: 'kf',
            payload: { ...payload, from: this.opts.clientId },
          },
        }),
      )
      return true
    } catch {
      return false
    }
  }

  close() {
    this.disposed = true
    if (this.heartbeat) clearInterval(this.heartbeat)
    if (this.retry) clearTimeout(this.retry)
    try {
      this.ws?.close()
    } catch {
      /* noop */
    }
    this.ws = null
  }
}

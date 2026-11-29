import { useEffect, useRef, useState } from 'react'
import { BOT_PRESETS, GameEngine, HUMAN_AVATARS, type SeatConfig } from '../game/engine'
import type { GameState } from '../game/types'
import { HostClient, RemoteClient, type GameClient } from '../net/client'
import { Room, newRoomCode } from '../net/room'
import type { PresenceMember, SocketStatus } from '../net/realtime'
import { avatarImage } from '../game/assets'
import { CatChef, ChefHat, VeggieBand } from './mascot'

function placeholderState(myPlayerId: number, seats: SeatConfig[]): GameState {
  return {
    version: 0,
    stage: 'lobby',
    setIndex: 0,
    roundIndex: 0,
    players: seats.map((s, i) => ({
      id: i,
      name: s.name,
      title: s.title,
      isHuman: s.controller !== 'ai',
      controller: s.controller,
      avatar: s.avatar,
      tray: [],
      hand: [],
      handCount: 0,
      dishId: null,
      dishKnownByHuman: false,
      tokens: 0,
      msgPlus: 0,
      skipNextTurn: false,
      speech: null,
      setScore: null,
      totalScoreSum: 0,
    })),
    centerRow: [],
    dice: { d8: 1, d6: 1, rolling: false },
    turnPlayerId: null,
    turnOrder: [],
    turnIdx: 0,
    turnStage: 'item',
    pending: null,
    log: [],
    ingredientDeckCount: 0,
    itemDeckCount: 0,
    usedDishes: [],
    revealSeconds: 0,
    dishesRevealed: false,
    peek: null,
    scoring: null,
    setWinners: [],
    roundSummary: null,
    finalRanking: null,
    autoAdvanceAt: null,
    turnCount: 0,
    myPlayerId,
    known: {},
    introConfirmed: [],
    waitingFor: null,
  }
}

function buildSeats(members: PresenceMember[], myClientId: string, count = 4): SeatConfig[] {
  const host = members.find((m) => m.role === 'host') ?? members[0]
  const others = members.filter((m) => m.clientId !== host?.clientId).sort((a, b) => a.at - b.at)
  const humans = [host, ...others].filter(Boolean) as PresenceMember[]
  const seats: SeatConfig[] = []
  humans.slice(0, count).forEach((m, i) => {
    seats.push({
      name: m.nickname || `플레이어 ${i + 1}`,
      title: i === 0 ? '방장 셰프' : '도전자 셰프',
      avatar: HUMAN_AVATARS[i % HUMAN_AVATARS.length],
      controller: m.clientId === myClientId ? 'local' : 'remote',
      clientId: m.clientId,
    })
  })
  let bot = 0
  while (seats.length < count) {
    const preset = BOT_PRESETS[bot % BOT_PRESETS.length]
    seats.push({ ...preset, controller: 'ai' })
    bot += 1
  }
  return seats
}

export function LobbyScreen({
  onStart,
  onBack,
  initialRoom,
  onRoom,
  onExit,
}: {
  onStart: (c: GameClient) => void
  onBack: () => void
  initialRoom?: Room | null
  onRoom?: (r: Room | null) => void
  onExit?: () => void
}) {
  const [nick, setNick] = useState(() => localStorage.getItem('kf.nickname') ?? '')
  const [codeInput, setCodeInput] = useState('')
  const [room, setRoom] = useState<Room | null>(initialRoom ?? null)
  const [members, setMembers] = useState<PresenceMember[]>(initialRoom?.members ?? [])
  const [status, setStatus] = useState<SocketStatus>(initialRoom?.status ?? 'connecting')
  const [seats, setSeats] = useState<SeatConfig[] | null>(null)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)
  const [noHost, setNoHost] = useState(false)
  const [playerCount, setPlayerCount] = useState(4)
  const startedRef = useRef(false)
  const roomRef = useRef<Room | null>(initialRoom ?? null)

  /* 게임 → 로비 복귀: 이미 열려 있는 방을 그대로 사용 */
  useEffect(() => {
    const r = initialRoom
    if (!r) return
    roomRef.current = r
    startedRef.current = false
    setRoom(r)
    setMembers(r.members)
    setStatus(r.status)
    wireLobby(r)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialRoom])

  /* 게스트: 로비에 있는 동안 주기적으로 hello (늦은 입장/유실 대비) */
  useEffect(() => {
    if (!room || room.role !== 'guest') return
    const t = setInterval(() => {
      if (!startedRef.current) roomRef.current?.send({ t: 'hello' })
    }, 4000)
    return () => clearInterval(t)
  }, [room])

  /* 게스트인데 좌석표를 못 받으면 방을 찾지 못한 것 */
  useEffect(() => {
    if (!room || room.role !== 'guest' || seats) return
    const t = setTimeout(() => {
      if (!seats) setNoHost(true)
    }, 8000)
    return () => clearTimeout(t)
  }, [room, seats])

  /* 호스트: 인원이 바뀔 때마다 좌석표를 방송 */
  useEffect(() => {
    const r = roomRef.current
    if (!r || r.role !== 'host' || !room) return
    const preview = buildSeats(members.length ? members : [], r.clientId, playerCount)
    setSeats(preview)
    r.send({ t: 'seats', seats: preview, playerCount })
  }, [members, room, playerCount])

  const enterAsPlayer = (r: Room, finalSeats: SeatConfig[], myIndex: number) => {
    if (startedRef.current) return
    startedRef.current = true
    setSeats(finalSeats)
    const rc = new RemoteClient(placeholderState(myIndex, finalSeats), myIndex, r)
    r.handlers.onMembers = (m) => setMembers(m)
    r.handlers.onMessage = (mm) => {
      if (mm.t === 'state' && Number(mm.to) === myIndex) rc.applyState(mm.state as GameState)
      else if (mm.t === 'lobby') {
        rc.dispose()
        startedRef.current = false
        onExit?.()
      }
    }
    r.send({ t: 'hello' })
    onStart(rc)
  }

  const enterAsSpectator = (r: Room) => {
    if (startedRef.current) return
    startedRef.current = true
    const rc = new RemoteClient(placeholderState(-1, buildSeats(r.members, r.clientId, playerCount)), -1, r)
    r.handlers.onMembers = (m) => setMembers(m)
    r.handlers.onMessage = (mm) => {
      if (mm.t === 'state' && Number(mm.to) === -1) rc.applyState(mm.state as GameState)
      else if (mm.t === 'lobby') {
        rc.dispose()
        startedRef.current = false
        onExit?.()
      }
    }
    r.send({ t: 'hello' })
    onStart(rc)
  }

  const wireLobby = (r: Room) => {
    r.handlers.onMembers = (m) => setMembers(m)
    r.handlers.onStatus = (s) => setStatus(s)
    r.handlers.onMessage = (msg) => {
      if (msg.t === 'seats' && Array.isArray(msg.seats)) {
        setSeats(msg.seats as SeatConfig[])
        setNoHost(false)
        if (Number(msg.playerCount) === 5) setPlayerCount(5)
        else if (Number(msg.playerCount) === 4) setPlayerCount(4)
        return
      }
      if (msg.t === 'start' && Array.isArray(msg.seats)) {
        const finalSeats = msg.seats as SeatConfig[]
        setSeats(finalSeats)
        const myIndex = finalSeats.findIndex((s) => s.clientId === r.clientId)
        if (myIndex >= 0) enterAsPlayer(r, finalSeats, myIndex)
        return
      }
      if (msg.t === 'spectate' && String(msg.clientId ?? '') === r.clientId) {
        enterAsSpectator(r)
        return
      }
      if (msg.t === 'state' && Number(msg.to) === -1) {
        enterAsSpectator(r)
      }
    }
    r.send({ t: 'hello' })
  }

  const attachHost = (r: Room) => {
    roomRef.current = r
    startedRef.current = false
    r.handlers.onMembers = (m) => setMembers(m)
    r.handlers.onStatus = (s) => setStatus(s)
    r.handlers.onMessage = () => {}
    setRoom(r)
    onRoom?.(r)
  }

  const createRoom = () => {
    if (!nick.trim()) {
      setError('닉네임을 먼저 입력해 주세요.')
      return
    }
    localStorage.setItem('kf.nickname', nick.trim())
    setError('')
    const r = new Room(newRoomCode(), nick.trim(), 'host')
    r.connect()
    attachHost(r)
  }

  const joinRoom = () => {
    if (!nick.trim()) {
      setError('닉네임을 먼저 입력해 주세요.')
      return
    }
    const code = codeInput.replace(/\D/g, '').slice(0, 4)
    if (code.length !== 4) {
      setError('4자리 방 코드를 입력해 주세요.')
      return
    }
    localStorage.setItem('kf.nickname', nick.trim())
    setError('')
    setNoHost(false)
    const r = new Room(code, nick.trim(), 'guest')
    roomRef.current = r
    startedRef.current = false
    r.connect()
    wireLobby(r)
    setRoom(r)
    onRoom?.(r)
  }

  const startGame = () => {
    const r = roomRef.current
    if (!r || r.role !== 'host') return
    const finalSeats = buildSeats(members.length ? members : [], r.clientId, playerCount)
    const engine = new GameEngine({ seats: finalSeats, playerCount, localPlayerId: 0 })
    ;(window as unknown as { __kitchenFighter?: GameEngine }).__kitchenFighter = engine
    const hostClient = new HostClient(engine, 0, r, finalSeats)
    startedRef.current = true
    r.send({ t: 'start', seats: finalSeats })
    engine.startGame()
    onStart(hostClient)
  }

  const leave = () => {
    const r = roomRef.current
    r?.close()
    roomRef.current = null
    onRoom?.(null)
    setRoom(null)
    setSeats(null)
    setMembers([])
    setStatus('connecting')
    onBack()
  }

  const copyCode = async () => {
    if (!room) return
    try {
      await navigator.clipboard.writeText(room.code)
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    } catch {
      setCopied(false)
    }
  }

  const slotSeats = seats ?? []
  const humanCount = slotSeats.filter((s) => s.controller !== 'ai').length

  return (
    <div className="bg-veggie min-h-dvh">
      <VeggieBand className="h-4 w-full opacity-60" />
      <div className="mx-auto max-w-3xl px-3 pb-10 pt-3">
        <div className="flex flex-wrap items-center gap-2">
          <button onClick={onBack} className="btn btn-ghost !rounded-lg px-2 py-1 text-[12px]">
            ← 타이틀
          </button>
          <h1 className="logo-text text-[22px] sm:text-[26px]">멀티플레이</h1>
          <span className="chip ml-auto bg-cream-deep text-[10px] text-cocoa/70">
            {status === 'joined' ? '🟢 연결됨' : status === 'connecting' ? '🟡 연결 중…' : '🔴 끊김 (자동 재연결)'}
          </span>
        </div>

        <p className="mt-1 text-[11.5px] leading-relaxed text-cocoa/70">
          <b>같은 4자리 방 코드</b>를 입력한 사람끼리만 같은 테이블에 앉습니다. 빈 자리는 AI 봇이 채워 2인·3인도 바로 시작되고,
          게임이 이미 시작됐다면 <b>관전 모드</b>로 들어갑니다.
        </p>

        {!room ? (
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border-2 border-cocoa/20 bg-cream-light/90 p-3 shadow-sm">
              <label className="text-[11px] font-bold text-cocoa/70">닉네임</label>
              <input
                value={nick}
                onChange={(e) => setNick(e.target.value.slice(0, 8))}
                placeholder="예: 영진"
                className="mt-1 w-full rounded-lg border-2 border-cocoa/25 bg-white px-2 py-1.5 font-display text-[14px] outline-none focus:border-brand"
              />
              <button onClick={createRoom} className="btn btn-primary mt-3 w-full py-2.5 text-[15px]">
                <ChefHat size={18} /> 방 만들기 (방장)
              </button>
              <p className="mt-1 text-[10px] text-cocoa/55">4자리 코드가 생성됩니다. 친구에게 코드를 알려주세요.</p>
            </div>

            <div className="rounded-2xl border-2 border-cocoa/20 bg-cream-light/90 p-3 shadow-sm">
              <label className="text-[11px] font-bold text-cocoa/70">방 코드로 참가</label>
              <input
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
                placeholder="0000"
                inputMode="numeric"
                className="mt-1 w-full rounded-lg border-2 border-cocoa/25 bg-white px-2 py-1.5 text-center font-display text-[26px] tracking-[0.35em] outline-none focus:border-brand"
              />
              <button onClick={joinRoom} className="btn btn-wine mt-3 w-full py-2.5 text-[15px]">
                참가하기
              </button>
              <p className="mt-1 text-[10px] text-cocoa/55">방장이 시작하면 자동으로 게임에 들어갑니다.</p>
            </div>
            {error && (
              <div className="rounded-lg bg-wine/10 px-2 py-1 text-[11px] font-bold text-wine sm:col-span-2">{error}</div>
            )}
          </div>
        ) : (
          <div className="mt-3 rounded-2xl border-2 border-cocoa/20 bg-cream-light/90 p-3 shadow-sm">
            <div className="flex flex-wrap items-center gap-2">
              <span className="chip bg-brand text-white">{room.role === 'host' ? '방장' : '참가자'}</span>
              <div className="flex items-baseline gap-1">
                <span className="text-[11px] text-cocoa/60">방 코드</span>
                <span
                  data-room-code={room.code}
                  className="font-display text-[28px] leading-none tracking-[0.2em] text-wine sm:text-[30px]"
                >
                  {room.code}
                </span>
              </div>
              <button onClick={copyCode} className="btn btn-ghost !rounded-lg px-2 py-0.5 text-[11px]">
                {copied ? '복사됨 ✓' : '코드 복사'}
              </button>
              <button onClick={leave} className="btn btn-ghost ml-auto !rounded-lg px-2 py-0.5 text-[11px]">
                나가기
              </button>
            </div>

            <div className={`mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 ${playerCount === 5 ? 'lg:grid-cols-5' : 'lg:grid-cols-4'}`}>
              {Array.from({ length: playerCount }, (_, i) => i).map((i) => {
                const seat = slotSeats[i]
                const isBot = !seat || seat.controller === 'ai'
                const isMe = !!seat && seat.clientId === room.clientId
                return (
                  <div
                    key={i}
                    className={`relative flex flex-col items-center gap-1 rounded-xl border-2 p-2 ${
                      isBot ? 'border-dashed border-cocoa/25 bg-cream-deep/40' : 'border-brand bg-brand/10'
                    } ${isMe ? 'ring-2 ring-gold' : ''}`}
                  >
                    {isBot ? (
                      <div className="grid h-12 w-12 place-items-center rounded-full border-2 border-dashed border-cocoa/30 text-[18px]">
                        🤖
                      </div>
                    ) : (
                      <img
                        src={avatarImage(seat.avatar) || avatarImage('ultimate-recipe')}
                        alt={seat.name}
                        className="h-12 w-12 rounded-full border-2 border-cocoa/40 object-cover"
                      />
                    )}
                    <div className="w-full truncate text-center font-display text-[12px]">{isBot ? 'AI 봇' : seat.name}</div>
                    <div className="text-[9px] text-cocoa/55">
                      {isMe ? '나' : isBot ? (i === 0 ? '자리 비움' : '자동 채움') : i === 0 ? '방장' : '참가자'}
                    </div>
                  </div>
                )
              })}
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="text-[11px] text-cocoa/60">
                접속 {members.length}명 · 사람 {humanCount}명 + AI {playerCount - humanCount}명
              </span>
              {room.role === 'host' && (
                <div className="flex items-center gap-1">
                  <span className="text-[10px] text-cocoa/55">인원</span>
                  {[4, 5].map((n) => (
                    <button
                      key={n}
                      onClick={() => setPlayerCount(n)}
                      className={`rounded-lg border-2 px-2 py-0.5 text-[11px] font-bold ${
                        playerCount === n ? 'border-brand bg-brand text-white' : 'border-cocoa/25 bg-white text-cocoa/70'
                      }`}
                    >
                      {n}인
                    </button>
                  ))}
                </div>
              )}
              {room.role === 'host' ? (
                <button onClick={startGame} className="btn btn-primary ml-auto px-3 py-2 text-[13px]">
                  게임 시작 ({humanCount}인 + AI {playerCount - humanCount})
                </button>
              ) : (
                <span className="ml-auto rounded-lg bg-cocoa-dark/85 px-2 py-1 text-[11px] font-bold text-cream/80">
                  방장이 시작하기를 기다리는 중…
                </span>
              )}
            </div>
            {status !== 'joined' && (
              <p className="mt-1 text-[10px] text-wine">연결이 끊겼습니다. 자동으로 다시 연결하는 중…</p>
            )}
            {noHost && room.role === 'guest' && (
              <p className="mt-1 rounded-lg bg-wine/10 px-2 py-1 text-[10.5px] font-bold text-wine">
                이 코드의 방을 찾지 못했습니다. 방 코드를 다시 확인해 주세요. (방장이 같은 코드로 접속 중이어야 합니다)
              </p>
            )}
          </div>
        )}

        <div className="mt-4 flex items-center justify-center gap-3 opacity-70">
          <CatChef size={82} mood="wink" />
          <div className="max-w-xs text-[10.5px] leading-relaxed text-cocoa/60">
            멀티플레이에서는 방장 브라우저가 게임을 진행하고, 각자 화면에는 자기 패와 공개 정보만 보입니다. 요리 카드는 세트 시작
            10초만 모두에게 공개되고, 그 뒤엔 내 요리만 항상 앞면으로 보입니다.
          </div>
        </div>
      </div>
    </div>
  )
}

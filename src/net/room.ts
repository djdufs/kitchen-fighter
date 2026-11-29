import { RoomSocket, type PresenceMember, type SocketStatus } from './realtime'

export interface RoomHandlers {
  onMessage?: (msg: Record<string, unknown>, from: string) => void
  onMembers?: (members: PresenceMember[]) => void
  onStatus?: (status: SocketStatus) => void
}

/** 방(채널) 하나를 감싸 메시지 핸들러를 교체할 수 있게 한 객체 */
export class Room {
  socket: RoomSocket
  members: PresenceMember[] = []
  status: SocketStatus = 'connecting'
  handlers: RoomHandlers = {}
  readonly clientId: string
  readonly role: 'host' | 'guest'
  readonly code: string

  constructor(code: string, nickname: string, role: 'host' | 'guest') {
    this.code = code
    this.role = role
    this.clientId = `${role}-${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-3)}`
    this.socket = new RoomSocket({
      code,
      clientId: this.clientId,
      nickname: nickname || '요리사',
      role,
      onMessage: (msg, from) => this.handlers.onMessage?.(msg, from),
      onPresence: (members) => {
        this.members = members
        this.handlers.onMembers?.(members)
      },
      onStatus: (status) => {
        this.status = status
        this.handlers.onStatus?.(status)
      },
    })
  }

  connect() {
    this.socket.connect()
  }

  send(msg: Record<string, unknown>) {
    return this.socket.send(msg)
  }

  close() {
    this.socket.close()
  }
}

export function newRoomCode(): string {
  return String(1000 + Math.floor(Math.random() * 9000))
}

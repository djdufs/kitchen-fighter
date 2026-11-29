/* 엔진 헤드리스 시뮬레이션: 세트 3회를 자동 플레이로 끝까지 돌려 상태 머신을 검증한다. */
import { GameEngine, DEFAULT_SEATS } from '../src/game/engine'
import { DISH_BY_ID } from '../src/data/gameData'

const seed = Number(process.argv[2] ?? 20261129)
const count = Number(process.argv[3] ?? 4)
const engine = new GameEngine({ seed, speed: 0, playerCount: count, seats: DEFAULT_SEATS, autoLocal: true })

let lastStage = ''
let turns = 0
engine.subscribe(() => {
  const s = engine.getSnapshot()
  if (s.stage !== lastStage) {
    console.log(`[S${s.setIndex + 1} R${s.roundIndex + 1}] ${s.stage} | players=${s.players.length} row=${s.centerRow.length} | ${s.log.at(-1)?.text ?? ''}`)
    lastStage = s.stage
  }
  if (s.stage === 'turn' && s.turnStage === 'item') turns += 1
  if (s.stage === 'set-score') setTimeout(() => engine.nextSet(), 5)
})

process.on('uncaughtException', (e) => {
  console.error('UNCAUGHT', e)
  process.exit(1)
})

engine.startGame()
const started = Date.now()
const timer = setInterval(() => {
  const s = engine.getSnapshot()
  if (s.stage === 'game-over') {
    clearInterval(timer)
    console.log('\n=== GAME OVER ===')
    s.finalRanking!.forEach((r) => {
      const p = s.players[r.playerId]
      console.log(`${p.name}: 토큰 ${r.tokens}, 누적 ${r.total}점, 요리 ${DISH_BY_ID[p.dishId!].name}`)
    })
    console.log('로그', s.log.length, '턴', turns, '경과', ((Date.now() - started) / 1000).toFixed(1) + 's')
    engine.dispose()
    process.exit(0)
  }
  if (Date.now() - started > 120000) {
    console.error('TIMEOUT at', s.stage, s.turnPlayerId, s.roundIndex, s.setIndex)
    engine.dispose()
    process.exit(2)
  }
}, 15)

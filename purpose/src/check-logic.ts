import { DEFAULT_PURPOSE } from './data'
import {
  addDays,
  buildPurpose,
  earnedBadgeIds,
  levelFromXp,
  pickAction,
  streakInfo,
  totalXp,
} from './logic'
import type { AppState, Completion } from './types'

function assert(condition: unknown, message: string): void {
  if (!condition) throw new Error(message)
}

const answers = {
  who: 'closest',
  pain: 'loneliness',
  strength: 'listening',
  where: 'home',
  multiply: 'example',
  identity: 'I want to be someone who stays',
}

const en = buildPurpose(answers, 'en')
assert(en.includes('loneliness'), en)
assert(en.includes('listening'), en)
assert(en.includes('at home'), en)
assert(en.includes('I want to be someone who stays.'), en)
assert(en.includes('help others do the same'), en)

const et = buildPurpose(answers, 'et')
assert(et.includes('üksildust'), et)
assert(et.includes('kuulamise abil'), et)
assert(et.includes('kodus'), et)
assert(et.includes('aita teistel teha sama'), et)
assert(et.includes('I want to be someone who stays.'), et)

const self = buildPurpose({ ...answers, who: 'self', pain: 'fear', strength: 'steadiness' }, 'en')
assert(self.startsWith('Ease your own fear'), self)
const selfEt = buildPurpose({ ...answers, who: 'self', pain: 'unseen' }, 'et')
assert(selfEt.includes('enda märkamata jäämise valu'), selfEt)

assert(
  DEFAULT_PURPOSE.en === 'Reduce the suffering around you and, if possible, help others to do the same.',
  'default en',
)
assert(
  DEFAULT_PURPOSE.et === 'Vähenda kannatusi enda ümber ja võimalusel aita teistel teha sama.',
  'default et',
)

const completions: Completion[] = [
  { date: '2026-12-15', actionId: 'self-water', note: '' },
  { date: '2026-12-16', actionId: 'close-listen', note: 'I listened well' },
  { date: '2026-12-17', actionId: 'multiply-tell', note: '' },
]
assert(streakInfo(completions, '2026-12-17').current === 3, 'current streak')
assert(streakInfo(completions, '2026-12-18').current === 3, 'alive streak')
assert(streakInfo(completions, '2026-12-19').current === 0, 'broken streak')
assert(streakInfo(completions, '2026-12-19').longest === 3, 'longest kept')
assert(totalXp(completions) === 40, `xp ${totalXp(completions)}`)

const month = streakInfo(
  [
    { date: '2026-01-31', actionId: 'self-water', note: '' },
    { date: '2026-02-01', actionId: 'self-water', note: '' },
  ],
  '2026-02-01',
)
assert(month.current === 2, 'month boundary')
assert(addDays('2026-01-31', 1) === '2026-02-01', 'addDays')

const picked = pickAction('2026-12-17', [], [])
assert(picked === pickAction('2026-12-17', [], []), 'stable pick')
assert(pickAction('2026-12-17', [], [picked]) !== picked, 'swap pick')

const base: AppState = {
  version: 1,
  onboarded: true,
  onboardingStep: 0,
  lang: 'en',
  purpose: { mode: 'personal', texts: { en: 'A', et: 'B' }, answers: {} },
  discover: { index: 0, phase: 'ask', answers: {}, drafts: {}, draftsEdited: false },
  completions: [{ date: '2026-12-17', actionId: 'self-water', note: '' }],
  assignment: null,
}
const badges = earnedBadgeIds(base, '2026-12-17')
assert(badges.includes('first'), 'first badge')
assert(badges.includes('words'), 'words badge')
assert(!badges.includes('streak3'), 'no 3-day yet')
assert(levelFromXp(0).id === 'seed', 'seed')
assert(levelFromXp(30).id === 'kindling', 'kindling')
assert(levelFromXp(150).remaining === 100, 'keeper remaining')

console.log('purpose checks ok')
console.log(en)
console.log(et)

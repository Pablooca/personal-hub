export const EVENT_CATEGORIES = ['work', 'master', 'research', 'training', 'personal', 'vacation', 'holiday'] as const
export type EventCategory = (typeof EVENT_CATEGORIES)[number]

export const PROJECT_AREAS = ['research', 'engineering', 'academic', 'personal'] as const
export type ProjectArea = (typeof PROJECT_AREAS)[number]

export const PROJECT_STATUSES = ['backlog', 'in_progress', 'review', 'completed'] as const
export type ProjectStatus = (typeof PROJECT_STATUSES)[number]

export const TASK_STATUSES = ['todo', 'in_progress', 'review', 'done'] as const
export type TaskStatus = (typeof TASK_STATUSES)[number]

export const TASK_CATEGORIES = ['work', 'personal'] as const
export type TaskCategory = (typeof TASK_CATEGORIES)[number]

export const PRIORITIES = ['low', 'medium', 'high'] as const
export type Priority = (typeof PRIORITIES)[number]

export const TX_TYPES = ['income', 'expense', 'investment'] as const
export type TxType = (typeof TX_TYPES)[number]

export interface CalendarEvent {
  id: string
  user_id?: string
  title: string
  description: string
  start_at: string // ISO timestamp
  end_at: string // ISO timestamp
  category: EventCategory
  is_completed: boolean
  all_day: boolean
  series_id: string | null
  created_at: string
}

export interface Project {
  id: string
  user_id?: string
  title: string
  area: ProjectArea
  status: ProjectStatus
  progress: number
  priority: Priority
  description: string
  start_date: string | null // YYYY-MM-DD
  deadline: string | null // YYYY-MM-DD — end date
  repo_url: string | null
  notes: string
  /** When it was pinned to the overview; null = not pinned. */
  pinned_at: string | null
  /** Roadmap project it comes from; null = none. Absent while the Lote 2 migration has not run: never send it then. */
  roadmap_id?: string | null
  created_at: string
  updated_at: string
}

export const RECURRENCES = ['daily', 'weekdays', 'weekly', 'biweekly', 'monthly', 'yearly'] as const
export type Recurrence = (typeof RECURRENCES)[number]

export interface ProjectTask {
  id: string
  user_id?: string
  project_id: string | null // null → standalone task with a category
  category: TaskCategory | null
  title: string
  status: TaskStatus
  is_done: boolean // always status === 'done'
  jira_key: string | null
  description: string
  priority: Priority
  start_date: string | null // YYYY-MM-DD
  due_date: string | null // YYYY-MM-DD
  /** When completed, the next one is created. */
  recurrence: Recurrence | null
  created_at: string
}

export interface Transaction {
  id: string
  user_id?: string
  date: string // YYYY-MM-DD
  type: TxType
  category: string
  concept: string
  amount: number
  account: string
  created_at: string
}

export const CATEGORY_COLORS = ['rose', 'orange', 'amber', 'lime', 'emerald', 'teal', 'cyan', 'sky', 'indigo', 'violet', 'fuchsia', 'slate'] as const
export type CategoryColor = (typeof CATEGORY_COLORS)[number]

export interface Category {
  id: string
  user_id?: string
  name: string // lower-case; matches transactions.category
  type: TxType
  color: CategoryColor
  /** Monthly limit for expenses; null = none. */
  budget: number | null
  created_at: string
}

/** "Concepts that contain X are Y". */
export interface CategoryRule {
  id: string
  user_id?: string
  pattern: string
  type: TxType
  category: string
  created_at: string
}

/** A subscription or any other charge that repeats. */
export interface Bill {
  id: string
  user_id?: string
  name: string
  amount: number
  category: string
  account: string
  period: 'weekly' | 'monthly' | 'bimonthly' | 'quarterly' | 'yearly'
  anchor_date: string // YYYY-MM-DD, one real charge date
  /** Days before the charge to warn (0 = no warning). */
  notify_days: number
  active: boolean
  created_at: string
}

export const ACCOUNT_KINDS = ['checking', 'savings', 'credit', 'cash', 'investment'] as const
export type AccountKind = (typeof ACCOUNT_KINDS)[number]

export interface Account {
  id: string
  user_id?: string
  name: string
  kind: AccountKind
  color: CategoryColor
  is_primary: boolean
  created_at: string
}

export const SUBJECT_STATUSES = ['in_progress', 'passed', 'failed'] as const
export type SubjectStatus = (typeof SUBJECT_STATUSES)[number]

export interface StudyProgram {
  id: string
  user_id?: string
  name: string
  institution: string
  academic_year: string
  total_credits: number | null
  created_at: string
}

export interface StudySubject {
  id: string
  user_id?: string
  program_id: string
  name: string
  code: string
  credits: number
  semester: string
  professor: string
  color: CategoryColor
  status: SubjectStatus
  /** Official grade (e.g. from the acta). Overrides the calculated one. */
  final_grade: number | null
  target_grade: number
  /** I have the notes printed: only then do its topics go into the study plan. */
  on_paper: boolean
  created_at: string
}

export const ASSESSMENT_KINDS = ['delivery', 'exam'] as const
export type AssessmentKind = (typeof ASSESSMENT_KINDS)[number]

export interface StudyAssessment {
  id: string
  user_id?: string
  subject_id: string
  name: string
  weight: number // % of the final grade
  grade: number | null // 0–10, null = not graded yet
  /** 'delivery' = has a deadline · 'exam' = happens at a date and time. */
  kind: AssessmentKind
  /** Delivery deadline or exam date+time (ISO). Drives the Telegram reminders. */
  due_at: string | null
  /** Delivered / sat: no more reminders. */
  is_done: boolean
  created_at: string
}

export interface StudyFile {
  id: string
  user_id?: string
  subject_id: string
  name: string
  topic: string
  storage_path: string
  size_bytes: number
  created_at: string
}

/** A topic of a subject and how far its study has gone. */
export interface StudyTopic {
  id: string
  user_id?: string
  subject_id: string
  position: number
  name: string
  /** Underlined (with the colour system). */
  highlighted: boolean
  /** First full pass done. */
  studied: boolean
  /** Spaced reviews done after the first pass. */
  reviews: number
  /** YYYY-MM-DD of the first pass or the last review: drives the next review. */
  last_studied: string | null
  /** Intensive pass before the exam. */
  final_pass: boolean
  /** 1 = flojo · 2 = regular · 3 = dominado. */
  confidence: number | null
  /** Test traps, doubts. */
  notes: string
  /** Pages in the summary PDF (weights the daily load). */
  pages: number | null
  created_at: string
}

export const TEST_KINDS = ['topic', 'global', 'mock'] as const
export type TestKind = (typeof TEST_KINDS)[number]

/** A practice test or mock exam (from the subject folder). */
/** A question of a test, read from its PDF. */
export interface StudyQuestion {
  id: string
  user_id?: string
  test_id: string
  position: number
  /** "1"…"35", or "B1" for an open question. */
  label: string
  /** choice = one right option · open = written answer, graded by hand with the solution. */
  kind: 'choice' | 'open'
  prompt: string
  options: string[]
  /** Index of the right option. */
  correct: number | null
  explanation: string
  /** Points of an open question. */
  points: number | null
  created_at: string
}

/** One go at a test in the web: answers saved as they are given. */
export interface StudyAttempt {
  id: string
  user_id?: string
  test_id: string
  started_at: string
  /** null while it is in progress. */
  finished_at: string | null
  /** question id → chosen option. */
  answers: Record<string, number>
  /** question id → written answer and the points given with the solution. */
  open_answers: Record<string, { text: string; points: number | null }>
  correct: number | null
  total: number | null
  /** Out of 10, choice questions only. */
  score: number | null
  created_at: string
}

export interface StudyTest {
  id: string
  user_id?: string
  subject_id: string
  /** null = covers the whole subject. */
  topic_id: string | null
  position: number
  name: string
  /** topic = test of one topic · global = whole syllabus · mock = mock exam. */
  kind: TestKind
  /** Difficulty level (1 = básico … 4 = experto). */
  level: number | null
  questions: number | null
  /** Time to sit it as a timed mock. */
  minutes: number | null
  /** Where the file is, relative to the subject folder. */
  path: string
  /** Last grade, out of 10. */
  score: number | null
  best: number | null
  attempts: number
  last_done: string | null // YYYY-MM-DD
  notes: string
  created_at: string
}

export interface StudyPlanPhase {
  name: string
  start: string // YYYY-MM-DD
  end: string // YYYY-MM-DD
  goal: string
}

/** An exam-prep plan of a program: phases, weekly goals and dated blocks. */
export interface StudyPlan {
  id: string
  user_id?: string
  program_id: string
  name: string
  start_date: string // YYYY-MM-DD
  end_date: string // YYYY-MM-DD
  /** First exam day. */
  exam_date: string | null
  phases: StudyPlanPhase[]
  notes: string
  created_at: string
}

export const PLAN_ITEM_KINDS = ['goal', 'study', 'test', 'review', 'mock', 'buffer', 'rest', 'milestone'] as const
export type PlanItemKind = (typeof PLAN_ITEM_KINDS)[number]

export interface StudyPlanItem {
  id: string
  user_id?: string
  plan_id: string
  subject_id: string | null
  topic_id: string | null
  test_id: string | null
  /** goal = weekly goal (date → end_date) · the rest are tasks of one day. */
  kind: PlanItemKind
  date: string // YYYY-MM-DD
  end_date: string | null // YYYY-MM-DD, weekly goals only
  title: string
  notes: string
  is_done: boolean
  /** '' = by hand · 'placeholder' = generic, waiting for the syllabus · 'module' = generated from the syllabus. */
  origin: string
  created_at: string
}

// ---------------------------------------------------------------------------
// Plan Diario (Máster + Idiomas)
// ---------------------------------------------------------------------------
export const LANGUAGES = ['de', 'fr', 'it'] as const
export type LanguageId = (typeof LANGUAGES)[number]
export const LANGUAGE_STATUSES = ['active', 'maintenance', 'waiting'] as const
export type LanguageStatus = (typeof LANGUAGE_STATUSES)[number]

/** One row per user: weekly budget and the language phase. */
export interface PlannerSettings {
  id: string
  user_id?: string
  /** Planned minutes per week (capped at 600 = 10 h). */
  weekly_minutes: number
  /** Most minutes any one day can take. */
  max_daily_minutes: number
  /** Days of the week available, 0 = Monday … 6 = Sunday. */
  study_days: number[]
  /** 1 = reactivar alemán · 2 = alemán + francés · 3 = mantenimiento + francés + italiano. */
  language_phase: number
  /** State of each language; missing = what the phase says. */
  language_status: Partial<Record<LanguageId, LanguageStatus>>
  created_at: string
}

export const BLOCK_SOURCES = ['master', 'language'] as const
export type BlockSource = (typeof BLOCK_SOURCES)[number]
export const BLOCK_TASKS = ['study', 'review', 'test', 'mock', 'grammar', 'vocab', 'writing', 'other'] as const
export type BlockTask = (typeof BLOCK_TASKS)[number]

/**
 * A block of the daily plan. Language and hand-made blocks live only here;
 * a Master block mirrors a study-plan task (`plan_item_id`) to keep its minutes.
 */
export interface DailyBlock {
  id: string
  user_id?: string
  date: string // YYYY-MM-DD
  source: BlockSource
  task: BlockTask
  title: string
  detail: string
  /** Planned minutes. */
  minutes: number
  /** Real minutes spent. */
  spent_minutes: number
  is_done: boolean
  plan_item_id: string | null
  subject_id: string | null
  language: LanguageId | null
  /** Lesson key of the curriculum, e.g. "de-UA02-T01" (unit key for writings). */
  lesson: string
  /** 'auto' = created by the planner · 'manual' = by hand. */
  origin: string
  created_at: string
}

/** How far a topic of the language curriculum has gone. */
export interface LanguageProgress {
  id: string
  user_id?: string
  language: LanguageId
  /** "de-UA02-T01" */
  lesson: string
  /** Grammar sheet studied. */
  grammar_done: boolean
  /** Deck imported and studied in Quizlet. */
  quizlet_done: boolean
  completed_on: string | null // YYYY-MM-DD
  notes: string
  created_at: string
}

/** A writing (or solved exercises): the PDF lives in IndexedDB / Storage, here only its metadata. */
export interface LanguageWriting {
  id: string
  user_id?: string
  language: LanguageId
  /** Unit key, e.g. "de-UA03". */
  unit: string
  title: string
  /** Plain text, optional (to copy it and ask for a correction). */
  text: string
  words: number
  /** 1–10, null = not corrected yet. */
  grade: number | null
  comments: string
  file_name: string
  file_size: number
  /** Key of the PDF in IndexedDB ('' = no file). */
  blob_id: string
  /** Copy in Supabase Storage ('' = only on this device). */
  storage_path: string
  written_on: string // YYYY-MM-DD
  created_at: string
}

/** A card added by hand to a deck of the curriculum (or to a chapter's writing deck). */
export interface LanguageVocab {
  id: string
  user_id?: string
  language: LanguageId
  /** Deck key, e.g. "de-Cap03-D1", or "de-Cap03-W" (vocabulario de apoyo para redacción). */
  deck: string
  term: string
  form: string
  es: string
  example: string
  created_at: string
}

/** Salud: height for the BMI and the personal goals (one row per user). */
export interface HealthProfile {
  id: string
  user_id?: string
  height_cm: number | null
  target_weight: number | null
  step_goal: number
  sleep_goal_minutes: number
  created_at: string
}

/** One weigh-in. */
export interface WeightLog {
  id: string
  user_id?: string
  date: string // YYYY-MM-DD
  time: string // HH:MM ('' = unknown)
  weight_kg: number
  notes: string
  created_at: string
}

/** One night of sleep, keyed by the day you wake up. Stages are optional. */
export interface SleepLog {
  id: string
  user_id?: string
  date: string // YYYY-MM-DD (wake-up day)
  total_minutes: number
  deep_minutes: number | null
  light_minutes: number | null
  rem_minutes: number | null
  bedtime: string // HH:MM
  wake_time: string // HH:MM
  resting_hr: number | null
  avg_breath: number | null
  min_breath: number | null
  notes: string
  created_at: string
}

/** Steps and distance walked in a day. */
export interface StepLog {
  id: string
  user_id?: string
  date: string // YYYY-MM-DD
  steps: number
  distance_km: number | null
  created_at: string
}

/** An exam sat in Idiomas → Exámenes. */
export interface LanguageExam {
  id: string
  user_id?: string
  language: LanguageId
  title: string
  /** Chapters, levels, focus, length, smart. */
  config: Record<string, unknown>
  total: number
  correct: number
  /** Out of 10. */
  score: number
  /** By chapter and by kind of question. */
  breakdown: Record<string, unknown>
  /** Ids of the questions failed (the smart exam repeats them). */
  failures: string[]
  taken_on: string // YYYY-MM-DD
  created_at: string
}

// ---------------------------------------------------------------------------
// Pokémon Competitive (TCG & VGC)
// ---------------------------------------------------------------------------
export const POKEMON_GAMES = ['tcg', 'vgc'] as const
export type PokemonGame = (typeof POKEMON_GAMES)[number]

export const MATCH_FORMATS = ['bo1', 'bo3'] as const
export type MatchFormat = (typeof MATCH_FORMATS)[number]

export const TOURNAMENT_CATEGORIES = [
  'league_challenge', 'league_cup', 'regional', 'special', 'international', 'worlds',
  'global_challenge', 'grand_challenge', 'online', 'local', 'other',
] as const
export type TournamentCategory = (typeof TOURNAMENT_CATEGORIES)[number]

export const TOURNAMENT_STATUSES = ['planned', 'in_progress', 'finished', 'dropped'] as const
export type TournamentStatus = (typeof TOURNAMENT_STATUSES)[number]

export const ROUND_RESULTS = ['win', 'loss', 'tie', 'bye', 'no_show'] as const
export type RoundResult = (typeof ROUND_RESULTS)[number]

export type RoundPhase = 'swiss' | 'top_cut'
export type TopCutType = 'standard' | 'asymmetric'

/**
 * Who goes on after a Swiss phase: "players with `points` or more (max `max`) OR the top `top`,
 * whichever is higher". Any part may be missing.
 */
export interface AdvanceRule {
  points: number | null
  top: number | null
  max: number | null
}

/** One Swiss phase of a multi-phase event (e.g. 8 rounds BO1, then 3 more for those with 16+ points). */
export interface SwissPhase {
  rounds: number
  format: MatchFormat
  /** Who advances to the next phase (or to the top cut, after the last one). */
  advance: AdvanceRule | null
  /** Players that really went on, once known. Absent = not noted. */
  advanced?: number | null
}

export interface TcgDeck {
  id: string
  user_id?: string
  name: string
  format: string
  /** 1–2 sprite slugs that identify the deck. */
  icons: string[]
  list_text: string
  notes: string
  /** Physically built: its cards are not available for anything else. */
  is_built: boolean
  /** Base archetype in the Road to Birmingham metagame (Limitless Labs id, e.g. "dragapult-ex"); '' = none. */
  archetype: string
  /** Earlier version this list evolves from (Cocinada 2 → Cocinada 1); null = first of its family. */
  parent_id: string | null
  /** 1, 2, 3… within its family; null = not versioned. */
  version: number | null
  /** Cards changed against the parent version. */
  changelog: string
  /** Road to Birmingham testing pool status. */
  testing?: TestingStatus
  created_at: string
}

/** Past lists of a deck; the current one is in the deck itself. */
export interface DeckVersion {
  id: string
  user_id?: string
  deck_id: string
  from_date: string // YYYY-MM-DD
  list_text: string
  note: string
  created_at: string
}

/** Plan against an archetype, for one deck or for all (deck_id = null). */
export interface MatchupNote {
  id: string
  user_id?: string
  deck_id: string | null
  archetype: string // rivalKey
  name: string
  icons: string[]
  notes: string
  created_at: string
}

/** Cards I own: one row per print + language + condition + finish. */
export interface OwnedCard {
  id: string
  user_id?: string
  tcgdex_id: string
  set_code: string
  set_name: string
  number: string
  /** Name in the card's own language. */
  name: string
  name_en: string
  category: 'pokemon' | 'trainer' | 'energy'
  /** Same signature = same card for deck building (reprints). */
  signature: string
  rarity: string
  image: string | null
  language: string
  condition: string
  finish: string
  first_edition: boolean
  signed: boolean
  altered: boolean
  grade_company: string
  grade: string
  quantity: number
  location: string
  for_sale: boolean
  paid: number | null
  acquired_at: string | null
  cm_product: number | null
  /** Cardmarket's daily guide: lowest and trend in any language. */
  ref_low: number | null
  ref_trend: number | null
  ref_date: string | null
  /** Lowest price in this card's language, noted by hand. */
  own_price: number | null
  own_price_date: string | null
  /** Legal in Standard (any print of the card); null = not checked yet. */
  standard: boolean | null
  standard_date: string | null
  /** Kind of trainer card; '' = not a trainer, or not known yet. */
  subtype: '' | 'supporter' | 'stadium' | 'item' | 'tool'
  notes: string
  created_at: string
}

/** Value of the collection on a day. */
export interface CollectionSnapshot {
  id: string
  user_id?: string
  date: string
  total: number
  cards: number
  created_at: string
}

export interface VgcTeam {
  id: string
  user_id?: string
  name: string
  regulation: string
  paste: string
  notes: string
  created_at: string
}

export interface Tournament {
  id: string
  user_id?: string
  game: PokemonGame
  name: string
  date: string // YYYY-MM-DD
  mode: 'in_person' | 'online'
  location: string
  category: TournamentCategory
  format: string
  /** Registered from the start (playing round 1). */
  players: number | null
  /** Late registrations in round 1: they join in round 2 at 0-1. */
  late_players: number
  /** Late registrations in round 2: they join in round 3 at 0-2. */
  late_players_r2: number
  /** Late registrations in round 1 given a bye instead of a loss: they join in round 2 at 1-0. */
  late_byes?: number
  /** Late registrations in round 2 given byes: they join in round 3 at 2-0. */
  late_byes_r2?: number
  /** Players that dropped at the end of each round (index 0 = after round 1); null = not noted. */
  round_drops: (number | null)[]
  swiss_rounds: number | null
  swiss_format: MatchFormat
  /** Empty = a single Swiss phase of `swiss_rounds` at `swiss_format`. */
  swiss_phases: SwissPhase[]
  has_top_cut: boolean
  top_cut_type: TopCutType
  top_cut_size: number | null
  /** Asked explicitly, never assumed: null until the player answers. */
  top_cut_format: MatchFormat | null
  /** Format of the final when it differs from the rest of the top cut; null = same as top_cut_format. */
  final_format?: MatchFormat | null
  made_top_cut: boolean
  deck_id: string | null
  team_id: string | null
  status: TournamentStatus
  /** Best bracket reached: 1 = champion, 2 = finalist, 4 = top 4… */
  placement_bracket: number | null
  /** Exact final position, if known. */
  placement: number | null
  cp: number | null
  notes: string
  created_at: string
}

/** One game inside a match. `first` = did I go first (null = not recorded / VGC). */
export interface RoundGame {
  result: 'win' | 'loss' | 'tie'
  first: boolean | null
  /** Intentional draw (ID): the round was agreed, nothing was played. It is the only entry of its round. */
  agreed?: boolean
  /** VGC: my Pokémon brought to this game (up to 4). */
  mine?: string[]
  /** VGC: species of the rival's team it brought to this game (up to 4). */
  rival?: string[]
  /** VGC: species of the rival that mega evolved in this game ('' = none). */
  rival_mega?: string
}

export interface RivalPokemon {
  species: string
  item: string
  nature: string
  moves: string[]
}

// ------------------------------------------- matches outside a tournament
/** A Pokémon as seen in a replay (complete with open team sheets). */
export interface ReplayMon {
  species: string
  item: string
  ability: string
  nature: string
  tera: string
  moves: string[]
}
/** What a Pokémon did in one game. Damage in % of HP, summed. */
export interface ReplayLine {
  species: string
  /** Stone it used to mega evolve. */
  mega: string
  tera: string
  kos: number
  /** Turn it fainted. */
  fainted: number | null
  dealt: number
  taken: number
  hp: number
  /** [move, times used] */
  moves: [string, number][]
}
export interface ReplaySide {
  name: string
  rating: number | null
  rating_after: number | null
  /** In order of appearance; the first `leads` started the game. */
  brought: string[]
  leads: number
  left: number
  crits: number
  misses: number
  /** Turns lost to flinching, paralysis, sleep… */
  lost_turns: number
  mons: ReplayLine[]
}
export interface ReplayGame {
  /** Showdown replay id. */
  id: string
  /** Best-of-3 room it belongs to ('' = single game). */
  set: string
  number: number | null
  format: string
  rated: boolean
  at: string | null
  turns: number
  seconds: number
  end: 'ko' | 'forfeit' | 'timeout'
  result: RoundGame['result']
  mine: ReplaySide
  rival: ReplaySide
  /** Turn by turn; each line starts with 1 (me), 2 (rival) or 0. Not in the offline copy. */
  log?: { n: number; e: string[] }[]
}

/** A single game (BO1) or a set (BO3) outside a tournament. */
export interface PokemonMatch {
  id: string
  user_id?: string
  game: PokemonGame
  date: string // YYYY-MM-DD
  format: MatchFormat
  result: RoundGame['result']
  games: RoundGame[]
  won_dice: boolean | null
  went_first: boolean | null
  deck_id: string | null
  team_id: string | null
  /** Where it was played: Showdown ladder, TCG Live, with friends… */
  venue: string
  opponent_name: string
  opponent_archetype: string
  opponent_icons: string[]
  opponent_deck_name: string
  opponent_pokemon: RivalPokemon[]
  my_pokemon: string[]
  /** VGC replays: both whole teams. */
  teams: { mine: ReplayMon[]; rival: ReplayMon[] } | null
  replays: ReplayGame[]
  notes: string
  /** Road to Birmingham: what decided the game ('' = not set). Legacy single tag; `reasons` supersedes it. */
  cause?: GameCause
  /** Why it was lost: built-in keys (see LOSS_REASONS) or custom labels. */
  reasons?: string[]
  /** One line: what I would do differently. */
  lesson?: string
  /** Kind of session it was played in ('' = before it was recorded: testing). */
  session?: MatchSession
  /** Mulligans I took (whole match). */
  mulligans?: number
  /** Mulligans the rival took. */
  opp_mulligans?: number
  created_at: string
}

export type MatchSession = '' | 'testing' | 'local' | 'online' | 'tournament'

export type GameCause = '' | 'brick' | 'mulligan' | 'misplay' | 'prized' | 'godhand' | 'outplayed'
/** Road to Birmingham testing pool: '' = not in the pool. */
export type TestingStatus = '' | 'active' | 'paused' | 'discarded'

/** A coaching mark on one step of a replay. */
export interface ReplayNote {
  step: number
  kind: 'misplay' | 'key' | 'turning'
  note: string
}

/** A Pokémon TCG Live game log, imported to replay it step by step. */
export interface PtcglReplay {
  id: string
  user_id?: string
  match_id: string | null
  /** Tournament round it was played in (one log per game). */
  round_id: string | null
  deck_id: string | null
  date: string // YYYY-MM-DD
  player: string
  opponent: string
  /** Limitless Labs archetype id detected (or chosen) for the opponent; '' = unknown. */
  archetype: string
  result: 'win' | 'loss' | 'tie' | null
  went_first: boolean | null
  log_text: string
  annotations: ReplayNote[]
  created_at: string
}

/** Gameplan against one archetype of the metagame. */
export interface MatchupBlueprint {
  id: string
  user_id?: string
  /** Limitless Labs archetype id. */
  archetype: string
  /** What to choose after winning the coin toss. */
  dice: 'first' | 'second' | ''
  turn1: string
  turn2: string
  /** e.g. 2-2-2, 1-2-3. */
  prize_route: string
  /** Cards of the rival to play around. */
  play_around: string
  notes: string
  created_at: string
}

/** Record of an opponent as the event goes on (our match included). */
export interface RivalRecord {
  w: number
  l: number
  t: number
  dropped: boolean
  /** One of the wins was a bye: it does not count for Op Win %. */
  bye: boolean
}

export interface TournamentRound {
  id: string
  user_id?: string
  tournament_id: string
  phase: RoundPhase
  number: number
  result: RoundResult
  games: RoundGame[]
  won_dice: boolean | null
  went_first: boolean | null
  opponent_name: string
  /** TCG: archetype id, 'other' for a custom one, '' when unknown. */
  opponent_archetype: string
  opponent_icons: string[]
  opponent_deck_name: string
  /** VGC: up to 4 Pokémon seen. */
  opponent_pokemon: RivalPokemon[]
  /** null = not noted. */
  opponent_record: RivalRecord | null
  /** VGC: the species I brought from my own team. */
  my_pokemon: string[]
  /** TCG: the rival's deck list (PTCGL format), when the event publishes it. */
  opponent_list: string
  /** Table where it was played; null = not noted. */
  table_number: number | null
  notes: string
  /** Why it was lost: built-in keys (see LOSS_REASONS) or custom labels. */
  reasons?: string[]
  /** One line: what I would do differently. */
  lesson?: string
  /** Mulligans I took (whole match). */
  mulligans?: number
  /** Mulligans the rival took. */
  opp_mulligans?: number
  created_at: string
}

// ---------------------------------------------------------------------------
// Running & Race Prep
// ---------------------------------------------------------------------------
export const RUN_TYPES = ['easy', 'interval', 'tempo', 'long', 'race'] as const
export type RunType = (typeof RUN_TYPES)[number]

export const BLOCK_KINDS = ['warmup', 'strides', 'progressive', 'main', 'hills', 'easy', 'cooldown'] as const
export type BlockKind = (typeof BLOCK_KINDS)[number]

/** One part of a structured session, e.g. "5–6 × 800 m in 4:30, 3 min recovery". */
export interface WorkoutBlock {
  kind: BlockKind
  reps: number
  /** "5–6 reps": anything from `reps` to `reps_max` fulfils it. */
  reps_max: number | null
  unit: 's' | 'm'
  /** Seconds or metres of each rep. */
  amount: number
  /** Recovery between reps. */
  recovery_s: number | null
  /** 'time' = seconds per rep · 'pace' = seconds per km. */
  target_kind: 'time' | 'pace' | null
  target_s: number | null
  /** Hill reps only: `amount` goes up, then recovery, then `down` (same unit) back down. */
  hill?: { recovery_s: number | null; down: number }
  /** Run flat out (a test such as the magic mile): its pace comes from current fitness. */
  all_out?: boolean
}

/** A block as it was actually run. */
export interface RunBlock extends WorkoutBlock {
  done: boolean
  /** Per rep: seconds (blocks in metres) or pace in s/km (blocks in time); null = not run or not timed. */
  splits: (number | null)[]
  /** Hill reps: how many were run (they are counted, not timed). */
  reps_done?: number
}

export interface Shoe {
  id: string
  user_id?: string
  name: string
  /** Kilometres before using the app. */
  start_km: number
  limit_km: number
  retired: boolean
  /** Preselected in new runs. */
  is_default: boolean
  created_at: string
}

/** Reusable structured session. */
export interface RunWorkout {
  id: string
  user_id?: string
  name: string
  type: RunType
  blocks: WorkoutBlock[]
  created_at: string
}

export interface RaceGoal {
  id: string
  user_id?: string
  name: string
  date: string // YYYY-MM-DD
  distance_km: number
  /** Previous personal best over this distance (seconds). */
  previous_best_s: number | null
  target_s: number
  notes: string
  created_at: string
}

/** A planned session. */
export interface RunPlanSession {
  id: string
  user_id?: string
  goal_id: string
  date: string // YYYY-MM-DD
  type: RunType
  distance_km: number
  pace_s: number | null // target pace, s/km
  description: string
  blocks: WorkoutBlock[]
  created_at: string
}

/** A session actually run. */
export interface Run {
  id: string
  user_id?: string
  /** The planned session it fulfils, if any. */
  plan_id: string | null
  date: string // YYYY-MM-DD
  type: RunType
  distance_km: number
  duration_s: number
  /** Pace of the fast part (intervals / tempo blocks), s/km. */
  work_pace_s: number | null
  avg_hr: number | null
  rpe: number | null // 1–10
  /** All-out effort (test or race): the best basis for the projection. */
  is_test: boolean
  notes: string
  blocks: RunBlock[]
  shoe_id: string | null
  created_at: string
}

/** Ticked items of a cheat-sheet checklist, in one project. */
export interface ProjectChecklist {
  id: string
  user_id?: string
  project_id: string
  sheet_id: string
  /** `section/item` of each ticked item. */
  ticked: string[]
  created_at: string
}

/** A preference shared by every device. See lib/settings.ts. */
export interface UserSetting {
  id: string
  user_id?: string
  /** Its localStorage key. */
  key: string
  /** The text localStorage has; null = cleared. */
  value: string | null
  created_at: string
}

export interface Tables {
  project_checklists: ProjectChecklist
  user_settings: UserSetting
  events: CalendarEvent
  projects: Project
  project_tasks: ProjectTask
  transactions: Transaction
  categories: Category
  accounts: Account
  study_programs: StudyProgram
  study_subjects: StudySubject
  study_assessments: StudyAssessment
  study_files: StudyFile
  study_topics: StudyTopic
  study_tests: StudyTest
  study_questions: StudyQuestion
  study_attempts: StudyAttempt
  study_plans: StudyPlan
  study_plan_items: StudyPlanItem
  tcg_decks: TcgDeck
  vgc_teams: VgcTeam
  tournaments: Tournament
  tournament_rounds: TournamentRound
  pokemon_matches: PokemonMatch
  race_goals: RaceGoal
  run_plan: RunPlanSession
  runs: Run
  run_workouts: RunWorkout
  category_rules: CategoryRule
  bills: Bill
  shoes: Shoe
  deck_versions: DeckVersion
  matchup_notes: MatchupNote
  owned_cards: OwnedCard
  collection_snapshots: CollectionSnapshot
  planner_settings: PlannerSettings
  daily_blocks: DailyBlock
  language_progress: LanguageProgress
  language_writings: LanguageWriting
  language_vocab: LanguageVocab
  language_exams: LanguageExam
  health_profile: HealthProfile
  weight_logs: WeightLog
  sleep_logs: SleepLog
  step_logs: StepLog
  ptcgl_replays: PtcglReplay
  matchup_blueprints: MatchupBlueprint
}

export type TableName = keyof Tables
export type Dataset = { [K in TableName]: Tables[K][] }
/** Row payload for inserts: server-managed fields are optional. */
export type NewRow<K extends TableName> = Omit<Tables[K], 'id' | 'user_id' | 'created_at' | 'updated_at'> & {
  id?: string
}

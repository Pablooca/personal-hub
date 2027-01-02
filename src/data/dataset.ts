import type { Dataset, TableName } from '../lib/types'

export const TABLES: TableName[] = [
  'events', 'projects', 'project_tasks', 'transactions', 'categories', 'accounts',
  'study_programs', 'study_subjects', 'study_assessments', 'study_files', 'study_topics', 'study_tests', 'study_questions', 'study_attempts', 'study_plans', 'study_plan_items',
  'tcg_decks', 'vgc_teams', 'deck_versions', 'matchup_notes', 'tournaments', 'tournament_rounds', 'pokemon_matches', 'owned_cards', 'collection_snapshots',
  'shoes', 'race_goals', 'run_plan', 'runs', 'run_workouts',
  'category_rules', 'bills',
  'planner_settings', 'daily_blocks', 'language_progress', 'language_writings', 'language_vocab', 'language_exams',
  'health_profile', 'weight_logs', 'sleep_logs', 'step_logs', 'ptcgl_replays', 'matchup_blueprints',
  'project_checklists', 'user_settings',
]

/** Added by the Lote 2 migration (supabase/migrations). Until it runs, nothing may be written to them. */
export const LOTE2_TABLES: TableName[] = ['project_checklists', 'user_settings']

/** A dataset with every table present (empty). Always merge loaded data over this. */
export const emptyDataset = (): Dataset => ({
  events: [],
  projects: [],
  project_tasks: [],
  transactions: [],
  categories: [],
  accounts: [],
  study_programs: [],
  study_subjects: [],
  study_assessments: [],
  study_files: [],
  study_topics: [],
  study_tests: [],
  study_questions: [],
  study_attempts: [],
  study_plans: [],
  study_plan_items: [],
  tcg_decks: [],
  vgc_teams: [],
  deck_versions: [],
  matchup_notes: [],
  owned_cards: [],
  collection_snapshots: [],
  tournaments: [],
  tournament_rounds: [],
  pokemon_matches: [],
  shoes: [],
  race_goals: [],
  run_plan: [],
  runs: [],
  run_workouts: [],
  category_rules: [],
  bills: [],
  planner_settings: [],
  daily_blocks: [],
  language_progress: [],
  language_writings: [],
  language_vocab: [],
  language_exams: [],
  health_profile: [],
  weight_logs: [],
  sleep_logs: [],
  step_logs: [],
  ptcgl_replays: [],
  matchup_blueprints: [],
  project_checklists: [],
  user_settings: [],
})

/** Fill in any table missing from an older/partial dataset (e.g. demo data saved by a previous version). */
export function completeDataset(partial: Partial<Dataset> | null | undefined): Dataset {
  const out = emptyDataset()
  if (!partial) return out
  for (const t of TABLES) {
    const rows = (partial as Record<string, unknown>)[t]
    if (!Array.isArray(rows)) continue
    // Copies saved before structured sessions existed have no `blocks`.
    const needsBlocks = (t === 'run_plan' || t === 'runs') && rows.some((r) => !Array.isArray((r as { blocks?: unknown }).blocks))
    ;(out as Record<TableName, unknown[]>)[t] = needsBlocks ? rows.map((r) => ({ ...(r as object), blocks: (r as { blocks?: unknown[] }).blocks ?? [] })) : rows
  }
  return out
}

/**
 * Child rows that disappear with their parent (mirrors the ON DELETE CASCADE
 * foreign keys), so local state and Demo Mode behave like Postgres.
 */
export function cascadeRemove(d: Dataset, table: TableName, ids: Set<string>): Dataset {
  const next = { ...d, [table]: (d[table] as { id: string }[]).filter((r) => !ids.has(r.id)) } as Dataset
  if (table === 'projects') next.project_checklists = next.project_checklists.filter((c) => !ids.has(c.project_id))
  if (table === 'projects') next.project_tasks = next.project_tasks.filter((t) => !t.project_id || !ids.has(t.project_id))
  if (table === 'study_programs') {
    const plans = new Set(next.study_plans.filter((p) => ids.has(p.program_id)).map((p) => p.id))
    const subjects = new Set(next.study_subjects.filter((s) => ids.has(s.program_id)).map((s) => s.id))
    const after = plans.size ? cascadeRemove(next, 'study_plans', plans) : next
    return subjects.size ? cascadeRemove(after, 'study_subjects', subjects) : after
  }
  if (table === 'study_topics') {
    next.study_tests = next.study_tests.map((t) => (t.topic_id && ids.has(t.topic_id) ? { ...t, topic_id: null } : t))
    next.study_plan_items = next.study_plan_items.map((i) => (i.topic_id && ids.has(i.topic_id) ? { ...i, topic_id: null } : i))
  }
  if (table === 'study_tests') {
    next.study_questions = next.study_questions.filter((q) => !ids.has(q.test_id))
    next.study_attempts = next.study_attempts.filter((a) => !ids.has(a.test_id))
  }
  if (table === 'study_tests') next.study_plan_items = next.study_plan_items.map((i) => (i.test_id && ids.has(i.test_id) ? { ...i, test_id: null } : i))
  if (table === 'study_plan_items') next.daily_blocks = next.daily_blocks.filter((b) => !b.plan_item_id || !ids.has(b.plan_item_id))
  if (table === 'study_subjects') next.daily_blocks = next.daily_blocks.map((b) => (b.subject_id && ids.has(b.subject_id) ? { ...b, subject_id: null } : b))
  if (table === 'study_plans') {
    const gone = new Set(next.study_plan_items.filter((i) => ids.has(i.plan_id)).map((i) => i.id))
    next.daily_blocks = next.daily_blocks.filter((b) => !b.plan_item_id || !gone.has(b.plan_item_id))
  }
  if (table === 'study_plans') next.study_plan_items = next.study_plan_items.filter((i) => !ids.has(i.plan_id))
  if (table === 'study_subjects') {
    next.study_assessments = next.study_assessments.filter((a) => !ids.has(a.subject_id))
    next.study_files = next.study_files.filter((f) => !ids.has(f.subject_id))
    const topics = new Set(next.study_topics.filter((t) => ids.has(t.subject_id)).map((t) => t.id))
    const tests = new Set(next.study_tests.filter((t) => ids.has(t.subject_id)).map((t) => t.id))
    next.study_topics = next.study_topics.filter((t) => !ids.has(t.subject_id))
    next.study_tests = next.study_tests.filter((t) => !ids.has(t.subject_id))
    next.study_questions = next.study_questions.filter((q) => !tests.has(q.test_id))
    next.study_attempts = next.study_attempts.filter((a) => !tests.has(a.test_id))
    next.study_plan_items = next.study_plan_items.map((i) => (i.topic_id && topics.has(i.topic_id)) || (i.test_id && tests.has(i.test_id)) ? { ...i, topic_id: i.topic_id && topics.has(i.topic_id) ? null : i.topic_id, test_id: i.test_id && tests.has(i.test_id) ? null : i.test_id } : i)
    next.study_plan_items = next.study_plan_items.map((i) => (i.subject_id && ids.has(i.subject_id) ? { ...i, subject_id: null } : i))
  }
  if (table === 'race_goals') {
    const sessions = new Set(next.run_plan.filter((p) => ids.has(p.goal_id)).map((p) => p.id))
    return sessions.size ? cascadeRemove(next, 'run_plan', sessions) : next
  }
  if (table === 'shoes') next.runs = next.runs.map((r) => (r.shoe_id && ids.has(r.shoe_id) ? { ...r, shoe_id: null } : r))
  if (table === 'run_plan') next.runs = next.runs.map((r) => (r.plan_id && ids.has(r.plan_id) ? { ...r, plan_id: null } : r))
  if (table === 'tournaments') next.tournament_rounds = next.tournament_rounds.filter((r) => !ids.has(r.tournament_id))
  if (table === 'tcg_decks') {
    next.deck_versions = next.deck_versions.filter((v) => !ids.has(v.deck_id))
    next.matchup_notes = next.matchup_notes.filter((m) => !m.deck_id || !ids.has(m.deck_id))
  }
  if (table === 'tcg_decks') next.tournaments = next.tournaments.map((t) => (t.deck_id && ids.has(t.deck_id) ? { ...t, deck_id: null } : t))
  if (table === 'tcg_decks') next.pokemon_matches = next.pokemon_matches.map((m) => (m.deck_id && ids.has(m.deck_id) ? { ...m, deck_id: null } : m))
  if (table === 'tcg_decks') next.ptcgl_replays = next.ptcgl_replays.map((r) => (r.deck_id && ids.has(r.deck_id) ? { ...r, deck_id: null } : r))
  if (table === 'tcg_decks') next.tcg_decks = next.tcg_decks.map((d) => (d.parent_id && ids.has(d.parent_id) ? { ...d, parent_id: null } : d))
  if (table === 'tournament_rounds') next.ptcgl_replays = next.ptcgl_replays.map((r) => (r.round_id && ids.has(r.round_id) ? { ...r, round_id: null } : r))
  if (table === 'pokemon_matches') next.ptcgl_replays = next.ptcgl_replays.map((r) => (r.match_id && ids.has(r.match_id) ? { ...r, match_id: null } : r))
  if (table === 'vgc_teams') next.pokemon_matches = next.pokemon_matches.map((m) => (m.team_id && ids.has(m.team_id) ? { ...m, team_id: null } : m))
  if (table === 'vgc_teams') next.tournaments = next.tournaments.map((t) => (t.team_id && ids.has(t.team_id) ? { ...t, team_id: null } : t))
  return next
}

import { Activity as ActivityIcon, Clock3, Timer, Music2, ListTodo, Cat, Sparkles, GlassWater, NotebookPen, Hourglass, Globe2, BarChart3 } from 'lucide-react'
import ClockWidget, { ClockSettings } from './Clock'
import PomodoroWidget, { PomodoroSettings } from './Pomodoro'
import LyricWallWidget, { LyricWallSettings } from './LyricWall'
import TasksWidget, { TasksSettings } from './Tasks'
import CompanionWidget, { CompanionSettings } from './Companion'
import ActivityWidget, { ActivitySettings } from './Activity'
import {
  SparkWidget, SparkSettings, HabitWidget, HabitSettings, NotesWidget, NotesSettings,
  CountdownWidget, CountdownSettings, WorldClockWidget, WorldClockSettings, StatsWidget, StatsSettings,
} from './Misc'

export const SIZES = [
  { value: '1x1', label: '1×1', title: 'Compact' },
  { value: '2x1', label: '2×1', title: 'Wide' },
  { value: '1x2', label: '1×2', title: 'Tall' },
  { value: '2x2', label: '2×2', title: 'Hero' },
]

export const WIDGETS = {
  clock: { name: 'Hero Clock', desc: 'Big type, date, caption and live weather.', icon: Clock3, Component: ClockWidget, Settings: ClockSettings },
  pomodoro: { name: 'Focus Timer', desc: 'Pomodoro ring, sessions and ambient sound.', icon: Timer, Component: PomodoroWidget, Settings: PomodoroSettings, single: true },
  lyricwall: { name: 'LyricWall', desc: 'Now playing with synced lyrics and full-screen mode.', icon: Music2, Component: LyricWallWidget, Settings: LyricWallSettings },
  tasks: { name: 'Focus List', desc: 'Quick-add checklist for the next small steps.', icon: ListTodo, Component: TasksWidget, Settings: TasksSettings },
  companion: { name: 'Zen Companion', desc: 'A pixel cat that naps while you focus.', icon: Cat, Component: CompanionWidget, Settings: CompanionSettings },
  spark: { name: 'Daily Spark', desc: 'Facts, brain breaks, code and math trivia.', icon: Sparkles, Component: SparkWidget, Settings: SparkSettings },
  habit: { name: 'Habit Tracker', desc: 'Tap-to-fill daily counter and study streak.', icon: GlassWater, Component: HabitWidget, Settings: HabitSettings },
  notes: { name: 'Scratchpad', desc: 'Markdown notes for quick thoughts.', icon: NotebookPen, Component: NotesWidget, Settings: NotesSettings, extra: true },
  countdown: { name: 'Countdown', desc: 'Days, hours and minutes to an exam or deadline.', icon: Hourglass, Component: CountdownWidget, Settings: CountdownSettings, extra: true },
  worldclock: { name: 'World Clock', desc: 'Several time zones at a glance.', icon: Globe2, Component: WorldClockWidget, Settings: WorldClockSettings, extra: true },
  activity: { name: 'Activity', desc: 'What Claude Code and your other apps are doing, and when they finish.', icon: ActivityIcon, Component: ActivityWidget, Settings: ActivitySettings },
  stats: { name: 'Focus Stats', desc: 'Minutes studied today and the last 7 days.', icon: BarChart3, Component: StatsWidget, Settings: StatsSettings, extra: true },
}

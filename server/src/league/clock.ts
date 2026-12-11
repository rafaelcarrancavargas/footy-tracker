const ZONE = 'America/New_York'

const parts = (at: Date) => {
  const read = new Intl.DateTimeFormat('en-US', {
    timeZone: ZONE, hour12: false, weekday: 'short',
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  }).formatToParts(at)
  const find = (type: string) => read.find((p) => p.type === type)!.value
  return {
    year: Number(find('year')), month: Number(find('month')), day: Number(find('day')),
    hour: Number(find('hour')) % 24, minute: Number(find('minute')), second: Number(find('second')),
    weekday: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(find('weekday')),
  }
}

const offset = (at: Date) => {
  const p = parts(at)
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - at.getTime()
}

/// A wall clock reading in New York as the instant it means, resolved twice so the DST edges land right.
export function fromNewYork(
  year: number, month: number, day: number, hour: number, minute = 0, second = 0,
): Date {
  const wall = Date.UTC(year, month - 1, day, hour, minute, second)
  const once = wall - offset(new Date(wall))
  return new Date(wall - offset(new Date(once)))
}

export function newYorkParts(at: Date) {
  return parts(at)
}

/// The Sunday of the New York week a date falls in, at midnight.
export function weekStart(at: Date): number {
  const p = parts(at)
  return fromNewYork(p.year, p.month, p.day, 0).getTime() - p.weekday * 86_400_000
}

export function lastSundayAt(hour: number, before: Date): Date {
  for (let day = 0; day <= 8; day++) {
    const p = parts(new Date(before.getTime() - day * 86_400_000))
    if (p.weekday !== 0) continue
    const when = fromNewYork(p.year, p.month, p.day, hour)
    if (when.getTime() <= before.getTime()) return when
  }
  return new Date(before.getTime() - 7 * 86_400_000)
}

export function nextSundayAt(hour: number, after: Date): Date {
  for (let day = 0; day <= 8; day++) {
    const p = parts(new Date(after.getTime() + day * 86_400_000))
    if (p.weekday !== 0) continue
    const when = fromNewYork(p.year, p.month, p.day, hour)
    if (when.getTime() > after.getTime()) return when
  }
  return new Date(after.getTime() + 7 * 86_400_000)
}

export function lastDailyAt(hour: number, before: Date): Date {
  for (let day = 0; day <= 2; day++) {
    const p = parts(new Date(before.getTime() - day * 86_400_000))
    const when = fromNewYork(p.year, p.month, p.day, hour)
    if (when.getTime() <= before.getTime()) return when
  }
  return new Date(before.getTime() - 86_400_000)
}

export function nextDailyAt(hour: number, after: Date): Date {
  for (let day = 0; day <= 2; day++) {
    const p = parts(new Date(after.getTime() + day * 86_400_000))
    const when = fromNewYork(p.year, p.month, p.day, hour)
    if (when.getTime() > after.getTime()) return when
  }
  return new Date(after.getTime() + 86_400_000)
}

/** A calendar day in the learner's timezone, without a UTC date conversion. */
export function localDay(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function parseLocalDay(day: string): Date {
  return new Date(`${day}T00:00:00`);
}

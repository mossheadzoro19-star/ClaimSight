export const words = (snake: string): string => snake.replace(/_/g, " ");
export const sentence = (text: string): string => {
  const t = words(text).toLowerCase();
  return t.charAt(0).toUpperCase() + t.slice(1);
};
/** Like sentence() but keeps the rest of the string as written (for metric names). */
export const label = (snake: string): string => {
  const t = words(snake);
  return t.charAt(0).toUpperCase() + t.slice(1);
};
export function niceDate(iso: string): string {
  const d = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}
export const pct = (n: number): string => `${Math.round(n * 100)}%`;

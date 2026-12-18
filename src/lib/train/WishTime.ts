// Environmental animation keeps its own clock while the finished card waits.
export const readyAt = 8.4;
export const returnAt = 8.98;
export const endAt = 11;

export function advanceWish(time: number, delta: number) {
  return Math.min(time < returnAt ? readyAt : endAt, time + delta);
}

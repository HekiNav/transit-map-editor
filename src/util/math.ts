export function transpose<T>(matrix: T[][]): T[][] {
  return matrix[0].map((_, i) => matrix.map(row => row[i]));
}

export function commonSubsequence(array: string[]) {
  if (array.length == 0) return null
  let sortedArray = (array as [string, ...string[]]).sort()
  let first = sortedArray[0]
  let last = sortedArray.pop()!
  let length = first.length
  let index = 0

  while (index < length && first[index] === last[index])
    index++;
  return first.substring(0, index);
}

export function normalizeAngle(a: number) {
  const pi2 = Math.PI * 2
  return ((a % pi2) + pi2) % pi2
}

export function normalizeAngleDeg(a: number) {
  return ((a % 360) + 360) % 360
}

export function angleToDirection(a: number)  {
  return {
    x: Math.cos(a),
    y: Math.sin(a)
  }
}

export function angleToDirectionDeg(a: number) {
  return angleToDirection(radToDeg(a))
}

export function degToRad(a: number) {
  return a * (Math.PI / 180)
}

export function radToDeg(a: number) {
  return a / (Math.PI / 180)
}


export function pointsToAngle(cx: number, cy: number, ex: number, ey: number) {
  var dy = ey - cy
  var dx = ex - cx
  var theta = Math.atan2(dy, dx)
  return theta
}

export function pointsToAngleDeg(cx: number, cy: number, ex: number, ey: number) {
  var theta = pointsToAngle(cx, cy, ex, ey)
  theta *= 180 / Math.PI
  return theta
}

export function rayIntersection(p1: { x: number, y: number }, p2: { x: number, y: number }, d1: { x: number, y: number }, d2: { x: number, y: number }) {

  const denom = crossMult(d1, d2)
  if (Math.abs(denom) < 1e-10) {
    return null;
  }

  const dp = { x: p2.x - p1.x, y: p2.y - p1.y }
  const t = crossMult(dp, d2) / denom

  return {x: p1.x + t * d1.x, y: p1.y + t * d1.y}
}

export function crossMult(v1: { x: number, y: number }, v2: { x: number, y: number }) {
  return v1.x * v2.y - v1.y * v2.x
}

export function roundTo(x: number, n: number) {
  const a = Math.pow(10, n)
  return Math.round(x * a) / a
}

export function distance(p1: { x: number, y: number }, p2: { x: number, y: number }) {
  return Math.sqrt(Math.pow(p1.x-p2.x,2) + Math.pow(p1.y-p2.y,2))
}
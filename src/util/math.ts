export type XY = { x: number, y: number }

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

export function normalizeAngle(a: number): number {
  const pi2 = Math.PI * 2
  return ((a % pi2) + pi2) % pi2
}

export function normalizeAngleDeg(a: number): number {
  return ((a % 360) + 360) % 360
}

export function angleToDirection(a: number): XY {
  return {
    x: Math.cos(a),
    y: Math.sin(a)
  }
}

export function angleToDirectionDeg(a: number): XY {
  return angleToDirection(radToDeg(a))
}

export function degToRad(a: number): number {
  return a * (Math.PI / 180)
}

export function radToDeg(a: number): number {
  return a / (Math.PI / 180)
}


function pointsToAngle(c: XY, e?: XY): number {
  var dy = !e ? c.y : e.y - c.y
  var dx = !e ? c.x : e.x - c.x
  var theta = Math.atan2(dy, dx)
  return theta
}

function pointsToAngleDeg(c: XY, e?: XY): number {
  var theta = pointsToAngle(c, e)
  theta *= 180 / Math.PI
  return theta
}

function rayIntersection(p1: XY, p2: XY, d1: XY, d2: XY): XY | null {

  const denom = crossMult(d1, d2)
  if (Math.abs(denom) < 1e-10) {
    return null;
  }

  const dp = { x: p2.x - p1.x, y: p2.y - p1.y }
  const t = crossMult(dp, d2) / denom

  return { x: p1.x + t * d1.x, y: p1.y + t * d1.y }
}

function crossMult(v1: XY, v2: XY): number {
  return v1.x * v2.y - v1.y * v2.x
}

export function roundTo(x: number, n: number): number {
  const a = Math.pow(10, n)
  return Math.round(x * a) / a
}

export function roundTo2D(v: XY, n: number): XY {
  return { x: roundTo(v.x, n), y: roundTo(v.y, n) }
}

function distance(p1: XY, p2: XY): number {
  return Math.sqrt(Math.pow(p1.x - p2.x, 2) + Math.pow(p1.y - p2.y, 2))
}

function direction(p1: XY, p2: XY): XY {
  return normalize({ x: p2.x - p1.x, y: p2.y - p1.y })
}

function length(v: XY): number {
  return Math.sqrt(Math.pow(v.x, 2) + Math.pow(v.y, 2))
}

function normalize(v: XY): XY {
  const l = length(v)
  return { x: v.x / l, y: v.y / l }
}

export function lerp(start: number, end: number, a: number) {
  return start + (end - start) * a
}
function lerp2D(start: XY, end: XY, a: number) {
  return { x: lerp(start.x, end.x, a), y: lerp(start.y, end.y, a) }
}

function rotateVector(v: XY, a: number) {
  // not right!
  return {
    x: v.x * Math.cos(a) - v.y * Math.sin(a),
    y: v.x * Math.sin(a) + v.y * Math.cos(a)
  }
};


export class Vector {
  static angle = pointsToAngle
  static angleDeg = pointsToAngleDeg
  static intersection = rayIntersection
  static crossMult = crossMult
  static roundTo = roundTo2D
  static distance = distance
  static direction = direction
  static length = length
  static normalize = normalize
  static lerp = lerp2D
  static rotate = rotateVector
}
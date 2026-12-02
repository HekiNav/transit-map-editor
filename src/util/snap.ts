import type { Element } from "@svgdotjs/svg.js"
import { type XY } from "./math"

export type SnapTarget = {
    type: "center" | "keypoint",
    position: XY
}

const snapChecks: ((pos: SnapTarget, target: SnapTarget) => boolean)[] = [
    (pos, target) => pos.position.x === target.position.x,
    (pos, target) => pos.position.y === target.position.y,
]

export class SnapLine {
    element: Element
    constructor(p1: XY, p2: XY) {
        this.element = svg.line()
            .addClass("ns")
            .addClass("nu")
            .plot([[p1.x, p1.y], [p2.x, p2.y]])
            .fill("#08f1")
            .stroke({ width: 2, color: "#08f" })

        let group = svg.findOne("#group-snap-line")
        if (!group) group = svg.group().id("group-snap-line")
        group.add(this.element)
    }
}

const snapLines: SnapLine[] = []


export function clearSnap() {
    //snapLines.forEach(s => s.element.remove())
}

export function snap(points: SnapTarget[], id: string) {
    snapLines.forEach(s => s.element.remove())
    const lines = points.flatMap<[SnapTarget, SnapTarget]>(p => graph.elements.values().flatMap(e => e.id == id ? [] : e.snapTargets).filter(t => snapChecks.some(c => c(p, t))).map(e => [e, p] as [SnapTarget, SnapTarget]).toArray())
    console.log(lines)
    lines.forEach(l => {
        snapLines.push(new SnapLine(...(l.map(e => e.position) as [XY, XY])))
    })
}
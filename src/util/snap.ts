import type { Element } from "@svgdotjs/svg.js"
import { Vector, type XY } from "./math"

export type SnapTarget = {
    type: "center" | "keypoint",
    position: XY
}

const snapChecks: ((pos: SnapTarget, target: SnapTarget) => boolean)[] = [
    (pos, target) => pos.position.x === target.position.x,
    (pos, target) => pos.position.y === target.position.y,
    (pos, target) => {
        const dir = Vector.direction(pos.position, target.position)
        return dir.x == dir.y || dir.x == -dir.y
    }
]

export class SnapLine {
    element: Element
    constructor(p1: XY, p2: XY, text: string) {
        const textPosition = Vector.lerp(p1, p2, 0.5)
        const direction = Vector.direction(p1, p2)
        this.element = svg.group()
            .add(
                svg.line()
                    .addClass("ns")
                    .addClass("nu")
                    .plot([[p1.x, p1.y], [p2.x, p2.y]])
                    .stroke({ width: 6, color: "#fffa" })
                    .attr("stroke-linecap", "round")
            ).add(
                svg.line()
                    .addClass("ns")
                    .addClass("nu")
                    .plot([[p1.x, p1.y], [p2.x, p2.y]])
                    .stroke({ width: 2, color: "#08f" })
                    .attr("stroke-linecap", "round")
            ).add(
                svg.text(text)
                    .x(textPosition.x + 8)
                    .y(textPosition.y - (Math.abs(direction.y) == 1 ? 10 : 24))
                    .font({
                        family: "Helvetica",
                        size: 16,
                        anchor: Math.abs(direction.x) == 1 ? "middle" : "start"
                    })
                    .stroke({ width: 4, color: "#fffa" })
                    .fill("#08f")
                    .attr("paint-order", "stroke fill")
            )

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
    const linked = new Set<string>()
    const lines = points.flatMap<[SnapTarget, SnapTarget]>(p =>
        graph.elements
            .values()
            .filter(e => e.id != id && !linked.has(e.id))
            .map(e => { const res = e.snapTargets.find(t => snapChecks.some(c => c(p, t))); if (res) linked.add(e.id); return res })
            .filter(e => e && Math.floor(Vector.distance(e.position, p.position)) !== 0)
            .map(e => [e, p] as [SnapTarget, SnapTarget])
            .toArray()
    )
    lines/* .reduce((p, c) => {
        return p.some(e => (
            distance(e[0].position, e[1].position) == distance(c[0].position, c[1].position) &&
            direction(e[0].position, e[1].position).x == direction(c[0].position, c[1].position).x &&
            direction(e[0].position, e[1].position).y == direction(c[0].position, c[1].position).y
        )) ? p : [...p, c]
    }, new Array<[SnapTarget, SnapTarget]>()) */.forEach(l => {
        snapLines.push(new SnapLine(...(l.map(e => e.position) as [XY, XY]), `${snapTargetName(l[0].type)} to ${snapTargetName(l[1].type)}`))
    })
}
function snapTargetName(t: SnapTarget["type"]): string {
    switch (t) {
        case "center":
            return "center"
        case "keypoint":
            return "keypoint"
    }
}
import { SelectableShape } from "../shape";
import type { PatternWithRoute } from "../db/schema";
import { G } from "@svgdotjs/svg.js";
import { StopShape } from "./stop";
import { RouteSectionShape } from "./route_section"
import { Route } from "../util/route";
import { randomColor } from "../util/color"
import { SectionKeypointConnector, SectionKeypointShape } from "./section_keypoint"
import { angleToDirection, normalizeAngle, Vector, type XY } from "../util/math";
import type { SnapTarget } from "../util/snap";

export class SectionShape extends SelectableShape {
    gtfsIds: Set<string> = new Set<string>()
    start: StopShape
    end: StopShape
    patterns: PatternWithRoute[] = []
    routes: RouteSectionShape[] = []
    keypoints: SectionKeypointShape[] = []
    keypointConnectors: SectionKeypointConnector[] = []
    #prevKeypoints: XY[] = []
    clone: () => SectionShape
    constructor(start: StopShape, end: StopShape, id = crypto.randomUUID()) {
        super(new G(), id, "section")
        this.clone = () => new SectionShape(start, end, id)
        this.start = start
        this.end = end
        this.start.linkSection(this)
        this.end.linkSection(this)
        this.on("remove", () => {
            this.start.unlinkSection(this)
            this.end.unlinkSection(this)
            this.start.off("update", () => this.onupdate())
            this.end.off("update", () => this.onupdate())
            this.routes.forEach(r => r.remove())
            svg.off("config", () => this.onupdate())
        })
        this.start.on("update", () => this.onupdate())
        this.end.on("update", () => this.onupdate())
        this.on("update", () => this.onupdate())
        svg.on("config", () => this.onupdate())
        this.refreshSectionRoutes()
        this.onupdate()
        this.on("select", () => {
            [...this.keypoints, ...this.keypointConnectors].forEach(k => k.element.show())
        })
        this.on("deselect", () => {
            [...this.keypoints, ...this.keypointConnectors].forEach(k => k.element.hide())
        })
    }
    onupdate() {
        this.#generateKeypoints()
        this.#updatePatterns()
    }
    #generateKeypoints(doLog: boolean | null = null) {
        const currKeypoints = structuredClone(this.keypoints.map(k => k.position))
        if (doLog === true) {
            undo.logChange(`Edited section keypoints`, () => {
                // this.keypoints.forEach(k => k.remove());
                /* this.keypoints =  */currKeypoints//.map(pos => new SectionKeypointShape(pos, false, (final) => this.#generateKeypoints(final)))
                //this.#generateKeypoints()
            }, () => {
                // this.keypoints.forEach(k => k.remove());
                /* this.keypoints =  */this.#prevKeypoints//.map(pos => new SectionKeypointShape(pos, false, (final) => this.#generateKeypoints(final)))
                //this.#generateKeypoints()
            })
            return
        }
        const otherPoints = this.keypoints.slice(1, -1)

        this.keypoints[0]?.remove()
        this.keypoints[this.keypoints.length - 1]?.remove()

        this.keypointConnectors.forEach(c => c.remove())
        this.keypointConnectors.length = 0
        this.keypoints = [new SectionKeypointShape(this.start.center, true), ...otherPoints, new SectionKeypointShape(this.end.center, true)];
        for (let i = 1; i < this.keypoints.length; i++) {
            this.keypointConnectors.push(new SectionKeypointConnector(this.keypoints[i - 1], this.keypoints[i], (pos, id) => {
                if (this.keypoints.some(p => p.active)) return
                const index = this.keypointConnectors.findIndex(k => k.id == id)
                this.keypoints.splice(index + 1, 0, new SectionKeypointShape(pos, false, (final) => this.#generateKeypoints(final)))
                this.#generateKeypoints()
            }))
        }
        [...this.keypoints, ...this.keypointConnectors].forEach(k => this.selected ? k.element.show() : k.element.hide())
        if (doLog !== false) {
            this.#prevKeypoints = structuredClone(this.keypoints.map(k => k.position))
        }
        this.#updateRoutes()
    }
    #updatePatterns() {
        const newPatterns = this.start.stops.flatMap(s => s.patterns.map(p => p.pattern!)).filter(p => {
            const startIndex = p.stops.findIndex(s => this.start.stops.some(e => e.stop_id == s.stop_id))
            const endIndex = p.stops.findIndex(s => this.end.stops.some(e => e.stop_id == s.stop_id))
            const inBetweenStops = p.stops.slice(Math.min(startIndex, endIndex) + 1, Math.min(startIndex, endIndex) + Math.abs(startIndex - endIndex))
            return p && startIndex != -1 && endIndex != -1 && inBetweenStops.every(s => graph.stops.keys().every(e => !e.gtfsIds.has(s.stop_id)))
        })
        if (newPatterns.length === this.patterns.length && newPatterns.every((p, i) => this.patterns[i].pattern_id === p.pattern_id)) {
            // no changes, ignore
            this.#updateRoutes()
        } else {
            this.patterns = newPatterns
            this.refreshSectionRoutes()
        }
    }
    refreshSectionRoutes() {
        this.routes.forEach(r => r.remove())
        this.routes.length = 0
        this.patterns.reduce((p, c) => {
            const index = p.findIndex(e => e[0].route_id == c.route_id)
            if (index == -1) return [...p, [c]]
            p[index].push(c)
            return p
        }, new Array<PatternWithRoute[]>()).forEach((p) => {
            if (!graph.routes.has(p[0].route_id)) graph.routes.set(p[0].route_id, new Route(p[0].route_id, p[0].route?.route_long_name!, p[0].route?.route_short_name || undefined, randomColor()))
            const route = graph.routes.get(p[0].route_id)!
            this.routes.push(new RouteSectionShape(this, route, p))
        })
        this.start.regenerateSlots(this)
        this.end.regenerateSlots(this)
        this.#updateRoutes()
    }
    get snapTargets(): SnapTarget[] {
        return this.keypoints.slice(1, -1).map(p => ({ type: "keypoint", position: p.center }))
    }
    // Math magic
    #updateRoutes() {
        console.log(config.rounded_routes)
        this.start.getSectionSlots(this.id).map(s => s && this.routes.find(r => r.id == s)).forEach((r, ri, a) => {
            if (!r) return
            const halfWidth = (a.length - 1) * 0.5
            const start = this.start.getSlot(r.id)
            const end = this.end.getSlot(r.id)
            if (!end || !start) return
            const points = [start, ...this.keypoints.slice(1, -1).map(p => p.center), end]
            const angles = this.keypoints.map((k, i, a) => i == 0 ? 0 : Vector.angle(a[i - 1].center.x, a[i - 1].center.y, k.center.x, k.center.y))
            const offsetIndex = ri - halfWidth

            r.points = points.reduce<string[]>((p, c, i, a) => {
                if (i == 0) return [...p, `M ${c.x},${c.y}`]
                if (i == a.length - 1) return [...p, `L ${c.x},${c.y}`]
                const prevAngle = angles[i]
                const nextAngle = angles[i + 1]
                const prevNormal = angleToDirection(prevAngle + Math.PI * 0.5)
                const nextNormal = angleToDirection(nextAngle + Math.PI * 0.5)
                const prevDirection = angleToDirection(prevAngle)
                const nextDirection = angleToDirection(nextAngle)
                const prevPointOffset = { x: c.x + (prevNormal.x * offsetIndex - prevDirection.x * (halfWidth + config.min_radius)) * config.stop_size, y: c.y + (prevNormal.y * offsetIndex - prevDirection.y * (halfWidth + config.min_radius)) * config.stop_size }
                const nextPointOffset = { x: c.x + (nextNormal.x * offsetIndex + nextDirection.x * (halfWidth + config.min_radius)) * config.stop_size, y: c.y + (nextNormal.y * offsetIndex + nextDirection.y * (halfWidth + config.min_radius)) * config.stop_size }
                const point = Vector.intersection(prevPointOffset, nextPointOffset, angleToDirection(prevAngle), angleToDirection(nextAngle))
                const centerPoint = Vector.intersection(prevPointOffset, nextPointOffset, prevNormal, nextNormal)
                if (!point || !centerPoint) return p
                const radius = Vector.distance(prevPointOffset, centerPoint)
                return [
                    ...p,
                    ...(config.rounded_routes ? [
                        `L ${prevPointOffset.x},${prevPointOffset.y}`,
                        `A ${radius} ${radius} 0 0 ${normalizeAngle(prevAngle - nextAngle + 2 * Math.PI) < Math.PI ? "0" : "1"} ${nextPointOffset.x},${nextPointOffset.y}`
                    ] : [
                        `L ${point.x},${point.y}`
                    ]),
                ]
            }, [])
            r.emit("update")
        })
    }
}
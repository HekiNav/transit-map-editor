import { SelectableShape } from "../shape";
import type { PatternWithRoute } from "../db/schema";
import { G } from "@svgdotjs/svg.js";
import { StopShape } from "./stop";
import { RouteSectionShape } from "./route_section"
import { Route } from "../util/route";
import { randomColor } from "../util/color"
import { SectionKeypointConnector, SectionKeypointShape } from "./section_keypoint"
import { Vector, type XY } from "../util/math";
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
    update = () => this.onupdate()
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
            this.start.off("update", this.update)
            this.end.off("update", this.update)
            this.routes.forEach(r => r.remove())
            this.keypoints.forEach(k => k.remove())
            this.keypointConnectors.forEach(k => k.remove())
            svg.off("config", this.update)
        })
        this.start.on("update", this.update)
        this.end.on("update", this.update)
        this.on("update", this.update)
        svg.on("config", this.update)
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
        //const currKeypoints = structuredClone(this.keypoints.map(k => k.center))
        //const prevKeypoints = structuredClone(this.#prevKeypoints)
        if (doLog === true) {
            console.log(this.#prevKeypoints)
            undo.logChange(`Edited section keypoints`, () => {
                //this.keypoints.forEach(k => k.remove());
                //this.keypoints = currKeypoints.map(pos => new SectionKeypointShape(pos, false, (final) => this.#generateKeypoints(final)))
                this.#generateKeypoints()
            }, () => {
                //this.keypoints.forEach(k => k.remove());
                //this.keypoints = prevKeypoints.map(pos => new SectionKeypointShape(pos, false, (final) => this.#generateKeypoints(final)))
                this.#generateKeypoints()
            })
            return
        }
        const otherPoints = this.keypoints.slice(1, -1)

        this.keypoints[0]?.remove()
        this.keypoints[this.keypoints.length - 1]?.remove()

        this.keypointConnectors.forEach(c => c.remove())
        this.keypointConnectors.length = 0

        const start = this.start.getSectionCenter(this.id)
        const end = this.end.getSectionCenter(this.id)

        this.keypoints = [new SectionKeypointShape(start, true), ...otherPoints, new SectionKeypointShape(end, true)];
        for (let i = 1; i < this.keypoints.length; i++) {
            this.keypointConnectors.push(new SectionKeypointConnector(this.keypoints[i - 1], this.keypoints[i], (pos, id) => {
                if (this.keypoints.some(p => p.active)) return
                const index = this.keypointConnectors.findIndex(k => k.id == id)
                const newKeypoint = new SectionKeypointShape(pos, false, (final) => this.#generateKeypoints(final), true)
                newKeypoint.on("remove", () => {
                    this.keypoints.splice(this.keypoints.findIndex(k => k.id == newKeypoint.id), 1)
                    this.#generateKeypoints()
                })
                this.keypoints.splice(index + 1, 0, newKeypoint)
                this.#generateKeypoints()
            }))
        }
        [...this.keypoints, ...this.keypointConnectors].forEach(k => this.selected ? k.element.show() : k.element.hide())
        if (doLog !== false) {
            console.log("jdjdjd")
            this.#prevKeypoints = structuredClone(this.keypoints.map(k => k.center))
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
        const directions = this.keypoints.map((k, i, a) => i == 0 ? { x: 0, y: 0 } : Vector.direction(a[i - 1].center, k.center))

        const startRoutes = this.start.getSectionSlots(this.id, false)
        if (directions[1].x + directions[1].y < 0) startRoutes.reverse()
        console.log(directions[1])
        startRoutes.map(s => s && this.routes.find(r => r.id == s)).forEach((r, _, ra) => {
            if (!r) return
            const fra = ra.slice(
                ra.findIndex(a => a !== null),
                ra.findLastIndex(a => a !== null) + 1
            )
            const halfWidth = (fra.length - 1) * 0.5
            const start = this.start.getSlot(r.id)
            const end = this.end.getSlot(r.id)
            if (!end || !start) return
            const points = [start, ...this.keypoints.slice(1, -1).map(p => p.center), end]
            const offsetIndex = fra.findIndex(e => e && e.id == r.id) - halfWidth


            r.points = points.reduce<string[]>((p, c, i, a) => {
                if (i == 0) return [...p, `M ${c.x},${c.y}`]
                if (i == a.length - 1) return [...p, `L ${c.x},${c.y}`]

                const prevDirection = directions[i]
                const prevNormal = Vector.rotate(prevDirection, Math.PI * 0.5)

                const nextDirection = directions[i + 1]
                const nextNormal = Vector.rotate(nextDirection, Math.PI * 0.5)

                const min_radius = fra.length <= 1 ? config.route_single_radius : config.route_min_radius

                const prevPointOffset = { x: c.x + (prevNormal.x * offsetIndex - prevDirection.x * (halfWidth + min_radius)) * config.stop_size, y: c.y + (prevNormal.y * offsetIndex - prevDirection.y * (halfWidth + min_radius)) * config.stop_size }
                const nextPointOffset = { x: c.x + (nextNormal.x * offsetIndex + nextDirection.x * (halfWidth + min_radius)) * config.stop_size, y: c.y + (nextNormal.y * offsetIndex + nextDirection.y * (halfWidth + min_radius)) * config.stop_size }

                const point = Vector.intersection(prevPointOffset, nextPointOffset, prevDirection, nextDirection)
                const centerPoint = Vector.intersection(prevPointOffset, nextPointOffset, prevNormal, nextNormal)

                if (!point || !centerPoint) return p
                const radius = Vector.distance(prevPointOffset, centerPoint)
                return [
                    ...p,
                    ...(config.rounded_routes ? [
                        `L ${prevPointOffset.x},${prevPointOffset.y}`,
                        `A ${radius} ${radius} 0 0 ${Vector.crossMult(prevDirection, nextDirection) < 0 ? "0" : "1"} ${nextPointOffset.x},${nextPointOffset.y}`
                    ] : [
                        `L ${point.x},${point.y}`
                    ]),
                ]
            }, [])
            r.emit("update")
        })
    }
}
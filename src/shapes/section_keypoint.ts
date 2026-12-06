import { Rect } from "@svgdotjs/svg.js"
import { SelectableShape } from "../shape"
import { Line } from "@svgdotjs/svg.js"
import type { XY } from "../util/math"
import { clearSnap, snap } from "../util/snap"
export class SectionKeypointShape extends SelectableShape {
    clone: () => SectionKeypointShape
    #locked = false
    #active = false
    #onChange: (final: boolean) => void
    #mouseOffset: XY = { x: 0, y: 0 }
    mouseUp = (ev: MouseEvent) => this.#onMouseUp(ev)
    mouseMove = (ev: MouseEvent) => this.#onMouseMove(ev)
    constructor(pos: XY, locked = false, onChange = (_final: boolean) => { }, active = false, id = crypto.randomUUID()) {
        super(new Rect({ width: 10, height: 10 }).fill("#0f87"), id, "section_keypoint", false, false)
        this.clone = () => new SectionKeypointShape(pos, this.#locked, onChange, active, id)
        this.size = { x: 10, y: 10 }
        this.center = pos
        this.#onChange = onChange
        this.locked = locked
        this.#active = active
        this.element.on("mousedown", (e) => this.#onMouseDown(e))
        svg.on("mouseup."+this.id.slice(0,8), (e) => this.#onMouseUp(e as MouseEvent))
        svg.on("mousemove."+this.id.slice(0,8), (e) => this.#onMouseMove(e as MouseEvent))
        this.on("remove", () => {
            svg.off("."+this.id.slice(0,8))
            this.#active = false
        })
        this.element.data("no-panzoom", "enabled")
    }
    #onMouseUp(_ev: MouseEvent) {
        if(!this.#active) return
        this.#active = false
        this.#onChange(true)
        clearSnap()
    }
    #onMouseDown(ev: MouseEvent) {
        if (ev.buttons == 2) {
            this.remove()
            ev.preventDefault()
            return
        }
        const scale: number = (svg.data("scale") || 1)
        if (!this.#locked) this.#active = true
        this.#mouseOffset = {
            x: this.center.x / scale - ev.offsetX,
            y: this.center.y / scale - ev.offsetY
        }
        snap([{ type: "keypoint", position: this.center }], this.id)
    }
    get active() {
        return this.#active
    }
    #onMouseMove(ev: MouseEvent) {
        if (!this.#active) return
        const grid: number = svg.data("grid") || 1
        const scale: number = (svg.data("scale") || 1)
        const mx = ev.offsetX
        const my = ev.offsetY
        const x = this.#mouseOffset.x
        const y = this.#mouseOffset.y
        this.center = { x: Math.round((mx + x) * scale / grid) * grid, y: Math.round((my + y) * scale / grid) * grid }
        this.#onChange(false)
        snap([{ type: "keypoint", position: this.center }], this.id)
    }
    set locked(new_state) {
        this.#locked = new_state
        this.element.attr({ style: `cursor: ${this.#locked ? "not-allowed" : "move"}` })
    }
    get locked() {
        return this.#locked
    }
}

export class SectionKeypointConnector extends SelectableShape {
    clone: () => SectionKeypointConnector
    constructor(p1: SectionKeypointShape, p2: SectionKeypointShape, onNewKeypoint: (pos: XY, connector: string) => void, id = crypto.randomUUID()) {
        super(new Line().plot([p1.center.x, p1.center.y, p2.center.x, p2.center.y]).stroke({ color: "#0f87", width: 4 }).attr({ style: "cursor: copy" }), id, "section_keypoint_connector", false, false)
        this.clone = () => new SectionKeypointConnector(p1, p2, onNewKeypoint, id)
        this.element.on("mousedown", (e) => {
            e.preventDefault()
            const grid: number = svg.data("grid") || 1
            const scale: number = (svg.data("scale") || 1)
            const offsetX: number = (svg.data("offsetX") || 0)
            const offsetY: number = (svg.data("offsetY") || 0)
            const x = Math.round((e.offsetX * scale - offsetX) / grid) * grid
            const y = Math.round((e.offsetY * scale - offsetY) / grid) * grid
            console.log(grid, scale, x, y)

            onNewKeypoint({ x, y }, this.id)

        })
        this.element.data("no-panzoom", "enabled")

    }
}
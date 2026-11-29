import { Rect } from "@svgdotjs/svg.js"
import { SelectableShape } from "../shape"
import { Line } from "@svgdotjs/svg.js"
export class SectionKeypointShape extends SelectableShape {
    clone: () => SectionKeypointShape
    #locked = false
    #active = false
    #onChange: (final: boolean) => void
    #mouseOffset: { x: number, y: number } = { x: 0, y: 0 }
    constructor(pos: { x: number, y: number }, locked = false, onChange = (_final: boolean) => { }, id = crypto.randomUUID()) {
        super(new Rect({ width: 10, height: 10 }).fill("#0f87"), id, "section_keypoint", false, false)
        this.clone = () => new SectionKeypointShape(pos, this.#locked, onChange, id)
        this.size = { x: 10, y: 10 }
        this.center = pos
        this.#onChange = onChange
        this.locked = locked
        this.element.on("mousedown", (e) => this.#onMouseDown(e))
        svg.on("mouseup", (ev) => this.#onMouseUp(ev))
        svg.on("mousemove", (ev) => this.#onMouseMove(ev))
        this.on("remove", () => {
            svg.off("mouseup", (ev) => this.#onMouseUp(ev))
            svg.off("mousemove", (ev) => this.#onMouseMove(ev))
            this.#active = false
        })
        this.element.data("no-panzoom", "enabled")
    }
    #onMouseUp(_ev: MouseEvent) {
        this.#active = false
        console.log("mdpidd")
        this.#onChange(true)
    }
    #onMouseDown(ev: MouseEvent) {
        const scale: number = (svg.data("scale") || 1)
        this.#active = true
        this.#mouseOffset = {
            x: this.position.x / scale - ev.offsetX,
            y: this.position.y / scale - ev.offsetY
        }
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
        console.log("yumdgx")
        this.#onChange(false)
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
    constructor(p1: SectionKeypointShape, p2: SectionKeypointShape, onNewKeypoint: (pos: { x: number, y: number }, connector: string) => void, id = crypto.randomUUID()) {
        super(new Line().plot([p1.center.x, p1.center.y, p2.center.x, p2.center.y]).stroke({ color: "#0f87", width: 4 }).attr({ style: "cursor: copy" }), id, "section_keypoint_connector", false, false)
        this.clone = () => new SectionKeypointConnector(p1, p2, onNewKeypoint, id)
        this.element.on("click", (e) => {
            e.preventDefault()
            const grid: number = svg.data("grid") || 1
            const scale: number = (svg.data("scale") || 1)
            const x = Math.round(e.offsetX * scale / grid) * grid
            const y = Math.round(e.offsetY * scale / grid) * grid

            onNewKeypoint({ x, y }, this.id)
        })
    }
}
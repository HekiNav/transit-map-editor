import { Rect } from "@svgdotjs/svg.js"
import { SelectableShape } from "../shape"
import { Line } from "@svgdotjs/svg.js"
export class SectionKeypointShape extends SelectableShape {
    clone: () => SectionKeypointShape
    #locked = false
    #active = false
    #mouseOffset: { x: number, y: number } = { x: 0, y: 0 }
    #startMouse: { x: number, y: number } = { x: 0, y: 0 }
    constructor(pos: { x: number, y: number }, locked = false, id = crypto.randomUUID()) {
        super(new Rect({ width: 10, height: 10 }).fill("#0f87"), id, "section_keypoint", false, false)
        this.clone = () => new SectionKeypointShape(pos, this.#locked, id)
        this.size = { x: 10, y: 10 }
        this.center = pos
        this.locked = locked
        this.element.on("mousedown", (e) => this.#onMouseDown(e))
        svg.on("mouseup", () => this.#onMouseUp())
        svg.on("mousemove", (ev) => this.#onMouseMove(ev))
        this.on("remove", () => {
            svg.on("mouseup", () => this.#onMouseUp())
            svg.on("mousemove", (ev) => this.#onMouseMove(ev))
        })
    }
    #onMouseUp() {
        this.#active = false
    }
    #onMouseDown(ev: MouseEvent) {
        const scale: number = (svg.data("scale") || 1)
        this.#active = true
        this.#startMouse = {
            x: ev.offsetX,
            y: ev.offsetY
        }
        this.#mouseOffset = {
            x: this.position.x / scale - ev.offsetX,
            y: this.position.y / scale - ev.offsetY
        }
    }
    #onMouseMove(ev: MouseEvent) {
        if (!this.#active) return

        const grid: number = svg.data("grid") || 1
        const scale: number = (svg.data("scale") || 1)
        const mx = ev.offsetX
        const my = ev.offsetY

        undo.logChange(`Moved section keypoint`, () => {
            const x = this.#mouseOffset.x
            const y = this.#mouseOffset.y
            this.fetch()!.position = { x: Math.round((mx + x) * scale / grid) * grid, y: Math.round((my + y) * scale / grid) * grid }
        }, () => {
            const x = this.#mouseOffset.x + this.#startMouse.x
            const y = this.#mouseOffset.y + this.#startMouse.y
            this.fetch()!.position = { x: Math.round(x * scale / grid) * grid, y: Math.round(y * scale / grid) * grid }
        })

        this.emit("update")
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
    constructor(p1: SectionKeypointShape, p2: SectionKeypointShape, id = crypto.randomUUID()) {
        super(new Line().plot([p1.center.x, p1.center.y, p2.center.x, p2.center.y]).stroke({ color: "#0f87", width: 4 }).attr({ style: "cursor: copy" }), id, "section_keypoint_connector", false, false)
        this.clone = () => new SectionKeypointConnector(p1, p2, id)
        this.element.on("click", (e) => {
            e.preventDefault()
            console.log("click")
            // Create new keypoint
        })
    }
}
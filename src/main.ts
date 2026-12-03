import { SVG } from '@svgdotjs/svg.js'
import "@melloware/coloris/dist/coloris.css"

// Define global vars
Object.defineProperty(window, "svg", {
    value: SVG(),
    writable: false
})
Object.defineProperty(window, "undo", {
    value: new UndoSystem(),
    writable: false
})
Object.defineProperty(window, "graph", {
    value: new Graph(),
    writable: false
})

/**
 * Global config object of the editor
 * 
 * When editing, fire "config" event on svg
 */
export interface TMEConfig {
    route_width: number,
    stop_size: number,
    stop_stroke: number,
    min_radius: number,
    rounded_routes: boolean
}

const config: TMEConfig = {
    route_width: 16,
    stop_size: 20,
    stop_stroke: 4,
    min_radius: 1,
    rounded_routes: true
}
Object.defineProperty(window, "config", {
    value: config,
    writable: true
})

declare global {
    const svg: Svg
    const undo: UndoSystem
    const graph: Graph
    const config: TMEConfig
}

import '@svgdotjs/svg.panzoom.js'
import './style.css'
import "toastify-js/src/toastify.css"
import { elementSize } from './util/html'
import { Grid } from './util/grid'
import { clearSelection, getSelection } from './selection'
import { Graph } from "./util/graph"
import type { Svg } from '@svgdotjs/svg.js'
import { StopShape } from './shapes/stop'
import { initListeners } from "./util/gtfs"
import type { PanZoomOptions } from '@svgdotjs/svg.panzoom.js'
import { UndoSystem, type ChangeData } from "./util/undo"
import { load, save } from './util/save'
import { SelectableShape, type ShapeType } from './shape'
import { openSettings } from "./ui/settings"


// Init
const previousEdits = document.querySelector("#previous-edits")!
const futureEdits = document.querySelector("#future-edits")!
const fileSettings: HTMLButtonElement = document.querySelector("#file-settings")!
const styleOptions: HTMLButtonElement = document.querySelector("#style-options")!

const DRAW_ORDER: (ShapeType | "snap-line")[] = ["basic_circle", "route_section", "section", "stop", "section_keypoint_connector", "section_keypoint", "snap-line"]

export const PAN_ZOOM_OPTIONS: PanZoomOptions = {
    zoomFactor: 0.5,
    zoomMax: 10,
    zoomMin: 0.05,
}

fileSettings.addEventListener("click", () => openSettings("File settings", [], {}, () => {}))
styleOptions.addEventListener("click", () => openSettings(
    "Style options", 
    [
        {
            type: "checkbox",
            key: "rounded_routes",
            label: "Rounded route corners"
        }
    ], 
    config, 
    () => svg.fire("config")
))

svg.addTo("#map")
    .size(...elementSize("#map").toSizeArr())
    .viewbox(elementSize("#map").toViewbox(0, 0))
    .panZoom(PAN_ZOOM_OPTIONS)

svg.data('panZoomEnabled', true)


window.addEventListener("resize", () => {
    svg.size(...elementSize("#map").toSizeArr())
})


// create example
new Grid()

DRAW_ORDER.forEach(t => {
    svg.group().id(`group-${t}`)
})

document.querySelectorAll(".mode-button").forEach((el) => {
    el.addEventListener("click", () => setMode(el.getAttribute("data-mode") || "move"))
})

document.addEventListener("DOMContentLoaded", () => {
    initListeners()
    updateHistory()

    svg.on("history", updateHistory)

    const id = crypto.randomUUID()
    undo.logChange("Initted test view", () => {
        new StopShape({ x: 200, y: 0 }, id)
    }, () => {
        SelectableShape.fetchById(id)?.remove()
    })

    document.getElementById("save")?.addEventListener("click", save)
    document.getElementById("save_load")?.addEventListener("change", (e) => {
        load(((e.target as HTMLInputElement).files as FileList)[0], undo)
    })
})

// Event listeners
svg.on("mode", () => {
    const mode = svg.data("mode")
    clearSelection()
    svg.attr("style", mode == "draw" ? "cursor: crosshair" : "")
})

export function setMode(m: string) {
    svg.data("mode", m)
    svg.fire("mode")
}

svg.on("click", (e) => {
    if (!(e as MouseEvent).shiftKey && !svg.data("moving") && e.target == svg.node) {
        clearSelection()
    }
})
window.addEventListener("keydown", (e) => {
    if (e.target != document.body) return
    if ((e as KeyboardEvent).code == "Escape") setMode("move")
    if ((e as KeyboardEvent).code == "KeyM") setMode("move")
    if ((e as KeyboardEvent).code == "KeyD") setMode("draw")
    if ((e as KeyboardEvent).code == "Delete") {
        const elements = [...getSelection()]
        undo.logChange(`Delete ${elements.length} objects`, () => {
            elements.forEach(e => e.remove())
        }, () => {
            elements.forEach(e => e.clone())
        })
    }
    if (e.code === 'KeyZ' && (e.ctrlKey || e.metaKey)) {
        clearSelection()
        if (e.shiftKey) {
            const change = undo.redo()
            if (change) console.log('Redid:', change.label)
        } else {
            const change = undo.undo()
            if (change) console.log('Undid:', change.label)
        }
        e.preventDefault()
    }
    if (e.code === 'KeyS' && (e.ctrlKey || e.metaKey)) {
        save()
        e.preventDefault()
    }
})

function updateHistory() {
    const history = undo.history

    previousEdits.innerHTML = ""
    futureEdits.innerHTML = ""

    history.undo.forEach(c => previousEdits.innerHTML += html(c))
    history.redo.reverse().forEach(c => futureEdits.innerHTML += html(c))

    previousEdits.scrollBy({ top: Math.pow(2, 53) })

    function html(c: ChangeData) {
        return `<div class="">${c.label}</div>`
    }
} svg
import Coloris from "@melloware/coloris"
import { COLORS } from "../util/color"
import { transpose } from "../util/math"
import { routeStyles, type RouteStyleId } from "../main"
import { previewRouteStyle } from "../shapes/route_section"
Coloris.init()

export function addGraphRouteEditor(selector: string, routes: string[]) {
    const container = document.querySelector<HTMLDivElement>(selector)
    if (!container) return
    routes.forEach(id => {
        const route = graph.routes.get(id)
        if (!route) return
        const item = document.createElement("div")
        item.classList.add("my-1", "border-2", "rounded", "p-1", "w-full")

        const title = document.createElement("h3")
        title.classList.add("font-lg", "font-bold", "truncate")
        title.textContent = route.shortName || route.longName
        item.appendChild(title)

        item.innerHTML += `<label class="mr-2" for="color-picker-${route.gtfsId}">Color:</label><input id="color-picker-${route.gtfsId}" data-gtfsId="${route.gtfsId}" class="w-8!" value="${route.color}" type="text" data-coloris>`
        container.appendChild(item)
        Coloris({
            el: `#color-picker-${route.gtfsId}`,
            swatches: transpose(COLORS).flat(),
            alpha: false,
            onChange: (c, el) => {
                const route = graph.routes.get(id)!
                let prev_color = route.color
                const elid = el?.getAttribute("data-gtfsId")
                if (!elid) return
                undo.logChange(`Change color of route ${route.shortName || route.longName}`, () => {
                    graph.routes.get(elid)!.color = c
                    svg.fire("graph_update")
                }, () => {
                    graph.routes.get(elid)!.color = prev_color
                    svg.fire("graph_update")
                })

            }
        })
        item.innerHTML += `<br><label class="mr-2 mt-2">Style:</label>`
        Object.entries(routeStyles).forEach(([id, s]) => {
            const button = document.createElement("button")
            button.classList.add("rounded", "border-2", "px-1", "ml-1", "mt-1")
            button.innerHTML = previewRouteStyle(route.color, s)
            button.title = id
            button.addEventListener("click", () => {
                let prev_style = route.routeStyleId
                undo.logChange(`Change color of route ${route.shortName || route.longName}`, () => {
                    route.routeStyleId = id as RouteStyleId
                    svg.fire("graph_update")
                }, () => {
                    route.routeStyleId = prev_style
                    svg.fire("graph_update")
                })
            })
            item.appendChild(button)
        })
    })
}
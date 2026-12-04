import { routeStyles, type RouteStyleId } from "../main"
import { Eventable } from "./event"
export class Route extends Eventable<"update"> {
    id: string
    gtfsId: string
    color: string
    shortName?: string
    longName: string
    routeStyleId: RouteStyleId
    constructor(gtfsId: string, longName: string, shortName?: string, color = "#f00", routeStyle: RouteStyleId = "none", id = crypto.randomUUID()) {
        super("update")
        this.shortName = shortName
        this.longName = longName
        this.color = color
        this.id = id
        this.gtfsId = gtfsId
        this.routeStyleId = routeStyle
    }
    get routeStyle() {
        return routeStyles[this.routeStyleId]
    }
}
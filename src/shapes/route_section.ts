import { SelectableShape } from "../shape";
import type { Route } from "../util/route";
import { G } from "@svgdotjs/svg.js";
import type { PatternWithRoute } from "../db/schema";
import type { SectionShape } from "./section";
import { Path } from "@svgdotjs/svg.js";

export class RouteSectionShape extends SelectableShape {
    points: string[] = []
    patterns: PatternWithRoute[]
    route: Route
    section: SectionShape
    clone: () => RouteSectionShape
    constructor(section: SectionShape, route: Route, patterns: PatternWithRoute[], id = crypto.randomUUID()) {
        super(new G(), id, "route_section", false)
        this.clone = () => new RouteSectionShape(section, route, patterns, id)
        this.route = route
        this.patterns = patterns
        this.section = section
        this.on("update", () => {
            this.element.children().each(c => c.type == "path" && c.remove())
            this.element.add(
                new Path()
                .attr("stroke-linejoin", config.rounded_routes ? "round" : "miter")
                .attr("stroke-miterlimit", "10").attr("stroke-linecap", "round")
                .plot(this.points).stroke({color: route.routeStyle.outlineColor || route.color, width: config.stop_size, linecap: "round"})
                .fill("none")
            ).add(
                new Path()
                .attr("stroke-linejoin", config.rounded_routes ? "round" : "miter")
                .attr("stroke-miterlimit", "10").attr("stroke-linecap", "round")
                .plot(this.points).stroke({color: route.routeStyle.outerColor || route.color, width: config.route_width * config.stop_size, linecap: "round"})
                .fill("none")
            ).add(
                new Path()
                .attr("stroke-linejoin", config.rounded_routes ? "round" : "miter")
                .attr("stroke-miterlimit", "10").attr("stroke-linecap", "round")
                .plot(this.points).stroke({color: route.routeStyle.innerColor || route.color, width: config.route_inner_width * config.stop_size, linecap: "round"})
                .fill("none")
            )
        })
        svg.on("graph_update", () => this.emit("update"))
    }
}

import { SelectableShape } from "../shape";
import type { Route } from "../util/route";
import { G } from "@svgdotjs/svg.js";
import type { PatternWithRoute } from "../db/schema";
import type { SectionShape } from "./section";
import { Path } from "@svgdotjs/svg.js";
import type { RouteStyle } from "../main";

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
                    .attr("stroke-miterlimit", "10")
                    .plot(this.points).stroke({ color: route.routeStyle.outlineColor || route.color, width: config.route_outline_width * config.stop_size, linecap: "butt" })
                    .fill("none")
            ).add(
                new Path()
                    .attr("stroke-linejoin", config.rounded_routes ? "round" : "miter")
                    .attr("stroke-miterlimit", "10")
                    .plot(this.points).stroke({ color: route.routeStyle.outerColor || route.color, width: config.route_width * config.stop_size, linecap: "butt", dasharray: route.routeStyle.outerDash?.map(e => e * config.stop_size * config.route_width).join(" ") })
                    .fill("none")
            ).add(
                new Path()
                    .attr("stroke-linejoin", config.rounded_routes ? "round" : "miter")
                    .attr("stroke-miterlimit", "10")
                    .plot(this.points).stroke({ color: route.routeStyle.innerColor || route.color, width: config.route_inner_width * config.stop_size, linecap: "butt", dasharray: route.routeStyle.innerDash?.map(e => e * config.stop_size * config.route_inner_width).join(" ") })
                    .fill("none")
            )
        })
        svg.on("graph_update."+this.id, () => this.emit("update"))
    }
}

export function previewRouteStyle(default_color: string, style: RouteStyle) {
    return `
    <svg xmlns="http://www.w3.org/2000/svg" style="width: 2em" viewBox="0 0 40 20">
        <path stroke-linejoin="round" stroke-miterlimit="10" stroke-linecap="butt" d="M0 10L100 10 " stroke-width="${config.stop_size * config.route_outline_width}" stroke="${style.outlineColor || default_color}" fill="none"></path>
        <path stroke-linejoin="round" stroke-miterlimit="10" stroke-linecap="butt" d="M0 10L100 10 " stroke-width="${config.stop_size * config.route_width}" stroke="${style.outerColor || default_color}" ${style.outerDash ? `stroke-dasharray="${style.outerDash.map(e => e * config.stop_size * config.route_width).join(" ")}"` : ""} fill="none"></path>
        <path stroke-linejoin="round" stroke-miterlimit="10" stroke-linecap="butt" d="M0 10L100 10 " stroke-width="${config.stop_size * config.route_inner_width}" stroke="${style.innerColor || default_color}" ${style.innerDash ? `stroke-dasharray="${style.innerDash.map(e => e * config.stop_size * config.route_inner_width).join(" ")}"` : ""} fill="none"></path>
    </svg>
    `
}
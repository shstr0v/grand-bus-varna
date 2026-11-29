import definitions from "../assets/data/bus-routes.json";
import { RoutePath } from "./route-path";

const paths = new Map(definitions.map(route => [route.line + "/" + route.side, new RoutePath(route)]));
export const findRoute = (line: number, side: number) => paths.get(line + "/" + side);

import type { Route } from "./+types/home";
import { SVGEditor } from "../components/SVGEditor";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Splatly - SVG Editor" },
    { name: "description", content: "Create icons and visualizations with SVG" },
  ];
}

export default function Home() {
  return <SVGEditor />;
}

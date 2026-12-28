import { Shell } from "@/components/shell";
import { Gallery } from "@/compare/gallery";
import { TABS } from "@/lib/data";
import { meta } from "@/lib/meta";

export const metadata = meta({ title: "Before and after", description: "What each graphics setting changes, shown in real games.", path: "/compare" });

export default function ComparePage() {
  return (
    <Shell tab="game" title="Before and after" lead="What each setting changes, shown in real games. Drag the divider to compare." crumbs={[[TABS.game.name, "/game"]]}>
      <Gallery />
    </Shell>
  );
}

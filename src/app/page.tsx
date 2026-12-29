import { Home } from "@/components/home";
import { ABOUT, meta } from "@/lib/meta";

/* the site opens on the first field */
export const metadata = meta({ description: ABOUT, path: "/", main: "/game" });
export default function Page() {
  return <Home tab="game" />;
}

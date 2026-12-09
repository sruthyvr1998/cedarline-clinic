// Tells TypeScript what `theme` contains inside styled-components, so theme.colors.brand[700]
// is checked and auto-completed in every styled component.
import "styled-components";
import type { CedarlineTheme } from "./theme";

declare module "styled-components" {
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type -- the interface only extends the theme type
  export interface DefaultTheme extends CedarlineTheme {}
}

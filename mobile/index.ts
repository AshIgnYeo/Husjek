import { registerRootComponent } from "expo";

// Registers the background location task before anything else runs.
import "./src/lib/tracking";
import App from "./App";

registerRootComponent(App);

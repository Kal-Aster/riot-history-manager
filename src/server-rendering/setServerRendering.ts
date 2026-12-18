import serverRenderingState from "./serverRenderingState";

// Set before the router starts when the page is rendered on a server, to skip
// what only makes sense in front of a person, such as the loading bar.
export default function setServerRendering(enabled: boolean): void {
    serverRenderingState.enabled = enabled;
}

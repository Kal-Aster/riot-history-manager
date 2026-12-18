import serverRenderingState from "./serverRenderingState";

export default function isServerRendering(): boolean {
    return serverRenderingState.enabled;
}

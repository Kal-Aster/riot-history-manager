let serverRendering: boolean = false;

// Set before the router starts when the page is rendered on a server, to skip
// what only makes sense in front of a person, such as the loading bar.
export function setServerRendering(enabled: boolean): void {
    serverRendering = enabled;
}

export function isServerRendering(): boolean {
    return serverRendering;
}

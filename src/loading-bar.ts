import isServerRendering from "./server-rendering/isServerRendering";

let loadingBar: HTMLElement | null = null;
let loadingBarContainer: HTMLElement | null = null;
let color: { r: number, g: number, b: number } = { r: 250, g: 120, b: 30 };

function getLoadingElements() {
    let container = loadingBarContainer;
    if (container === null) {
        (container = loadingBarContainer = document.body.appendChild(document.createElement("div"))).setAttribute(
            "style",
            `position: fixed; top: 0; left: 0; right: 0; height: 4px; z-index: 999999; background: rgb(${color.r},${color.g},${color.b},0.5); display: none;`
        );
    }
    let bar = loadingBar;
    if (bar === null) {
        (bar = loadingBar = container!.appendChild(document.createElement("div"))).setAttribute(
            "style",
            `height: 100%; width: 100%; background: rgb(${color.r},${color.g},${color.b}) none repeat scroll 0% 0%; transform-origin: center left;`
        );
    }
    return {
        container: container!,
        bar: bar!
    };
}
let actualClaimedBy: any = null;
let nextFrame: number | null = null;
let loadingProgress: number = 0;
let loadingDone: boolean = false;
// velocità della barra, in funzione del progresso, finchè non è stato ancora terminato il caricamento
let progressVel: (progress: number) => number = (progress) => {
    return (8192 - (1.08 * progress * progress)) / 819.2;
};
// tempo di visibilità della barra, da quando ha il progresso è completo
const visibilityTime: number = 300;
let doneTime: number = visibilityTime;
let claimedWhenVisible: number = 0;
function dispatchRouterLoad(): void {
    document.dispatchEvent(new Event("routerload", { bubbles: true, cancelable: false }));
}
function startLoading(): void {
    // se era già previsto un aggiornamento della barra, annullarlo
    if (nextFrame != null) {
        cancelAnimationFrame(nextFrame);
        nextFrame = null;
    }
    let lastTime: number;
    let eventDispatched: boolean = false;
    const { container: loadingBarContainer, bar: loadingBar } = getLoadingElements();
    let step: () => void = () => {
        nextFrame = null;
        if (loadingDone && loadingProgress === 5 && claimedWhenVisible === 5) {
            loadingProgress = 100;
            loadingBarContainer.style.display = "none";
            dispatchRouterLoad();
            return;
        }
        let last: number = lastTime;
        let delta: number = ((lastTime = Date.now()) - last);
        // se il progresso della barra è completo, attendere che passi il tempo previsto prima di nasconderla
        if (loadingProgress >= 100) {
            if (!eventDispatched) {
                dispatchRouterLoad();
                eventDispatched = true;
            }
            if ((doneTime -= delta) <= 0) {
                doneTime = visibilityTime;
                loadingBarContainer.style.display = "none";
            } else {
                requestAnimationFrame(step);
            }
            return;
        }
        // se il caricamento è determinato, aggiungere un valore fisso per raggiungere il completamento
        // altrimenti richiedere la velocità alla funzione designata
        if (loadingDone) {
            loadingProgress += delta / 2;
        } else {
            loadingProgress += delta * progressVel(loadingProgress) / 100;
        }
        // applicare il progresso
        loadingBar.style.transform = "scaleX(" + (loadingProgress / 100) + ")";
        // richiedere il prossimo aggiornamento della barra
        nextFrame = requestAnimationFrame(step);
    };
    // visualizzare la barra
    loadingBarContainer.style.display = "block";
    lastTime = Date.now();
    step();
}
let lastClaim: number;
export function claim(claimer: any): void {
    if (claimer == null) {
        return;
    }
    // ricomincia il progresso della barra, gestita da un altro processo
    actualClaimedBy = claimer;
    if (isServerRendering()) {
        loadingDone = false;
        return;
    }
    claimedWhenVisible = getLoadingElements().container.style.display === "block" ? loadingProgress : 5;
    loadingProgress = 5;
    loadingDone = false;
    lastClaim = Date.now();
    startLoading();
}
export function claimedBy(claimer: any): boolean {
    return claimer != null && claimer === actualClaimedBy;
}
export const claimed: typeof claimedBy = claimedBy;
export function release(claimer: any): void {
    // se chi ha chiamato questa funzione è lo stesso che ha chiamato
    // per ultimo la funzione precedente, allora termina il caricamento
    if (claimer == null || actualClaimedBy !== claimer) {
        return;
    }
    // console.log("claim end at", Date.now() - lastClaim + "ms");
    loadingDone = true;
    // sul server non c'è una barra da completare: il caricamento è finito adesso
    if (isServerRendering()) {
        dispatchRouterLoad();
    }
}
export function isLoading(): boolean {
    return nextFrame != null;
}

const rgbRegex: RegExp = /^\s*rgb\s*\(\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)\)\s*$/;
const shortHexRegex: RegExp = /^\s*#([0-9a-fA-F])([0-9a-fA-F])([0-9a-fA-F])\s*$/;
const hexRegex: RegExp = /^\s*#([0-9a-fA-F]{2})([0-9a-fA-F]{2})([0-9a-fA-F]{2})\s*$/;

// il colore è ricordato e applicato alla barra quando esiste, senza crearla
function applyColor(r: number, g: number, b: number): void {
    color = { r, g, b };
    if (loadingBar === null || loadingBarContainer === null) {
        return;
    }
    loadingBar.style.background = `rgb(${r},${g},${b})`;
    loadingBarContainer.style.background = `rgb(${r},${g},${b},0.5)`;
}

export function setColor(color: string): void {
    if (typeof color !== "string") {
        throw new TypeError("color must be string");
    }
    let match: RegExpMatchArray | null = color.match(rgbRegex);
    if (match != null) {
        const r: number = parseFloat(match[1]);
        const g: number = parseFloat(match[2]);
        const b: number = parseFloat(match[3]);
        if (r > 255 || g > 255 || b > 255) {
            throw new TypeError("invalid color rgb arguments");
        }
        applyColor(r, g, b);
        return;
    }
    match = color.match(shortHexRegex);
    if (match != null) {
        color = "#" + match[1].repeat(2) + match[2].repeat(2) + match[3].repeat(2);
    }
    match = color.match(hexRegex);
    if (match != null) {
        const r: number = parseInt(match[1], 16);
        const g: number = parseInt(match[2], 16);
        const b: number = parseInt(match[3], 16);
        applyColor(r, g, b);
        return;
    }
    throw new TypeError("invalid color format");
}
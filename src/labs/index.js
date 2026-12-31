// The scene for each lab, fetched only when a lab opens so the rest of Figurd stays light.
import { ok } from "./stage";
const PACK = { first: () => import("./first"), living: () => import("./living"), earth: () => import("./earth"), space: () => import("./space"), forces: () => import("./forces") };
const IN = { light: "first", moon: "first", lift: "first", unmix: "first", quake: "first", bee: "living", hide: "living", heart: "living", joints: "living", mud: "earth", rain: "earth", fossils: "earth", melt: "earth", spin: "space", seasons: "space", eclipse: "space", orbit: "space", rocket: "space", telescope: "space", chute: "forces", magnets: "forces", tug: "forces", bump: "forces", wind: "forces", sound: "forces" };
/** @param {string} id @returns {Promise<null | ((ui: any, level: number) => { stop: () => void })>} */
export async function openLab(id) { return ok() ? (await /** @type {any} */ (PACK)[/** @type {any} */ (IN)[id]]()).default[id] : null; }

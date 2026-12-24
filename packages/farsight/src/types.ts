import type { AtlasMap } from "./maps";
import type { Box, Camera } from "./camera";
import type { MapSet } from "./sets";

/** What the parts of the engine tell each other and the page. */

/** Panels around the map (CSS px); `corner`: a box in the lower right (the overview inset) the fitted map keeps clear of. */
export type Insets = { top: number; right: number; bottom: number; left: number; corner?: { width: number; height: number } };
export type EngineOptions = {
  /** Clouds, water and lights move. */
  alive: boolean;
  /** Nothing flies or fades: every change is a cut. */
  reducedMotion: boolean;
  insets: Insets;
};

/**
 * A map's part in the picture of the map in view: that map itself (whole, crisp, over its own rectangle), a place
 * in it (`child`: one level down, its own land only, never over another child; `inside`: deeper), an ancestor
 * (a calm backdrop without its words) or a neighbour (only its own land, outside the map in view).
 */
export type DrawRole = "focus" | "child" | "inside" | "ancestor" | "neighbour";
/**
 * A map in this frame: its art rect on screen and the part of it inside its
 * parents (children may overhang); `upscale` CSS px per art texel; `blur`
 * 0 (in focus) … 1 (a soft backdrop).
 */
export type DrawnMap = {
  map: AtlasMap; alpha: number; screen: Box; clip: Box; upscale: number; blur: number;
  /** How far the zoom has opened it (0..1), whatever it is drawn at: the map in view is drawn whole, yet it hands over by this. */ open?: number;
  /** A neighbour of the map in view: a wider soft edge. */ side?: boolean;
  role?: DrawRole;
  /** The map in view magnified past its own detail (0..1): its words give way, it goes out of focus. */
  past?: number;
  /** Ancestor: how far it is a backdrop (0 = its picture, 1 = only the wash); focus: how far it shows whole (its mask off). */
  tone?: number;
};
/**
 * The maps of a frame, bottom first; `all`: with those hidden under one that covers the view (they still carry their
 * terrain); `focus`: the map in view they are composed around.
 */
export type DrawnList = DrawnMap[] & { all?: DrawnMap[]; focus?: AtlasMap };

export type FrameInfo = {
  camera: Camera;
  width: number;
  height: number;
  focus: AtlasMap;
  drawn: DrawnMap[];
  moving: boolean;
  time: number;
  /** How far a continent's terrain covers the middle of the view (0..1): past ~0.6 the painted names are gone under it. */
  ground?: number;
  /** Zoom left (log units) in and out from here: the buttons' state. */
  room?: { in: number; out: number };
  /** The part of the stage the panels leave free (CSS px): names keep inside it. */
  free?: Box;
};
export type EngineEvents = {
  /** Every frame drawn: labels and markers of the page follow the camera here. */
  frame?(info: FrameInfo): void;
  /** Another map came into view: the way to it, from the top map down. */
  focus?(chain: AtlasMap[]): void;
  /** The pointer is over a map one level down (null: over none). */
  hover?(map: AtlasMap | null): void;
  /** The view settled (after a move): good moment to save it in the URL. */
  settle?(info: FrameInfo): void;
  /** A tap on nothing. */
  background?(): void;
  /** The first view is all on screen (every tile it needs is loaded): extras may start now. */
  resident?(): void;
  /** The maps shown changed (an era's picture is in). */
  set?(set: MapSet): void;
};

/** A place that glows on the living map, in its map's 0..1 space. */
export type MapEffect = { map: number; x: number; y: number; kind: "capital" | "portal" };

/** The frame being drawn: one object, rewritten every frame. */
export type FrameState = {
  now: number;
  /** Time since the last frame (ms). */
  dt: number;
  moving: boolean;
  /** The camera's zoom direction this frame (1 in, −1 out, 0 still): the next level is asked for ahead of it. */
  zoomDir: number;
  /** The same, or at rest the way the reader last zoomed. */
  way: number;
  /** Strength of the cloud shadows and of the shimmer on water. */
  cloud: number;
  water: number;
  /** Something still fades in until then (ms): frames go on. */
  fadingUntil: number;
};

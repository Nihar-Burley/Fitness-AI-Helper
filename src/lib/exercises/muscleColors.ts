/**
 * Shared between the 3D viewer (MuscleViewer3D) and the 2D muscle map (BodyDiagram) so both
 * views mean the same thing by "red"/"blue". Kept dependency-free - MuscleViewer3D.tsx pulls in
 * three.js/@react-three at module scope, so anything that only needs these hex strings should
 * import from here instead of from that file, or it drags the whole 3D bundle along with it.
 */
export const PRIMARY_HEX = "#e33b2e";
export const SECONDARY_HEX = "#2f7fe8";
export const TERTIARY_HEX = "#3fb463";
/** The neutral "unworked muscle" grey, shared so the 2D map and 3D viewer read as one body. */
export const BODY_HEX = "#c9ccd2";

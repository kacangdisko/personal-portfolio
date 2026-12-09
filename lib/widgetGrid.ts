export interface Slot {
  col: number;
  row: number;
}

export interface WidgetGrid {
  cols: number;
  rows: number;
  colStep: number;
  rowStep: number;
  stageWidth: number;
  stageHeight: number;
}

/** Exact 16:9 widget footprint shared by PhotoWidget and SpotifyWidget. */
export const WIDGET_W = 320;
export const WIDGET_H = 180;
export const WIDGET_GAP = 16;
export const WIDGET_PAD = 24;
/** Height of two stacked cells plus the gap between them (180 + 16 + 180). */
export const WIDGET_EXPANDED_MAX_H = WIDGET_H * 2 + WIDGET_GAP;

export function sameSlot(a: Slot, b: Slot): boolean {
  return a.col === b.col && a.row === b.row;
}

export function measureWidgetGrid(stageWidth: number, stageHeight: number): WidgetGrid {
  const cols = Math.max(
    1,
    Math.floor((stageWidth - WIDGET_PAD * 2 + WIDGET_GAP) / (WIDGET_W + WIDGET_GAP)),
  );
  const rows = Math.max(
    1,
    Math.floor((stageHeight - WIDGET_PAD * 2 + WIDGET_GAP) / (WIDGET_H + WIDGET_GAP)),
  );
  const colStep =
    cols > 1 ? (stageWidth - WIDGET_PAD * 2 - WIDGET_W) / (cols - 1) : 0;
  const rowStep = WIDGET_H + WIDGET_GAP;

  return { cols, rows, colStep, rowStep, stageWidth, stageHeight };
}

export function slotToXY(slot: Slot, grid: WidgetGrid): { x: number; y: number } {
  return {
    x: Math.round(WIDGET_PAD + slot.col * grid.colStep),
    y: Math.round(WIDGET_PAD + slot.row * grid.rowStep),
  };
}

/**
 * Keeps widgets off the center Spotlight hero, search bar, and open results
 * dropdown. Whenever the stage is wide enough for left/right peripheral rails
 * (cols >= 3), any column whose horizontal span intersects the centered
 * Spotlight corridor is reserved for Spotlight alone.
 */
export function isSlotBlockedBySpotlight(slot: Slot, grid: WidgetGrid): boolean {
  if (grid.cols <= 2) return false;
  // Always keep the outermost left and right columns usable.
  if (slot.col === 0 || slot.col === grid.cols - 1) return false;

  const { x } = slotToXY(slot, grid);
  const spotW = Math.min(560, grid.stageWidth - 48);
  const spotLeft = (grid.stageWidth - spotW) / 2 - 16;
  const spotRight = (grid.stageWidth + spotW) / 2 + 16;

  return x < spotRight && x + WIDGET_W > spotLeft;
}

function isValidSlot(slot: Slot, grid: WidgetGrid): boolean {
  return (
    slot.col >= 0 &&
    slot.col < grid.cols &&
    slot.row >= 0 &&
    slot.row < grid.rows &&
    !isSlotBlockedBySpotlight(slot, grid)
  );
}

/** Maps a dropped (x, y) coordinate to the nearest allowed non-Spotlight slot. */
export function xyToNearestSlot(x: number, y: number, grid: WidgetGrid): Slot {
  let best: Slot = { col: 0, row: 0 };
  let bestDist = Infinity;

  for (let r = 0; r < grid.rows; r++) {
    for (let c = 0; c < grid.cols; c++) {
      const candidate = { col: c, row: r };
      if (!isValidSlot(candidate, grid)) continue;
      const pos = slotToXY(candidate, grid);
      const dist = Math.hypot(pos.x - x, pos.y - y);
      if (dist < bestDist) {
        bestDist = dist;
        best = candidate;
      }
    }
  }

  return best;
}

/** Finds the closest unoccupied, non-Spotlight grid slot to `origin`. */
export function findNearestFreeSlot(
  origin: Slot,
  occupied: Slot[],
  grid: WidgetGrid,
  preferred: Slot[] = [],
): Slot {
  const isFree = (s: Slot) =>
    isValidSlot(s, grid) && !occupied.some((o) => sameSlot(o, s));

  for (const candidate of preferred) {
    if (isFree(candidate)) return candidate;
  }

  let best: Slot | null = null;
  let bestScore = Infinity;

  for (let r = 0; r < grid.rows; r++) {
    for (let c = 0; c < grid.cols; c++) {
      const candidate = { col: c, row: r };
      if (!isFree(candidate)) continue;
      const dist = Math.abs(c - origin.col) + Math.abs(r - origin.row);
      const tie = r === origin.row ? 0 : c === origin.col ? 0.1 : 0.25;
      const score = dist + tie;
      if (score < bestScore) {
        bestScore = score;
        best = candidate;
      }
    }
  }

  return best ?? origin;
}

/** Keeps both widgets inside the resized grid, outside Spotlight, and non-overlapping. */
export function clampWidgetSlots(
  photo: Slot,
  spotify: Slot,
  grid: WidgetGrid,
): { photo: Slot; spotify: Slot } {
  let nextPhoto: Slot = {
    col: Math.min(photo.col, grid.cols - 1),
    row: Math.min(photo.row, grid.rows - 1),
  };
  if (isSlotBlockedBySpotlight(nextPhoto, grid)) {
    nextPhoto = findNearestFreeSlot(nextPhoto, [], grid);
  }

  let nextSpotify: Slot = {
    col: Math.min(spotify.col, grid.cols - 1),
    row: Math.min(spotify.row, grid.rows - 1),
  };
  if (isSlotBlockedBySpotlight(nextSpotify, grid) || sameSlot(nextPhoto, nextSpotify)) {
    nextSpotify = findNearestFreeSlot(nextSpotify, [nextPhoto], grid, [
      { col: nextPhoto.col, row: nextPhoto.row + 1 },
      { col: nextPhoto.col, row: nextPhoto.row - 1 },
      { col: grid.cols - 1, row: 0 },
    ]);
  }

  return { photo: nextPhoto, spotify: nextSpotify };
}

/**
 * Resolves how an expanded SpotifyWidget occupies vertical space and pushes
 * PhotoWidget onto the nearest free non-Spotlight grid slot whenever they
 * collide. Always keeps an exact `WIDGET_GAP` (16px) whenever PhotoWidget sits
 * below SpotifyWidget in the same column — both collapsed and expanded.
 */
export function resolveExpandedLayout(
  photoSlot: Slot,
  spotifySlot: Slot,
  spotifyExpanded: boolean,
  grid: WidgetGrid,
  spotifyHeight = WIDGET_H,
): { effectivePhotoSlot: Slot; expandUp: boolean; spotifyTopY: number; photoTopY: number } {
  const spotifyPos = slotToXY(spotifySlot, grid);
  const effectiveSpotifyH = Math.min(spotifyHeight, WIDGET_EXPANDED_MAX_H);

  if (!spotifyExpanded || grid.rows < 2) {
    const defaultPhotoY = slotToXY(photoSlot, grid).y;
    const isDirectlyBelowSpotify =
      photoSlot.col === spotifySlot.col && photoSlot.row === spotifySlot.row + 1;
    const photoTopY = isDirectlyBelowSpotify
      ? Math.round(spotifyPos.y + effectiveSpotifyH + WIDGET_GAP)
      : defaultPhotoY;

    return {
      effectivePhotoSlot: photoSlot,
      expandUp: false,
      spotifyTopY: spotifyPos.y,
      photoTopY,
    };
  }

  const canExpandDown =
    spotifySlot.row + 1 < grid.rows &&
    spotifyPos.y + effectiveSpotifyH <= grid.stageHeight - WIDGET_PAD;

  const expandUp = !canExpandDown && spotifySlot.row > 0;
  const secondRow = expandUp ? spotifySlot.row - 1 : spotifySlot.row + 1;
  const occupied: Slot[] = [
    spotifySlot,
    { col: spotifySlot.col, row: Math.max(0, Math.min(secondRow, grid.rows - 1)) },
  ];

  const spotifyTopY = expandUp
    ? Math.max(WIDGET_PAD, Math.round(spotifyPos.y + WIDGET_H - effectiveSpotifyH))
    : spotifyPos.y;

  const belowY = Math.round(spotifyTopY + effectiveSpotifyH + WIDGET_GAP);
  const fitsBelowInCol = belowY + WIDGET_H <= grid.stageHeight - WIDGET_PAD;

  if (!occupied.some((o) => sameSlot(o, photoSlot))) {
    const isBelowSameCol =
      photoSlot.col === spotifySlot.col && photoSlot.row > spotifySlot.row;
    return {
      effectivePhotoSlot: photoSlot,
      expandUp,
      spotifyTopY,
      photoTopY: isBelowSameCol && fitsBelowInCol ? belowY : slotToXY(photoSlot, grid).y,
    };
  }

  const oppositeCol = spotifySlot.col === 0 ? grid.cols - 1 : 0;
  const preferred: Slot[] = expandUp
    ? [
        { col: photoSlot.col, row: photoSlot.row - 1 },
        { col: spotifySlot.col, row: spotifySlot.row + 1 },
        { col: oppositeCol, row: photoSlot.row },
        { col: oppositeCol, row: 0 },
      ]
    : [
        ...(fitsBelowInCol ? [{ col: photoSlot.col, row: photoSlot.row + 1 }] : []),
        { col: spotifySlot.col, row: spotifySlot.row - 1 },
        { col: oppositeCol, row: photoSlot.row },
        { col: oppositeCol, row: 0 },
      ];

  const effectivePhotoSlot = findNearestFreeSlot(photoSlot, occupied, grid, preferred);
  const pushedBelowSameCol =
    effectivePhotoSlot.col === spotifySlot.col &&
    effectivePhotoSlot.row > spotifySlot.row &&
    fitsBelowInCol;

  return {
    effectivePhotoSlot,
    expandUp,
    spotifyTopY,
    photoTopY: pushedBelowSameCol ? belowY : slotToXY(effectivePhotoSlot, grid).y,
  };
}

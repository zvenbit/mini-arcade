import {randomFor, shuffled} from '../shared/market-random.js';

export const items = ['营灯','帐篷','指南针','搪瓷杯','松果','背包','蘑菇','水壶','橡果','绳圈','樱桃','篝火'];

export function exposed(layout, removed, id) {
  return !!layout.tiles[id] && !removed.has(id) && layout.tiles[id].above.every(i => removed.has(i));
}

export function deal(level) {
  const random = randomFor(18713 * level);
  const cols = level < 5 ? 4 : level < 18 ? 5 : 6;
  const rows = level < 9 ? 3 : 4;
  const depth = level < 5 ? 2 : level < 27 ? 3 : 4;
  const tiles = [];
  for (let z = 0; z < depth; z++) {
    const width = cols - z, height = rows - z;
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const left = x + z / 2, top = y + z / 2;
      if (z && level > 2) {
        const supported = tiles.some(t => t.z===z-1 && Math.abs(t.x-left)<1 && Math.abs(t.y-top)<1);
        if (!supported || random() < .18) continue;
      }
      tiles.push({id:tiles.length, x:left, y:top, z});
    }
  }
  // Trim the topmost pieces so every object belongs to a complete trio.
  tiles.length -= tiles.length % 3;
  for (const tile of tiles) {
    tile.above = tiles.filter(t => t.z > tile.z && Math.abs(t.x-tile.x)<1 && Math.abs(t.y-tile.y)<1).map(t=>t.id);
  }
  const layout = {cols,rows,tiles};
  const removed = new Set(), witness = [];
  while (witness.length < tiles.length) {
    const open = tiles.filter(t => exposed(layout,removed,t.id));
    const tile = open[Math.floor(random() * open.length)];
    witness.push(tile.id); removed.add(tile.id);
  }
  const palette = shuffled(items.map((_,i)=>i),random).slice(0, Math.min(12, 5 + Math.floor(level/5)));
  // Each pack empties the tray before the next one. Interleave up to three trios.
  let cursor = 0;
  while (cursor < witness.length) {
    const size = Math.min(level < 5 ? 2 : 3, (witness.length - cursor) / 3);
    const types = shuffled(palette,random).slice(0,size);
    for (const kind of shuffled([...types,...types,...types],random)) {
      tiles[witness[cursor++]].kind = kind;
    }
  }
  return {...layout,witness};
}

export function unpack(level) {
  return {layout:deal(level),removed:new Set(),tray:[],last:null,undoUsed:false,phase:'play'};
}

export function collect(state, id) {
  if (state.phase !== 'play' || !exposed(state.layout,state.removed,id)) return false;
  const kind = state.layout.tiles[id].kind;
  state.last = {id,tray:[...state.tray]};
  state.removed.add(id);
  state.tray.push(kind);
  state.tray.sort((a,b)=>a-b);
  const match = state.tray.filter(k=>k===kind).length === 3;
  if (match) state.tray = state.tray.filter(k=>k!==kind);
  if (state.tray.length >= 7) state.phase = 'lost';
  else if (state.removed.size === state.layout.tiles.length) state.phase = 'won';
  return match ? 'match' : 'pick';
}

export function undo(state) {
  if (state.undoUsed || !state.last || state.phase === 'won') return false;
  state.removed.delete(state.last.id);
  state.tray = state.last.tray;
  state.last = null;
  state.phase = 'play';
  state.undoUsed = true;
  return true;
}

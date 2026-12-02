import {randomFor, shuffled} from '../shared/market-random.js';

export function mechanism(level) {
  const random = randomFor(16931*level);
  const depth = 2+Math.floor((level-1)/17);
  const plates = Array.from({length:3}, (_,col)=>Array.from({length:depth + Number(col < (level-1)%3)}, ()=>[]));
  const slots = plates.map(stack=>stack.flatMap(plate=>shuffled([0,1,2],random).map(hole=>({plate,hole}))));
  const boxes = [], witness = [], screws = [];
  const lead = Math.floor(random()*3);
  let previous = -1;
  while (slots.some(col=>col.length)) {
    const available = slots.map((col,i)=>col.length?i:-1).filter(i=>i>=0);
    // The opening box has a matching screw tucked below this first plate.
    const col = screws.length<5 ? lead : available[Math.floor(random()*available.length)];
    const {plate,hole} = slots[col].shift();
    const id = screws.length;
    if (id%3 === 0) {
      const palette = shuffled([0,1,2,3].slice(0,level<5?3:4),random);
      previous = palette.find(color=>color!==previous);
      boxes.push(previous);
    }
    plate[hole] = id;
    witness.push(id);
    screws.push(previous);
  }
  // Pair adjacent boxes. Early pairs need one spare, later pairs sometimes need two.
  for (let i=3; i<screws.length; i+=6) {
    [screws[i-1],screws[i]] = [screws[i],screws[i-1]];
    if (level>=12 && random()<.55 && i+1<screws.length)
      [screws[i-2],screws[i+1]] = [screws[i+1],screws[i-2]];
  }
  return {plates,boxes,screws,witness};
}

export function startingState(puzzle) {
  return {removed:Array(puzzle.screws.length).fill(false), box:0, fill:0, rack:[]};
}
export function exposed(puzzle,state) {
  return puzzle.plates.map(stack=>stack.find(plate=>plate.some(id=>!state.removed[id])));
}
export function unscrew(puzzle,state,id) {
  if (state.removed[id] || !exposed(puzzle,state).some(plate=>plate?.includes(id))) return null;
  const color = puzzle.screws[id];
  if (color !== puzzle.boxes[state.box] && state.rack.length >= 3) return null;
  const next = {removed:[...state.removed], box:state.box, fill:state.fill, rack:[...state.rack]};
  next.removed[id] = true;
  if (color === puzzle.boxes[next.box]) next.fill++;
  else next.rack.push(color);
  while (next.fill === 3) {
    next.box++;
    next.fill = next.rack.filter(c=>c===puzzle.boxes[next.box]).length;
    next.rack = next.rack.filter(c=>c!==puzzle.boxes[next.box]);
  }
  return next;
}

// All positions are percentages of the visible sky.
export function land(previous, moving, tolerance=1.4) {
  if (Math.abs(previous.x-moving.x)<=tolerance) return {x:previous.x,width:previous.width,perfect:true};
  const x=Math.max(previous.x,moving.x);
  return {x,width:Math.max(0,Math.min(previous.x+previous.width,moving.x+moving.width)-x),perfect:false};
}

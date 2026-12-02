import {camp, picker, readSave, writeSave} from './camp.js';

export const colors = ['红','青','金','紫'];
export const marks = ['♥','◆','★','☾'];

export function element(parent, tag, className, text) {
  const node = document.createElement(tag);
  node.className = className;
  if (text !== undefined) node.textContent = text;
  parent.append(node);
  return node;
}

export function campaign(options, labels, load) {
  const key = options.id + ':level';
  let level = Number(readSave(key, 1));
  if (!Number.isInteger(level) || level < 1 || level > 50) level = 1;
  const view = camp({...options, restart}, labels);
  const select = picker(view.settings, '选择关卡', Array.from({length:50}, (_,i)=>[i+1,'第 '+(i+1)+' 关']), level, v=>{
    level = Number(v);
    restart();
  });
  function restart() {
    select.value = level;
    writeSave(key, level);
    view.ui.hide();
    load(level);
  }
  function complete(title) {
    const final = level === 50;
    view.ui.show('win', title, final ? '第 50 关完成！可以选关再玩。' : '第 '+level+' 关完成。', final ? '再玩本关' : '下一关', ()=>{
      if (!final) level++;
      restart();
    });
  }
  return {...view, restart, complete};
}

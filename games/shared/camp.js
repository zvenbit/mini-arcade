import {setup} from './board-ui.js';
export {control, keyboardGrid, readSave, writeSave} from './board-ui.js';

export function camp(options, labels) {
  const view = setup(options);
  document.body.classList.add('camp');
  document.querySelectorAll('.scores small').forEach((node, i) => node.textContent = labels[i]);
  return view;
}

export function picker(parent, label, choices, value, change) {
  const wrap = document.createElement('label');
  wrap.textContent = label;
  const select = document.createElement('select');
  for (const [key, text] of choices) select.add(new Option(text, key));
  select.value = value;
  select.onchange = () => change(select.value);
  wrap.append(select);
  parent.append(wrap);
  return select;
}

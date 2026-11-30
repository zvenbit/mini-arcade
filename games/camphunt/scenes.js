// Center and hit-box dimensions are percentages of the square illustration.
export const scenes=[
  {name:'林间帐篷',art:'camphunt-cover',items:[
    ['油灯',31,28,11,21],['宽檐帽',72,26,16,17],['红背包',19,62,23,25],
    ['保温瓶',35,54,8,17],['搪瓷杯',46,62,11,10],['麻绳',70,53,10,16],
    ['登山靴',70,74,25,23],['指南针',36,81,11,12],['斧头',88,52,18,14],['书本',55,52,15,7]
  ]},
  {name:'溪畔野餐',art:'camphunt-creek',items:[
    ['小木船',88,25,21,13],['银水壶',71,37,14,15],['搪瓷杯',77,53,13,11],
    ['望远镜',25,68,23,12],['蓝鱼',77,85,28,10],['抄网',68,72,25,12],
    ['野餐篮',47,62,24,15],['钓饵盒',16,83,24,16],['宽檐帽',13,50,20,11]
  ]},
  {name:'星夜营火',art:'camphunt-night',items:[
    ['满月',47,6,10,9],['天文望远镜',26,22,20,12],['油灯',10,33,10,16],
    ['木吉他',86,43,17,28],['红水壶',72,64,15,16],['煎锅',67,76,23,11],
    ['指南针',27,87,11,14],['书本',14,77,22,13],['搪瓷杯',13,55,10,9]
  ]}
];
export function drawList(items,previous=[]){
  const shuffled=items.map((_,i)=>i);
  for(let i=shuffled.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));[shuffled[i],shuffled[j]]=[shuffled[j],shuffled[i]];
  }
  if(shuffled.slice(0,4).every(i=>previous.includes(i))) [shuffled[0],shuffled[4]]=[shuffled[4],shuffled[0]];
  return shuffled.slice(0,4);
}

/* eslint-disable */
// @ts-nocheck
// Avatares por capas (SVG vectorial). Portado del diseño aprobado: «Mesa de espías · Creador de avatares».
// La configuración se valida con Zod antes de dibujar (solo valores de una lista cerrada), así que el SVG no admite texto libre.
export const SKINS=['#f3d5b5','#e9c9a0','#d9a577','#b9824f','#8d5a35','#5f3a22'];
export const HAIRC=['#15110d','#4a2f1d','#a85b2c','#d9b25a','#b8bcc4','#3a7bf0'];
export const TEAM={red:{coat:'#e5484d',dk:'#9d2227',badge:'●',name:'Rojo',hat:'#c4363b'},blue:{coat:'#3a7bf0',dk:'#1f4aa8',badge:'▲',name:'Azul',hat:'#2c63c8'},civil:{coat:'#d8c9a3',dk:'#8a7c55',badge:'◼',name:'Civil',hat:'#a8956b'},kill:{coat:'#0c0d12',dk:'#2a303a',badge:'✕',name:'Asesino',hat:'#0c0d12'}};
export const O={team:['red','blue','civil','kill'],g:['chico','chica'],skin:[0,1,2,3,4,5],hair:['corto','largo','rizado','coleta','moño','rapado'],hc:[0,1,2,3,4,5],fh:['ninguno','bigote','barba'],gl:['ninguna','redondas','cuadradas','de sol'],hat:['ninguno','gorra','boina','bombín','gorro'],acc:['ninguno','auricular','pendientes','pañuelo'],ex:['neutral','contento','sorprendido','preocupado']};
export const L={team:'Equipo',g:'Silueta',skin:'Piel',hair:'Pelo',hc:'Color de pelo',fh:'Vello facial',gl:'Gafas',hat:'Sombrero',acc:'Accesorio',ex:'Expresión'};
function face(c,x,y){const e=c.ex,k='#1b1f27';let s='';
 const brow=e==='worried'?`<path d="M${x-22} ${y-10} l12 4 M${x+22} ${y-10} l-12 4" stroke="${k}" stroke-width="3" stroke-linecap="round"/>`:e==='surprised'?`<path d="M${x-20} ${y-14} q6 -5 12 0 M${x+8} ${y-14} q6 -5 12 0" stroke="${k}" stroke-width="3" fill="none" stroke-linecap="round"/>`:`<path d="M${x-20} ${y-10} h12 M${x+8} ${y-10} h12" stroke="${k}" stroke-width="3" stroke-linecap="round" opacity=".8"/>`;
 let eyes=e==='contento'?`<path d="M${x-20} ${y+2} q6 -9 12 0 M${x+8} ${y+2} q6 -9 12 0" stroke="${k}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`:e==='surprised'?`<circle cx="${x-14}" cy="${y}" r="6" fill="#fff"/><circle cx="${x+14}" cy="${y}" r="6" fill="#fff"/><circle cx="${x-14}" cy="${y}" r="3" fill="${k}"/><circle cx="${x+14}" cy="${y}" r="3" fill="${k}"/>`:`<circle cx="${x-14}" cy="${y}" r="3.6" fill="${k}"/><circle cx="${x+14}" cy="${y}" r="3.6" fill="${k}"/>`;
 if(c.team==='kill')eyes=`<circle cx="${x-14}" cy="${y}" r="6" fill="#e5484d"/><circle cx="${x+14}" cy="${y}" r="6" fill="#e5484d"/>`;
 const my=y+20;const mouth=e==='contento'?`<path d="M${x-12} ${my} q12 14 24 0z" fill="#7a2f2f"/>`:e==='surprised'?`<ellipse cx="${x}" cy="${my+4}" rx="6" ry="8" fill="#7a2f2f"/>`:e==='worried'?`<path d="M${x-10} ${my+8} q10 -9 20 0" stroke="#7a2f2f" stroke-width="3.5" fill="none" stroke-linecap="round"/>`:`<path d="M${x-9} ${my+3} h18" stroke="#7a2f2f" stroke-width="3.5" stroke-linecap="round"/>`;
 const cheek=c.g==='chica'?`<circle cx="${x-24}" cy="${y+12}" r="5" fill="#e07a7a" opacity=".35"/><circle cx="${x+24}" cy="${y+12}" r="5" fill="#e07a7a" opacity=".35"/>`:'';
 return brow+eyes+mouth+cheek}
export function avatar(c,view){
 const T=TEAM[c.team],skin=SKINS[c.skin],hair=HAIRC[c.hc],chica=c.g==='chica';
 const hx=100,hy=86,rx=chica?33:36,ry=chica?37:39;let s='';
 const hooded=c.team==='kill';
 // back hair
 if(!hooded){if(c.hair==='largo')s+=`<path d="M${hx-rx-4} ${hy-10} Q${hx-rx-14} ${hy+60} ${hx-rx+2} ${hy+68} L${hx+rx-2} ${hy+68} Q${hx+rx+14} ${hy+60} ${hx+rx+4} ${hy-10}Z" fill="${hair}"/>`;
  if(c.hair==='coleta')s+=`<path d="M${hx+rx-4} ${hy-18} q36 8 22 60 q-14 -20 -22 -30z" fill="${hair}"/>`}
 // cape for kill
 if(hooded)s+=`<path d="M38 250 L48 140 Q60 124 100 124 Q140 124 152 140 L162 250Z" fill="#05060a"/><path d="M60 250 L66 150 L100 140 L134 150 L140 250Z" fill="#7a1217" opacity=".85"/>`;
 // body
 const bw=chica?26:32;
 s+=`<path d="M${100-bw-14} 250 L${100-bw-8} 152 Q${100-bw-6} 128 100 128 Q${100+bw+6} 128 ${100+bw+8} 152 L${100+bw+14} 250Z" fill="${T.coat}"/>`;
 if(chica)s+=`<path d="M${100-bw+4} 190 Q100 200 ${100+bw-4} 190 L${100+bw+14} 250 L${100-bw-14} 250Z" fill="${T.dk}" opacity=".25"/>`;
 if(!hooded)s+=`<path d="M100 128 L84 166 L100 250 L116 166Z" fill="${T.dk}" opacity=".6"/><path d="M82 134 L100 168 L118 134 L108 130 L100 142 L92 130Z" fill="#f4efe2"/>`;
 else s+=`<path d="M100 128 L86 172 L100 250 L114 172Z" fill="#14161c"/>`;
 // arms
 s+=`<path d="M${100-bw-6} 150 L${100-bw-22} 206" stroke="${T.coat}" stroke-width="22" stroke-linecap="round"/><path d="M${100+bw+6} 150 L${100+bw+22} 206" stroke="${T.coat}" stroke-width="22" stroke-linecap="round"/><circle cx="${100-bw-22}" cy="212" r="10" fill="${hooded?'#05060a':skin}"/><circle cx="${100+bw+22}" cy="212" r="10" fill="${hooded?'#05060a':skin}"/>`;
 // neck+head
 s+=`<rect x="90" y="116" width="20" height="18" fill="${skin}"/><ellipse cx="${hx}" cy="${hy}" rx="${rx}" ry="${ry}" fill="${skin}"/><ellipse cx="${hx-rx}" cy="${hy+4}" rx="5" ry="8" fill="${skin}"/><ellipse cx="${hx+rx}" cy="${hy+4}" rx="5" ry="8" fill="${skin}"/>`;
 s+=face(c,hx,hy);
 if(c.acc==='pendientes')s+=`<circle cx="${hx-rx-2}" cy="${hy+18}" r="4" fill="#d9b25a"/><circle cx="${hx+rx+2}" cy="${hy+18}" r="4" fill="#d9b25a"/>`;
 if(c.fh==='bigote'&&!chica)s+=`<path d="M${hx-16} ${hy+17} q16 -10 32 0 q-16 6 -32 0z" fill="${hair}"/>`;
 if(c.fh==='barba'&&!chica)s+=`<path d="M${hx-rx+2} ${hy+8} Q${hx-rx} ${hy+44} ${hx} ${hy+46} Q${hx+rx} ${hy+44} ${hx+rx-2} ${hy+8} Q${hx+20} ${hy+22} ${hx} ${hy+20} Q${hx-20} ${hy+22} ${hx-rx+2} ${hy+8}Z" fill="${hair}" opacity=".95"/>`;
 // front hair
 if(!hooded){const top=`M${hx-rx-2} ${hy-6} Q${hx-rx-4} ${hy-ry-6} ${hx} ${hy-ry-4} Q${hx+rx+4} ${hy-ry-6} ${hx+rx+2} ${hy-6}`;
  const hs=c.hair;
  if(hs==='corto'||hs==='coleta'||hs==='moño')s+=`<path d="${top} Q${hx+rx-6} ${hy-26} ${hx} ${hy-26} Q${hx-rx+6} ${hy-26} ${hx-rx-2} ${hy-6}Z" fill="${hair}"/>`;
  if(hs==='largo')s+=`<path d="${top} Q${hx+16} ${hy-20} ${hx-6} ${hy-26} Q${hx-rx+8} ${hy-18} ${hx-rx-2} ${hy-6}Z" fill="${hair}"/>`;
  if(hs==='rapado')s+=`<path d="${top} Q${hx} ${hy-34} ${hx-rx-2} ${hy-6}Z" fill="${hair}" opacity=".55"/>`;
  if(hs==='rizado')for(let i=0;i<9;i++){const a=Math.PI*(1.05+i*0.1);s+=`<circle cx="${hx+Math.cos(a)*(rx+2)}" cy="${hy-6+Math.sin(a)*(ry+2)}" r="11" fill="${hair}"/>`}
  if(hs==='moño')s+=`<circle cx="${hx}" cy="${hy-ry-12}" r="13" fill="${hair}"/>`}
 // glasses
 const gy=hy+2;
 if(c.gl==='redondas')s+=`<g fill="none" stroke="#1b1f27" stroke-width="3.2"><circle cx="${hx-14}" cy="${gy}" r="11"/><circle cx="${hx+14}" cy="${gy}" r="11"/><path d="M${hx-3} ${gy} h6"/></g>`;
 if(c.gl==='cuadradas')s+=`<g fill="none" stroke="#1b1f27" stroke-width="3.2"><rect x="${hx-27}" y="${gy-9}" width="22" height="18" rx="3"/><rect x="${hx+5}" y="${gy-9}" width="22" height="18" rx="3"/><path d="M${hx-5} ${gy-2} h10"/></g>`;
 if(c.gl==='de sol')s+=`<g fill="#0a0b10" stroke="#0a0b10" stroke-width="3"><rect x="${hx-28}" y="${gy-9}" width="24" height="17" rx="6"/><rect x="${hx+4}" y="${gy-9}" width="24" height="17" rx="6"/><path d="M${hx-4} ${gy-2} h8"/></g>`;
 // hat / hood
 if(hooded)s+=`<path d="M${hx-52} 132 Q${hx-60} 30 ${hx} 20 Q${hx+60} 30 ${hx+52} 132 Q${hx+36} 120 ${hx+30} 96 Q${hx+26} 62 ${hx} 60 Q${hx-26} 62 ${hx-30} 96 Q${hx-36} 120 ${hx-52} 132Z" fill="#05060a"/><path d="M${hx-30} ${hy-6} h60 v10 h-60z" fill="#05060a" opacity=".0"/>`;
 else{const h=T.hat;
  if(c.hat==='gorra')s+=`<path d="M${hx-rx-2} ${hy-14} Q${hx-rx} ${hy-ry-12} ${hx} ${hy-ry-12} Q${hx+rx} ${hy-ry-12} ${hx+rx+2} ${hy-14}Z" fill="${h}"/><path d="M${hx-rx-4} ${hy-14} H${hx+rx+22} Q${hx+rx+26} ${hy-8} ${hx+rx+18} ${hy-8} H${hx-rx-4}Z" fill="${T.dk}"/>`;
  if(c.hat==='boina')s+=`<ellipse cx="${hx-4}" cy="${hy-ry+2}" rx="${rx+8}" ry="14" fill="${h}" transform="rotate(-8 ${hx} ${hy-ry})"/><rect x="${hx+2}" y="${hy-ry-18}" width="5" height="9" rx="2" fill="${T.dk}"/>`;
  if(c.hat==='bombín')s+=`<ellipse cx="${hx}" cy="${hy-16}" rx="${rx+16}" ry="8" fill="${T.dk}"/><path d="M${hx-rx+2} ${hy-16} Q${hx-rx+2} ${hy-ry-24} ${hx} ${hy-ry-24} Q${hx+rx-2} ${hy-ry-24} ${hx+rx-2} ${hy-16}Z" fill="${h}"/><rect x="${hx-rx+2}" y="${hy-28}" width="${2*rx-4}" height="8" fill="#101318" opacity=".5"/>`;
  if(c.hat==='gorro')s+=`<path d="M${hx-rx} ${hy-14} Q${hx-rx} ${hy-ry-14} ${hx} ${hy-ry-14} Q${hx+rx} ${hy-ry-14} ${hx+rx} ${hy-14}Z" fill="${h}"/><rect x="${hx-rx-2}" y="${hy-24}" width="${2*rx+4}" height="12" rx="5" fill="${T.dk}"/><circle cx="${hx}" cy="${hy-ry-16}" r="8" fill="#f1ead8"/>`}
 if(c.acc==='auricular')s+=`<path d="M${hx-rx-2} ${hy-6} q-2 -32 ${rx+2} -34 q${rx+4} 2 ${rx+2} 34" fill="none" stroke="#f1ead8" stroke-width="5" opacity="${c.hat==='ninguno'?1:0}"/><rect x="${hx-rx-10}" y="${hy-4}" width="12" height="20" rx="6" fill="#f1ead8"/><path d="M${hx-rx-6} ${hy+14} q8 22 24 22" stroke="#f1ead8" stroke-width="3.5" fill="none"/>`;
 if(c.acc==='pañuelo'&&!hooded)s+=`<path d="M84 128 L116 128 L100 156Z" fill="${T.dk}"/>`;
 s+=`<circle cx="100" cy="206" r="17" fill="#101318" opacity=".55"/><text x="100" y="213" text-anchor="middle" font-size="22" fill="#fff" font-family="Archivo">${T.badge}</text>`;
 const vb=view==='face'?'46 24 108 108':'0 0 200 250';
 return `<svg viewBox="${vb}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Avatar ${T.name} ${c.g}">${s}</svg>`}

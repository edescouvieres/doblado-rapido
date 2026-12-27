// Contornos vistos desde arriba: x a la derecha, y hacia el fondo de la mesa (lejos de ti).
// m() refleja la mitad derecha. Pliegues: R/L/N/F = se mueve el lado derecho/izquierdo/cercano/lejano.
// f = fracción del ancho que se mueve; k = posición fija de la línea de doblez.
const m=r=>[...r,...r.slice().reverse().filter(p=>p[0]!==0).map(([x,y])=>[-x,y])];
const R=(c,f)=>({c,ops:[{d:'R',f}]}),L=(c,f)=>({c,ops:[{d:'L',f}]}),N=(c,f)=>({c,ops:[{d:'N',f}]});
const PRENDAS={
'manga-corta':{txt:[[-34,0,9.5,Math.PI/2],[38,0,13,Math.PI/2]],fam:'Poleras',name:'Manga corta',col:'#e8505b',icon:1,special:'pellizco',
 parts:[[[-70,14],[-61,8],[-58,0],[-61,-8],[-70,-14],[-64,-35],[-52,-60],[-31,-52],[-36,-35],[70,-35],[70,35],[-36,35],[-31,52],[-52,60],[-64,35]]],
 deco(c,b,L){if(!b&&!L)star(c,-8,0,17,'#fff')},
 guarda:{giro:-90},modos:{cajon:'De pie en el cajón, con el pecho hacia ti: las ves todas sin desarmar la fila.',repisa:'En pila baja, de 4 o menos: arriba ves el pecho y las de abajo las reconoces por el borde.',colgado:'En la barra, todas mirando al mismo lado: las reconoces por el color.'},colgar:['Cara arriba y estirada. Para colgarla no se dobla.','Mete la percha por abajo hasta que el gancho salga por el cuello. Así no lo estiras.'],percha:{y:67,x:31,b:60},steps:[{c:'Cara arriba, con el cuello a tu izquierda. Alísala.'},
 {c:'Izquierda pellizca el hombro (A). Derecha pellizca la mitad (B). Toma las dos telas.'},
 {c:'Cruza la izquierda por encima y toma también el borde (C). La derecha queda dentro de la prenda.'},
 {c:'Levanta y descruza: la derecha sale desde adentro. Queda doblada en dos, pero arrugada.'},
 {c:'Sacude una vez y tensa hacia los lados: se estira y la manga suelta cae.'},
 {c:'Baja la manga suelta a la mesa y acuesta el resto encima, hacia ti.'},
 {c:'',store:1}]},
'manga-larga':{txt:[[0,11,9],[0,-36,13]],fam:'Poleras',name:'Manga larga',down:1,col:'#2a9d8f',
 parts:[m([[0,54],[12,62],[36,56],[46,46],[70,-32],[57,-37],[38,22],[38,-66]])],
 deco(c,b,L){if(!b)for(const y of L?[38,31,24]:[32,22,12])line(c,[[-38,y],[38,y]],'#fff',4)},
 guarda:{},modos:{cajon:'De pie en el cajón, con el pecho hacia ti: las ves todas sin desarmar la fila.',repisa:'En pila baja, de 4 o menos: arriba ves el pecho y las de abajo las reconoces por el borde.',colgado:'En la barra, todas mirando al mismo lado: las reconoces por el color.'},colgar:['Cara arriba y estirada. Para colgarla no se dobla.','Mete la percha por abajo hasta que el gancho salga por el cuello. Así no lo estiras.'],percha:{y:61,x:36,b:53},steps:[{c:'Boca abajo y estirada: el pecho contra la mesa.'},
 {c:'Un lado con su manga hacia el centro, y después el otro.',ops:[{d:'L',k:-22,h2:[[-40,52],[-37,-60]]},{d:'R',k:22,h2:[[40,52],[37,-60]]}]},
 N('Sube el borde hasta el cuello.',.5),
 {c:'Dale vuelta: queda el pecho a la vista.',ops:[{d:'V'}]},
 {c:'',store:1}]},
'sin-mangas':{txt:[[0,17,10],[0,-34,13]],fam:'Poleras',name:'Sin mangas',down:1,col:'#f4a236',
 parts:[m([[0,34],[14,42],[17,62],[28,62],[30,38],[40,22],[40,-62]])],deco(c,b,L){if(!b&&!L)star(c,0,17,11,'#fff')},
 guarda:{paso:15},modos:{cajon:'De pie en el cajón, con el pecho hacia ti: las ves todas sin desarmar la fila.',repisa:'En pila baja, de 4 o menos: arriba ves el pecho y las de abajo las reconoces por el borde.',colgado:'En la barra, todas mirando al mismo lado: las reconoces por el color.'},colgar:['Cara arriba y estirada. Para colgarla no se dobla.','Mete la percha por abajo y deja un tirante a cada lado del gancho.'],percha:{y:66,x:30,b:59},steps:[{c:'Boca abajo y estirada: el pecho contra la mesa.'},
 {c:'Un lado hacia el centro, y después el otro.',ops:[{d:'L',k:-26,h2:[[-31,40],[-39,-57]]},{d:'R',k:26,h2:[[31,40],[39,-57]]}]},
 N('Sube el borde hasta los tirantes.',.5),
 {c:'Dale vuelta: queda el pecho a la vista.',ops:[{d:'V'}]},
 {c:'',store:1}]},
'poleron':{txt:[[0,22,14],[0,-34,14]],fam:'Polerones',name:'Sin capucha',down:1,col:'#6a5acd',
 parts:[m([[0,54],[13,60],[38,55],[50,42],[76,-34],[60,-40],[43,14],[43,-64]])],
 deco(c,b,L){line(c,[[-43,-57],[43,-57]],'#4d3fb0',3);if(!b&&!L){dot(c,0,22,14,'#fff');dot(c,0,22,8,'#6a5acd')}},
 guarda:{paso:22},modos:{cajon:'De pie, con el pecho hacia ti: los ves todos.',repisa:'En pila baja: es grueso y se sostiene bien. El pecho visible es solo el de arriba.'},steps:[{c:'Boca abajo y estirado: el pecho contra la mesa.'},
 {c:'Cruza una manga sobre la espalda y después la otra.',ops:[{d:'L',k:-43,by:'l'},{d:'R',k:43,by:'r'}]},
 N('Sube el borde hasta el cuello.',.5),
 {c:'Dale vuelta: queda el pecho a la vista.',ops:[{d:'V'}]},
 {c:'',store:1}]},
'poleron-capucha':{txt:[[0,16,14],[0,-38,9]],fam:'Polerones',name:'Con capucha',down:1,col:'#3a7ca5',
 parts:[m([[0,90],[16,86],[23,70],[20,50],[38,45],[50,32],[76,-42],[60,-48],[43,6],[43,-70]])],
 deco(c,b,L){if(!b){if(!L)star(c,0,16,12,'#fff');line(c,[[-22,-52],[-14,-22],[14,-22],[22,-52]],'#255a7c',3);line(c,[[-16,52],[0,40],[16,52]],'#255a7c',3)}},
 guarda:{paso:22},modos:{cajon:'De pie, con el pecho hacia ti: los ves todos.',repisa:'En pila baja, con la capucha atrás. El pecho visible es solo el de arriba.',colgado:'En la barra, con la capucha cayendo por la espalda.'},colgar:['Cara arriba y estirado. Para colgarlo no se dobla.','Mete la percha por abajo hasta que el gancho salga por el cuello. Así no lo estiras.'],percha:{y:54,x:36,b:46,capucha:49},steps:[{c:'Boca abajo, con la capucha estirada.'},
 {c:'Cruza una manga sobre la espalda y después la otra.',ops:[{d:'L',k:-43,by:'l'},{d:'R',k:43,by:'r'}]},
 {c:'Sube el borde hasta los hombros.',ops:[{d:'N',k:-12}]},
 {c:'Baja la capucha sobre la espalda.',ops:[{d:'F',k:49}]},
 {c:'Dale vuelta: queda el pecho a la vista.',ops:[{d:'V'}]},
 {c:'',store:1}]},
'pantalon':{txt:[[17,62,5.6],[-17,62,5.6],[24,-22,11,Math.PI/2],[-24,-22,11,Math.PI/2]],fam:'Pantalones',name:'Largo',col:'#3d5a98',
 parts:[m([[0,78],[32,78],[42,-80],[14,-80],[0,24]])],
 deco(c,b,L){line(c,[[-33,68],[33,68]],'#24386a',2.5);if(!b)line(c,[[0,68],[0,34]],'#24386a',2);for(const s of[-1,1])b?line(c,[[s*9,58],[s*25,58],[s*25,42],[s*17,36],[s*9,42],[s*9,58]],'#24386a',2):line(c,[[s*18,68],[s*31,52]],'#24386a',2)},
 guarda:{atras:1,paso:17},modos:{cajon:'Dalo vuelta y guárdalo con la pretina hacia ti: lo reconoces sin desdoblarlo.',repisa:'En pila, con la pretina y el bolsillo hacia arriba.',colgado:'En la barra, colgando parejo: cae por su peso y se arruga menos.'},colgar:['Estíralo desde la pretina. Para colgarlo no se dobla.','Engancha la pretina con las pinzas, una a cada lado.'],percha:{y:78,x:24,pinza:1,arriba:1},steps:[{c:'Estíralo desde la pretina.'},{c:'Una pierna sobre la otra.',ops:[{d:'R',f:.5,h2:[[31,73],[38,-75]]}]},N('Sube las bastas hasta la pretina.',.5),N('Otra vez por la mitad.',.5),
 {c:'',store:1}]},
'short':{txt:[[19,26,6.3],[-19,26,6.3],[29,-24,8],[-29,-24,8]],fam:'Pantalones',name:'Short',col:'#e07a3f',
 parts:[m([[0,42],[38,42],[52,-42],[8,-46],[0,-4]])],
 deco(c,b,L){line(c,[[-39,32],[39,32]],'#a94f1c',2.5);if(!b)line(c,[[0,30],[-5,8]],'#fff',2);else for(const s of[-1,1])line(c,[[s*11,20],[s*28,20],[s*28,4],[s*11,4],[s*11,20]],'#a94f1c',2)},
 guarda:{atras:1,paso:17},modos:{cajon:'Dalo vuelta y guárdalo con la pretina hacia ti: lo reconoces sin desdoblarlo.',repisa:'En pila, con la pretina y el bolsillo hacia arriba.'},steps:[{c:'Estíralo desde la pretina.'},R('Una pierna sobre la otra.',.5),N('Sube las bastas hasta la pretina.',.5),
 {c:'',store:1}]},
'boxer':{txt:[[0,13,6.8],[27,-18,7.5],[-27,-18,7.5]],fam:'Ropa interior',name:'Bóxer',col:'#264653',
 parts:[m([[0,36],[42,36],[48,-36],[7,-38],[0,-22]])],
 deco(c,b,L){line(c,[[-43,30],[43,30]],'#e9c46a',9)},
 guarda:{atras:1,paso:15},modos:{cajon:'Dalo vuelta y guárdalo con el elástico hacia ti: lo reconoces sin desdoblarlo.',organizador:'Uno por división, con el elástico hacia arriba: sacas uno y el resto no se mueve.'},steps:[{c:'Estíralo con el elástico lejos de ti.'},L('Un tercio hacia el centro.',.34),{c:'El otro tercio encima.',ops:[{d:'R',f:.5}]},N('Sube las piernas hasta el elástico.',.5),
 {c:'',store:1}]},
'calzon':{txt:[[0,12,6.8],[0,-24,5]],fam:'Ropa interior',name:'Calzón',col:'#d65f8f',
 parts:[m([[0,30],[48,30],[47,14],[30,2],[17,-16],[12,-38],[0,-39]])],
 deco(c,b,L){line(c,[[-48,26],[48,26]],'#fff',3)},
 guarda:{atras:1,paso:14},modos:{cajon:'Dalo vuelta y guárdalo con el elástico hacia ti: lo reconoces sin desdoblarlo.',organizador:'Uno por división, con el elástico hacia arriba: sacas uno y el resto no se mueve.'},steps:[{c:'Estíralo con el elástico lejos de ti.'},N('Sube la parte de abajo hasta el elástico.',.5),L('Un costado al centro.',.34),{c:'El otro costado encima.',ops:[{d:'R',f:.5}]},
 {c:'',store:1}]},
'calcetines':{fam:'Ropa interior',name:'Calcetín',col:'#4f9d5d',
 parts:[0,42].map(o=>[[-14,62],[14,62],[14,-4],[20,-14],[17,-40],[8,-62],[-7,-62],[-14,-46],[-14,-10]].map(([x,y])=>[x-20+o,y])),
 deco(c,b,L){for(const x of[-20,22]){for(const y of[54,45])line(c,[[x-14,y],[x+14,y]],'#fff',3.5);line(c,[[x-9,-55],[x+10,-55]],'#fff',9)}},
 guarda:{atras:1,paso:15},modos:{cajon:'Dalos vuelta y guárdalos con el puño hacia ti: reconoces el par sin desarmarlo.',organizador:'Un par por división, con el puño hacia arriba: no se pierde ninguno.'},steps:[{c:'Los dos estirados, lado a lado.'},{c:'Pon uno sobre el otro.',ops:[{d:'M',part:1,dx:-42,by:'r'}]},N('Sube la punta un tercio.',.34),{c:'Dobla de nuevo hasta el borde.',ops:[{d:'N',f:.5}]},
 {c:'',store:1}]},
'sosten':{txt:[[35,0,7],[-35,0,7]],lados:['FRENTE','INTERIOR'],fam:'Ropa interior',name:'Sostén',col:'#b3678f',down:1,
 parts:[m([[0,2],[8,6],[18,24],[34,28],[50,14],[56,2],[88,-4],[88,-18],[56,-20],[34,-26],[14,-22],[0,-12]]),
  ...[1,-1].map(s=>{const p=[[26,20],[26,62],[32,71],[42,71],[48,62],[48,4],[43,4],[43,60],[39,65],[35,65],[31,60],[31,20]].map(([x,y])=>[x*s,y]);return p})],
 deco(c,b,L){for(const s of[-1,1]){line(c,Array.from({length:13},(_,i)=>[s*(34+20*Math.cos(Math.PI*(1+i/12))),-2+20*Math.sin(Math.PI*(1+i/12))]),'#7d3f60',2)}},
 guarda:{copas:1,paso:13,angulo:62},modos:{cajon:'Copa dentro de copa. Por eso se guardan los tirantes: así no se enganchan entre ellos.',colgado:'En la barra: las copas no se aplastan.'},colgar:['Cara arriba y abrochado. Para colgarlo no se dobla.','Pasa un tirante por cada lado de la percha.'],percha:{arriba:1,y:77,x:45,b:65,n:3,sep:46},steps:[{c:'Boca abajo y abrochado, sin doblar las copas.'},{c:'Los costados hacia adentro, sobre las copas.',ops:[{d:'L',k:-56,by:'l'},{d:'R',k:56,by:'r'}]},
 {c:'Baja los tirantes. Guárdalo así, sin partirlo por la mitad.',ops:[{d:'F',k:25}]},
 {c:'',store:1}]},
'vestido':{txt:[[0,48,8],[0,-34,14]],fam:'Vestidos y faldas',name:'Vestido',down:1,col:'#c8456b',
 parts:[m([[0,58],[11,64],[14,82],[22,82],[25,60],[29,48],[24,16],[52,-80],[0,-82]])],
 deco(c,b,L){line(c,[[-24,16],[24,16]],'#fff',3);for(let i=0;i<40;i++)dot(c,((i*37)%80)-40,-((i*23)%142)+62,2.2,'#fff')},
 guarda:{paso:15},modos:{cajon:'De pie en el cajón, con el frente hacia ti.',repisa:'En pila baja, de 4 o menos: arriba ves el frente y los de abajo los reconoces por el borde.',colgado:'En la barra: cae por su peso y se arruga menos.'},colgar:['Cara arriba y estirado. Para colgarlo no se dobla.','Mete la percha por abajo y deja un tirante a cada lado del gancho.'],percha:{y:87,x:27,b:78},steps:[{c:'Boca abajo, con la falda bien abierta.'},
 {c:'Un lado hacia el centro, y después el otro, hasta que quede recto.',ops:[{d:'L',k:-24,h2:[[-28,48],[-48,-76]]},{d:'R',k:24,h2:[[28,48],[48,-76]]}]},
 N('Sube el borde hasta arriba.',.5),
 N('Otra vez por la mitad.',.5),
 {c:'Dale vuelta: queda el frente a la vista.',ops:[{d:'V'}]},
 {c:'',store:1}]},
'falda':{txt:[[15,24,5.8],[-15,24,5.8],[25,-22,8.5],[-25,-22,8.5]],fam:'Vestidos y faldas',name:'Falda',col:'#8a5fbf',
 parts:[m([[0,42],[28,42],[56,-42],[0,-45]])],deco(c,b,L){line(c,[[-29,34],[29,34]],'#5f3a92',3);for(const x of[-1,0,1])line(c,[[x*12,30],[x*24,-40]],'#5f3a92',1.6)},
 guarda:{atras:1,paso:16},modos:{cajon:'Dala vuelta y guárdala con la pretina hacia ti: la reconoces sin desdoblarla.',colgado:'En la barra: cae por su peso y se arruga menos.'},colgar:['Estírala desde la pretina. Para colgarla no se dobla.','Engancha la pretina con las pinzas, una a cada lado.'],percha:{y:42,x:21,pinza:1,arriba:1},steps:[{c:'Estírala con la pretina lejos de ti.'},{c:'Un lado sobre el otro.',ops:[{d:'R',f:.5}]},{c:'Mete la punta para dejarla recta.',ops:[{d:'L',k:-34}]},N('Sube el borde hasta la pretina.',.5),
 {c:'',store:1}]},
'toalla':{fam:'Casa',name:'Toalla',col:'#2fa4c4',
 parts:[[[-50,72],[50,72],[50,-72],[-50,-72]]],deco(c,b,L){for(const y of[-58,-52,52,58])line(c,[[-50,y],[50,y]],'#fff',2.5)},
 guarda:{giro:180,giroPila:0,paso:17},modos:{repisa:'En pila, con el doblez hacia afuera: la reconoces por el color.',cajon:'De pie, con el doblez hacia arriba: sacas una sin botar la pila.'},steps:[{c:'Estirada, con el lado corto hacia ti.'},N('Junta los dos bordes cortos.',.5),R('Un lado sobre el otro.',.5),N('Otra vez por la mitad.',.5),
 {c:'',store:1}]},
'sabana':{txt:[[-38,30,12],[38,30,12],[-38,-30,12],[38,-30,12]],lados:['AFUERA','ADENTRO'],fam:'Casa',name:'Sábana elástica',col:'#7fa6d6',down:1,
 parts:[[[-66,64],[66,64],[74,60],[78,52],[78,-52],[74,-60],[66,-64],[-66,-64],[-74,-60],[-78,-52],[-78,52],[-74,60]]],
 deco(c,b,L){for(const[x,y]of[[1,1],[1,-1],[-1,1],[-1,-1]])for(let i=0;i<5;i++)line(c,[[x*(76-i*7),y*62],[x*(70-i*6),y*50]],'#4d74a6',1.6)},
 guarda:{giro:180,giroPila:0,paso:17},modos:{repisa:'En pila, con el doblez hacia afuera: la reconoces por el color.',cajon:'De pie, con el doblez hacia arriba: sacas una sin botar la pila.'},steps:[{c:'Elástico hacia arriba.'},{c:'Mete las manos en dos esquinas y calza cada una en la de enfrente.',ops:[{d:'R',f:.5,pose:'bolsillo'}]},
 {c:'Repite con las que quedan: las cuatro esquinas juntas.',ops:[{d:'N',f:.5,pose:'bolsillo'}]},
 {c:'Esconde los bordes con elástico para dejarla recta.',ops:[{d:'F',f:.22},{d:'L',f:.2}]},R('Por la mitad.',.5),N('Y otra vez por la mitad.',.5),
 {c:'',store:1}]}
};
// --- dibujo de la tela (sirve para el cordel y para el 3D) ---
function line(c,p,col,w){c.strokeStyle=col;c.lineWidth=w;c.beginPath();p.forEach((q,i)=>i?c.lineTo(...q):c.moveTo(...q));c.stroke()}
function dot(c,x,y,r,col){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,7);c.fill()}
function star(c,x,y,r,col){c.fillStyle=col;c.beginPath();for(let i=0;i<10;i++){const a=i*Math.PI/5,q=i%2?r*.45:r;c.lineTo(x+q*Math.cos(a),y+q*Math.sin(a))}c.fill()}
function shade(h,k){const n=parseInt(h.slice(1),16);return'#'+[16,8,0].map(s=>{const v=n>>s&255;return Math.round(k<0?v*(1+k):v+(255-v)*k).toString(16).padStart(2,'0')}).join('')}
// lado: 0 = cara de arriba de la malla, 1 = cara de abajo (se dibuja en espejo para que se lea bien). Sin lado no hay texto (cordel).
function rotulos(c,g,back,pleno,lado,base){const t=(g.lados||['FRENTE','ESPALDA'])[back?1:0],n=parseInt(base.slice(1),16),luz=((n>>16)*.3+(n>>8&255)*.59+(n&255)*.11)/255;
 c.fillStyle=luz>.58?shade(g.col,-.6):'#fff';c.textAlign='center';c.textBaseline='middle';
 for(const[x,y,h,a=0]of g.txt||[]){c.save();c.translate(x,y);c.rotate(a);c.scale(lado?-1:1,-1);c.font='800 '+h+'px system-ui,sans-serif';c.fillText(t,0,0);c.restore()}}
function tela(c,g,back,pleno,lado){const L=lado!==undefined;const base=back&&!pleno?shade(g.col,.5):g.col;c.lineJoin=c.lineCap='round';
 g.parts.forEach(p=>{c.save();c.beginPath();p.forEach(q=>c.lineTo(...q));c.closePath();c.fillStyle=base;c.fill();c.clip();g.deco(c,back,L);
  c.beginPath();p.forEach(q=>c.lineTo(...q));c.closePath();c.strokeStyle=shade(g.col,-.45);c.lineWidth=3;c.stroke();c.restore()});if(L)rotulos(c,g,back,pleno,lado,base)}

// La misma prenda sin doblar: cara arriba, con el cuello lejos de ti, y sus pasos para la percha
function paraColgar(g){if(g.V)return g.V;const a=(g.guarda.giro||0)*Math.PI/180*(g.special?1:0),co=Math.cos(a),se=Math.sin(a),R=([x,y])=>[x*co-y*se,x*se+y*co];
 return g.V={...g,C:null,special:0,down:0,guarda:{},parts:g.parts.map(q=>q.map(R)),deco(c,b,L){c.save();c.rotate(a);g.deco(c,b,L);c.restore()},txt:(g.txt||[]).map(([x,y,h,k=0])=>[...R([x,y]),h,k+a]),
  steps:[{c:g.colgar[0]},{c:g.colgar[1],per:1},{c:'',store:1}]}}

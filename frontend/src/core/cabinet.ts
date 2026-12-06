// Pure business logic. No Angular, DOM or SketchUp dependencies.
export type Vec2 = [number, number];
export type Vec3 = [number, number, number];
export type Opening = 'left'|'right'|'up'|'down'|'pull-out'|'none';
export type FrontKind = 'door'|'drawer'|'fixed';
export type Layout = 'none'|'single'|'double'|'drawers'|'mixed';
export interface FrontChoice { id:string; kind:FrontKind; opening:Opening; color:string; }
export interface Settings {
 width:number; height:number; depth:number; panel:number; back:number; front:number;
 top:'full'|'connectors'; connector:number; gap:number; layout:Layout; drawerCount:number;
 firstDrawer:number; shelfCount:number; bottom:number; bottomRecess:number; topPlinth:number;
 topRecess:number; bodyColor:string; frontColor:string; fronts:FrontChoice[];
}
export interface Association {id:string;name:string}
export interface Furniture {id:string;name:string;settings:Settings}
export interface Group extends Association { defaults:Settings; furniture:Furniture[] }
export interface Room extends Association {groups:Group[]}
export interface Box {id:string;role:string;materialId:string;kind:'box';originMm:Vec3;sizeMm:Vec3}
export interface Line {id:string;role:'outline'|'division'|'opening'|'detail';startMm:Vec2;endMm:Vec2}
export interface View {id:string;kind:'plan'|'front'|'interior';originMm:Vec3;uAxis:Vec3;vAxis:Vec3;segments:Line[]}
export interface Front {id:string;rectMm:{x:number;z:number;width:number;height:number};kind:FrontKind;opening:Opening;style:'flat';thicknessMm:number;materialId:string;handleId:'none'}
export const clone = <T>(x:T):T => JSON.parse(JSON.stringify(x));
export function defaults():Settings {
 return {width:600,height:800,depth:560,panel:18,back:3,front:18,top:'connectors',connector:100,gap:2,layout:'double',drawerCount:3,firstDrawer:0,shelfCount:1,bottom:100,bottomRecess:50,topPlinth:0,topRecess:0,bodyColor:'#eeeae3',frontColor:'#c8bbaa',fronts:[]};
}
export function frontChoices(s:Settings):FrontChoice[] {
 const defs: {id:string;kind:FrontKind;opening:Opening}[] = s.layout==='none'?[]:s.layout==='single'?[{id:'door-1',kind:'door',opening:'right'}]:s.layout==='double'?[{id:'door-1',kind:'door',opening:'left'},{id:'door-2',kind:'door',opening:'right'}]:s.layout==='mixed'?[{id:'drawer-1',kind:'drawer',opening:'pull-out'},{id:'door-1',kind:'door',opening:'left'},{id:'door-2',kind:'door',opening:'right'}]:Array.from({length:Math.min(12,Math.max(1,Math.floor(s.drawerCount||1)))},(_,i)=>({id:'drawer-'+(i+1),kind:'drawer' as const,opening:'pull-out' as const}));
 return defs.map(d=>({...d,color:s.frontColor,...s.fronts.find(f=>f.id===d.id)}));
}
export function errors(s:Settings):string[] {
 const e:string[]=[];
 const nums=[s.width,s.height,s.depth,s.panel,s.back,s.front,s.connector,s.gap,s.drawerCount,s.firstDrawer,s.shelfCount,s.bottom,s.bottomRecess,s.topPlinth,s.topRecess];
 if(nums.some(n=>typeof n!=='number'||!Number.isFinite(n)))return ['Uzupełnij wszystkie pola liczbowe.'];
 if(nums.some(n=>n<0)||[s.width,s.height,s.depth,s.panel,s.back,s.front,s.connector].some(n=>n<=0)) e.push('Wymiary i grubości muszą być dodatnie, odsunięcia nieujemne.');
 const h=s.height-s.bottom-s.topPlinth, d=s.depth-(s.layout==='none'?0:s.front)-s.back;
 if(s.width<=2*s.panel||h<=2*s.panel||d<=0)e.push('Za mało miejsca na korpus po odjęciu płyt, frontów i cokołów.');
 if(s.bottom>0&&s.bottomRecess+s.panel>s.depth||s.topPlinth>0&&s.topRecess+s.panel>s.depth)e.push('Cokół wychodzi poza głębokość mebla.');
 if(!Number.isInteger(s.shelfCount)||s.shelfCount>20||s.shelfCount*s.panel>=h-2*s.panel&&s.shelfCount>0)e.push('Nieprawidłowa liczba lub rozstaw półek.');
 if(!Number.isInteger(s.drawerCount)||s.drawerCount<1||s.drawerCount>12)e.push('Liczba szuflad: 1–12.');
 if(s.layout!=='none'&&(s.width<=2*s.gap||h<=2*s.gap))e.push('Za duże luzy frontów.');
 if((s.layout==='double'||s.layout==='mixed')&&s.width<=3*s.gap)e.push('Za mało miejsca na dwa fronty.');
 if(s.layout==='drawers'){const a=h-(s.drawerCount+1)*s.gap;if(a<=0||s.drawerCount>1&&s.firstDrawer>=a)e.push('Szuflady nie mieszczą się na wysokość.');}
 if(s.layout==='mixed'){const a=h-3*s.gap;const first=s.firstDrawer||a/4;if(first<=0||first>=a)e.push('Górna szuflada nie mieści się nad drzwiami.');}
 if(!/^#[0-9a-f]{6}$/i.test(s.bodyColor)||frontChoices(s).some(f=>!/^#[0-9a-f]{6}$/i.test(f.color)))e.push('Nieprawidłowy kolor materiału.');
 return e;
}
export function calculate(name:string,s:Settings,room?:Association,group?:Association) {
 const problems=errors(s); if(problems.length)throw Error(problems.join(' '));
 const {width:w,height:H,depth:D,panel:t,back:b,front:f,gap:g,bottom:z,topPlinth:p}=s;
 const h=H-z-p, y=s.layout==='none'?0:f, d=D-y-b;
 const choices=frontChoices(s);
 const materials=[{id:'body',name:'Korpus',color:s.bodyColor},...choices.map(c=>({id:'mat-'+c.id,name:'Front '+c.id,color:c.color}))];
 const boxes:Box[]=[];
 const add=(id:string,role:string,originMm:Vec3,sizeMm:Vec3,materialId='body')=>boxes.push({id,role,materialId,kind:'box',originMm,sizeMm});
 add('bottom','body.bottom',[0,y,z],[w,d,t]);
 add('left','body.side.left',[0,y,z+t],[t,d,h-t]);
 add('right','body.side.right',[w-t,y,z+t],[t,d,h-t]);
 if(s.top==='full')add('top','body.top',[t,y,z+h-t],[w-2*t,d,t]);
 else {const k=Math.min(s.connector,d/2);add('connector-front','body.connector.front',[t,y,z+h-t],[w-2*t,k,t]);add('connector-back','body.connector.back',[t,y+d-k,z+h-t],[w-2*t,k,t]);}
 add('back','body.back',[0,D-b,z],[w,b,h]);
 if(z>0)add('plinth-bottom','finish.plinth.bottom',[0,s.bottomRecess,0],[w,t,z]);
 if(p>0)add('plinth-top','finish.plinth.top',[0,s.topRecess,z+h],[w,t,p]);
 for(let i=1;i<=s.shelfCount;i++){const free=h-2*t-s.shelfCount*t;add('shelf-'+i,'interior.shelf',[t,y,z+t+i*free/(s.shelfCount+1)+(i-1)*t],[w-2*t,d,t]);}
 const fronts:Front[]=[];
 const front=(i:number,x:number,bottom:number,width:number,height:number)=>{const c=choices[i];const item:Front={id:c.id,rectMm:{x,z:bottom,width,height},kind:c.kind,opening:c.kind==='drawer'?'pull-out':c.kind==='fixed'?'none':c.opening,style:'flat',thicknessMm:f,materialId:'mat-'+c.id,handleId:'none'};fronts.push(item);add(c.id,'front.leaf',[x,0,bottom],[width,f,height],item.materialId);};
 const divisions:Line[]=[]; const l=(id:string,role:Line['role'],startMm:Vec2,endMm:Vec2):Line=>({id,role,startMm,endMm});
 const horizontal=(id:string,at:number)=>divisions.push(l(id,'division',[0,at],[w,at]));
 if(s.layout==='single')front(0,g,z+g,w-2*g,h-2*g);
 if(s.layout==='double'){const a=(w-3*g)/2;front(0,g,z+g,a,h-2*g);front(1,2*g+a,z+g,a,h-2*g);divisions.push(l('door-split','division',[w/2,z],[w/2,z+h]));}
 if(s.layout==='drawers'){const available=h-(s.drawerCount+1)*g;const first=s.firstDrawer>0&&s.drawerCount>1?s.firstDrawer:available/s.drawerCount;const other=s.drawerCount>1?(available-first)/(s.drawerCount-1):first;let top=z+h-g;for(let i=0;i<s.drawerCount;i++){const a=i===0?first:other;front(i,g,top-a,w-2*g,a);top-=a+g;if(i<s.drawerCount-1)horizontal('drawer-split-'+i,top+g/2);}}
 if(s.layout==='mixed'){const available=h-3*g,a=s.firstDrawer||available/4,doorH=available-a,split=z+g+doorH+g/2,leaf=(w-3*g)/2;front(0,g,z+h-g-a,w-2*g,a);front(1,g,z+g,leaf,doorH);front(2,2*g+leaf,z+g,leaf,doorH);horizontal('mixed-split',split);divisions.push(l('door-split','division',[w/2,z],[w/2,split]));}
 const outline=(a:number,c:number):Line[]=>[l('o1','outline',[0,0],[a,0]),l('o2','outline',[a,0],[a,c]),l('o3','outline',[a,c],[0,c]),l('o4','outline',[0,c],[0,0])];
 if(z>0)horizontal('plinth-bottom',z);if(p>0)horizontal('plinth-top',z+h);
 const markers:Line[]=[];
 for(const a of fronts){const r=a.rectMm,x=r.x,X=x+r.width,Z=r.z+r.height,m=(x+X)/2,n=(r.z+Z)/2;let pair:Vec2[]=[];switch(a.opening){case 'left':pair=[[x,Z],[X,n],[x,r.z]];break;case 'right':pair=[[X,Z],[x,n],[X,r.z]];break;case 'up':pair=[[x,Z],[m,r.z],[X,Z]];break;case 'down':pair=[[x,r.z],[m,Z],[X,r.z]];break;case 'pull-out':markers.push(l(a.id+'-m1','opening',[x,r.z],[X,Z]),l(a.id+'-m2','opening',[x,Z],[X,r.z]));break;}if(pair.length)markers.push(l(a.id+'-m1','opening',pair[0],pair[1]),l(a.id+'-m2','opening',pair[1],pair[2]));}
 const view=(kind:View['kind'],segments:Line[]):View=>({id:kind,kind,originMm:kind==='plan'?[0,0,H]:[0,0,0],uAxis:[1,0,0],vAxis:kind==='plan'?[0,1,0]:[0,0,1],segments});
 const inside:Line[]=[...outline(w,H)];for(const k of boxes.filter(a=>a.role==='interior.shelf'))inside.push(l(k.id,'detail',[t,k.originMm[2]+t/2],[w-t,k.originMm[2]+t/2]));
 inside.push(l('inside-left','detail',[t,z+t],[t,z+h-t]),l('inside-right','detail',[w-t,z+t],[w-t,z+h-t]),l('inside-bottom','detail',[t,z+t],[w-t,z+t]),l('inside-top','detail',[t,z+h-t],[w-t,z+h-t]));
 return {schemaVersion:'1.0.0',operation:'create',cabinet:{name,type:'base',...(room?{room:{id:room.id,name:room.name}}:{}),...(group?{group:{id:group.id,name:group.name}}:{}),units:'mm',configuration:{dimensions:{widthMm:w,heightMm:H,depthMm:D},construction:{panelThicknessMm:t,backThicknessMm:b,top:s.top,...(s.top==='connectors'?{connectorWidthMm:s.connector}:{})},fronts,frontGapMm:g,interior:{kind:s.shelfCount?'shelves':'none',count:s.shelfCount},finish:{plinthBottom:{heightMm:z,recessMm:s.bottomRecess},plinthTop:{heightMm:p,recessMm:s.topRecess}},editorSettings:clone({...s,fronts:choices})},materials,bounds:{minMm:[0,0,0],maxMm:[w,D,H]},representations:{visual3d:boxes,technical2d:[view('plan',outline(w,D)),view('front',[...outline(w,H),...divisions,...markers]),view('interior',inside)]}}};
}

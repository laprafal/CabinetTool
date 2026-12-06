import { Component } from '@angular/core';
import { CabinetModel } from './cabinet-model';
import { FormsModule } from '@angular/forms';
import { calculate, clone, defaults, errors, frontChoices, type Furniture, type Group, type Room, type Settings, type FrontChoice, type Layout, type Opening } from '../core/cabinet';
type ViewMode='front'|'plan'|'interior'|'visual';
const key='cabinet-tool-v2-project-01';
const id=()=>crypto.randomUUID?.()??Math.random().toString(36).slice(2)+Date.now();
const newFurniture=(name:string,settings:Settings):Furniture=>({id:id(),name,settings:clone(settings)});
const newGroup=(name:string,s=defaults()):Group=>({id:id(),name,defaults:clone(s),furniture:[]});
function initial():Room[]{const g=newGroup('Zabudowa dolna');g.furniture.push(newFurniture('Szafka 01',g.defaults));return [{id:id(),name:'Kuchnia',groups:[g]},{id:id(),name:'Sypialnia',groups:[newGroup('Meble')]}];}
@Component({selector:'cabinet-app',standalone:true,imports:[FormsModule,CabinetModel],templateUrl:'./app.html'})
export class App {
 rooms:Room[]=initial();roomId='';groupId='';furnitureId='';draft: Furniture=newFurniture('Nowa szafka',defaults());
 baseline='';
 result:ReturnType<typeof calculate>|null=null;
 resultTab:'model'|'drawings'|'parts'|'json'='model';
 get resultJson(){return this.result?JSON.stringify(this.result,null,2):'';}
 showResult(){const c=this.command;if(!c)return;this.result=clone(c);this.resultTab='model';}
 resultViewBox(kind:string){const d=this.result?.cabinet.configuration.dimensions;if(!d)return '0 0 1 1';const w=d.widthMm,h=kind==='plan'?d.depthMm:d.heightMm,p=Math.max(w,h)*.08;return [-p,-p,w+2*p,h+2*p].join(' ');}
 resultHeight(kind:string){const d=this.result?.cabinet.configuration.dimensions;return d?(kind==='plan'?d.depthMm:d.heightMm):0;}
 formatMm(n:number){return Number(n.toFixed(2)).toString();}
 resultMaterial(id:string){return this.result?.cabinet.materials.find(m=>m.id===id);}
 closeResult(){this.result=null;}

 section:'body'|'fronts'|'interior'|'finish'='body'; view:ViewMode='visual';selectedFrontId='';notice=''; storageError='';
 modal:'room'|'group'|'copy'|null=null; modalName=''; sourceRoomId='';copyFurniture=false; sourceFurnitureId='';
 readonly layouts: {value:Layout;label:string}[]=[{value:'none',label:'Bez frontu'},{value:'single',label:'Jedne drzwi'},{value:'double',label:'Dwoje drzwi'},{value:'drawers',label:'Szuflady'},{value:'mixed',label:'Szuflada + drzwi'}];
 readonly openings:{value:Opening;label:string}[]=[{value:'left',label:'Lewo'},{value:'right',label:'Prawo'},{value:'up',label:'Góra'},{value:'down',label:'Dół'},{value:'none',label:'Bez oznaczenia'}];
 constructor(){try{const raw=localStorage.getItem(key);if(raw){const parsed=JSON.parse(raw);if(Array.isArray(parsed)&&parsed.length&&parsed.every(r=>Array.isArray(r.groups)))this.rooms=parsed;}}catch{this.storageError='Nie udało się odczytać zapisu lokalnego.';}this.selectRoom(this.rooms[0].id);}
 get room(){return this.rooms.find(r=>r.id===this.roomId);}
 get group(){return this.room?.groups.find(g=>g.id===this.groupId);}
 get s(){return this.draft.settings;}
 get issues(){return [...(!this.draft.name.trim()?['Podaj nazwę mebla.']:[]),...errors(this.s)];}
 get command(){if(this.issues.length)return null;return calculate(this.draft.name.trim(),this.s,this.room,this.group);}
 get currentChoices(){return frontChoices(this.s);}
 get selectedFront(){return this.currentChoices.find(f=>f.id===this.selectedFrontId)??this.currentChoices[0];}
 get allFurniture(){return this.rooms.flatMap(r=>r.groups.flatMap(g=>g.furniture.map(f=>({id:f.id,label:r.name+' / '+g.name+' / '+f.name,f}))));}
 get currentGroupItems(){return this.group?.furniture??[];}
 get dirty(){return JSON.stringify(this.draft)!==this.baseline;}
 persist(){try{localStorage.setItem(key,JSON.stringify(this.rooms));this.storageError='';}catch{this.storageError='Zapis lokalny niedostępny. Wyeksportuj dane przed zamknięciem.';}}
 canLeave(){return !this.baseline||!this.dirty||confirm('Odrzucić niezapisane zmiany?');}
 selectRoom(roomId:string){if(!this.canLeave())return;this.roomId=roomId;const g=this.room?.groups[0];this.loadGroup(g?.id??'');}
 selectGroup(groupId:string){if(!this.canLeave())return;this.loadGroup(groupId);}
 loadGroup(groupId:string){this.groupId=groupId;const f=this.group?.furniture[0];f?this.loadFurniture(f):this.fresh();}
 selectFurniture(f:Furniture){if(this.canLeave())this.loadFurniture(f);}
 loadFurniture(f:Furniture){this.furnitureId=f.id;this.draft=clone(f);this.baseline=JSON.stringify(this.draft);this.selectedFrontId='';this.notice='';}
 fresh(){this.furnitureId='';this.draft=newFurniture('Szafka '+String((this.group?.furniture.length??0)+1).padStart(2,'0'),this.group?.defaults??defaults());this.baseline=JSON.stringify(this.draft);this.selectedFrontId='';this.notice='';}
 addFurniture(){if(this.canLeave())this.fresh();}
 save(){if(!this.group||this.issues.length)return;this.draft.name=this.draft.name.trim();const index=this.group.furniture.findIndex(f=>f.id===this.draft.id);if(index>=0)this.group.furniture[index]=clone(this.draft);else this.group.furniture.push(clone(this.draft));this.furnitureId=this.draft.id;this.baseline=JSON.stringify(this.draft);this.persist();this.notice='Zapisano mebel.';this.showResult();}
 saveDefaults(){if(!this.group||this.issues.length)return;this.group.defaults=clone(this.s);this.persist();this.notice='Ustawienia zapisano jako domyślne grupy. Istniejące meble pozostają bez zmian.';}
 deleteFurniture(){if(!this.group||!this.furnitureId||!confirm('Usunąć ten mebel?'))return;this.group.furniture=this.group.furniture.filter(f=>f.id!==this.furnitureId);this.persist();this.fresh();}
 setFrontLayout(layout:Layout){this.s.layout=layout;this.selectedFrontId='';}
 patchFront(patch:Partial<FrontChoice>){const selected=this.selectedFront;if(!selected)return;const next={...selected,...patch};this.s.fronts=[...this.s.fronts.filter(f=>f.id!==next.id),next];this.selectedFrontId=next.id;}
 applyFrontColor(){this.s.fronts=this.currentChoices.map(f=>({...f,color:this.s.frontColor}));}
 openModal(mode:'room'|'group'|'copy'){this.modal=mode;this.modalName=mode==='copy'?this.draft.name+' – kopia':'';this.sourceRoomId=this.roomId;this.sourceFurnitureId=this.furnitureId||this.allFurniture[0]?.id||'';this.copyFurniture=false;}
 submitModal(){const name=this.modalName.trim();if(!name)return;if(!this.canLeave())return;
  if(this.modal==='room'){const source=this.rooms.find(r=>r.id===this.sourceRoomId);const room:Room={id:id(),name,groups:source?source.groups.map(g=>({id:id(),name:g.name,defaults:clone(g.defaults),furniture:this.copyFurniture?g.furniture.map(f=>newFurniture(f.name,f.settings)):[]})):[newGroup('Meble')]};this.rooms.push(room);this.roomId=room.id;this.loadGroup(room.groups[0].id);}
  else if(this.modal==='group'&&this.room){const g=newGroup(name,this.group?.defaults);this.room.groups.push(g);this.loadGroup(g.id);}
  else if(this.modal==='copy'&&this.group){const source=this.allFurniture.find(f=>f.id===this.sourceFurnitureId)?.f;if(!source)return;const f=newFurniture(name,source.settings);this.group.furniture.push(f);this.loadFurniture(f);}
  this.modal=null;this.persist();
 }
 export(){const c=this.result??this.command;if(!c)return;const blob=new Blob([JSON.stringify(c,null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=c.cabinet.name.replace(/[^\p{L}\p{N}_-]+/gu,'-')+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);this.notice='Wyeksportowano polecenie JSON do SketchUp.';}
 visualY(z:number,h:number){return this.s.height-z-h;}
 get viewWidth(){return Math.max(this.s.width||1,1);}
 get viewHeight(){return this.view==='plan'?Math.max(this.s.depth||1,1):Math.max(this.s.height||1,1);}
 get padding(){return Math.max(this.viewWidth,this.viewHeight)*.1;}
 get viewBox(){return [-this.padding,-this.padding,this.viewWidth+2*this.padding,this.viewHeight+2*this.padding].join(' ');}
 get activeView(){return this.view==='visual'?'front':this.view;}
}

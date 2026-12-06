import { AfterViewInit, Component, ElementRef, Input, NgZone, OnDestroy, ViewChild } from '@angular/core';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { calculate } from '../core/cabinet';
type Cabinet = ReturnType<typeof calculate>['cabinet'];
@Component({
 selector:'cabinet-model',standalone:true,
 template:`<div class="model-toolbar"><button class="secondary" (click)="setInterior(!interior)">{{interior?'Pokaż fronty':'Ukryj fronty'}}</button><button class="secondary" (click)="resetCamera()">Reset widoku</button></div><div class="model-canvas" #host></div>@if(failure){<p class="error">{{failure}}</p>}<p class="hint">Obrót: przeciągnij · zoom: kółko · przesuwanie: prawy przycisk. Ukrycie frontów dotyczy tylko podglądu.</p>`
})
export class CabinetModel implements AfterViewInit, OnDestroy {
 @Input({required:true}) cabinet!:Cabinet;
 @ViewChild('host',{static:true}) host!:ElementRef<HTMLDivElement>;
 constructor(private zone:NgZone){}
 failure=''; interior=false;
 private renderer?:THREE.WebGLRenderer;
 private scene?:THREE.Scene;
 private camera?:THREE.PerspectiveCamera;
 private controls?:OrbitControls;
 private observer?:ResizeObserver;
 private group?:THREE.Group;
 private frame=0;
 private center=new THREE.Vector3();
 private span=1;
 ngAfterViewInit(){
  try{
   const host=this.host.nativeElement;
   this.renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});
   this.renderer.setPixelRatio(Math.min(window.devicePixelRatio,2));
   this.renderer.setClearColor(0xf5f6f7);
   host.appendChild(this.renderer.domElement);
   this.scene=new THREE.Scene();
   this.scene.add(new THREE.AmbientLight(0xffffff,1.8));
   const light=new THREE.DirectionalLight(0xffffff,2.1);light.position.set(-2,4,3);this.scene.add(light);
   this.camera=new THREE.PerspectiveCamera(36,1,.001,10000);
   this.controls=new OrbitControls(this.camera,this.renderer.domElement);this.controls.enableDamping=true;
   this.group=new THREE.Group();this.scene.add(this.group);
   // One millimetre in the contract = 0.001 metre in the renderer.
   // Contract X right, Y backwards, Z upwards -> Three X, Z, -Y.
   for(const box of this.cabinet.representations.visual3d){
    const [x,y,z]=box.originMm.map(v=>v/1000);const [w,d,h]=box.sizeMm.map(v=>v/1000);
    const color=this.cabinet.materials.find(m=>m.id===box.materialId)?.color??'#cccccc';
    const geometry=new THREE.BoxGeometry(w,h,d);
    const mesh=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color,roughness:.85}));
    mesh.position.set(x+w/2,z+h/2,-y-d/2);mesh.userData['role']=box.role;
    const edges=new THREE.LineSegments(new THREE.EdgesGeometry(geometry),new THREE.LineBasicMaterial({color:0x545b61,transparent:true,opacity:.65}));
    mesh.add(edges);this.group.add(mesh);
   }
   const bounds=new THREE.Box3().setFromObject(this.group);bounds.getCenter(this.center);
   this.span=Math.max(bounds.getSize(new THREE.Vector3()).length(),.01);
   this.resetCamera();
   this.observer=new ResizeObserver(()=>this.resize());this.observer.observe(host);this.resize();
   const render=()=>{this.frame=requestAnimationFrame(render);this.controls?.update();if(this.renderer&&this.scene&&this.camera)this.renderer.render(this.scene,this.camera);};this.zone.runOutsideAngular(render);
  }catch(e){this.failure='Nie udało się uruchomić podglądu WebGL. Rysunki i JSON pozostają dostępne.';this.release();}
 }
 private resize(){if(!this.renderer||!this.camera)return;const w=Math.max(this.host.nativeElement.clientWidth,1),h=Math.max(this.host.nativeElement.clientHeight,1);this.renderer.setSize(w,h);this.camera.aspect=w/h;this.camera.updateProjectionMatrix();}
 resetCamera(){if(!this.camera||!this.controls)return;this.camera.position.copy(this.center).add(new THREE.Vector3(1,.75,1.4).normalize().multiplyScalar(this.span*1.9));this.camera.near=this.span/1000;this.camera.far=this.span*100;this.camera.updateProjectionMatrix();this.controls.target.copy(this.center);this.controls.update();}
 setInterior(value:boolean){this.interior=value;this.group?.children.forEach(o=>{if(o.userData['role']==='front.leaf')o.visible=!value;});}
 private release(){cancelAnimationFrame(this.frame);this.observer?.disconnect();this.controls?.dispose();this.group?.traverse(o=>{if(o instanceof THREE.Mesh||o instanceof THREE.LineSegments){o.geometry.dispose();const ms=Array.isArray(o.material)?o.material:[o.material];ms.forEach(m=>m.dispose());}});this.renderer?.dispose();this.renderer?.domElement.remove();}
 ngOnDestroy(){this.release();}
}

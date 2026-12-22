import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {reach,center,depth,clamp} from './game.js'
const pi=Math.PI,sin=Math.sin,cos=Math.cos,V=T.Vector3,Y=new V(0,1,0)
const ink=0x191831,coat=0x282741,ivory=0xffefda,wine=0x9c203e
const mats=new Map()
function paint(c){
 if(c?.isMaterial)return c
 if(!mats.has(c))mats.set(c,new T.MeshPhongMaterial({color:c,shininess:19}))
 return mats.get(c)
}
const metal=(color)=>new T.MeshPhongMaterial({color,specular:0xffefbb,shininess:42,emissive:0x271100})
const gold=metal(0xf6a92c),brass=metal(0xffd563),silver=metal(0xadb8c8)
function add(parent,obj,x=0,y=0,z=0){parent.add(obj);obj.position.set(x,y,z);return obj}
function group(p,...xyz){return add(p,new T.Group(),...xyz)}
const small=new T.SphereGeometry(1,9,7),sphere=new T.SphereGeometry(1,16,11),cube=new T.BoxGeometry(),bar=new T.CylinderGeometry(1,1,1,12)
function shape(p,g,c,x,y,z,a=1,b=1,d=1){const o=add(p,new T.Mesh(g,paint(c)),x,y,z);o.scale.set(a,b,d);return o}
const ball=(p,c,...args)=>shape(p,args[3]<.11?small:sphere,c,...args)
const box=(p,c,...args)=>shape(p,cube,c,...args)
function line(o,a,b,r){
 const v=new V(...b).sub(new V(...a))
 o.position.set(...a).addScaledVector(v,.5)
 o.scale.set(r,v.length(),r);o.quaternion.setFromUnitVectors(Y,v.normalize());return o
}
const rod=(p,c,a,b,r)=>line(shape(p,bar,c,0,0,0),a,b,r)
function bend(p,c,pts,r){return shape(p,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(pt=>new V(...pt))),24,r,9,false),c,0,0,0)}
function turn(p,c,x,y,z,profile){
 return shape(p,new T.LatheGeometry(profile.map(q=>new T.Vector2(...q)),32),c,x,y,z)
}
function ring(p,c,x,y,z,r,t){return shape(p,new T.TorusGeometry(r,t,7,30),c,x,y,z)}
// Bake fixed scenery by material. Moving groups keep independent pivots.
function bake(p){
 p.updateWorldMatrix(true,true)
 const inv=p.matrixWorld.clone().invert(),batches=new Map()
 p.traverse(o=>{if(o.isMesh){
 const gs=batches.get(o.material)||[]
 gs.push(o.geometry.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld)))
 batches.set(o.material,gs)
 }})
 p.clear()
 for(const [m,gs] of batches)p.add(new T.Mesh(mergeGeometries(gs),m))
}
function texture(draw){
 const el=typeof document==='undefined'?new OffscreenCanvas(512,512):document.createElement('canvas');el.width=el.height=512
 draw(el.getContext('2d'))
 const map=new T.CanvasTexture(el);map.colorSpace=T.SRGBColorSpace;return map
}
const halo=texture(c=>{
 const g=c.createRadialGradient(256,256,0,256,256,255)
 g.addColorStop(0,'#fff');g.addColorStop(.27,'#ffffff68');g.addColorStop(1,'#ffffff00')
 c.fillStyle=g;c.fillRect(0,0,512,512)
})
function spot(p,x,y,z,w,h,color,opacity){
 const o=shape(p,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:halo,color,transparent:true,opacity,depthWrite:false}),x,y,z)
 o.rotation.x=-pi/2;return o
}
function hall(scene){
 const bg=group(scene)
 const wood=texture(c=>{
 for(let j=0;j<16;j++){
 c.fillStyle=['#b46239','#c27643','#bb6738','#ab5433','#cc8351'][j%5];c.fillRect(0,j*32,512,31)
 for(let k=0;k<85;k++){c.fillStyle=k%2?'#59231b22':'#ffcd8b23';c.fillRect(Math.random()*512,j*32+Math.random()*31,Math.random()*114,.8)}
 c.fillStyle='#4c192f';c.fillRect(j*107%512,j*32,1,32)
 }
 })
 wood.wrapS=wood.wrapT=T.RepeatWrapping;wood.repeat.set(4,4)
 box(bg,new T.MeshPhongMaterial({map:wood}),0,-.055,0,22,.1,14)
 for(let i=-23;i<=23;i++){
 const x=i*.3
 ball(bg,i%2?0x7d122d:0x921534,x,2.8,-3.1,.195,6,.28)
 if(Math.abs(i)>11&&Math.abs(i)<19){
 ball(bg,0xac1731,x,3,-1.7,.2,5,.29).rotation.z=-Math.sign(i)*.14
 }
 }
 for(const y of [.09,.16,.77,.89])box(bg,gold,0,y,-2.59,20,.032,.07)
 box(bg,0x541d24,0,.42,-2.68,21,.89,.16)
 for(let i=-17;i<=17;i++)box(bg,0x913924,i*.55,.44,-2.56,.46,.47,.06)
 const lamp=new T.MeshBasicMaterial({color:0xffe89c})
 for(let j=-2;j<=2;j++){
 const pts=[]
 for(let i=0;i<=30;i++){
 const x=3.4*j-1.7+i*3.4/30,y=3.14+.74*((i-15)/15)**2
 pts.push([x,y,-2.68])
 if(i%3===0)ball(bg,lamp,x,y-.085,-2.65,.032,.047,.032)
 }
 bend(bg,gold,pts,.024)
 bend(bg,gold,pts.map(([x,y,z])=>[x,y+.1,z]),.011)
 }
 for(const side of [-1,1]){
 const x=side*3.21
 for(let j=-1;j<=1;j++){
 const y=2.14-.19*Math.abs(j)
 rod(bg,gold,[x,1.39,-2],[x+.2*j,y,-2],.023)
 ball(bg,lamp,x+.2*j,y,-2,.075,.18,.075)
 ball(bg,gold,x+.2*j,y-.15,-2,.09,.05,.09)
 }
 const glow=add(scene,new T.Sprite(new T.SpriteMaterial({map:halo,color:0xff8a27,transparent:true,opacity:.6,blending:T.AdditiveBlending,depthWrite:false})),x,2,-1.9)
 glow.scale.setScalar(2)
 }
 bake(bg)
 for(const x of [-2,.35,2.55]){
 spot(scene,x,.003,0,4.9,4,0xffc65f,.64)
 spot(scene,x,.008,.12,2.7,1.5,0x280e27,.95)
 }
 const crowd=[]
 for(let j=0;j<2;j++)for(let i=-11;i<=11;i++){
 const p=group(scene,i*.51+j*.26,.19-j*.12,2.5+j*.59)
 const c=[0x321629,0x211527,0x521f29,0x30162a,0x1b1326][Math.abs(i+j*3)%5]
 ball(p,c,0,-.15,0,.34,.3,.25)
 ball(p,c,0,.19,0,.22,.24,.22)
 if(i%3===0)ball(p,c,.09,.39,.02,.12,.1,.12)
 if(i%4===1){ball(p,c,0,.35,0,.29,.05,.28);rod(p,c,[0,.3,0],[0,.55,0],.18)}
 bake(p);crowd.push(p)
 }
 return crowd
}
function chair(p){
 const g=group(p)
 ball(g,wine,0,.76,0,.46,.103,.42)
 for(const x of [-.26,.26])for(const z of [-.24,.24])rod(g,0x502739,[x*1.3,0,z*1.3],[x,.74,z],.037)
 for(const z of [-.26,.26])rod(g,gold,[-.34,.71,z],[-.45,1.34,z],.028)
 ball(g,wine,-.45,1.25,0,.09,.27,.4)
 bake(g)
}
function face(p,r){
 const head=group(p),skin=paint([0xe59564,0xffbb86,0xffb581][r]).clone()
 const hair=[0x421e27,0x1d1730,0xe7d9d5][r]
 const fixed=group(head)
 ball(fixed,skin,0,0,0,.429,.463,.407)
 ball(fixed,skin,0,-.141,.102,.4,.303,.342)
 for(const d of [-1,1]){
 ball(fixed,skin,.421*d,-.045,.018,.089,.12,.084)
 ball(fixed,0xce6151,.439*d,-.046,.073,.046,.069,.04)
 ball(fixed,0xe67864,.242*d,-.123,.359,.102,.045,.024).rotation.y=d*.63
 if(r===1)ball(fixed,gold,.453*d,-.15,.074,.035,.046,.033)
 }
 ball(fixed,hair,0,.143,-.112,.475,.409,.395)
 for(let i=0;i<11;i++){
 const a=i*pi/10
 const o=ball(fixed,hair,.406*cos(a),.094+.336*sin(a),.143,.103,.17+.06*sin(i*7),.165)
 o.rotation.z=a-1.25
 }
 if(r===1){
 ball(fixed,hair,-.157,.506,-.18,.28,.248,.29)
 ring(fixed,gold,-.18,.42,-.09,.21,.022).rotation.x=1.22
 for(let i=0;i<4;i++)ball(fixed,hair,-.284+.13*i,.305+.048*i,.262,.139,.161,.109).rotation.z=-.6
 }else{
 for(let i=0;i<4;i++)ball(fixed,hair,-.23+i*.106,.35+i*.038,.245,.148,.21,.116).rotation.z=-.99
 }
 ball(fixed,skin,0,-.067,.434,.086,r===2?.137:.078,.117)
 ball(fixed,0xffdbc0,-.016,-.035,.533,.026,.013,.014)
 if(r!==1)for(const d of [-1,1])ball(fixed,hair,.107*d,-.157,.448,.15,.052,.05).rotation.z=-.24*d
 bake(fixed)
 const eyes=[],brows=[]
 for(const d of [-1,1]){
 const g=group(head,d*.165,.029,.377);g.rotation.y=d*.31
 ball(g,ivory,0,0,0,.113,.134,.046)
 const pupil=group(g,.019,0,.043)
 ball(pupil,0x23132b,0,0,0,.046,.072,.018)
 ball(pupil,0xffffff,.009,.028,.019,.014,.016,.008)
 eyes.push({g,pupil})
 brows.push(ball(head,r===2?0x70556a:hair,d*.177,.179,.383,.124,.029,.037))
 if(r===1)ring(head,gold,.171*d,.022,.426,.152,.014).rotation.y=d*.25
 }
 if(r===1)rod(head,gold,[-.04,.041,.459],[.04,.041,.459],.012)
 const mouth=ball(head,0x6d2331,0,-.219,.449,.064,.036,.036)
 return {head,skin,eyes,brows,mouth,base:skin.color.clone()}
}
function musician(scene,r,x,z){
 const p=group(scene,x,0,z),upper=group(p,0,.78,0),body=group(upper)
 const h=face(upper,r),outfit=r===1?0x183346:coat
 if(r!==2)chair(p)
 body.rotation.y=r===2?-.88:.74
 const suit=group(body)
 turn(suit,outfit,0,0,0,[[0,-.076],[.29,-.065],[.33,.07],[.275,.34],[.332,.63],[.316,.74],[.174,.82],[0,.82]])
 ball(suit,ivory,0,.65,.262,.184,.212,.073)
 for(const d of [-1,1]){
 ball(suit,ink,d*.135,.555,.303,.066,.264,.037).rotation.z=-d*.466
 ball(suit,r===1?0xf09e24:wine,d*.083,.779,.345,.096,.061,.043).rotation.z=d*.22
 }
 ball(suit,gold,0,.77,.382,.038,.038,.024)
 for(const y of [.175,.307,.44])ball(suit,gold,0,y,.305,.024,.024,.024)
 bake(suit)
 const limbs=[]
 for(const d of [-1,1]){
 const sleeve=group(upper)
 const hand=group(upper)
 ball(hand,h.skin,0,0,0,.101,.111,.089)
 for(let i=0;i<3;i++)ball(hand,h.skin,.044,.046*(i-1),.057,.066,.028,.036)
 ball(hand,h.skin,-.051,.057,.049,.058,.052,.054)
 bake(hand)
 const leg=rod(p,ink,[0,0,0],[0,1,0],.13)
 const shin=rod(p,ink,[0,0,0],[0,1,0],.108)
 const knee=ball(p,ink,0,0,0,.132,.135,.132)
 const shoe=ball(p,0x160f21,0,0,0,.206,.098,.13)
 const a=rod(sleeve,outfit,[0,0,0],[0,1,0],.111),b=rod(sleeve,outfit,[0,0,0],[0,1,0],.093)
 const elbow=ball(sleeve,outfit,0,0,0,.11,.11,.11)
 const cuff=rod(sleeve,ivory,[0,0,0],[0,1,0],.092)
 limbs.push((pt,stand)=>{
 const side=r===2?-1:1
 const shoulder=[d*.22,.661,-d*.23*side]
 const mid=[(pt[0]+shoulder[0])*.46-.1*side,(pt[1]+.65)*.5-Math.max(.04,.345-.18*Math.abs(pt[0])),-d*.38*side]
 line(a,shoulder,mid,.112);line(b,mid,pt,.091)
 line(cuff,mid.map((u,i)=>u*.19+pt[i]*.81),pt,.092)
 elbow.position.set(...mid);hand.position.set(...pt)
 const k=[side*(.48-.39*stand)+d*.1,.765,.13-d*.229]
 knee.position.set(...k)
 line(leg,[d*.11,.83+.55*stand,-d*.15],k,.129)
 line(shin,k,[k[0]-.06,.126,k[2]],.099)
 shoe.position.set(k[0]+.019*side,.093,k[2])
 })
 }
 return {p,upper,body,...h,limbs}
}
function trombone(p){
 const g=group(p),fixed=group(g),slide=group(g)
 const mouth=turn(fixed,silver,0,0,0,[[0,0],[.049,0],[.05,.026],[.021,.075],[.017,.16]])
 mouth.rotation.z=-pi/2
 for(const y of [0,-.116]){
 rod(fixed,silver,[.112,y,0],[1.178,y,0],.015)
 rod(slide,gold,[.109,y,0],[1.15,y,0],.022)
 for(const x of [.113,.176,1.123])rod(slide,brass,[x,y,0],[x+.021,y,0],.027)
 }
 rod(slide,brass,[.144,0,0],[.144,-.116,0],.017)
 bend(slide,gold,[[1.15,0,0],[1.196,-.02,0],[1.21,-.058,0],[1.196,-.096,0],[1.15,-.116,0]],.022)
 rod(slide,silver,[1.144,-.133,0],[1.19,-.161,0],.011)
 bend(fixed,gold,[[.126,-.116,0],[-.12,-.128,-.16],[-.82,-.12,-.29],[-.968,.011,-.3],[-.834,.154,-.31],[.28,.154,-.31]],.029)
 rod(fixed,gold,[.197,-.115,0],[.197,.154,-.31],.021)
 rod(fixed,brass,[-.72,-.12,-.29],[-.72,.154,-.31],.016)
 ball(fixed,gold,-.72,.02,-.299,.07,.07,.043)
 const bell=turn(fixed,gold,0,.154,-.31,[[.03,0],[.036,.31],[.051,.513],[.072,.63],[.116,.72],[.178,.765],[.224,.78],[.212,.794],[.156,.78],[.098,.717],[.051,.61],[.02,.47]])
 bell.rotation.z=-pi/2
 ring(fixed,brass,.784,.154,-.31,.221,.011).rotation.y=pi/2
 bake(fixed);bake(slide)
 return {g,slide}
}
function bassoon(p){
 const g=group(p),body=group(g)
 const red=0x912f1a
 turn(body,red,0,0,0,[[0,-1.51],[.082,-1.48],[.075,-.805],[.056,.248],[.069,.703],[.103,.933],[.104,.988],[0,.988]])
 rod(body,red,[-.126,-1.45,0],[-.126,.018,0],.051)
 ball(body,silver,-.055,-1.466,0,.144,.074,.083)
 for(const y of [-1.39,-.89,-.82,.21,.716,.941])rod(body,silver,[0,y,0],[0,y+.036,0],y>.8?.105:.08)
 rod(body,ivory,[0,.961,0],[0,1,0],.108)
 rod(body,ink,[0,1,0],[0,1.003,0],.081)
 for(const x of [-.164,-.056,.035]){
 rod(body,silver,[x,-1.29,.069],[x,.18,.069],.009)
 for(let i=0;i<8;i++){
 const y=-1.27+i*.178+x*.4
 ball(body,silver,x,y,.07,.017,.023,.017)
 rod(body,silver,[x,y,.075],[x+.052,y+.045,.075],.009)
 ball(body,silver,x+.05,y+.045,.08,.031,.027,.014)
 }
 }
 bend(body,silver,[[-.125,.01,0],[-.15,.195,0],[-.303,.235,0],[-.447,.118,0],[-.563,.06,0]],.015)
 rod(body,wine,[-.511,.08,0],[-.556,.062,0],.019)
 rod(body,0xf8cd82,[-.554,.06,0],[-.648,.039,0],.018)
 bake(body);return g
}
export function stage(canvas){
 const probe=canvas.getContext('webgl2',{antialias:true,alpha:false})
 const ext=probe?.getExtension('WEBGL_debug_renderer_info')
 const software=ext&&/swiftshader|llvmpipe/i.test(probe.getParameter(ext.UNMASKED_RENDERER_WEBGL))
 
 const renderer=new T.WebGLRenderer({canvas,context:probe,alpha:false})
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-4,4,2,-2,.1,45)
 scene.background=new T.Color(0x400f20)
 scene.add(new T.HemisphereLight(0xffeacd,0xed87a5,1.38))
 const key=add(scene,new T.DirectionalLight(0xffecbe,2.09),3,6,4)
 add(scene,new T.DirectionalLight(0xff9d50,2.78),-3,4,-3)
 // Render the architecture once per camera framing. Keep the public and musicians live.
 const hallScene=new T.Scene()
 hallScene.background=scene.background
 scene.children.forEach(light=>hallScene.add(light.clone()))
 const crowd=hall(hallScene)
 crowd.forEach(p=>scene.add(p))
 const backdrop=new T.WebGLRenderTarget(1,1,{samples:software?0:4})
 const gl=renderer.getContext()
 let fence
 const tx=-2.33,bx=tx+.4+center
 const t=musician(scene,0,tx,0),b=musician(scene,1,bx,.07),c=musician(scene,2,2.72,.09)
 const horn=trombone(t.upper),bass=bassoon(b.upper)
 const stick=group(c.upper)
 rod(stick,ivory,[0,0,0],[-.66,.32,0],.012)
 const stand=group(scene,2.09,0,.48)
 rod(stand,ink,[0,0,0],[0,1.23,0],.026)
 for(const d of [-1,1])rod(stand,ink,[0,.22,0],[d*.23,.015,0],.022)
 const desk=box(stand,0x341c2a,0,1.269,0,.48,.06,.63);desk.rotation.z=-.45
 for(let i=0;i<2;i++)box(stand,ivory,.015,1.32,i*.29-.145,.42,.035,.284).rotation.z=-.45
 const cup=group(b.upper,.84,.239,.21)
 rod(cup,0x46aab5,[0,-.18,0],[0,0,0],.106)
 ring(cup,ivory,0,0,0,.107,.014).rotation.x=pi/2
 rod(cup,ink,[0,-.7,0],[0,-.189,0],.019)
 const yolk=group(b.head,-.21,.185,.378)
 ball(yolk,0xffcf3e,0,0,0,.114,.081,.056)
 for(let i=0;i<6;i++)ball(yolk,ivory,.105*cos(i),.079*sin(i),-.018,.061,.059,.027)
 ball(yolk,ivory,-.068,-.094,.032,.019,.085,.018)
 const egg=ball(scene,ivory,0,0,0,.068,.097,.067)
 const smoke=Array.from({length:8},()=>ball(b.upper,ivory,0,0,0,.07,.07,.07))
 const drops=Array.from({length:5},()=>ball(b.upper,0x7fe6ef,0,0,0,.035,.035,.035))
 const sparks=Array.from({length:7},()=>ball(b.upper,brass,0,0,0,.02,.1,.02))
 let w=0,h=0,oldMode=''
 return (s,mode,time,bow=0,innerWidth,innerHeight,devicePixelRatio)=>{
 const playing=mode==='play',menu=mode==='home'
 if(w!==innerWidth||h!==innerHeight||oldMode!==mode){
 w=innerWidth;h=innerHeight;oldMode=mode
 renderer.setPixelRatio(Math.min(devicePixelRatio,(software?(playing?810:1200):1600)/w,1.6));renderer.setSize(w,h,false)
 const span=Math.max(7.78,w/h*(playing?4.89:5.06)),height=span*h/w
 camera.left=-span/2;camera.right=span/2;camera.top=height/2;camera.bottom=-height/2
 const y=menu?1.67:playing?.86:1.47
 camera.position.set(2.4,4+y,14);camera.lookAt(0,y,0);camera.updateProjectionMatrix()
 backdrop.setSize(canvas.width,canvas.height)
 renderer.setRenderTarget(backdrop);renderer.render(hallScene,camera);renderer.setRenderTarget(null)
 scene.background=backdrop.texture
 }
 if(fence){
 if(gl.clientWaitSync(fence,0,0)===gl.TIMEOUT_EXPIRED)return
 gl.deleteSync(fence);fence=null
 }
 const beat=playing?s.beat:time*1.13,phase=beat*pi*2
 const standUp=clamp(bow*1.55),nod=sin(pi*clamp((bow-.62)/1.38))
 const duck=depth(s),shock=s.shock/.47,kick=sin(pi*shock),anger=s.anger
 const slide=reach(s.pos)-1.21
 const ty=1.288+sin(phase)*.012,by=1.086+sin(phase+.25)*.021-.94*duck+.12*kick
 const lean=sin(phase*.5)*.022
 for(const [i,m] of [t,b,c].entries()){
 const master=i===2
 const mood=master?anger:i?s.heat:slide*.31
 const x=i===1?.29*duck+.18*kick:master?.064*sin(phase):0
 const y=master?1.128+.064*cos(phase)*(1+anger):i?by:ty
 m.upper.position.y=.78+(master?.41:.53*standUp)
 m.upper.rotation.z=master?lean-anger*.15:-nod*.58
 m.body.rotation.z=lean-(i===1?duck*.78:master?0:slide*.164)
 m.head.position.set(x,y,0)
 m.head.rotation.set(i===1?duck*.6-kick*.32:lean,master?-1.09+anger*.57:i?1-.78*kick:1.08,lean-(i===1?duck*.34:0))
 m.skin.color.copy(m.base).lerp(new T.Color(0xff3025),mood*.9)
 m.eyes.forEach(({g,pupil},j)=>{
 g.scale.y=(time+i*.71)%3.28<.108?.07:i===1&&shock>.45?1.34:1-mood*.19
 pupil.position.x=master?-.042:i===1?-.057*mood:.038
 m.brows[j].rotation.z=(j?1:-1)*(.055+mood*.61)
 m.brows[j].position.y=.19-mood*.054+(i===1?.091*kick:0)
 })
 m.mouth.scale.y=.035+(master?anger*.075:i?.108*kick:0)
 }
 horn.g.position.set(.4,ty-.219,.215)
 horn.slide.position.x=slide
 t.limbs[0]([.588,ty-.22,.048],standUp)
 t.limbs[1]([.545+slide,ty-.278,.232],standUp)
 const reedX=.39+.45*duck,reedY=by-.218+.28*duck
 bass.rotation.z=.19+.86*duck
 const a=bass.rotation.z
 bass.position.set(reedX+.648*cos(a)+.039*sin(a),reedY+.648*sin(a)-.039*cos(a),.221)
 for(let j=0;j<2;j++){
 const len=j?.85:.395
 b.limbs[j]([bass.position.x+sin(a)*len-.076,bass.position.y-cos(a)*len,.27+.019*sin(phase*2+j)],standUp)
 }
 const amp=.187+.189*anger
 stick.position.set(-.62+.109*sin(phase),.85-amp*cos(phase),.29)
 stick.rotation.z=.21+.48*cos(phase)
 c.limbs[1](stick.position.toArray(),.88)
 c.limbs[0]([-.424,.85+.208*sin(phase*.5)+anger*.25,-.32],.88)
 crowd.forEach((p,i)=>{
 p.rotation.z=(.079+.34*s.crowd)*sin(phase*(s.crowd>.4?1:.25)+i*.82)
 p.position.y=(i<23?.19:.07)+.11*s.crowd*sin(time*8+i)
 })
 const f=clamp((1.8-s.flight)/.73)
 yolk.visible=s.flight>0&&f>=1;yolk.scale.setScalar(clamp(s.flight*3));egg.visible=f<1;egg.position.set((s.egg%2?3:-3)*(1-f)+bx*f,.52+1.29*f+1.65*sin(pi*f),2.5-2.23*f);egg.rotation.z=f*12
 smoke.forEach((o,i)=>{const u=(time*1.36+i/8)%1;o.position.set(.32*sin(i*4+u),by+.56+u*.47,0);o.scale.setScalar(clamp((s.heat-.56)*2.5)*.16*(1-u))})
 drops.forEach((o,i)=>{o.position.set(.84+.19*cos(i*9)*duck,.26+sin(duck*pi)*(.11+.055*i),.35);o.visible=duck>0&&duck<1})
 sparks.forEach((o,i)=>{const u=2+i*.416;o.position.set(.59*cos(u),by+.63*sin(u),.41);o.rotation.z=u-pi/2;o.visible=shock>.41})
 renderer.render(scene,camera)
 if(software)fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)
 }
}

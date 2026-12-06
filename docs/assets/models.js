window.SubjectView = (() => {
  function mount(host,kind,project) {
    const T=window.THREE;
    const scene=new T.Scene(), group=new T.Group();scene.add(group);
    const camera=new T.PerspectiveCamera(31,1,.1,100);camera.position.set(3.9,2.65,6.8);camera.lookAt(0,0,0);
    scene.add(new T.HemisphereLight(0xffffff,0xb6b8be,2.3));
    const key=new T.DirectionalLight(0xfff2da,3);key.position.set(-3,6,5);scene.add(key);
    const rim=new T.DirectionalLight(0xc5e1ff,2);rim.position.set(4,2,-4);scene.add(rim);
    let renderer,canvas,ctx;
    try{renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(2,devicePixelRatio||1));renderer.setClearColor(0x000000,0);canvas=renderer.domElement}
    catch(e){canvas=document.createElement('canvas');ctx=canvas.getContext('2d')}
    canvas.setAttribute('aria-hidden','true');host.append(canvas);
    const colours={clay:0xe5e3de,amber:0xf2b13c,wire:0x666972,timber:0xca9564,water:0x8abfc6,dark:0x283348,blue:0x808edb,glass:0x374c8a};
    let yaw=-.12,pitch=0,selected=0,scale=1,layer=1,step=.2,spin=kind==='bath'&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
    function mesh(geom,color,x,y,z,wire=false){
      const m=new T.Mesh(geom,new T.MeshStandardMaterial({color,roughness:.72,metalness:.06,side:T.DoubleSide}));m.position.set(x,y,z);group.add(m);
      if(wire){const lines=new T.LineSegments(new T.WireframeGeometry(geom),new T.LineBasicMaterial({color:colours.wire,transparent:true,opacity:.28}));m.add(lines)}
      return m;
    }
    const box=(x,y,z,w,h,d,color=colours.clay)=>mesh(new T.BoxGeometry(w,h,d),color,x,y,z);
    const cylinder=(x,y,z,rad,ht,color,wt=false)=>mesh(new T.CylinderGeometry(rad,rad,ht,22,2),color,x,y,z,wt);
    const orb=(x,y,z,r,color)=>mesh(new T.SphereGeometry(r,12,9),color,x,y,z);
    function tube(points,r,color){
      const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
      return mesh(new T.TubeGeometry(path,22,r,14,false),color,0,0,0,true);
    }
    function rod(a,b,r,color){
      const av=new T.Vector3(...a),bv=new T.Vector3(...b),d=bv.clone().sub(av);
      const m=cylinder(0,0,0,r,d.length(),color);m.position.copy(av).lerp(bv,.5);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return m;
    }
    function flange(x,y,z,rad=.36,turn=0,color=colours.clay){
      const m=cylinder(x,y,z,rad,.11,color,true);m.rotation.z=turn;
      for(let i=0;i<8;i++){const a=i*Math.PI/4;const p=new T.Vector3(Math.cos(a)*rad*.78,.07,Math.sin(a)*rad*.78);p.applyAxisAngle(new T.Vector3(0,0,1),turn);orb(x+p.x,y+p.y,z+p.z,.032,colours.wire)}
    }
    function pipe(){
      tube([[0,.4,0],[0,1,0],[.24,1.39,0],[.8,1.46,0]],.215,colours.clay);
      flange(.78,1.46,0,.33,-Math.PI/2);const mouth=cylinder(.848,1.46,0,.185,.02,0x535b61);mouth.rotation.z=-Math.PI/2;
      cylinder(0,-.1,0,.29,1.15,colours.clay,true);flange(0,.42,0);flange(0,-.64,0);
      const grip=mesh(new T.TorusGeometry(.37,.052,8,26),colours.clay,0,-.13,.5,true);
      rod([0,-.13,0],[0,-.13,.48],.065,colours.clay);
      for(let k=0;k<6;k++)rod([0,-.13,.5],[Math.cos(k*Math.PI/3)*.33,-.13+Math.sin(k*Math.PI/3)*.33,.5],.025,colours.clay);
      rod([0,.52,0],[-.55,.86,.08],.035,colours.wire);const gauge=cylinder(-.58,.99,.11,.18,.09,colours.clay);gauge.rotation.x=Math.PI/2;
      rod([-.58,.99,.17],[-.51,1.07,.17],.012,colours.wire);
      tube([[0,-.67,0],[0,-1.08,0],[-.2,-1.32,0],[-.68,-1.36,0]],.18,colours.amber);
      flange(-.67,-1.36,0,.27,Math.PI/2,colours.amber);cylinder(-.51,-1.12,0,.11,.24,colours.amber,true);
      if(selected){box(.39,-1,.2,.25,.27,.04,0xe39720);group.position.y=.14}
    }
    function baths(){
      const timber=0xa57a51,edge=0x6c5140,board=0xd0a579,stone=0xc5c1ad,glass=0x708e93;
      const slab=(x,z,w,d,y=-.36)=>box(x,y,z,w,.10,d,stone);
      function deck(x,z,w,d,y=-.24){
        box(x,y-.045,z,w,.10,d,timber);
        const n=Math.max(3,Math.round(w/.09));
        for(let j=0;j<n;j++)box(x-w/2+(j+.5)*w/n,y+.015,z,w/n*.94,.025,d, j%4===1?board:0xb78c62);
      }
      function screen(x,z,w,h){
        for(let i=0,n=Math.max(4,Math.floor(w/.085));i<n;i++)box(x-w/2+(i+.5)*w/n,-.22+h/2,z,.035,h,.05,edge);
      }
      function railing(ax,az,bx,bz,y,len=6){
        rod([ax,y+.29,az],[bx,y+.29,bz],.012,edge);rod([ax,y+.13,az],[bx,y+.13,bz],.008,edge);
        for(let i=0;i<=len;i++){const q=i/len;rod([ax+(bx-ax)*q,y,az+(bz-az)*q],[ax+(bx-ax)*q,y+.30,az+(bz-az)*q],.012,edge)}
      }
      function gable(x,z,w,d,y,h,c){
        const sh=new T.Shape();sh.moveTo(-w/2,0);sh.lineTo(0,h);sh.lineTo(w/2,0);sh.closePath();
        mesh(new T.ExtrudeGeometry(sh,{depth:d,bevelEnabled:false}),c,x,y,z-d/2);
      }
      function tree(x,z){cylinder(x,-.16,z,.028,.4,edge);const foliage=orb(x,.12,z,.23,0x779482);foliage.scale.y=1.15}
      function stripWindows(cx,z,w,y,n){for(let j=0;j<n;j++)box(cx-w/2+(j+.5)*w/n,y,z,w/n*.66,.18,.018,glass)}
      box(0,-.54,0,3.96,.13,2.7,selected===1||selected===3?0xc9c7b5:0x76adb5);
      if(selected!==1&&selected!==3){for(let j=0;j<15;j++){const x=-1.69+(j%6)*.55,z=-1.16+(j*7%13)*.18;rod([x,-.466,z],[x+.18+(j%3)*.05,-.466,z-.025],.005,0xb2d0c8)}}
      if(!selected){
        deck(-.78,-.31,1.77,1.54,-.17);deck(.51,-.82,.90,.51,-.17);deck(1.15,-.12,.32,1.88,-.17);
        for(let j=0;j<7;j++)deck(.00+j*.13,.43,.14,.72,-.16-j*.045);
        for(const x of [-1.48,-.92,-.36])for(const z of [-.89,.20])box(x,.23,z,.038,.83,.038,edge);
        box(-.91,.69,-.37,1.64,.085,1.48,0x746a59);box(-.92,.745,-.38,1.56,.025,1.39,0xcabb9f);
        box(-.95,.762,-.47,.59,.035,.32,0x8ea5a3);screen(-.94,-.89,1.24,.67);
        box(-1.47,-.04,-.32,.14,.21,.99,timber);box(-1.46,.085,-.32,.24,.035,1.03,board);
        railing(-1.61,.51,-.49,.51,-.16,5);railing(1.30,-.98,1.30,.76,-.16,7);
        for(const x of [.80,.97]){rod([x,-.42,.77],[x,.00,.77],.015,edge);rod([x,.00,.77],[x,.00,.60],.015,edge)}
        for(let j=0;j<4;j++)rod([.80,-.40+j*.085,.77],[.97,-.40+j*.085,.77],.014,edge);
      }else if(selected===1){
        slab(0,0,3.5,2.2);const brick=0xad7966;
        box(-.05,.23,-.72,3,.98,.54,brick);box(-1.31,.10,.06,.49,.73,1.18,brick);box(1.16,.15,.08,.54,.85,1.2,brick);
        stripWindows(-.05,-.44,2.9,.36,10);stripWindows(-.05,-.44,2.9,.03,10);deck(.02,.67,2.7,.33,-.28);tree(-.55,.02);tree(.52,.36);
      }else if(selected===2){
        slab(0,0,3.32,1.99);box(0,.01,0,2.59,.62,1.26,0xb99269);gable(0,0,2.85,1.47,.32,.56,0x8f806b);
        stripWindows(0,.637,2.51,.09,8);for(let j=0;j<9;j++)box(-1.22+j*.305,-.01,.67,.045,.68,.05,edge);
        deck(0,.88,2.9,.39,-.26);
      }else if(selected===3){
        slab(0,0,3.35,2.18);box(-.25,.02,-.08,2.55,.62,1.46,stone);box(.27,.49,-.2,1.61,.32,1.10,0xd8d5bf);
        stripWindows(-.24,.66,2.38,.08,7);for(let j=0;j<4;j++)box(.73,-.25+j*.065,.98-j*.10,.92,.085,.18,stone);tree(-1.25,.8);
      }else if(selected===4){
        slab(-1.53,0,.54,1.9);slab(1.53,0,.54,1.9);deck(0,.06,3.38,.78,-.02);railing(-1.55,.46,1.55,.46,.04,10);
        railing(-1.55,-.34,1.55,-.34,.04,10);
        for(let z of [-.38,.49]){rod([-1.60,.51,z],[1.60,.51,z],.046,edge);for(let j=0;j<10;j++){const x=-1.60+j*.32;rod([x,j%2?.49:.025,z],[x+.32,j%2?.025:.49,z],.024,timber)}}
      }else{
        slab(0,.12,2.88,1.91);box(0,.02,-.02,2.14,.67,1.2,0xb6cacf);gable(0,-.02,2.35,1.4,.37,.46,0xc6d0c8);
        for(let j=0;j<21;j++)box(-1.06+j*.106,.05,.59,.017,.71,.036,0x8c9c95);
        deck(0,.84,2.54,.43,-.26);
      }
    }
    function crystal(){
      const nodes=[];
      if(!selected){for(const x of [-.9,.9])for(const y of [-.9,.9])for(const z of [-.9,.9])nodes.push([x,y,z]);nodes.push([0,0,0])}
      else{nodes.push([0,0,0]);for(const v of [[1,1,1],[-1,-1,1],[1,-1,-1],[-1,1,-1]]){nodes.push(v.map(x=>x*.7));nodes.push(v.map(x=>x*1.31))}}
      nodes.forEach((p,i)=>orb(...p,i===0?.19:.14,(i%3===0)?0xac8dde:0x529baf));
      for(let i=0;i<nodes.length;i++)for(let j=0;j<i;j++){
        const d=new T.Vector3(...nodes[i]).distanceTo(new T.Vector3(...nodes[j]));
        if(d<(selected?1.46:1.83))rod(nodes[i],nodes[j],.027,0x7e88ad);
      }
    }
    let imported=null,turnPrint=0,printable=null,actualHeight=82,factor=82/1.8;
    function bedModel(){
      box(0,-1.08,0,3.1,.075,2.5,0x8690a4);
      for(let i=-5;i<=5;i++){box(i*.24,-1.035,0,.012,.012,2.4,0xbfc8d2);box(0,-1.033,i*.22,2.9,.012,.012,0xbfc8d2)}
      let geometry;
      if(imported){geometry=imported.geometry.clone();factor=imported.factor}
      else if(!selected){
        const rings=[new T.Vector2(0,0)];
        for(let j=0;j<=32;j++){const t=j/32;rings.push(new T.Vector2(.45+.24*Math.sin(Math.PI*t)-.09*Math.cos(3*Math.PI*t),t*1.8))}
        for(let j=32;j>=1;j--){const t=j/32;rings.push(new T.Vector2(.41+.24*Math.sin(Math.PI*t)-.09*Math.cos(3*Math.PI*t),t*1.8))}
        rings.push(new T.Vector2(0,.056),new T.Vector2(0,0));geometry=new T.LatheGeometry(rings,44);factor=82/1.8;
      }else{
        const shape=new T.Shape();shape.moveTo(-.68,0);shape.lineTo(.72,0);shape.lineTo(.72,.23);shape.lineTo(-.37,.23);shape.lineTo(-.37,1.35);shape.lineTo(-.68,1.35);shape.closePath();
        geometry=new T.ExtrudeGeometry(shape,{depth:.73,bevelEnabled:false});factor=46/1.35;
      }
      geometry.rotateX(turnPrint*Math.PI/2);geometry.scale(scale,scale,scale);geometry.computeBoundingBox();
      const bounds=geometry.boundingBox,centre=bounds.getCenter(new T.Vector3());
      actualHeight=(bounds.max.y-bounds.min.y)*factor;
      geometry.translate(-centre.x,-1.02-bounds.min.y,-centre.z);
      printable=mesh(geometry,0xa5bcd2,0,0,0,false);
      const linework=new T.LineSegments(new T.EdgesGeometry(geometry,25),new T.LineBasicMaterial({color:0x7894a8,transparent:true,opacity:.5}));printable.add(linework);
      const maxLayers=Math.max(1,Math.ceil(actualHeight/step));
      const layerNumber=Math.max(1,Math.round(layer*maxLayers));
      const y=-1.02+Math.min(actualHeight,step*layerNumber)/factor;
      const guide=box(0,y,0,2.12,.008,1.72,0xf07d63);guide.material.transparent=true;guide.material.opacity=.22;
      const pos=geometry.getAttribute('position'),idx=geometry.index,total=idx?idx.count:pos.count,segments=[];
      for(let i=0;i<total;i+=3){
        const tri=[0,1,2].map(j=>new T.Vector3().fromBufferAttribute(pos,idx?idx.getX(i+j):i+j)),cross=[];
        for(let j=0;j<3;j++){const a=tri[j],b=tri[(j+1)%3];if((a.y<=y&&b.y>y)||(b.y<=y&&a.y>y)){const t=(y-a.y)/(b.y-a.y);cross.push(a.clone().lerp(b,t))}}
        if(cross.length===2)segments.push(...cross);
      }
      if(segments.length){const contour=new T.LineSegments(new T.BufferGeometry().setFromPoints(segments),new T.LineBasicMaterial({color:0xc13e30}));group.add(contour)}
    }
    function loadSTL(buffer){
      if(buffer.byteLength>16*1024*1024)throw Error('Choose a model smaller than 16 MB for this browser preview.');
      const bytes=new DataView(buffer),vertices=[];
      const count=buffer.byteLength>=84?bytes.getUint32(80,true):0;
      if(count>0&&84+50*count===buffer.byteLength){
        for(let j=0;j<count;j++){const base=84+j*50+12;for(let k=0;k<9;k++)vertices.push(bytes.getFloat32(base+4*k,true))}
      }else{
        const body=new TextDecoder().decode(buffer);
        for(const m of body.matchAll(/\bvertex\s+([\d.e+-]+)\s+([\d.e+-]+)\s+([\d.e+-]+)/gi))vertices.push(+m[1],+m[2],+m[3]);
      }
      if(vertices.length<9||vertices.length%9||!vertices.every(Number.isFinite))throw Error('This file does not contain a valid STL triangle mesh.');
      const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.rotateX(-Math.PI/2);g.computeBoundingBox();
      const size=g.boundingBox.getSize(new T.Vector3()),longest=Math.max(size.x,size.y,size.z);
      if(!Number.isFinite(longest)||longest<=0){g.dispose();throw Error('The mesh has no measurable dimensions.')}
      const normalized=1.75/longest;g.scale(normalized,normalized,normalized);g.computeVertexNormals();
      imported?.geometry.dispose();imported={geometry:g,factor:1/normalized};turnPrint=0;rebuild();
    }
    function exportSTL(){
      const g=printable.geometry,p=g.getAttribute('position'),id=g.index,num=id?id.count:p.count,N=num/3;
      const b=new ArrayBuffer(84+N*50),view=new DataView(b);view.setUint32(80,N,true);
      for(let j=0;j<N;j++){
        const point=[0,1,2].map(k=>{const v=new T.Vector3().fromBufferAttribute(p,id?id.getX(j*3+k):j*3+k);return new T.Vector3(v.x*factor,-v.z*factor,(v.y+1.02)*factor)});
        const norm=point[1].clone().sub(point[0]).cross(point[2].clone().sub(point[0])).normalize();
        const floats=[norm,...point].flatMap(v=>[v.x,v.y,v.z]);floats.forEach((x,k)=>view.setFloat32(84+50*j+4*k,x,true));
      }
      return b;
    }
    function visor(){
      const shell=orb(0,0,0,1,0x414653);shell.scale.set(1.45,.59,.62);
      const face=orb(0,.02,.38,1,selected?0x454056:colours.glass);face.scale.set(1.34,.47,.37);
      const strap=mesh(new T.TorusGeometry(.93,.11,12,35),0xadabb9,0,.04,-.33);strap.rotation.x=Math.PI/2;strap.scale.set(1.3,.95,1);
      for(const x of [-.45,.45]){const lens=orb(x,0,-.39,.37,0x65739c);lens.scale.z=.44}
    }
    function dispose(){const objs=group.children.slice();for(const obj of objs){obj.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});group.remove(obj)}}
    function rebuild(){dispose();group.scale.setScalar(kind==='issue'?1.22:kind==='bath'?1.13:1);group.position.set(0,0,0);({issue:pipe,bath:baths,slicer:bedModel,crystal,visor}[kind]||crystal)();render()}
    function fallback(w,h){
      ctx.clearRect(0,0,w,h);camera.updateMatrixWorld();group.updateMatrixWorld(true);const faces=[];
      group.traverse(m=>{
        if(!m.isMesh)return;const geo=m.geometry,loc=geo.attributes.position,idx=geo.index,nn=idx?idx.count:loc.count;
        for(let i=0;i<nn;i+=3){
          const vv=[0,1,2].map(k=>new T.Vector3().fromBufferAttribute(loc,idx?idx.getX(i+k):i+k).applyMatrix4(m.matrixWorld));
          const norm=vv[1].clone().sub(vv[0]).cross(vv[2].clone().sub(vv[0])).normalize();
          const shade=.64+.32*Math.max(0,norm.dot(new T.Vector3(-.4,.77,.5).normalize()));
          const color=m.material.color.clone().multiplyScalar(shade).getStyle();
          const pt=vv.map(v=>v.project(camera));faces.push([pt.reduce((a,b)=>a+b.z,0),pt,color]);
        }
      });
      faces.sort((a,b)=>b[0]-a[0]);for(const [,p,fill] of faces){ctx.beginPath();p.forEach((v,i)=>i?ctx.lineTo((v.x+1)*w/2,(1-v.y)*h/2):ctx.moveTo((v.x+1)*w/2,(1-v.y)*h/2));ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(kind==='issue'){ctx.lineWidth=.38;ctx.strokeStyle='#8a8f9444';ctx.stroke()}}
    }
    let pending=0,visible=true;
    function render(){cancelAnimationFrame(pending);if(!visible)return;const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;
      group.rotation.set(pitch,yaw,0);camera.aspect=w/h;camera.updateProjectionMatrix();
      if(renderer){renderer.setSize(w,h,false);renderer.render(scene,camera)}else{canvas.width=w;canvas.height=h;fallback(w,h)}
      if(spin){pending=requestAnimationFrame(()=>{yaw+=.0024;render()})}
    }
    let dragging=false,lastX=0,lastY=0;
    host.addEventListener('pointerdown',e=>{dragging=true;lastX=e.clientX;lastY=e.clientY;host.setPointerCapture(e.pointerId)});
    host.addEventListener('pointermove',e=>{if(!dragging)return;yaw+=(e.clientX-lastX)*.012;pitch=Math.max(-.75,Math.min(.75,pitch+(e.clientY-lastY)*.006));lastX=e.clientX;lastY=e.clientY;spin=false;render()});
    host.addEventListener('pointerup',()=>dragging=false);host.addEventListener('pointercancel',()=>dragging=false);
    host.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();yaw+=(e.key==='ArrowLeft'?-.23:.23);spin=false;render()});
    host.parentElement.querySelectorAll('[data-turn]').forEach(b=>b.onclick=()=>{yaw+=Number(b.dataset.turn)*.36;spin=false;render()});
    const resize=new ResizeObserver(render),intersect=new IntersectionObserver(es=>{visible=es[0].isIntersecting;render()});resize.observe(host);intersect.observe(host);
    rebuild();return {set(i){if(selected!==i&&kind==='slicer'){imported?.geometry.dispose();imported=null;turnPrint=0}selected=i;if(kind==='visor')yaw=i?Math.PI:0;rebuild()},configure(s,l,st){scale=s;layer=l;step=st;rebuild()},rotate(delta){yaw+=delta;render()},loadSTL,exportSTL,turnPart(){turnPrint=(turnPrint+1)%4;rebuild()},height(){return actualHeight},destroy(){visible=false;cancelAnimationFrame(pending);resize.disconnect();intersect.disconnect();dispose();renderer?.dispose();canvas.remove()}};
  }
  return {mount};
})();

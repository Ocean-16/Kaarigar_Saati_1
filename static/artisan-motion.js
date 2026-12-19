// Positions are in the illustration's 420-unit design space. A wrist target
// drives a hinged forearm and an independent hand carrying the tool.
(() => {
  const arm = (elbow, wrist, sleeve, grip, motion) => ({
    elbow, wrist, sleeve: new Path2D(sleeve), grip: new Path2D(grip), motion
  });
  const rigs = {
    weaver: [
      arm([365,189],[331,186],
        'M378 201Q382 179 358 173L329 173L324 199L344 204L346 197L362 196L365 209Q379 208 378 201Z',
        'M339 175L283 173Q269 179 264 212L277 214L303 195L317 192L335 200Z',
        (t,w)=>[3*t,-1.6*w,4*t]),
      arm([44,192],[94,187],
        'M44 197Q41 182 58 174L94 177L95 196L72 200L71 197L55 197L53 200Z',
        'M85 176L122 177Q132 178 140 194Q178 192 196 204Q173 215 130 215L100 206L94 197L86 198Z',
        (t,w)=>[31*t,-2*t-1.7*w,1.4*w])
    ],
    handloom: [
      arm([390,262],[334,266],
        'M400 279Q418 267 398 249Q383 233 361 246L324 252L326 282Q368 288 400 279Z',
        'M341 251L296 252L256 257Q243 260 236 273Q177 258 155 264Q157 280 232 294L257 299Q269 299 284 284L306 279L339 283Z',
        (t,w)=>[-32*t, -9*t-4*w, 5*t]),
      arm([230,196],[176,183],
        'M240 181L180 173L167 196Q202 218 249 212Z',
        'M184 174L133 159Q116 156 108 184L115 184Q113 194 122 192L143 185L180 198Z',
        (t,w)=>[2*w, 5*t, -3*w])
    ],
    embroidery: [
      arm([25,276],[52,200],
        'M6 299Q-2 260 23 223L36 187L69 201Q57 231 56 279Q23 287 6 299Z',
        'M40 198Q58 158 53 144L47 117Q47 107 71 86Q74 82 106 92L103 104Q115 109 104 114L108 122L99 127L90 122Q99 134 78 161L66 208Z',
        (t,w)=>[12*t, 6*t, 18*t+2*w]),
      arm([385,319],[340,278],
        'M389 331L347 313L320 297L341 260Q373 263 389 331Z',
        'M332 294L286 269L262 274L240 266L227 251L249 225Q264 215 283 214Q298 213 313 239L344 262Z',
        (t,w)=>[-4*t,-3*w,4*t])
    ],
    basket: [
      arm([289,160],[262,165],
        'M302 173Q296 137 255 148L249 173Z',
        'M269 147Q246 140 230 155Q221 163 220 190Q220 201 235 197Q245 199 259 179L270 172Z',
        (t,w)=>[6*t, -3*w, -9*t]),
      arm([66,224],[154,191],
        'M52 243Q38 205 78 202L157 180L166 199Q90 248 52 243Z',
        'M146 184L171 163Q179 158 201 170L210 187L203 193L191 195L173 199L151 208Z',
        (t,w)=>[14*t,-12*t+3*w,8*t])
    ],
    pottery: [
      arm([234,209],[271,194],
        'M213 213L230 194L273 181L281 204L248 223Q228 227 213 213Z',
        'M265 183L285 177Q296 176 318 189Q329 202 323 222L313 223L305 215L286 199L271 205Z',
        (t,w)=>[-3*t,-5*t,6*t]),
      arm([170,258],[239,249],
        'M152 261L169 251L239 235L247 258Q171 288 152 266Z',
        'M231 236Q250 236 265 218Q273 208 309 222L309 231L282 238L265 248L238 254Z',
        (t,w)=>[-7*t,13*t,3*t+2*w])
    ],
    blockprint: [
      arm([349,242],[319,271],
        'M365 237L329 278L301 271L333 231Q356 220 365 237Z',
        'M334 274L319 312L310 323L276 328L269 321L280 291Q267 306 257 303L287 270L319 255Z',
        (t,w)=>[3*t,0,-3*t]),
      arm([111,185],[158,241],
        'M92 180Q110 150 135 170L181 235L142 258Q107 214 92 180Z',
        'M136 241L146 220L193 238L212 265L227 315L224 332L138 341L129 312L141 284Z',
        t=>[-6*t,-26*t,-4*t])
    ],
    palmleaf: [
      arm([380,278],[309,283],
        'M395 284L333 301L297 302L293 264L377 259Q394 258 395 284Z',
        'M310 264L228 269Q212 272 181 304Q175 316 198 316L220 316L253 303L316 301Z',
        (t,w)=>[-3*w,1*t,2*w]),
      arm([157,208],[110,258],
        'M143 186L101 233L90 257L131 278L143 247L179 211Z',
        'M95 245L117 247L132 259L120 284L124 312L115 305L79 303Q61 292 66 267L84 251Z',
        (t,w)=>[9*t, -4*t+2*w,-9*t+3*w])
    ]
  };

  // Rebuild the small areas revealed under a moving arm from adjacent
  // fabric, work surfaces and the wheel, once per scene.
  function background(ctx, img, craft) {
    function patch(x,y,w,h,X,Y,W,H) {
      const k=img.naturalWidth/420;
      ctx.drawImage(img,x*k,y*k,w*k,h*k,X,Y,W,H);
    }
    function fill(color,x,y,w,h) {
      ctx.fillStyle=color;ctx.fillRect(x,y,w,h);
    }
    const clean = {
      weaver(){
        fill('white',65,173,282,52);
        patch(152,162,91,29,140,170,181,41);
        patch(199,210,42,15,91,210,221,15);
        patch(69,168,15,30,49,172,54,25);
        patch(346,173,14,22,324,172,50,25);
      },
      handloom(){
        patch(80,270,56,39,150,254,113,50);
        patch(184,306,39,19,209,278,42,27);
        patch(311,294,43,22,278,230,135,73);
        patch(80,204,42,22,95,155,147,61);
      },
      embroidery(){
        fill('white',0,70,126,156);
        patch(109,204,38,39,79,136,32,62);
        patch(75,206,39,58,34,200,40,76);
        patch(263,337,62,39,214,212,145,95);
        patch(310,165,30,46,277,210,98,55);
      },
      basket(){
        patch(101,151,39,32,42,142,177,106);
        patch(232,216,60,32,193,178,109,40);
        patch(187,126,30,21,207,135,104,45);
      },
      pottery(){
        fill('#fff',153,176,178,110);
        patch(151,288,45,19,150,249,67,45);
        patch(327,211,24,27,294,211,32,27);
        patch(317,228,22,14,292,226,24,15);
        patch(294,237,53,25,281,235,46,30);
      },
      blockprint(){
        patch(202,177,53,63,91,159,132,115);
        patch(110,343,111,55,119,268,119,81);
        patch(214,338,104,65,251,261,113,72);
        patch(215,183,47,49,296,222,64,47);
      },
      palmleaf(){
        patch(145,255,23,34,57,238,105,68);
        patch(62,328,76,36,59,294,91,32);
        patch(191,338,71,23,157,298,139,26);
        patch(213,233,44,25,179,254,214,46);
      }
    };
    clean[craft]();
  }
  function surface(size) {
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=size;
    const ctx=canvas.getContext('2d');
    ctx.scale(size/420,size/420);
    return ctx;
  }
  function prepare(scene,img,craft) {
    const limbs=rigs[craft];
    const size=scene.clientWidth>210?840:420;
    const plate=surface(size),ctx=surface(size);
    plate.drawImage(img,0,0,420,420);
    for(const limb of limbs){
      for(const mask of [limb.sleeve,limb.grip]){
        plate.save();plate.clip(mask);background(plate,img,craft);plate.restore();
      }
    }
    if(craft==='embroidery'||craft==='palmleaf'){
      // Remove the original taut thread / stylus before drawing them in motion.
      plate.save();
      plate.lineWidth=3;
      if(craft==='embroidery'){
        plate.fillStyle='white';
        plate.fill(new Path2D('M42 142L43 79L115 74L112 116L80 161L43 188L51 145Z'));
        plate.fill(new Path2D('M13 231L42 175L53 168L29 226L21 237Z'));
        plate.strokeStyle='white';
        plate.stroke(new Path2D('M98 76L112 111L119 137'));
        plate.strokeStyle='#81262a';
        plate.stroke(new Path2D('M119 137Q147 273 228 252'));
      }else{
        plate.strokeStyle='#894722';
        plate.stroke(new Path2D('M80 215L96 253'));
      }
      plate.restore();
    }
    if(craft==='weaver'){
      // The shuttle uncovers the warp and the two horizontal bars.
      plate.save();
      plate.fillStyle='white';
      plate.fillRect(74,196,36,13);
      plate.fillRect(324,197,19,14);
      plate.beginPath();plate.rect(94,206,199,13);plate.clip();
      for(let x=90;x<301;x+=31){
        const k=img.naturalWidth/420;
        plate.drawImage(img,209*k,206*k,31*k,13*k,x,206,31,13);
      }
      plate.restore();
    }
    if(craft==='handloom'){
      // Continue the woven border under the shuttle, including its shadow.
      plate.save();
      plate.clip(new Path2D('M153 260L250 266L287 274L277 297L232 304L153 279Z'));
      plate.drawImage(img,0,0,img.naturalWidth,img.naturalHeight,21,-39,420,420);
      plate.restore();
    }
    if(craft==='pottery'){
      plate.fillStyle='white';
      plate.fill(new Path2D('M215 230L249 226L271 209L292 208L291 234L270 251L215 250Z'));
      plate.fill(new Path2D('M275 175L324 173L332 211L281 211Z'));
      // The back half of the rim is normally obscured by the fingers.
      plate.save();
      plate.translate(648,0);plate.scale(-1,1);
      const k=img.naturalWidth/420;
      plate.drawImage(img,325*k,210*k,35*k,31*k,325,210,35,31);
      plate.restore();
    }
    function layer(path){
      ctx.save();ctx.clip(path);ctx.drawImage(img,0,0,420,420);ctx.restore();
    }
    function drawArm(limb,t,w){
      const [x,y]=limb.elbow,[a,b]=limb.wrist,[dx,dy,degrees]=limb.motion(t,w);
      const base=Math.atan2(b-y,a-x);
      const angle=Math.atan2(b+dy-y,a+dx-x);
      const reach=Math.hypot(a+dx-x,b+dy-y)/Math.hypot(a-x,b-y);
      ctx.save();
      ctx.translate(x,y);ctx.rotate(angle);ctx.scale(reach,1);ctx.rotate(-base);ctx.translate(-x,-y);
      layer(limb.sleeve);ctx.restore();
      const wrist=()=>{
        ctx.save();
        ctx.translate(a+dx,b+dy);ctx.rotate(degrees*Math.PI/180);ctx.translate(-a,-b);
      };
      wrist();
      if(craft==='embroidery'&&limb===limbs[0]){
        ctx.lineCap='round';ctx.lineWidth=1.5;ctx.strokeStyle='#715244';
        ctx.stroke(new Path2D('M98 76L111 109'));
        ctx.strokeStyle='#bb2526';ctx.lineWidth=2;
        ctx.beginPath();ctx.moveTo(110,107);ctx.restore();
        ctx.quadraticCurveTo(137+20*t,261+24*t,230,251);ctx.strokeStyle='#c52822';ctx.lineWidth=2;ctx.stroke();
        wrist();
      }
      if(craft==='palmleaf'&&limb===limbs[1]){
        ctx.strokeStyle='#4b301c';ctx.lineWidth=5;
        ctx.stroke(new Path2D('M80 216L100 262'));
        ctx.strokeStyle='#e8be78';ctx.lineWidth=1.5;ctx.stroke(new Path2D('M79 216L99 263'));
      }
      layer(limb.grip);
      ctx.restore();
    }
    const duration={weaver:960,handloom:1650,embroidery:2100,basket:1800,pottery:1900,blockprint:1350,palmleaf:1300}[craft];
    function paint(ms){
      const phase=ms*2*Math.PI/duration, wave=Math.sin(phase);
      let progress=(1-Math.cos(phase))/2;
      if(craft==='blockprint')progress=Math.pow(progress,1.8);
      ctx.drawImage(plate.canvas,0,0,420,420);
      if(craft==='weaver'){
        ctx.beginPath();ctx.moveTo(171+31*progress,208-2*progress);
        ctx.quadraticCurveTo(226,208+3*wave,270+3*progress,204-1.6*wave);
        ctx.strokeStyle='#ba2d1f';ctx.lineWidth=1.4;ctx.stroke();
      }
      for(const limb of limbs)drawArm(limb,progress,wave);
    }
    paint(0);
    scene.insertBefore(ctx.canvas,img);
    img.hidden=true;
    return paint;
  }

  // The cloth advances one row at a time from the top of the loom. The
  // flower's six valleys stay in correspondence with the six in the mark.
  function flowerFrame(ctx, logo, ms) {
    const ramp=(start,end)=>Math.max(0,Math.min(1,(ms-start)/(end-start)));
    const ease=(a,b)=>{const t=ramp(a,b);return t*t*(3-2*t)};
    const lift=ease(1900,2710), simplify=ease(1960,2600);
    const woven=1-ease(1920,2400), red='#a33c24', gold='#e89f36';
    const path=(d,color,width)=>{
      const shape=typeof d==='string'?new Path2D(d):d;
      if(width){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke(shape)}
      else{ctx.fillStyle=color;ctx.fill(shape)}
    };
    function dot(x,y,r,color){
      ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fillStyle=color;ctx.fill();
    }
    ctx.save();
    ctx.lineCap=ctx.lineJoin='round';
    if(ms<1900){
      ctx.beginPath();ctx.rect(100,223,220,189);ctx.clip();
    }
    const feed=Math.floor(178*ramp(120,1490));
    ctx.translate(210,143+feed-163*lift);
    if(woven){
      ctx.save();ctx.globalAlpha=woven;
      for(const side of [-1,1]){
        ctx.save();ctx.scale(side,1);
        path('M0 72 C95 85 108 -33 42 -64 Q16 -82 0 -68','#496752',2);
        for(const [x,y,a] of [[26,71,-.3],[53,59,-.7],[72,36,-1.12],[81,9,-1.5],[77,-18,-2],[62,-46,-2.4],[33,-67,-2.9]]){
          ctx.save();ctx.translate(x,y);ctx.rotate(a);
          path('M0 0 Q-1 -15 -17 -15 Q-15 -2 0 0M0 0 Q12 13 21 4 Q12 -4 0 0','#356759');
          path('M-11 -10L0 0L14 4','#efc779',.9);
          ctx.restore();
        }
        for(const [x,y] of [[94,27],[57,72],[94,-17],[54,-71]]){
          for(let i=0;i<6;i++)dot(x+5*Math.sin(i*Math.PI/3),y+5*Math.cos(i*Math.PI/3),2.8,red);
          dot(x,y,2.6,gold);
        }
        ctx.restore();
      }
      ctx.restore();
    }
    const scale=6.1-.95*lift;
    ctx.scale(scale,scale);
    ctx.translate(-12,-10);
    const spread=(a,b)=>a+(b-a)*simplify;
    const bloom=new Path2D();
    bloom.moveTo(12,spread(6,3));
    for(const [start,end] of [
      [[18,-5,24,4,16,8],[16,-2,20,3,16,7]],
      [[27,5,26,17,16,13],[22,6,23,13,17,14]],
      [[24,20,13,25,12,15],[21,18,16,23,12,18]],
      [[10,25,0,20,8,13],[8,23,3,18,7,14]],
      [[-2,17,-3,5,8,8],[1,13,2,6,8,7]],
      [[0,4,6,-5,12,6],[4,3,8,-2,12,3]]
    ])bloom.bezierCurveTo(...start.map((v,i)=>spread(v,end[i])));
    bloom.closePath();
    const outline=simplify===1?logo:bloom;
    const disk=ease(2020,2560);
    if(disk){
      dot(12,10,13.7*disk,'#d49a48');
      dot(12,10,13.45*disk,'#fff4db');
      dot(12,10,13*disk,'#a34b32');
    }
    ctx.save();ctx.globalAlpha=1-simplify;
    path(outline,red);
    for(let i=0;i<6;i++){
      ctx.save();ctx.translate(12,10.5);ctx.rotate(i*Math.PI/3);
      path('M2.4 -3 Q3 -8 6.2 -8.4 Q7.1 -5 2.4 -3','#ec8b39');
      path('M2 -2.7L5.4 -7','#fbe2a3',.22);
      ctx.restore();
    }
    dot(12,10,3.2,gold);dot(12,10,1.65,'#743925');
    ctx.restore();
    ctx.save();ctx.globalAlpha=woven;
    // Crossed warp and weft interrupt the pigment just like cotton threads.
    ctx.globalCompositeOperation='source-atop';
    for(let i=-16;i<=40;i++){
      path('M-6 '+i/2+'h36','#fff3bc61',.1);
      path('M'+i/2+' -6v36','#642f1c40',.065);
    }
    ctx.restore();
    ctx.globalAlpha=.48+.52*simplify;
    path(outline,'#fff5de',.18+1.42*simplify);
    ctx.beginPath();ctx.arc(12,10,2.6,0,Math.PI*2);ctx.stroke();
    ctx.restore();
  }

  window.weaveWelcome=(stage, image, logoPath)=>{
    const logo=new Path2D(logoPath);
    const scene=document.createElement('span');
    scene.className='scene welcome-loom';
    scene.append(image);
    const embroidery=surface(1050);
    stage.replaceChildren(scene,embroidery.canvas);
    let frame,started=performance.now(),paint;
    const tick=now=>{
      const ms=now-started;
      if(!paint&&image.naturalWidth)paint=prepare(scene,image,'weaver');
      if(ms<2520)paint?.(Math.min(ms,1970));
      embroidery.clearRect(0,0,420,420);
      flowerFrame(embroidery,logo,ms);
      if(ms<2770)frame=requestAnimationFrame(tick);
    };
    frame=requestAnimationFrame(tick);
    return ()=>cancelAnimationFrame(frame);
  };

  const active=new Map();
  let frame;
  function update(now){
    frame=0;
    if(document.hidden||document.body.classList.contains('motion-still'))return;
    for(const [scene,job] of active){
      if(!scene.isConnected){active.delete(scene);continue}
      if(document.querySelector('#opening[open]')&&!scene.closest('dialog'))continue;
      if(now-job.last<33)continue;
      job.elapsed+=Math.min(now-job.last,50);
      job.last=now;job.paint(job.elapsed);
    }
    if(active.size)frame=requestAnimationFrame(update);
  }
  function wake(){if(!frame&&active.size)frame=requestAnimationFrame(update)}
  document.addEventListener('visibilitychange',wake);
  new MutationObserver(wake).observe(document.body,{attributes:true,attributeFilter:['class']});
  window.animateArtisan=(scene,img,craft)=>{
    if(!window.IntersectionObserver||!window.Path2D||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const job={elapsed:0,last:0};
    const observer=new IntersectionObserver(([entry])=>{
      if(!entry.isIntersecting){
        active.delete(scene);
        if(!scene.isConnected)observer.disconnect();
        return;
      }
      if(!job.paint)job.paint=prepare(scene,img,craft);
      active.set(scene,job);wake();
    });
    img.addEventListener('load',()=>observer.observe(scene),{once:true});
  };
})();

import{a as e,i as t,n,o as r,r as i}from"./spark.module-Byq-jIpK.js";import{Dn as a,H as o,On as s,Ot as c,Pt as l,Zt as u,_n as d,cn as f,dt as p,in as m,jn as h,kn as g,tn as _,v,vn as y,x as b}from"./TouchControls-DQYX_CEV.js";import{a as x,i as S,r as C,t as w}from"./SplatData-BJbR-f_c.js";var T=`
uniform sampler2D tColor;
uniform sampler2D tPalette;
uniform vec2 uLowRes;
uniform vec2 uCanvasLow;
uniform vec2 uOffset;
uniform float uScale;
uniform float uSS;
uniform float uCrisp;
uniform float uCoverage;
uniform float uOutline;
uniform float uOutlineDarken;
uniform float uDither;
uniform float uDitherMatrix;
uniform float uQuantMode;
uniform float uLevels;
uniform float uPaletteSize;
uniform float uPaletteSpread;
uniform vec3 uSkyTop;
uniform vec3 uSkyHorizon;
uniform float uMaskOut;
${v}

// 1 サンプル：Spark は線形化した色を乗算済みアルファで出力するので、元の色空間へ戻す
vec4 fetchS(vec2 texel) {
  vec4 c = texture2D(tColor, (texel + 0.5) / (uLowRes * uSS));
  if (c.a > 1e-4) c.rgb = pow(max(c.rgb / c.a, 0.0), vec3(1.0 / 2.2));
  else c.rgb = vec3(0.0);
  return vec4(c.rgb, clamp(c.a, 0.0, 1.0));
}

// 1 画素ぶんのサンプルを集める。cov: 不透明サンプルの割合, a: 平均アルファ
void artPixel(vec2 pix, out vec3 solidCol, out vec3 softCol, out float cov, out float a) {
  solidCol = vec3(0.0); softCol = vec3(0.0); cov = 0.0; a = 0.0;
  float ns = 0.0, nsolid = 0.0;
  for (int j = 0; j < 2; j++) {
    for (int i = 0; i < 2; i++) {
      if (float(i) >= uSS || float(j) >= uSS) continue;
      vec4 c = fetchS(pix * uSS + vec2(float(i), float(j)));
      ns += 1.0;
      a += c.a;
      softCol += c.rgb * c.a;
      if (c.a >= uCoverage) { solidCol += c.rgb; nsolid += 1.0; }
    }
  }
  softCol = a > 1e-4 ? softCol / a : vec3(0.0);
  a /= ns;
  cov = nsolid / ns;
  solidCol = nsolid > 0.0 ? solidCol / nsolid : softCol;
}

bool isObject(vec2 pix) {
  vec3 s, f; float cov, a;
  artPixel(pix, s, f, cov, a);
  return uCrisp > 0.5 ? cov >= 0.5 : a >= 0.5;
}

void main() {
  vec2 lp = gl_FragCoord.xy / uScale - uCanvasLow * 0.5 + uLowRes * 0.5 + uOffset;
  vec2 pix = floor(lp);
  vec2 uv = (pix + 0.5) / uLowRes;
  vec3 sky = mix(uSkyHorizon, uSkyTop, smoothstep(0.05, 1.0, uv.y));

  vec3 solidCol, softCol; float cov, a;
  artPixel(pix, solidCol, softCol, cov, a);
  vec3 col;
  bool obj;
  if (uCrisp > 0.5) {
    // くっきり：被覆率で塗るかどうかを決める（ピクセルアート向け、半透明画素を作らない）
    obj = cov >= 0.5;
    col = obj ? solidCol : sky;
  } else {
    // やわらか：ガウスの濃淡（アルファ）のまま空と合成する
    obj = a >= 0.5;
    col = mix(sky, softCol, a);
  }
  if (uMaskOut > 0.5) {
    // 隙間の評価用：物体と判定した画素 = 白、背景 = 黒
    gl_FragColor = vec4(vec3(obj ? 1.0 : 0.0), 1.0);
    return;
  }
  if (obj && uOutline > 0.0) {
    // 輪郭：シルエットの縁（4 近傍のどれかが背景）を暗くする
    bool edge = !isObject(pix + vec2(1.0, 0.0)) || !isObject(pix - vec2(1.0, 0.0)) || !isObject(pix + vec2(0.0, 1.0)) || !isObject(pix - vec2(0.0, 1.0));
    if (edge) col = mix(col, col * uOutlineDarken, uOutline);
  }

  float bay = uDitherMatrix < 3.0 ? bayer2(pix) : uDitherMatrix < 6.0 ? bayer4(pix) : bayer8(pix);
  float dn = (bay - 0.5) * uDither;
  if (uQuantMode > 1.5) {
    col += dn * uPaletteSpread;
    vec3 best = col;
    float bd = 1e9;
    for (int i = 0; i < 64; i++) {
      if (float(i) >= uPaletteSize) break;
      vec3 pc = texture2D(tPalette, vec2((float(i) + 0.5) / 64.0, 0.5)).rgb;
      vec3 dd = col - pc;
      float dist = dot(dd * dd, vec3(0.30, 0.59, 0.11));
      if (dist < bd) { bd = dist; best = pc; }
    }
    col = best;
  } else if (uQuantMode > 0.5) {
    float L = max(uLevels - 1.0, 1.0);
    col = floor(clamp(col + dn / L, 0.0, 1.0) * L + 0.5) / L;
  } else {
    col += dn / 48.0;
  }
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`,E=class{pipeline;rt=null;ss=2;scene=new d;cam=new m(-1,1,1,-1,0,1);material;tri;constructor(e){this.pipeline=e;let t=e.post.uniforms;this.material=new y({vertexShader:b,fragmentShader:T,depthTest:!1,depthWrite:!1,uniforms:{tColor:{value:null},tPalette:t.tPalette,uPaletteSize:t.uPaletteSize,uQuantMode:t.uQuantMode,uPaletteSpread:t.uPaletteSpread,uSkyTop:t.uSkyTop,uSkyHorizon:t.uSkyHorizon,uLowRes:{value:new a},uCanvasLow:{value:new a},uOffset:{value:new a},uScale:{value:1},uSS:{value:2},uCrisp:{value:1},uCoverage:{value:.5},uOutline:{value:.8},uOutlineDarken:{value:.45},uDither:{value:.5},uDitherMatrix:{value:4},uLevels:{value:6},uMaskOut:{value:0}}}),this.tri=new p,this.tri.setAttribute(`position`,new c([-1,-1,0,3,-1,0,-1,3,0],3));let n=new u(this.tri,this.material);n.frustumCulled=!1,this.scene.add(n)}ensureTarget(e,t,n){this.ss=n;let r=e*n,i=t*n;return this.rt&&this.rt.width===r&&this.rt.height===i||(this.rt?.dispose(),this.rt=new h(r,i,{minFilter:_,magFilter:_,type:l,depthBuffer:!0})),this.rt}composite(e,t,n,r=null,i=!1,a=!1){this.pipeline.updatePalette(t.palette);let o=this.pipeline,s=this.material.uniforms;s.tColor.value=this.rt.texture,s.uLowRes.value.set(o.lowW,o.lowH),i?(s.uCanvasLow.value.set(o.lowW,o.lowH),s.uOffset.value.set(0,0),s.uScale.value=1):(s.uCanvasLow.value.set(o.canvasLowW,o.canvasLowH),s.uOffset.value.copy(n),s.uScale.value=o.scale),s.uSS.value=this.ss,s.uCrisp.value=+!!t.splatCrisp,s.uCoverage.value=t.splatCoverage,s.uOutline.value=t.outline,s.uOutlineDarken.value=t.outlineDarken,s.uDither.value=t.dither,s.uDitherMatrix.value=t.ditherMatrix,s.uLevels.value=t.colorLevels,s.uMaskOut.value=+!!a,e.setRenderTarget(r),e.render(this.scene,this.cam),s.uMaskOut.value=0}dispose(){this.rt?.dispose(),this.rt=null,this.material.dispose(),this.tri.dispose()}};function D(){return{camPos:{value:new s},camDir:{value:new s(0,0,-1)},spread:{value:new s(1,1,.2)},opacity:{value:1}}}var O=[[`uTime`,`float`],[`uWind`,`float`],[`uWindDir`,`vec2`],[`uSunDir`,`vec3`],[`uSunColor`,`vec3`],[`uSkyColor`,`vec3`],[`uGroundColor`,`vec3`],[`uAmbient`,`float`],[`uShadowStrength`,`float`],[`uLightSteps`,`float`],[`uCharPos`,`vec3`],[`uFogColor`,`vec3`],[`uFogNear`,`float`],[`uFogFar`,`float`],[`uFogStrength`,`float`],[`uMistColor`,`vec3`]],k=[[`camPos`,`vec3`],[`camDir`,`vec3`],[`spread`,`vec3`],[`opacity`,`float`]],A=`
${O.map(([e,t])=>`uniform ${t} ppp_${e};`).join(`
`)}
${k.map(([e,t])=>`uniform ${t} ppp_${e};`).join(`
`)}

float pppHash13(vec3 p) {
  p = fract(p * 0.1031);
  p += dot(p, p.zyx + 31.32);
  return fract((p.x + p.y) * p.z);
}
vec3 pppQuatVec(vec4 q, vec3 v) {
  vec3 t = 2.0 * cross(q.xyz, v);
  return v + q.w * t + cross(q.xyz, t);
}

// attr.x: 焼き込み日照, attr.y: 風の影響度
void pppShade(inout Gsplat g, vec2 attr, float receiveBlob, float drawCount) {
  if (float(g.index) >= drawCount) { g.rgba.a = 0.0; return; }
  vec3 wn = normalize(pppQuatVec(g.quaternion, vec3(0.0, 0.0, 1.0)));
  vec3 wp = g.center;

  // 風（方式 A と同じ式）
  float w = attr.y;
  if (w > 0.0 && ppp_uWind > 0.0) {
    float ph = pppHash13(g.center * 7.31) * 6.2831;
    float wave = dot(wp.xz, ppp_uWindDir) * 0.35;
    float gust = 0.55 + 0.45 * sin(ppp_uTime * 0.8 - wave * 0.6);
    float sway = sin(ppp_uTime * 2.1 - wave + ph * 0.3) * 0.6 + sin(ppp_uTime * 3.7 + ph) * 0.25;
    vec2 side = vec2(-ppp_uWindDir.y, ppp_uWindDir.x);
    vec2 off = ppp_uWindDir * (gust * 0.6 + sway * 0.45) + side * sin(ppp_uTime * 1.3 + ph) * 0.15;
    wp.xz += off * w * ppp_uWind * 0.32;
    wp.y -= length(off) * w * ppp_uWind * 0.04;
  }

  // 光：半球環境光 + 太陽（焼き込み影 × 段階化）
  float ndl = max(dot(wn, ppp_uSunDir), 0.0);
  float sh = mix(1.0, attr.x, ppp_uShadowStrength);
  float blob = 0.0;
  if (receiveBlob > 0.5) {
    float dist = length(wp.xz - ppp_uCharPos.xz);
    float dy = ppp_uCharPos.y - wp.y;
    blob = (1.0 - smoothstep(0.22, 0.5, dist)) * step(-0.35, dy) * (1.0 - smoothstep(0.8, 2.0, dy));
    sh *= 1.0 - blob * ppp_uShadowStrength;
  }
  float direct = ndl * sh;
  if (ppp_uLightSteps > 0.5) direct = floor(direct * ppp_uLightSteps + 0.5) / ppp_uLightSteps;
  vec3 hemi = mix(ppp_uGroundColor, ppp_uSkyColor, wn.y * 0.5 + 0.5);
  vec3 c = g.rgba.rgb * (hemi * ppp_uAmbient * (1.0 - blob * 0.3) + ppp_uSunColor * direct);

  // 奥行き：視線方向の霞 + 島の下の靄
  float viewD = dot(wp - ppp_camPos, ppp_camDir);
  float fogF = smoothstep(ppp_uFogNear, ppp_uFogFar, viewD) * ppp_uFogStrength;
  float mist = (1.0 - smoothstep(-16.0, -2.0, wp.y)) * ppp_uFogStrength * 0.75;
  c = mix(c, ppp_uMistColor, clamp(mist, 0.0, 0.7));
  c = mix(c, ppp_uFogColor, clamp(fogF, 0.0, 0.8));

  g.center = wp;
  g.rgba.rgb = clamp(c, 0.0, 1.0);
  g.rgba.a *= ppp_opacity;
  // 広がり・異方性・平たさ（円盤の法線 = ローカル Z 方向を薄くする）
  g.scales *= ppp_spread;
}
`;function j(e){let t=e.role,n={};for(let[t]of O)n[`ppp_${t}`]=e.shared[t];for(let[t]of k)n[`ppp_${t}`]=e.splat[t];let i=`ppp_drawCount_${t}`;n[i]=e.drawCount;let a=`ppp_attr_${t}`;e.attr&&(n[a]={value:e.attr});let o=[`uniform float ${i};`];return e.attr&&o.push(`uniform sampler2D ${a};`),r.dynoBlock({gsplat:r.Gsplat},{gsplat:r.Gsplat},({gsplat:t})=>({gsplat:new r.Dyno({inTypes:{gsplat:r.Gsplat},outTypes:{gsplat:r.Gsplat},inputs:{gsplat:t},generate:({inputs:t,outputs:r})=>({globals:[A,...o],uniforms:n,statements:[`${r.gsplat} = ${t.gsplat};`,`if (isGsplatActive(${r.gsplat}.flags)) {`,`  int pppIdx = ${r.gsplat}.index;`,`  vec2 pppAttr = ${e.attr?`texelFetch(${a}, ivec2(pppIdx % ${w}, pppIdx / ${w}), 0).rg`:`vec2(1.0, 0.0)`};`,`  pppShade(${r.gsplat}, pppAttr, ${e.receiveBlob?`1.0`:`0.0`}, ${i});`,`}`]})}).outputs.gsplat}))}var M=class{scene=new d;spark;world;character;skinning;post;worldTotal;charTotal;buildMs;attr;splatU=D();worldDraw={value:0};charDraw={value:1e9};q=new f;p=new s;sc=new s;disposed=!1;lastKey=``;constructor(r,a,c,l,u){let d=performance.now();this.spark=new n({renderer:r,enableLod:!1,premultipliedAlpha:!0,sortRadial:!1}),this.scene.add(this.spark),this.attr=C(l),this.worldTotal=l.count,this.world=new i({packedSplats:x(l),worldModifier:j({shared:a,splat:this.splatU,drawCount:this.worldDraw,attr:this.attr,receiveBlob:!0,role:`world`})}),this.world.raycastable=!1,this.scene.add(this.world),this.charTotal=u.count,this.character=new i({packedSplats:S(u),worldModifier:j({shared:a,splat:this.splatU,drawCount:this.charDraw,receiveBlob:!1,role:`char`})}),this.character.raycastable=!1,this.character.matrixAutoUpdate=!1,this.skinning=new t({mesh:this.character,numSplats:u.count,numBones:6,mode:e.DUAL_QUATERNION});let p=new f;for(let e=0;e<6;e++)this.skinning.setRestQuatPos(e,p,new s(...o[e]));let m=new g,h=new g;for(let e=0;e<u.count;e++){let t=u.weight0[e];m.set(u.bone0[e],u.bone1[e],0,0),h.set(t,1-t,0,0),this.skinning.setSplatBones(e,m,h)}this.skinning.skinTexture.needsUpdate=!0,this.character.skinning=this.skinning,this.character.updateGenerator(),this.scene.add(this.character),this.post=new E(c),this.buildMs=performance.now()-d}get drawn(){return Math.min(this.worldDraw.value,this.worldTotal)+this.charTotal}update(e,t,n,r){this.worldDraw.value=Math.max(1,Math.round(this.worldTotal*e.density));let i=e.splatScale*r;this.splatU.spread.value.set(i,i*e.splatAniso,i*e.splatFlat),this.splatU.opacity.value=e.splatOpacity,n.getWorldPosition(this.splatU.camPos.value),n.getWorldDirection(this.splatU.camDir.value);let a=this.spark;a.maxStdDev=e.splatStdDev,a.falloff=e.splatFalloff,a.sortRadial=e.projection===`perspective`,this.character.matrix.copy(t.root),this.character.matrixWorldNeedsUpdate=!0;for(let e=0;e<6;e++)t.bones[e].decompose(this.p,this.q,this.sc),this.skinning.setBoneQuatPos(e,this.q,this.p);this.skinning.updateBones();let o=[e.density,i,e.splatAniso,e.splatFlat,e.splatOpacity,e.ambient,e.shadowStrength,e.lightSteps,e.fog,e.projection,e.fov,this.splatU.camPos.value.toArray().map(e=>e.toFixed(2)).join(),this.splatU.camDir.value.toArray().map(e=>e.toFixed(3)).join(),t.root.elements[12].toFixed(3),t.root.elements[13].toFixed(3),t.root.elements[14].toFixed(3)].join(`|`);(e.wind>0||o!==this.lastKey)&&(this.lastKey=o,this.world.updateVersion()),this.character.updateVersion()}renderScene(e,t,n,r,i){let a=this.post.ensureTarget(n,r,i);e.setRenderTarget(a),e.setClearColor(0,0),e.clear(!0,!0,!0),e.render(this.scene,t),e.setRenderTarget(null)}get busy(){return this.spark.sorting||this.spark.sortDirty}dispose(){this.disposed||(this.disposed=!0,this.scene.remove(this.world,this.character,this.spark),this.world.dispose(),this.character.dispose(),this.skinning.skinTexture.dispose(),this.skinning.boneTexture.dispose(),this.attr.dispose(),this.spark.dispose(),this.post.dispose())}};export{M as SplatRenderer};
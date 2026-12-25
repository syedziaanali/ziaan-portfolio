// A compact WebGL2 renderer: one soft shadow-casting light, a painted sky for
// reflections, vertex-coloured props, textured panels and a skinned character.
import { ortho, lookAt, multiply, add, mul } from './math.js'

const COMMON = `#version 300 es
precision highp float; precision highp sampler2DShadow;
`
const SKIN = `
uniform mat4 uBones[17];
layout(location=4) in uvec4 aJoint; layout(location=5) in vec4 aWeight; layout(location=6) in float aPart;
mat4 skin(){ return uBones[aJoint.x]*aWeight.x+uBones[aJoint.y]*aWeight.y+uBones[aJoint.z]*aWeight.z+uBones[aJoint.w]*aWeight.w; }
`
const vert = (skinned) => COMMON + `
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNor; layout(location=2) in vec4 aCol; layout(location=3) in vec2 aUv;
${skinned ? SKIN : ''}
uniform mat4 uView,uProj,uModel,uLight; 
out vec3 vPos,vNor,vRest,vRestN; out vec4 vCol,vShadow; out vec2 vUv; flat out int vPart;
void main(){
  mat4 m=${skinned ? 'uModel*skin()' : 'uModel'};
  vec4 w=m*vec4(aPos,1.); vPos=w.xyz; vNor=mat3(m)*aNor; vCol=aCol; vUv=aUv; vRest=aPos; vRestN=aNor;
  vPart=${skinned ? 'int(aPart+.5)' : '-1'};
  vShadow=uLight*vec4(w.xyz+normalize(vNor)*.012,1.); gl_Position=uProj*uView*w;
}`
const depthVert = (skinned) => COMMON + `
layout(location=0) in vec3 aPos; ${skinned ? SKIN : ''}
uniform mat4 uModel,uLight;
void main(){ gl_Position=uLight*uModel*${skinned ? 'skin()*' : ''}vec4(aPos,1.); }`
const LIGHT = `
uniform sampler2DShadow uShadow; uniform float uShadowOn,uTexel;
float shadow(vec4 s,float rad){
  if(uShadowOn<.01) return 1.;
  vec3 p=s.xyz*.5+.5; if(p.x<.0||p.y<.0||p.x>1.||p.y>1.||p.z>1.) return 1.;
  float a=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))*6.283,sum=0.;
  for(int i=0;i<TAPS;i++){ float f=(float(i)+.5)/float(TAPS),t=float(i)*2.4+a; sum+=texture(uShadow,vec3(p.xy+vec2(cos(t),sin(t))*sqrt(f)*rad*uTexel,p.z-.0009)); }
  return mix(1.,sum/float(TAPS),uShadowOn);
}`
const frag = (taps) => COMMON + `#define TAPS ${taps}
in vec3 vPos,vNor,vRest,vRestN; in vec4 vCol,vShadow; in vec2 vUv; flat in int vPart;
uniform vec3 uEye,uSun,uSunCol,uSky,uGround; uniform float uAlpha,uTexMix,uEmit,uBlink,uEyeY; uniform vec4 uTint; uniform sampler2D uTex;
out vec4 o; ${LIGHT}
vec3 lin(vec3 c){return pow(c,vec3(2.2));}
vec3 env(vec3 r,float ro){
  vec3 c=mix(uGround,uSky,smoothstep(-.5-ro,.5+ro,r.y));
  float soft=smoothstep(.95-ro*.75,1.,dot(r,normalize(vec3(-.55,.62,.56))));   // key softbox
  float strip=smoothstep(.93-ro*.7,1.,dot(r,normalize(vec3(.92,.30,-.18))));   // rim strip
  return c*.75+uSunCol*(soft*1.1+strip*.7)*(1.-ro*.65);
}
void main(){
  vec3 N=normalize(vNor),V=normalize(uEye-vPos),Ng=normalize(cross(dFdx(vPos),dFdy(vPos))); if(!gl_FrontFacing) N=-N;
  if(dot(Ng,V)<0.) Ng=-Ng; N=normalize(mix(N,Ng,smoothstep(.08,-.15,dot(N,V)))); // folds in stretched cloth keep a sane normal
  vec4 base=vCol; float ro=vCol.a,al=1.; vec3 alb=lin(base.rgb); float sheen=0.,wrap=0.,spec=.04; vec3 sss=vec3(0.);
  if(vPart>=0){
    ro=.62;
    if(vPart==0||vPart==6){ // skin
      ro=.5; wrap=.28; sss=vec3(.20,.05,.02); spec=.032;
      if(vPart==0){
        vec2 q=vec2((vRest.x+.1)/.2,(uEyeY+.06-vRest.y)/.2);
        vec4 f=texture(uTex,q); float k=smoothstep(.12,.42,vRestN.z)*step(0.,vRest.z);
        vec2 e=vec2(abs(vRest.x)-.0315,vRest.y-uEyeY); float eye=1.-smoothstep(.8,1.,length(e/vec2(.0185,.0105)));
        f.rgb=mix(f.rgb,mix(vec3(.62,.42,.31),vec3(.09,.05,.04),smoothstep(-.0035,-.0055,e.y)*step(-.008,e.y)),eye*uBlink);
        alb=mix(alb,lin(f.rgb)*mix(.75,1.,vCol.g/.54),f.a*k); if(eye>.5&&uBlink<.5) ro=.18;
      }
    } else if(vPart==1){ ro=.50; spec=.022; sheen=.02; float s=sin(vRest.x*420.+vRest.y*260.+vRest.z*330.); alb*=.55+.4*s*s; }
    else if(vPart==2){ ro=.85; sheen=.05; }
    else if(vPart==3||vPart==4){ ro=.86; sheen=.09; float t=sin(vRest.x*1500.+vRest.y*1500.)*sin(vRest.y*1500.-vRest.z*1500.); alb*=1.+.05*t; }
    else { ro=.55; }
  } else if(uTexMix>0.){ vec4 t=texture(uTex,vUv); alb=mix(alb,lin(t.rgb/max(t.a,.001)),uTexMix); al=mix(1.,t.a,uTexMix); }
  alb=mix(alb,lin(uTint.rgb),uTint.a);
  float nl=dot(N,uSun),sh=shadow(vShadow,3.2),nv=clamp(dot(N,V),.02,1.);
  float d=max((nl+wrap)/(1.+wrap),0.)*mix(1.,sh,smoothstep(-.1,.15,nl));
  vec3 amb=mix(uGround,uSky,N.y*.5+.5);
  float fill=max(dot(N,normalize(vec3(.6,.15,.7))),0.)*.22;
  vec3 c=alb*(amb*.60+uSunCol*(d*.80+fill))+sss*alb*uSunCol*smoothstep(-.35,.25,nl)*(1.-smoothstep(.25,.8,nl))*sh;
  vec3 H=normalize(V+uSun); float a2=ro*ro*ro*ro+.0005,nh=max(dot(N,H),0.),dd=nh*nh*(a2-1.)+1.;
  float D=a2/(3.14159*dd*dd),G=1./(4.*mix(max(nl,.05)*nv,1.,ro*.5)+.05);
  float F=spec+(1.-spec)*pow(1.-nv,5.)*(1.-ro*.75)*(vPart>=2&&vPart<=4?.3:1.);
  c+=uSunCol*D*G*spec*max(nl,0.)*sh*1.4+env(reflect(-V,N),ro)*F*(1.-ro*.45);
  c+=sheen*pow(1.-nv,3.)*uSky;
  c=mix(c,alb*1.02,uEmit); c=mix(c,vec3(1.)-exp(-c*1.25),smoothstep(.55,1.3,max(c.r,max(c.g,c.b))));
  c=pow(max(c,0.),vec3(1./2.2)); al*=uAlpha; o=vec4(c*al,al);
}`
const groundFrag = (taps) => COMMON + `#define TAPS ${taps}
in vec3 vPos; in vec4 vShadow; uniform vec3 uShadeCol; uniform float uAlpha; uniform vec3 uCentre; out vec4 o; ${LIGHT}
void main(){ float s=1.-shadow(vShadow,7.); float a=s*uAlpha*(1.-smoothstep(4.,8.5,distance(vPos.xz,uCentre.xz))); o=vec4(uShadeCol*a,a); }`

export class Renderer {
  constructor(canvas, { shadowSize = 2048, taps = 16 } = {}) {
    const gl = this.gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'high-performance' })
    if (!gl) throw new Error('WebGL2 unavailable')
    this.canvas = canvas
    this.main = this.program(vert(false), frag(taps)); this.skinned = this.program(vert(true), frag(taps))
    this.depth = this.program(depthVert(false), COMMON + 'void main(){}'); this.depthSkin = this.program(depthVert(true), COMMON + 'void main(){}')
    this.ground = this.program(vert(false), groundFrag(taps))
    this.size = shadowSize
    const t = this.shadowTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t)
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, shadowSize, shadowSize)
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v)
    this.fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0); gl.drawBuffers([gl.NONE]); gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    this.white = this.texture(null)
    this.groundMesh = this.mesh({ pos: new Float32Array([-12, 0, -12, -12, 0, 12, 12, 0, -12, 12, 0, 12]), nor: new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0]), col: new Uint8Array(16), idx: new Uint32Array([0, 1, 2, 2, 1, 3]) })
  }
  program(vs, fs) {
    const gl = this.gl, p = gl.createProgram()
    for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh)
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh))
      gl.attachShader(p, sh)
    }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p))
    const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const name = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[name] = gl.getUniformLocation(p, name) }
    return { p, u }
  }
  mesh(g) {
    const gl = this.gl, vao = gl.createVertexArray(); gl.bindVertexArray(vao)
    const attr = (loc, data, n, type, normalised, int) => {
      if (!data) return
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); gl.enableVertexAttribArray(loc)
      int ? gl.vertexAttribIPointer(loc, n, type, 0, 0) : gl.vertexAttribPointer(loc, n, type, normalised, 0, 0)
    }
    attr(0, g.pos, 3, gl.FLOAT); attr(1, g.nor, 3, gl.FLOAT); attr(2, g.col, 4, gl.UNSIGNED_BYTE, true); attr(3, g.uv, 2, gl.FLOAT)
    attr(4, g.joint, 4, gl.UNSIGNED_BYTE, false, true); attr(5, g.weight, 4, gl.UNSIGNED_BYTE, true); attr(6, g.part, 1, gl.UNSIGNED_BYTE, false)
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, g.idx, gl.STATIC_DRAW); gl.bindVertexArray(null)
    return { vao, n: g.idx.length, type: g.idx instanceof Uint16Array ? gl.UNSIGNED_SHORT : gl.UNSIGNED_INT, skin: !!g.joint }
  }
  texture(src, flip = true) {
    const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t)
    if (src) {
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, flip); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.generateMipmap(gl.TEXTURE_2D)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
      const e = gl.getExtension('EXT_texture_filter_anisotropic'); if (e) gl.texParameteri(gl.TEXTURE_2D, e.TEXTURE_MAX_ANISOTROPY_EXT, 8)
    } else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]))
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    return t
  }
  // items: { mesh, model, tex?, texMix?, alpha?, emit?, tint?, bones?, cast?, blink?, eyeY? }
  render(items, cam, env) {
    const gl = this.gl, L = multiply(ortho(env.span, .1, 30), lookAt(add(env.centre, mul(env.sun, 14)), env.centre))
    const draw = (m) => { gl.bindVertexArray(m.vao); gl.drawElements(gl.TRIANGLES, m.n, m.type, 0) }
    gl.enable(gl.DEPTH_TEST)
    if (env.shadow > .01) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo); gl.viewport(0, 0, this.size, this.size); gl.clear(gl.DEPTH_BUFFER_BIT); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT)
      gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2)
      for (const it of items) {
        if (it.cast === false || (it.alpha ?? 1) < .5) continue
        const P = it.bones ? this.depthSkin : this.depth; gl.useProgram(P.p)
        gl.uniformMatrix4fv(P.u.uLight, false, L); gl.uniformMatrix4fv(P.u.uModel, false, it.model); if (it.bones) gl.uniformMatrix4fv(P.u.uBones, false, it.bones)
        draw(it.mesh)
      }
      gl.disable(gl.POLYGON_OFFSET_FILL); gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    }
    gl.viewport(0, 0, this.canvas.width, this.canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.shadowTex); gl.activeTexture(gl.TEXTURE0)
    const common = (P) => {
      gl.useProgram(P.p); const u = P.u
      gl.uniformMatrix4fv(u.uView, false, cam.view); gl.uniformMatrix4fv(u.uProj, false, cam.proj); gl.uniformMatrix4fv(u.uLight, false, L)
      gl.uniform3fv(u.uEye ?? null, cam.eye); gl.uniform3fv(u.uSun ?? null, env.sun); gl.uniform3fv(u.uSunCol ?? null, env.sunCol); gl.uniform3fv(u.uSky ?? null, env.sky); gl.uniform3fv(u.uGround ?? null, env.ground)
      gl.uniform1i(u.uShadow, 1); gl.uniform1i(u.uTex ?? null, 0); gl.uniform1f(u.uShadowOn, env.shadow); gl.uniform1f(u.uTexel, 1 / this.size * (this.size / 1024))
    }
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    if (env.shadow > .01) {
      common(this.ground); gl.depthMask(false); const u = this.ground.u
      gl.uniformMatrix4fv(u.uModel, false, new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, env.centre[0], 0, env.centre[2], 1]))
      gl.uniform3fv(u.uShadeCol, env.shade); gl.uniform1f(u.uAlpha, env.shadeAlpha); gl.uniform3fv(u.uCentre, env.centre); draw(this.groundMesh)
    }
    const pass = (list, P) => {
      if (!list.length) return
      common(P); const u = P.u
      for (const it of list) {
        gl.depthMask(!it.decal && (it.alpha ?? 1) > .5)
        gl.uniformMatrix4fv(u.uModel, false, it.model); if (it.bones) gl.uniformMatrix4fv(u.uBones, false, it.bones)
        gl.uniform1f(u.uAlpha, it.alpha ?? 1); gl.uniform1f(u.uTexMix, it.tex && !it.bones ? it.texMix ?? 1 : 0); gl.uniform1f(u.uEmit, it.emit ?? 0); gl.uniform4fv(u.uTint, it.tint ?? [0, 0, 0, 0])
        gl.uniform1f(u.uBlink ?? null, it.blink ?? 0); gl.uniform1f(u.uEyeY ?? null, it.eyeY ?? 0)
        gl.bindTexture(gl.TEXTURE_2D, it.tex || this.white); draw(it.mesh)
      }
    }
    pass(items.filter((i) => i.bones), this.skinned)
    pass(items.filter((i) => !i.bones && !i.decal), this.main)
    pass(items.filter((i) => i.decal), this.main)
    gl.depthMask(true)
  }
}

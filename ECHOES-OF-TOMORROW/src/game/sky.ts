import * as THREE from 'three'

// Camera-centred sky dome. One draw call, no image downloads.
export function addSky(scene:THREE.Scene){
  const sky=new THREE.Mesh(new THREE.SphereGeometry(155,36,24),new THREE.ShaderMaterial({
    side:THREE.BackSide,depthWrite:false,
    vertexShader:`varying vec3 d; void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 d;
    float hash(vec2 p){return fract(sin(dot(p, vec2(41.3,289.1)))*43758.54);}
    float mist(vec2 p){
      vec2 a=floor(p),b=fract(p);b=b*b*(3.-2.*b);
      return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),mix(hash(a+vec2(0,1)),hash(a+1.),b.x),b.y);
    }
    void main(){
      vec3 v=normalize(d);
      float h=max(v.y,0.);
      vec3 c=mix(vec3(.032,.048,.14),vec3(.51,.32,.61),exp(-h*6.));
      float r=length(v-normalize(vec3(.14,.24,-1.)));
      c+=vec3(.52,.31,.21)*exp(-7.*r);
      c=mix(c,vec3(1.,.86,.76),1.-smoothstep(.076,.077,r));
      vec2 uv=v.xz/(h+.09)*vec2(1.2,2.7);
      float a=mist(uv)*.53+mist(uv*2.2)*.25+mist(uv*4.6)*.14+mist(uv*9.7)*.08;
      vec3 dust=mix(vec3(.16,.135,.26),vec3(.95,.51,.33),exp(-4.*r));
      c=mix(c,dust,smoothstep(.4,.73,a)*.68);
      c+=vec3(.43,.19,.08)*exp(-h*11.);
      vec2 grid=v.xy*215.;
      float star=step(.987,fract(sin(dot(floor(grid),vec2(72.1,15.7)))*4375.1));
      c+=star*(1.-smoothstep(.02,.23,length(fract(grid)-.5)))*smoothstep(.04,.5,h);
      gl_FragColor=vec4(c,1.);
    }`
  }))
  sky.renderOrder=-1
  scene.add(sky)
  return sky
}

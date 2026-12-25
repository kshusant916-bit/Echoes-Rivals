import * as T from 'three'
import {Reflector} from 'three/addons/objects/Reflector.js'

// One reduced resolution planar capture. Break up the image in world space
// so the puddles stay on the road when the camera turns.
export function wetStreet(scene:T.Scene){
  const sheet=new Reflector(new T.PlaneGeometry(1,1),{textureWidth:544,textureHeight:320,multisample:0,clipBias:.002})
  const m=sheet.material as T.ShaderMaterial
  m.transparent=true;m.depthWrite=false
  m.uniforms.clock={value:0}
  m.vertexShader=`uniform mat4 textureMatrix;
    varying vec4 uvR; varying vec3 world;
    void main(){
      world=(modelMatrix*vec4(position,1.)).xyz;
      uvR=textureMatrix*vec4(position,1.);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`
  m.fragmentShader=`uniform sampler2D tDiffuse;
    varying vec4 uvR; varying vec3 world;uniform float clock;
    float hash(vec2 a){
      vec3 b=fract(a.xyx*vec3(.1031,.103,.0973));
      b+=dot(b,b.yzx+33.33);return fract((b.x+b.y)*b.z);
    }
    float noise(vec2 p){
      vec2 a=floor(p),b=fract(p); b=b*b*(3.-2.*b);
      return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),mix(hash(a+vec2(0,1)),hash(a+1.),b.x),b.y);
    }
    void main(){
      vec2 p=world.xz;
      float wet=smoothstep(.27,.72,.64*noise(p*.83)+.24*noise(p*3.8)+.12*noise(p*19.));
      float grit=noise(p*vec2(19.,74.))-.5;
      vec2 uv=uvR.xy/uvR.w;
      uv+=vec2(grit*.011,(grit+.4*sin(p.y*73.+clock))*(.043-.031*wet));
      vec2 d=vec2(.001,.007-.005*wet);
      vec3 col=texture2D(tDiffuse,uv).rgb*.4+
        .21*(texture2D(tDiffuse,uv+d).rgb+texture2D(tDiffuse,uv-d).rgb)+
        .09*(texture2D(tDiffuse,uv+d*3.).rgb+texture2D(tDiffuse,uv-d*3.).rgb);
      float glancing=1.-abs(normalize(cameraPosition-world).y);
      gl_FragColor=vec4(col*1.34,(.17+wet*.37+.14*grit)*(.53+glancing));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
  sheet.rotation.x=-Math.PI/2
  sheet.renderOrder=-3
  scene.add(sheet)
  const sizes=[[15,112,-30,.016],[12,150,0,.045],[27,61,-3,.009],[26,81,-124,.009],[17.6,86,-17,.014]]
  return (mode:number,time:number,enabled:boolean)=>{
    sheet.visible=enabled
    if(!enabled)return
    const [w,h,z,y]=sizes[mode]
    sheet.scale.set(w,h,1);sheet.position.set(0,y,z)
    m.uniforms.clock.value=time*3
  }
}

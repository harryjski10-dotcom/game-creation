import type { Camera } from '@babylonjs/core/Cameras/camera';
import { Effect } from '@babylonjs/core/Materials/effect';
import { Texture } from '@babylonjs/core/Materials/Textures/texture';
import { PostProcess } from '@babylonjs/core/PostProcesses/postProcess';
import type { Mode } from './graphics';

// Work at scene resolution. Ink the darker side of strong edges so highlights
// stay readable on a small moving character.
Effect.ShadersStore.ashPixelFragmentShader = `
precision highp float;
varying vec2 vUV;
uniform sampler2D textureSampler;
uniform vec2 pixel;
uniform float levels;
float lightness(vec3 c) { return dot(c,vec3(.26,.63,.11)); }
float sampleLight(vec2 offset) {
  return lightness(texture2D(textureSampler, vUV+offset).rgb);
}
void main(){
  vec3 rgb=texture2D(textureSampler,vUV).rgb;
  float l=lightness(rgb);
  float neighbor=max(max(sampleLight(vec2(pixel.x,0.)),sampleLight(-vec2(pixel.x,0.))),
                     max(sampleLight(vec2(0.,pixel.y)),sampleLight(-vec2(0.,pixel.y))));
  float ink=smoothstep(.21,.55,neighbor-l);
  vec3 color=mix(vec3(l),rgb,1.035);
  // Warm illuminated stone/metal, cooler open shadows. Keep highlights controlled.
  color+=vec3(.030,.013,-.019)*smoothstep(.35,.85,l);
  color+=vec3(.005,.014,.032)*(1.0-smoothstep(.05,.51,l));
  color=mix(color,color*color*(3.-2.*color),.15);
  float edgeShade=smoothstep(.34,.74,length((vUV-.5)*vec2(1.,.85)));
  color*=1.0-edgeShade*.065;
  color=floor(clamp(color,0.0,1.0)*levels+.5)/levels;
  gl_FragColor=vec4(mix(color,vec3(.042,.055,.105),ink*.16),1.0);
}`;

export function pixelPass(camera: Camera) {
  const pass = new PostProcess('Forged colour', 'ashPixel', ['pixel','levels'], null, 1,
    camera, Texture.NEAREST_SAMPLINGMODE);
  let mode:Mode='Retro';
  pass.onApply=effect=>{
    effect.setFloat2('pixel',1/pass.width,1/pass.height);
    effect.setFloat('levels',56);
  };
  return (next:Mode)=>{
    if(next===mode)return;
    if(next!=='Retro'&&mode==='Retro')camera.detachPostProcess(pass);
    else if(next==='Retro'&&mode!=='Retro')camera.attachPostProcess(pass);
    mode=next;
  };
}

// 公共渲染核心：写实孪生管线（沿用正片 v04/v05 调好的设置）。全画布渲染，交互和录制共用。
// ACES 色调映射、软阴影、4× 多重采样、GTAO 环境光遮蔽、只给自发光部件的辉光、最后调色（S 曲线、轻微降饱和、暗角、确定性细颗粒）。
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { industrialEnv } from './materials.js';

export function createRenderer(canvas, W, H, opts = {}) {   // opts: { grain, vig, exposure } — the demo page turns grain off (it costs bitrate on the platform and reads as blur)
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = opts.exposure ?? 0.95;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const pmrem = new THREE.PMREMGenerator(renderer), hall = industrialEnv(pmrem);
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }));
  composer.setPixelRatio(1); composer.setSize(W, H);
  const cam0 = new THREE.PerspectiveCamera(), sc0 = new THREE.Scene();
  const rp = new RenderPass(sc0, cam0); composer.addPass(rp);
  const gtao = new GTAOPass(sc0, cam0, W, H); gtao.output = GTAOPass.OUTPUT.Default; gtao.blendIntensity = 1.0;
  gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 16 }); composer.addPass(gtao);
  const bloom = new UnrealBloomPass(new THREE.Vector2(W, H), 0.1, 0.3, 6.0); composer.addPass(bloom);
  composer.addPass(new OutputPass());
  const grade = new ShaderPass({ uniforms: { tDiffuse: { value: null }, seed: { value: 0 }, vig: { value: opts.vig ?? 0.22 }, grain: { value: opts.grain ?? 0.014 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float seed, vig, grain; varying vec2 vUv;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + seed) * 43758.5453); }
      void main(){ vec3 c = texture2D(tDiffuse, vUv).rgb; float l = dot(c, vec3(0.299, 0.587, 0.114));
        c = mix(vec3(l), c, 0.92); c = c * c * (3.0 - 2.0 * c) * 0.32 + c * 0.68;
        vec2 q = vUv - 0.5; c *= 1.0 - vig * smoothstep(0.38, 0.9, length(q * vec2(1.0, 1.0)));
        c += (h(vUv * 1000.0) - 0.5) * grain; gl_FragColor = vec4(c, 1.0); }` });
  composer.addPass(grade);

  function render(scene, camera, { ao = true, aoRadius = null, frame = 0 } = {}) {
    rp.scene = scene; rp.camera = camera; gtao.scene = scene; gtao.camera = camera; gtao.enabled = !!ao;
    if (ao) { const r = aoRadius ?? 0.6; gtao.updateGtaoMaterial({ radius: r, distanceExponent: 1.2, thickness: r, scale: 1.0, samples: 16, distanceFallOff: 1.0 }); }
    grade.uniforms.seed.value = 0.731;   // fixed grain pattern: per-frame grain read as flicker
    composer.render();
  }
  function resize(w, h) { renderer.setSize(w, h, false); composer.setSize(w, h); gtao.setSize(w, h); bloom.setSize(w, h); }
  return { renderer, composer, pmrem, hall, render, resize };
}

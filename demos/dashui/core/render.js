// 公共渲染核心：支持实时交互极速直出（60FPS）与离线录屏电影管线（?capture=1）双模式。
// 实时模式：NeutralToneMapping + 关闭 preserveDrawingBuffer + 直出原生 MSAA（可选精细档开启半分辨率 GTAO），彻底消除每帧重建 GTAO 导致的卡顿。
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { industrialEnv } from './materials.js';

export function createRenderer(canvas, W, H, opts = {}) {
  const capture = !!opts.capture;
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: capture, // 仅离线录屏开启，实时模式关闭以释放 GPU 双缓冲性能
  });
  renderer.setPixelRatio(1);
  renderer.setSize(W, H, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = opts.exposure ?? 0.90;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const pmrem = new THREE.PMREMGenerator(renderer);
  const hall = industrialEnv(pmrem);

  // 延迟按需初始化重型后处理链（实时均衡/流畅档零显存占用、零全屏额外 Pass）
  let composer = null, rp = null, gtao = null, bloom = null, grade = null;
  let lastAoRadius = -1;
  let quality = capture ? 'high' : (opts.quality ?? 'balanced'); // 'fast' | 'balanced' | 'high'

  function ensureComposer(w, h) {
    if (composer) return;
    composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: capture ? 4 : 2 }));
    composer.setPixelRatio(1);
    composer.setSize(w, h);
    const cam0 = new THREE.PerspectiveCamera(), sc0 = new THREE.Scene();
    rp = new RenderPass(sc0, cam0);
    composer.addPass(rp);
    const aoW = capture ? w : Math.max(256, Math.floor(w * 0.5));
    const aoH = capture ? h : Math.max(256, Math.floor(h * 0.5));
    gtao = new GTAOPass(sc0, cam0, aoW, aoH);
    gtao.output = GTAOPass.OUTPUT.Default;
    gtao.blendIntensity = 0.85;
    gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: capture ? 16 : 8 });
    composer.addPass(gtao);
    bloom = new UnrealBloomPass(new THREE.Vector2(w, h), 0.1, 0.3, 6.0);
    composer.addPass(bloom);
    composer.addPass(new OutputPass());
    grade = new ShaderPass({
      uniforms: { tDiffuse: { value: null }, seed: { value: 0.731 }, vig: { value: opts.vig ?? 0.08 }, grain: { value: opts.grain ?? 0 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `uniform sampler2D tDiffuse; uniform float seed, vig, grain; varying vec2 vUv;
        float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + seed) * 43758.5453); }
        void main(){ vec3 c = texture2D(tDiffuse, vUv).rgb; float l = dot(c, vec3(0.299, 0.587, 0.114));
          c = mix(vec3(l), c, 0.94); c = c * c * (3.0 - 2.0 * c) * 0.24 + c * 0.76;
          vec2 q = vUv - 0.5; c *= 1.0 - vig * smoothstep(0.38, 0.9, length(q));
          c += (h(vUv * 1000.0) - 0.5) * grain; gl_FragColor = vec4(c, 1.0); }`
    });
    composer.addPass(grade);
  }

  let curW = W, curH = H;
  if (capture) ensureComposer(W, H);

  function render(scene, camera, { ao = true, aoRadius = null } = {}) {
    if (quality !== 'high') {
      // 实时交互直出路径：零后处理 Pass，60FPS 满帧
      renderer.render(scene, camera);
      return;
    }
    ensureComposer(curW, curH);
    rp.scene = scene; rp.camera = camera;
    gtao.scene = scene; gtao.camera = camera;
    gtao.enabled = !!ao;
    if (ao) {
      const r = Math.round((aoRadius ?? 0.6) * 20) / 20;
      if (Math.abs(r - lastAoRadius) > 0.01) {
        lastAoRadius = r;
        gtao.updateGtaoMaterial({ radius: r, distanceExponent: 1.2, thickness: r, scale: 1.0, samples: capture ? 16 : 8, distanceFallOff: 1.0 });
      }
    }
    composer.render();
  }

  function resize(w, h) {
    curW = Math.max(1, Math.round(w));
    curH = Math.max(1, Math.round(h));
    renderer.setSize(curW, curH, false);
    if (composer) {
      composer.setSize(curW, curH);
      gtao.setSize(capture ? curW : Math.max(256, Math.floor(curW * 0.5)), capture ? curH : Math.max(256, Math.floor(curH * 0.5)));
      bloom.setSize(curW, curH);
    }
  }

  function setQuality(q) {
    quality = q;
    renderer.shadowMap.enabled = q !== 'fast';
  }

  return { renderer, get composer() { return composer; }, pmrem, hall, render, resize, setQuality, getQuality: () => quality };
}

// From the drawn scene to the screen: smooth edges, glow, tone and colour, in as few full-screen steps as possible.
// Full-screen steps are what an integrated graphics chip is slowest at. three's EffectComposer drew the glow back into the
// smooth-edge (multisampled) picture, which costs that picture twice; here the glow is added in the last step instead.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputShader } from 'three/addons/shaders/OutputShader.js';

// three's glow, up to the point where it would be blended over the picture: it is left in its own small texture
class Glow extends UnrealBloomPass {
  draw(renderer, picture) {
    const q = this._fsQuad,
      pass = (material, target) => {
        q.material = material;
        renderer.setRenderTarget(target);
        q.render(renderer);
      };
    this.highPassUniforms.tDiffuse.value = picture;
    this.highPassUniforms.luminosityThreshold.value = this.threshold;
    pass(this.materialHighPassFilter, this.renderTargetBright);
    let from = this.renderTargetBright;
    for (let i = 0; i < this.nMips; i++) {
      const m = this.separableBlurMaterials[i],
        u = m.uniforms;
      u.colorTexture.value = from.texture;
      u.direction.value = UnrealBloomPass.BlurDirectionX;
      pass(m, this.renderTargetsHorizontal[i]);
      u.colorTexture.value = this.renderTargetsHorizontal[i].texture;
      u.direction.value = UnrealBloomPass.BlurDirectionY;
      from = this.renderTargetsVertical[i];
      pass(m, from);
    }
    const c = this.compositeMaterial.uniforms;
    c.bloomStrength.value = this.strength;
    c.bloomRadius.value = this.radius;
    c.bloomTintColors.value = this.bloomTintColors;
    pass(this.compositeMaterial, this.renderTargetsHorizontal[0]);
    return this.renderTargetsHorizontal[0].texture;
  }
}

export function makePost(renderer, scene, cam) {
  const picture = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 }),
    glow = new Glow(new THREE.Vector2(256, 256), 0.2, 0.45, 1.15),
    dark = new THREE.DataTexture(new Uint8Array(4), 1, 1), // stands in for the glow when it is off
    out = new THREE.RawShaderMaterial({
      name: 'Output',
      uniforms: {
        ...THREE.UniformsUtils.clone(OutputShader.uniforms),
        tGlow: { value: dark },
      },
      vertexShader: OutputShader.vertexShader,
      fragmentShader: OutputShader.fragmentShader
        .replace('uniform sampler2D tDiffuse;', 'uniform sampler2D tDiffuse, tGlow;')
        .replace(
          'texture2D( tDiffuse, vUv );',
          'texture2D( tDiffuse, vUv ) + texture2D( tGlow, vUv );',
        ),
      defines: { SRGB_TRANSFER: '', NEUTRAL_TONE_MAPPING: '' }, // as set on the renderer in core.js
      depthTest: false,
      depthWrite: false,
    }),
    quad = new FullScreenQuad(out);
  dark.needsUpdate = true;
  let w = 1,
    h = 1;
  const post = {
    glow: true,
    picture,
    // every quality draws the scene into the same kind of picture, so changing quality never builds a shader
    render() {
      renderer.setRenderTarget(picture);
      renderer.render(scene, cam);
      const auto = renderer.autoClear;
      renderer.autoClear = false;
      out.uniforms.tDiffuse.value = picture.texture;
      out.uniforms.tGlow.value = post.glow ? glow.draw(renderer, picture.texture) : dark;
      out.uniforms.toneMappingExposure.value = renderer.toneMappingExposure;
      renderer.setRenderTarget(null);
      quad.render(renderer);
      renderer.autoClear = auto;
    },
    setSize(a, b) {
      if (a === w && b === h) return;
      w = a;
      h = b;
      picture.setSize(w, h);
      glow.setSize(w, h);
    },
    // how smooth edges are: 4 or 2 samples a pixel, or 0 for none
    setSamples(n) {
      if (picture.samples === n) return;
      picture.dispose();
      picture.samples = n;
    },
  };
  return post;
}

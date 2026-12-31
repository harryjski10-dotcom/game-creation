import type { Engine } from '@babylonjs/core/Engines/engine';
import { Scene } from '@babylonjs/core/scene';
import { ArcRotateCamera } from '@babylonjs/core/Cameras/arcRotateCamera';
import { Color3, Color4 } from '@babylonjs/core/Maths/math.color';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight';
import { DirectionalLight } from '@babylonjs/core/Lights/directionalLight';
import { CreateGround } from '@babylonjs/core/Meshes/Builders/groundBuilder';
import { CreateBox } from '@babylonjs/core/Meshes/Builders/boxBuilder';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import '@babylonjs/core/Rendering/depthRendererSceneComponent';
import '@babylonjs/core/Lights/Shadows/shadowGeneratorSceneComponent';
import { ShadowGenerator } from '@babylonjs/core/Lights/Shadows/shadowGenerator';

export function createSmokeScene(engine: Engine) {
  const scene = new Scene(engine);
  scene.clearColor = new Color4(0.047, 0.065, 0.054, 1);
  const camera = new ArcRotateCamera('technical-camera', -Math.PI / 2.6, Math.PI / 3.1, 9, new Vector3(0, 0.75, 0), scene);
  camera.minZ = 0.1;
  scene.activeCamera = camera;

  const sky = new HemisphericLight('ambient', new Vector3(0, 1, 0), scene);
  sky.intensity = 0.55;
  const key = new DirectionalLight('key', new Vector3(-0.65, -1, 0.55), scene);
  key.position.set(4, 7, -3);
  key.intensity = 1.5;
  key.diffuse = Color3.FromHexString('#FFD7A0');

  const ground = CreateGround('test-ground', { width: 13, height: 13, subdivisions: 1 }, scene);
  const groundMaterial = new StandardMaterial('test-ground-mat', scene);
  groundMaterial.diffuseColor = Color3.FromHexString('#52634A');
  groundMaterial.specularColor = Color3.Black();
  ground.material = groundMaterial;
  ground.receiveShadows = true;

  const specimen = CreateBox('technical-sample', { size: 1.65 }, scene);
  specimen.position.y = 0.85;
  const specimenMaterial = new StandardMaterial('test-mat', scene);
  specimenMaterial.diffuseColor = Color3.FromHexString('#C49A55');
  specimenMaterial.specularColor = new Color3(0.22, 0.15, 0.08);
  specimen.material = specimenMaterial;

  const shadows = new ShadowGenerator(512, key);
  shadows.addShadowCaster(specimen);
  shadows.usePercentageCloserFiltering = true;
  return {
    scene,
    update(dt: number) { specimen.rotation.y += dt * 0.55; },
  };
}

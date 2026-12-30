import './styles/main.css';
import {devLab} from './ui/dev-lab';
import { GameRuntime } from './rendering/runtime';
import { createStatus } from './ui/status';

const hooks = createStatus();
const canvas = document.querySelector<HTMLCanvasElement>('#game-canvas');
let runtime: GameRuntime | undefined;

try {
  if(new URLSearchParams(location.search).get('test')==='dev')devLab(document.querySelector<HTMLElement>('#app')!);
  else {
  if (!canvas) throw new Error('Game canvas was not found.');
  runtime = new GameRuntime(canvas, hooks);
  runtime.start();
  if(new URLSearchParams(location.search).has('test')){const a=document.createElement('a');a.href='?test=dev';a.id='back-to-lab';a.textContent='← Dev Lab';document.querySelector('#app')!.append(a)}
  }
} catch (error) {
  runtime?.dispose();
  hooks.error(error instanceof Error ? error.message : 'The renderer could not be started.');
}
if (import.meta.hot) {
  import.meta.hot.dispose(() => runtime?.dispose());
}

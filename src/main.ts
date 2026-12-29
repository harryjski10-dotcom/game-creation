import './styles/main.css';
import { GameRuntime } from './rendering/runtime';
import { createStatus } from './ui/status';

const hooks = createStatus();
const canvas = document.querySelector<HTMLCanvasElement>('#game-canvas');
let runtime: GameRuntime | undefined;

try {
  if (!canvas) throw new Error('Game canvas was not found.');
  runtime = new GameRuntime(canvas, hooks);
  runtime.start();
} catch (error) {
  runtime?.dispose();
  hooks.error(error instanceof Error ? error.message : 'The renderer could not be started.');
}
if (import.meta.hot) {
  import.meta.hot.dispose(() => runtime?.dispose());
}

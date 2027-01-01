import './styles/embers.css';
import './styles/main.css';
import './styles/fonts.css';
import './styles/dev-lab.css';
import {devLab} from './ui/dev-lab';
import type {GameRuntime} from './rendering/runtime';
import {createStatus} from './ui/status';

let runtime:GameRuntime|undefined;
let disposed=false;

async function start(){
  const hooks=createStatus();
  try{
    const query=new URLSearchParams(location.search);
    const app=document.querySelector<HTMLElement>('#app')!;
    if(query.get('test')==='dev'){
      // The navigation-only Developer Lab needs no WebGL, engine or world assets.
      devLab(app);
      return;
    }
    const canvas=document.querySelector<HTMLCanvasElement>('#game-canvas');
    if(!canvas)throw new Error('Game canvas was not found.');
    const {GameRuntime}=await import('./rendering/runtime');
    if(disposed)return;
    runtime=new GameRuntime(canvas,hooks);
    runtime.start();
    if(query.has('test')){
      const link=document.createElement('a');
      link.href='?test=dev';link.id='back-to-lab';link.textContent='← Dev Lab';app.append(link);
    }
  }catch(error){
    if(disposed)return;
    runtime?.dispose();
    hooks.error(error instanceof Error?error.message:'The renderer could not be started.');
  }
}
void start();

if(import.meta.hot){
  import.meta.hot.dispose(()=>{disposed=true;runtime?.dispose()});
}

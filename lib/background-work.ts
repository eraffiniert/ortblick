import {AsyncLocalStorage} from 'node:async_hooks';
type Defer=(work:Promise<unknown>)=>void;
const context=new AsyncLocalStorage<Defer|undefined>();
export const withBackgroundWork=<T>(defer:Defer,action:()=>T):T=>context.run(defer,action);
export function deferWork(work:Promise<unknown>){const defer=context.getStore();if(!defer)return false;defer(work);return true;}
export const canDeferWork=()=>!!context.getStore();
export const withoutBackgroundWork=<T>(action:()=>T):T=>context.run(undefined,action);

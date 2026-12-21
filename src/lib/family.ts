import { useSyncExternalStore } from 'react'
// Set to the verified deployment origin after provisioning. Never accept URLs from backups.
const endpoint = 'https://alpen1.pantakan92.workers.dev'
let pass = ''
const listeners = new Set<()=>void>()
export function useFamily(){
  return useSyncExternalStore(fn=>{listeners.add(fn);return ()=>listeners.delete(fn)},()=>!!pass)
}
export const provisioned = Boolean(endpoint)
export function logout(){pass='';listeners.forEach(fn=>fn())}
async function call(path:string,secret:string,data:unknown,signal?:AbortSignal){
  if(!endpoint || !secret) throw new Error('Offline')
  const response=await fetch(endpoint+path,{method:'POST',redirect:'error',credentials:'omit',cache:'no-store',signal,
    headers:{Authorization:'Bearer '+secret,'Content-Type':'application/json'},body:JSON.stringify(data)})
  if(!response.ok)throw Object.assign(new Error('AI unavailable'),{status:response.status})
  return response.json()
}
export async function login(value:string){
  if((await call('/login',value,{},AbortSignal.timeout(10000))).ok!==true)throw new Error()
  pass=value;listeners.forEach(fn=>fn())
}
export const askFamily=(data:unknown,signal?:AbortSignal)=>call('/ask',pass,data,signal)

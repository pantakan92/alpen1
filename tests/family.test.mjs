import test from 'node:test'
import assert from 'node:assert/strict'
import worker,{Quota} from '../worker/index.mjs'
const pass='test-family-code-for-testing-only'
const env={OPENROUTER_API_KEY:'fixture',FAMILY_PASS_1:pass,QUOTA:{idFromName:x=>x,get:()=>({fetch:async()=>new Response(null,{status:204})})}}
const body={mode:'quick',messages:[{role:'user',content:'test'}],context:'trip'}
const ask=(token=pass,data=body,origin='https://pantakan92.github.io')=>worker.fetch(new Request('https://example.org/ask',{method:'POST',headers:{Origin:origin,Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(data)}),env)
test('reject unknown member, wrong origin, model override and invalid roles',async()=>{
 assert.equal((await ask('bad')).status,401)
 assert.equal((await ask(pass,body,'https://example.org')).status,403)
 assert.equal((await ask(pass,{...body,mode:'other'})).status,400)
 assert.equal((await ask(pass,{...body,messages:[{role:'system',content:'test'}]})).status,400)
})
test('authenticated request uses fixed model and keeps key on worker',async t=>{
 t.mock.method(globalThis,'fetch',async(url,init)=>{
  assert.equal(url,'https://openrouter.ai/api/v1/chat/completions')
  assert.equal(init.headers.Authorization,'Bearer fixture')
  assert.ok(!init.body.includes(pass))
  assert.equal(JSON.parse(init.body).model,'openai/gpt-4.1-mini')
  return Response.json({choices:[{message:{content:'ok'}}]})
 })
 assert.deepEqual(await (await ask()).json(),{text:'ok',web:false})
})
test('rolling limits apply per object',async()=>{
 let times=[]
 const quota=new Quota({storage:{transaction:fn=>fn({get:()=>times,put:(_,v)=>{times=v}})}})
 for(let i=0;i<10;i++)assert.equal((await quota.fetch()).status,204)
 assert.equal((await quota.fetch()).status,429)
 times=Array(60).fill(Date.now()-120000)
 assert.equal((await quota.fetch()).status,429)
})
test('health reports configuration without returning secrets',async()=>{
 const check=async e=>(await worker.fetch(new Request('https://example.org/health'),e)).json()
 assert.deepEqual(await check(env),{service:'alpen-ai',version:1,ready:true})
 assert.equal((await check({})).ready,false)
})

// Runs a reader's JavaScript in a dedicated worker: no DOM, no storage, and its own CSP
// (connect-src 'none'), so code can neither touch the page nor reach the network.
// The page terminates the worker on timeout, which also stops infinite loops.
const show=value=>{
 if(typeof value==='string')return value
 try{const json=JSON.stringify(value);return json===undefined?String(value):json}catch{return String(value)}
}
self.onmessage=async event=>{
 const write=(...args)=>self.postMessage({type:'out',text:args.map(show).join(' ')})
 const fail=(...args)=>self.postMessage({type:'err',text:args.map(show).join(' ')})
 const sandboxConsole={log:write,info:write,warn:fail,error:fail}
 try{
  const AsyncFunction=Object.getPrototypeOf(async function(){}).constructor
  await new AsyncFunction('console',String(event.data?.code??''))(sandboxConsole)
  self.postMessage({type:'done'})
 }catch(error){
  self.postMessage({type:'error',text:error&&error.name?`${error.name}: ${error.message}`:String(error)})
 }
}

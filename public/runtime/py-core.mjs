// Shared by the browser worker and the Node test: run code on a loaded Pyodide, one line of output at a time.
export async function runPython(pyodide,code,write,writeError=write){
 pyodide.setStdout({batched:write})
 pyodide.setStderr({batched:writeError})
 // A fresh namespace per run, so one example's variables never leak into the next.
 const globals=pyodide.toPy({})
 try{await pyodide.runPythonAsync(String(code??''),{globals})}
 finally{globals.destroy()}
}

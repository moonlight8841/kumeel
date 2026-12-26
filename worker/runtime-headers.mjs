// Code runners need eval/WebAssembly, which the site-wide CSP forbids. Only these worker
// scripts get it, each with the narrowest policy that works.
const base="default-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"
const policies={
 '/runtime/js-runner.js':`${base}; script-src 'self' 'unsafe-eval'; connect-src 'none'`,
 '/runtime/py-runner.mjs':`${base}; script-src 'self' 'unsafe-eval' 'wasm-unsafe-eval'; connect-src 'self'`,
}
export function runtimeHeaders(path){return policies[path]??null}

import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {test} from 'node:test'
import {createServer} from 'vite'

// Returning to a tab makes Supabase re-announce SIGNED_IN for the same session.
// Only a real change of account (or signing out) may reset the admin panel.
const server=await createServer({server:{middlewareMode:true},appType:'custom'})
try{
 const {accountChanged}=await server.ssrLoadModule('/src/lib/auth-security.ts')
 await test('Tab return: the same account signing in again changes nothing',()=>{
  assert.equal(accountChanged('u1','SIGNED_IN','u1'),false)
  assert.equal(accountChanged('u1','TOKEN_REFRESHED','u1'),false)
  assert.equal(accountChanged('u1','USER_UPDATED','u1'),false)
 })
 await test('Tab return: a new account, a sign-out or the first load still reset',()=>{
  assert.equal(accountChanged('u1','SIGNED_IN','u2'),true)
  assert.equal(accountChanged('u1','SIGNED_OUT',null),true)
  assert.equal(accountChanged(undefined,'INITIAL_SESSION','u1'),true)
  assert.equal(accountChanged(undefined,'INITIAL_SESSION',null),true)
  assert.equal(accountChanged('u1','MFA_CHALLENGE_VERIFIED','u1'),true,'Two-factor upgrades the session; permissions must be re-checked')
  assert.equal(accountChanged('u1','PASSWORD_RECOVERY','u1'),true)
 })
 await test('Tab return: the admin panel resets only when the account changes',async()=>{
  const panel=await readFile(new URL('../src/components/CloudPanel.tsx',import.meta.url),'utf8')
  assert.match(panel,/accountChanged\(/)
 })
}finally{await server.close()}

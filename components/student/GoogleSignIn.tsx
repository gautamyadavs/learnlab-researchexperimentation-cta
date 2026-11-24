'use client'
import { useEffect,useState } from 'react'
import { authClient } from '@/lib/account-client'
import { withBasePath } from '@/lib/base-path'

export function GoogleSignIn({destination='/student/portal'}:{destination?:string}) {
  const [available,setAvailable]=useState(false)
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  useEffect(()=>{
    let active=true
    void fetch(withBasePath('/api/auth-options'),{cache:'no-store'}).then(response=>response.ok?response.json():null).then(options=>{if(active)setAvailable(options?.google===true)}).catch(()=>{})
    return ()=>{active=false}
  },[])
  async function signIn(){
    setBusy(true);setError('')
    const path=/^\/(?![\/\\])/.test(destination)?destination:'/student/portal'
    try {
      const result=await authClient.signIn.social({provider:'google',callbackURL:`${window.location.origin}${withBasePath(path)}`,errorCallbackURL:`${window.location.origin}${withBasePath('/student/login?googleError=1')}`})
      if(result.error){setError('Google sign-in could not start. Try again or use email below.');setBusy(false)}
    }catch{setError('Google sign-in could not start. Try again or use email below.');setBusy(false)}
  }
  if(!available)return null
  return <div className="mb-6">
    <button type="button" onClick={signIn} disabled={busy} className="w-full rounded-lg border border-slate-300 bg-white py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50">{busy?'Opening Google…':'Continue with Google'}</button>
    <p className="mt-2 text-xs leading-5 text-slate-500">No LearnLab password needed. Choose the email you will also use for your separate OLI account.</p>
    {error&&<p role="alert" className="mt-2 text-sm text-red-600">{error}</p>}
    <div className="mt-5 border-t border-slate-200 pt-4 text-center text-xs text-slate-500">Or continue with email and password</div>
  </div>
}

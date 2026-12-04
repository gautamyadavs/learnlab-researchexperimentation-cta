'use client'
import { createAuthClient } from 'better-auth/client'
import { withBasePath } from './base-path'
import type { AppUser } from './auth'

export const authClient=createAuthClient({ basePath:withBasePath('/api/auth') })
async function getSession() {
  try {
    const response=await fetch(withBasePath('/api/account'),{cache:'no-store'})
    if(!response.ok)throw new Error('Could not check your login.')
    const {user}=await response.json() as {user:AppUser|null}
    return {data:{session:user?{user}:null},error:null}
  }catch{return {data:{session:null},error:{message:'Could not check your login.'}}}
}
// A narrow UI adapter keeps the existing account screens while credentials and
// sessions live entirely in Better Auth/MySQL; there is no browser database API.
export const accountClient={auth:{
  getSession,
  async getUser(){const result=await getSession();return {data:{user:result.data.session?.user??null},error:result.error}},
  signInWithPassword:({email,password}:{email:string;password:string})=>authClient.signIn.email({email:email.trim().toLowerCase(),password}),
  signOut:()=>authClient.signOut(),
  async signUp(input:{email:string;password:string;options:{emailRedirectTo:string;data:{full_name:string;account_type:string}}}){
    const result=await authClient.signUp.email({email:input.email.trim().toLowerCase(),password:input.password,name:input.options.data.full_name,callbackURL:input.options.emailRedirectTo,...{accountType:input.options.data.account_type}})
    return {data:{session:null},error:result.error}
  },
  resetPasswordForEmail:(email:string,options:{redirectTo:string})=>authClient.requestPasswordReset({email:email.trim().toLowerCase(),redirectTo:options.redirectTo}),
  changePassword:({currentPassword,newPassword}:{currentPassword:string;newPassword:string})=>authClient.changePassword({currentPassword,newPassword,revokeOtherSessions:true}),
  resendVerificationEmail:(email:string,options:{redirectTo:string})=>authClient.sendVerificationEmail({email:email.trim().toLowerCase(),callbackURL:options.redirectTo}),
}}

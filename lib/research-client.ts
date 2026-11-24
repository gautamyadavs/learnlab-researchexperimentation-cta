'use client'
import { withBasePath } from './base-path'
import type { Study,Condition,BackgroundCheckQuestion,SurveyQuestion } from './types'
export type ResearchData={study:Study & {learning_features:string[]};conditions:Condition[];screeners:BackgroundCheckQuestion[];surveys:SurveyQuestion[];studies:(Study & {participant_count:number;consented_count:number;seat_count:number})[]}
export async function loadResearchData(studyId?:string):Promise<ResearchData>{
  const result=await fetch(withBasePath(`/api/research-data${studyId?`?studyId=${encodeURIComponent(studyId)}`:''}`),{cache:'no-store'})
  if(!result.ok)throw new Error('Could not load research data. Verify your research access and try again.')
  return result.json()
}

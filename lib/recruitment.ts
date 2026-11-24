import data from './irb-data.json'
import { validateStudyInfo, type IrbStudyInfo, PARTICIPANT_LIMIT } from './irb'

// The approved template only; never sends messages or adds a recruitment channel.
export function recruitmentEmail(info: IrbStudyInfo, seatLimit: number, remainingProtocolSeats: number) {
  if (!validateStudyInfo(info) || !Number.isInteger(seatLimit) || seatLimit < 1 || seatLimit > PARTICIPANT_LIMIT || seatLimit > remainingProtocolSeats)
    throw new Error('Use the actual approved study values and a seat limit within remaining protocol capacity.')
  const text = data.recruitmentTemplate
    .replaceAll('[listed course name]',info.course_domain)
    .replaceAll('[specific learning topic within a listed course]',info.learning_topic.trim())
    .replaceAll('[specific learning topic within the listed course]',info.learning_topic.trim())
    .replaceAll('[study-specific seat limit]',seatLimit.toLocaleString('en-US'))
  if (/\[[^\]]*\]/.test(text)) throw new Error('Recruitment fields require review.')
  return text
}

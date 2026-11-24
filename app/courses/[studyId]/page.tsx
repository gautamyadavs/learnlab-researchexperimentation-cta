import { redirect } from 'next/navigation'

interface Props {
  params: Promise<{ studyId: string }>
}

export default async function LegacyCoursePage({ params }: Props) {
  const { studyId } = await params
  redirect(`/student/courses/${studyId}`)
}

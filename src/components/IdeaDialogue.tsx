import {L} from '../lib/locale-ui'
import {AskQuestion} from './AskQuestion'
import {PublicAnswers} from './PublicAnswers'

// Each idea ends in a dialogue: readers' questions about it and Kumeel's public answers.
export function IdeaDialogue({ideaId}:{ideaId:string}){
 return <L.section className="idea-dialogue" aria-labelledby="dialogue-title">
  <L.h2 id="dialogue-title">الحوار</L.h2>
  <L.p>أسئلة القرّاء حول هذه الفكرة، وجواب كميل عنها أمام الجميع.</L.p>
  <PublicAnswers ideaId={ideaId}/>
  <AskQuestion ideaId={ideaId}/>
 </L.section>
}

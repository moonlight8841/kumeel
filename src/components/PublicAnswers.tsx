import {useEffect,useState} from 'react'
import {L} from '../lib/locale-ui'
import {publicQuestions,type PublicQuestion} from '../lib/questions'
import {TextDocument} from './TextDocument'

// Answered questions, read in the browser like community comments. Nothing shows while empty.
export function PublicAnswers({ideaId,limit=20,showIdeaLink=false}:{ideaId:string|null;limit?:number;showIdeaLink?:boolean}){
 const [items,setItems]=useState<PublicQuestion[]>([])
 useEffect(()=>{let active=true;publicQuestions(ideaId,limit).then(list=>{if(active)setItems(list)}).catch(()=>{/* Answers are optional; the page stays usable. */});return()=>{active=false}},[ideaId,limit])
 if(!items.length)return null
 return <L.ol className="public-answers">{items.map(item=><L.li key={item.id}>
  <L.blockquote className="answer-question"><L.p>{item.body}</L.p><L.footer>— {item.display_name??'قارئ'}{showIdeaLink&&item.idea_id&&<> · <L.a href={`/ideas/${encodeURIComponent(item.idea_id)}`}>حول فكرة من المرصد</L.a></>}</L.footer></L.blockquote>
  <L.div className="answer-body"><L.span className="answer-label"><L.span className="station-sign" aria-hidden="true">✦</L.span> جواب كميل</L.span><TextDocument text={item.answer} format="markdown"/></L.div>
 </L.li>)}</L.ol>
}

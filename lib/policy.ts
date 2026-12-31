import {allowedKind,canEdit,canPublish,type Content,type Staff,type Status,type Kind} from '../crm/model'
export const canReadContent=(staff:Staff,c:Pick<Content,'kind'|'owner_id'>)=>allowedKind(staff.role,c.kind)&&(staff.role!=='editor'||c.owner_id===staff.user_id)
export function canTransition(staff:Staff,c:Pick<Content,'kind'|'owner_id'|'status'>,next:Status){
 if(!canReadContent(staff,c)||!canEdit(staff.role,c.kind)||next===c.status)return false
 if(next==='review')return c.status==='draft'
 if(next==='published')return c.status==='review'&&canPublish(staff.role,c.kind)
 if(next==='archived')return canPublish(staff.role,c.kind)
 return next==='draft'&&(staff.role!=='editor'||c.status==='review'||c.status==='published')
}
export function canSave(staff:Staff,c:Pick<Content,'kind'|'owner_id'|'status'>){return canReadContent(staff,c)&&canEdit(staff.role,c.kind)&&(c.status==='draft'||c.status==='published'||((c.status==='review'||c.status==='archived')&&staff.role!=='editor'))}
export const canAssign=(staff:Staff,kind:Kind)=>['owner','admin','reviewer'].includes(staff.role)&&['reports','social','tweets','translations','seo'].includes(kind)

import type {Role} from './model'
export type Person={user_id:string;display_name:string;role:Role;avatar:string|null}
export type Medium={id:string;name:string;mime:string;size_bytes:number;uploader:string;created_at:string;url:string}
export type Message={id:string;sender:string;recipient:string;subject:string;body:string;created_at:string;read_at:string|null}
export type TaskStatus='todo'|'doing'|'review'|'done'
export type Task={id:string;creator:string;assignee:string;content_id:string|null;title:string;description:string;due_date:string|null;priority:'normal'|'high'|'urgent';status:TaskStatus;version:number;created_at:string;updated_at:string}
export type Notice={key:string;kind:string;entity_id:string;title:string;body:string;created_at:string;read:boolean}
export type TeamData={ready:boolean;people:Person[];media:Medium[];messages:Message[];tasks:Task[];notices:Notice[];unread:number}
export const TASK_LABELS:Record<TaskStatus,string>={todo:'À faire',doing:'En cours',review:'À valider',done:'Terminée'}
export const TASK_PRIORITIES={normal:'Normale',high:'Haute',urgent:'Urgente'} as const
export const mediaUrl=(id:string)=>'/api/media/'+id
export const isMediaUrl=(v:string)=>/^\/api\/media\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v)

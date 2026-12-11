export const DAY=86400000;
export const key=(c,d='forward')=>c.id+'|'+d+'|'+c.revision;
export const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export const initial=()=>({points:5,longStreak:0,level:0,lastRating:null,lastReviewedAt:null,reviewCount:0});
export function apply(s,e){
 const gap=s.lastReviewedAt===null?0:Math.max(0,(e.reviewedAt-s.lastReviewedAt)/DAY);
 const known=e.rating==='known';
 const points=known?clamp(s.points-2,1,20):clamp(Math.max(s.level?8:1,s.points+3),1,20);
 let longStreak=known?Math.min(3,s.longStreak+(gap>=7?1:0)):0;
 let level=known?(s.level===1&&gap>=30?2:Math.max(s.level,longStreak>=3?1:0)):0;
 return {points,longStreak,level,lastRating:e.rating,lastReviewedAt:e.reviewedAt,reviewCount:s.reviewCount+1};
}
export function states(log){const m=new Map();for(const e of [...log].sort((a,b)=>a.reviewedAt-b.reviewedAt)){const k=e.cardId+'|'+e.direction+'|'+e.revision;m.set(k,apply(m.get(k)||initial(),e))}return m}
export function dayRate(log,now=Date.now()){
 if(!log.length)return 30;
 const today=new Date(now);today.setHours(0,0,0,0);
 const first=new Date(Math.min(...log.map(x=>x.reviewedAt)));first.setHours(0,0,0,0);
 const days=Math.max(1,Math.round((today-first)/DAY)+1);if(days<7)return 30;
 const start=new Date(today);start.setDate(start.getDate()-27);
 return Math.max(1,log.filter(e=>e.reviewedAt>=start.getTime()&&e.reviewedAt<=now).length/Math.min(28,days));
}
export function weights(cards,d,log,now=Date.now(),previous=null){
 const m=states(log);const eligible=cards.length>1?cards.filter(c=>c.id!==previous):cards;
 const a=eligible.map(c=>{const s=m.get(key(c,d))||initial();const t=s.lastReviewedAt===null?0:Math.max(0,(now-s.lastReviewedAt)/DAY);return {c,s,t,b:s.points*(1+Math.min(1,t/30))}});
 const W=a.reduce((v,x)=>v+(x.s.level?0:x.b),0),D=dayRate(log,now);
 return a.map(x=>{const T=x.s.level===1?180:365;return {...x,w:x.s.level?Math.min(x.b,Math.max(1,W)/(D*T-1)*(.5+Math.min(1.5,x.t/T))):x.b}});
}
export function choose(a,u=Math.random()){if(!a.length)return null;let n=u*a.reduce((s,x)=>s+x.w,0);for(const x of a){n-=x.w;if(n<0)return x.c}return a.at(-1).c}
export function filterCards(cards,d,filter,log,q='',type='',tag=''){const m=states(log);const query=q.normalize('NFKC').toLowerCase();return cards.filter(c=>{const s=m.get(key(c,d));return (d!=='reverse'||c.reversible)&&(!type||c.type===type)&&(!tag||c.tags.includes(tag))&&(!query||[c.front,c.back,c.note||'',...c.tags].join(' ').normalize('NFKC').toLowerCase().includes(query))&&(filter==='all'||(filter==='new'&&!s)||(filter==='hard'&&s&&(s.points>=8||s.lastRating==='missed'))||(filter==='long'&&s?.level>0)||(filter==='missed'&&s?.lastRating==='missed'))})}
const normalized=s=>s.normalize('NFKC').trim().replace(/\s+/g,' ');
export function validateData(data){
 if(data?.schemaVersion!==1||!Array.isArray(data.cards))throw Error('教材形式が不正です');
 const ids=new Set(),dups=new Set();
 for(const c of data.cards){if(!c||typeof c!=='object'||Object.keys(c).some(k=>!['id','type','front','back','note','tags','reversible','createdAt','updatedAt','revision'].includes(k))||!/^rm-\d{6,}$/.test(c.id)||ids.has(c.id)||!['word','phrase','usage','grammar','other'].includes(c.type)||!['front','back'].every(k=>typeof c[k]==='string'&&c[k].trim()&&[...c[k]].length<=120&&c[k].split('\n').length<=5)||('note'in c&&(typeof c.note!=='string'||[...c.note].length>500))||!Array.isArray(c.tags)||c.tags.some(t=>typeof t!=='string'||!t.trim())||new Set(c.tags).size!==c.tags.length||typeof c.reversible!=='boolean'||!Number.isInteger(c.revision)||c.revision<1||!['createdAt','updatedAt'].every(k=>typeof c[k]==='string'&&c[k].endsWith('Z')&&Number.isFinite(Date.parse(c[k])))||Date.parse(c.updatedAt)<Date.parse(c.createdAt))throw Error('不正なカード: '+(c?.id||'?'));
 const d=[c.type,normalized(c.front),normalized(c.back)].join('\0');if(dups.has(d))throw Error('重複カード: '+c.id);ids.add(c.id);dups.add(d);
 }return data;
}
export function validateBackup(x){if(x?.version!==1||!Array.isArray(x.log)||!x.settings||!['forward','reverse'].includes(x.settings.direction)||![10,20,50,0].includes(x.settings.target)||!['weighted','ordered','uniform'].includes(x.settings.mode))throw Error('バックアップ形式が不正です');const ids=new Set();for(const e of x.log){if(!e||typeof e.attemptId!=='string'||!e.attemptId||ids.has(e.attemptId)||typeof e.eventId!=='string'||typeof e.sessionId!=='string'||!/^rm-\d{6,}$/.test(e.cardId)||!['forward','reverse'].includes(e.direction)||!['known','missed'].includes(e.rating)||!Number.isInteger(e.revision)||e.revision<1||!Number.isFinite(e.reviewedAt)||e.reviewedAt<0)throw Error('判定記録が不正です');ids.add(e.attemptId)}return x}

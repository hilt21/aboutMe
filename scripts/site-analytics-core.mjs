export const ANALYTICS_HOST = 'hilt21.github.io';
export const ANALYTICS_PATH = '/aboutMe/';
export const WINDOW_DAYS = 30;
export const RECENT_DAYS = 3;
export const RECOVERY_DAYS = 7;
// A full UTC day at age 7 may straddle the seven-day raw-retention boundary.
const EMPTY_CONFIRM_DAYS = 6;
const DAY_MS = 86400000;
const API = 'https://api.cloudflare.com/client/v4/graphql';
const QUERY = [
  'query DailySiteTraffic($accountTag:string!, $siteTag:string!, $host:string!, $path:string!, $day:Date!) {',
  'viewer { accounts(filter:{accountTag:$accountTag}) {',
  'rumPageloadEventsAdaptiveGroups(limit:2,',
  'filter:{siteTag:$siteTag,requestHost:$host,requestPath:$path,date_geq:$day,date_leq:$day}) {',
  'count sum{visits} avg{sampleInterval} dimensions{date requestHost requestPath}',
  '} } } }'
].join(' ');

export function utcDay(now = new Date()) {
  if (!Number.isFinite(now.getTime())) throw new Error('Invalid date');
  return now.toISOString().slice(0, 10);
}
const ms = day => Date.parse(day + 'T00:00:00Z');
const dateAt = timestamp => new Date(timestamp).toISOString().slice(0, 10);
export const windowDates = (now = new Date()) => {
  const today = ms(utcDay(now));
  return Array.from({length:WINDOW_DAYS},(_,i)=>dateAt(today-(WINDOW_DAYS-i)*DAY_MS));
};
function daysAgo(date, now) { return Math.round((ms(utcDay(now)) - ms(date))/DAY_MS); }

const RANGE_QUERY = [
  'query ConfirmEmptyDays($accountTag:string!, $siteTag:string!, $host:string!, $path:string!, $from:Date!, $to:Date!) {',
  'viewer { accounts(filter:{accountTag:$accountTag}) {',
  'target:rumPageloadEventsAdaptiveGroups(limit:10,filter:{siteTag:$siteTag,requestHost:$host,requestPath:$path,date_geq:$from,date_leq:$to}) {',
  'count sum{visits} avg{sampleInterval} dimensions{date requestHost requestPath} }',
  'control:rumPageloadEventsAdaptiveGroups(limit:10,filter:{siteTag:$siteTag,requestHost:$host,date_geq:$from,date_leq:$to}) {',
  'count avg{sampleInterval} dimensions{date requestHost} }',
  '} } }'
].join(' ');

function count(value) {
  if (!Number.isSafeInteger(value) || value<0) throw new Error('Invalid count');
  return value;
}
// An empty group has no sampleInterval. Store its provenance separately from a measured count.
function validEmptyEvidence(record) {
  const e=record.emptyEvidence;
  if(record.origin!=='cloudflare-empty'||record.sampleInterval!==null||record.pageViews!==0||record.visits!==0||
    !e||!Array.isArray(e.hostDays)||!/^\d{4}-\d{2}-\d{2}$/.test(e.from)||!/^\d{4}-\d{2}-\d{2}$/.test(e.to)||
    e.from>record.date||e.to<record.date||ms(e.to)-ms(e.from)>5*DAY_MS||
    daysAgo(record.date,new Date(record.observedAt))<1||daysAgo(record.date,new Date(record.observedAt))>EMPTY_CONFIRM_DAYS) return false;
  const hostDays=e.hostDays;
  return new Set(hostDays).size===hostDays.length&&hostDays.every(d=>/^\d{4}-\d{2}-\d{2}$/.test(d)&&d>=e.from&&d<=e.to)&&
    (hostDays.includes(record.date)||hostDays.length>=2);
}
export function assertHistory(history) {
  if (history.schemaVersion!==1 || history.source!=='cloudflare-web-analytics' ||
    history.host!==ANALYTICS_HOST || history.path!==ANALYTICS_PATH ||
    !/^\d{4}-\d{2}-\d{2}$/.test(history.telemetryStartedAt) ||
    !Array.isArray(history.records)) throw new Error('Invalid history header');
  let prev='';
  for (const r of history.records) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(r.date) || r.date<=prev || r.date<history.telemetryStartedAt ||
      count(r.pageViews)<0 || count(r.visits)<0 || (r.origin==='cloudflare-empty' ? !validEmptyEvidence(r) : r.sampleInterval!==1) ||
      !['final','provisional'].includes(r.state) ||
      typeof r.observedAt!=='string' || !Number.isFinite(Date.parse(r.observedAt)) ||
      !['archived-snapshot','cloudflare-rum','cloudflare-empty'].includes(r.origin) ||
      (r.origin==='archived-snapshot' && !/^[a-f0-9]{40}$/.test(r.evidenceCommit||'')))
      throw new Error('Invalid or unordered verified daily history');
    prev=r.date;
  }
  return history;
}

export function mergeHistory(history, observations, now = new Date()) {
  assertHistory(history);
  const today = utcDay(now);
  const entries = new Map(history.records.map(x=>[x.date,{...x}]));
  const incoming = new Set();
  for (const observation of observations) {
    const {date,pageViews,visits,sampleInterval} = observation;
    if (incoming.has(date)) throw new Error('Duplicate Cloudflare date');
    incoming.add(date);
    if (date>=today || date<history.telemetryStartedAt || daysAgo(date,now)>RECOVERY_DAYS)
      throw new Error('Cloudflare observation outside allowed window');
    const previous = entries.get(date);
    if (previous?.state==='final') continue;
    // Sampling can produce estimates and zero-looking gaps. Never replace an unsampled record with one.
    if (observation.emptyEvidence) {
      const empty={date,pageViews,visits,sampleInterval,state:'provisional',
        observedAt:now.toISOString(),origin:'cloudflare-empty',emptyEvidence:observation.emptyEvidence};
      if(!validEmptyEvidence(empty)) throw new Error('Untrusted empty-day evidence');
      // An absence can add a zero-record day, but can never erase an existing count.
      if(!previous) entries.set(date,empty);
      continue;
    }
    if (sampleInterval!==1) continue;
    entries.set(date,{
      date,pageViews:count(pageViews),visits:count(visits),sampleInterval:1,
      state:daysAgo(date,now)>RECENT_DAYS?'final':'provisional',
      observedAt:now.toISOString(),origin:'cloudflare-rum'
    });
  }
  for (const record of entries.values()) {
    if (record.state==='provisional' && daysAgo(record.date,now)>(record.origin==='cloudflare-empty'?EMPTY_CONFIRM_DAYS:RECENT_DAYS))
      record.state='final';
  }
  const next={...history,records:[...entries.values()].sort((a,b)=>a.date.localeCompare(b.date))};
  return assertHistory(next);
}

// Lifetime totals use the same complete-day cutoff as the rolling view.
export function buildCumulative(history, to) {
  assertHistory(history);
  const from=history.telemetryStartedAt;
  const records=history.records.filter(r=>r.date>=from&&r.date<=to);
  const expectedDays=Math.max(0,Math.round((ms(to)-ms(from))/DAY_MS)+1);
  const knownDays=records.length;
  return {
    period:{from,to,timeZone:'UTC'},
    totals:knownDays?{
      pageViews:records.reduce((sum,r)=>sum+r.pageViews,0),
      visits:records.reduce((sum,r)=>sum+r.visits,0)
    }:null,
    coverage:{expectedDays,knownDays,missingDays:expectedDays-knownDays,
      complete:expectedDays>0&&knownDays===expectedDays,
      noEventDays:records.filter(r=>r.origin==='cloudflare-empty').length}
  };
}

export function buildSnapshot(history, now = new Date(), {status='ok', lastAttemptAt=now.toISOString(), error=null} = {}) {
  assertHistory(history);
  const dates=windowDates(now), recordMap=new Map(history.records.map(x=>[x.date,x]));
  const daily=dates.map(date=>{
    const r=recordMap.get(date);
    return r
      ? {date,pageViews:r.pageViews,visits:r.visits,sampleInterval:r.sampleInterval,state:r.state}
      : {date,pageViews:null,visits:null,sampleInterval:null,state:date<history.telemetryStartedAt?'outside':'missing'};
  });
  const eligible=daily.filter(x=>x.state!=='outside');
  const known=eligible.filter(x=>x.pageViews!==null);
  const totals=known.length ? {
    pageViews:known.reduce((sum,r)=>sum+r.pageViews,0),
    visits:known.reduce((sum,r)=>sum+r.visits,0)
  }:null;
  const coverage={from:eligible[0]?.date||null,expectedDays:eligible.length,knownDays:known.length,missingDays:eligible.length-known.length,complete:eligible.length>0&&known.length===eligible.length};
  return {
    schemaVersion:2,source:history.source,status,updatedAt:now.toISOString(),lastAttemptAt,error,
    host:ANALYTICS_HOST,path:ANALYTICS_PATH,
    period:{from:dates[0],to:dates.at(-1),timeZone:'UTC'},
    totals,coverage,sampled:false,daily,cumulative:buildCumulative(history,dates.at(-1))
  };
}

export async function collectDailyObservations({token,accountTag,siteTag,fetchImpl=fetch,now=new Date()}) {
  if (!token || !accountTag || !siteTag) throw new Error('Cloudflare analytics credentials are not configured');
  const dates=windowDates(now).slice(-RECOVERY_DAYS);
  const observations=[];
  const emptyDays=[];
  for (const date of dates) {
    const response=await fetchImpl(API,{
      method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
      body:JSON.stringify({query:QUERY,variables:{accountTag,siteTag,host:ANALYTICS_HOST,path:ANALYTICS_PATH,day:date}}),
      signal:AbortSignal.timeout(20000)
    });
    if (!response.ok) throw new Error('Cloudflare GraphQL HTTP '+response.status);
    const body=await response.json();
    if (body.errors?.length) throw new Error('Cloudflare GraphQL returned errors');
    const accounts=body.data?.viewer?.accounts;
    if (!Array.isArray(accounts) || accounts.length!==1) throw new Error('Unexpected Cloudflare accounts');
    const rows=accounts[0].rumPageloadEventsAdaptiveGroups;
    if (!Array.isArray(rows) || rows.length>1) throw new Error('Unexpected Cloudflare daily groups');
    if (rows.length===0) { emptyDays.push(date); continue; }
    const row=rows[0],d=row.dimensions;
    if (d?.date!==date || d.requestHost!==ANALYTICS_HOST || d.requestPath!==ANALYTICS_PATH ||
      !Number.isFinite(row.avg?.sampleInterval) || row.avg.sampleInterval<1) throw new Error('Untrusted Cloudflare row');
    observations.push({date,pageViews:count(row.count),visits:count(row.sum?.visits),sampleInterval:row.avg.sampleInterval});
  }
  // Confirm omitted groups only within full-day unsampled retention, with an
  // independent range query and positive, unsampled host controls.
  const candidates=emptyDays.filter(d=>daysAgo(d,now)<=EMPTY_CONFIRM_DAYS);
  if(candidates.length){
    const range=dates.slice(-EMPTY_CONFIRM_DAYS);
    const from=range[0],to=range.at(-1);
    const response=await fetchImpl(API,{
      method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
      body:JSON.stringify({query:RANGE_QUERY,variables:{accountTag,siteTag,host:ANALYTICS_HOST,path:ANALYTICS_PATH,from,to}}),
      signal:AbortSignal.timeout(20000)
    });
    if(!response.ok) throw new Error('Cloudflare empty-day check HTTP '+response.status);
    const body=await response.json();
    if(body.errors?.length) throw new Error('Cloudflare empty-day check returned errors');
    const accounts=body.data?.viewer?.accounts;
    if(!Array.isArray(accounts)||accounts.length!==1) throw new Error('Invalid empty-day account response');
    const {target,control}=accounts[0];
    const index=(rows,exact)=>{
      if(!Array.isArray(rows)||rows.length>range.length) throw new Error('Invalid empty-day groups');
      const map=new Map();
      for(const row of rows){
        const d=row.dimensions;
        if(!range.includes(d?.date)||d.requestHost!==ANALYTICS_HOST||
          (exact&&d.requestPath!==ANALYTICS_PATH)||map.has(d.date)||
          !Number.isFinite(row.avg?.sampleInterval)||row.avg.sampleInterval<1)
          throw new Error('Untrusted empty-day group');
        const entry={date:d.date,pageViews:count(row.count),sampleInterval:row.avg.sampleInterval};
        if(exact) entry.visits=count(row.sum?.visits);
        map.set(d.date,entry);
      }
      return map;
    };
    const targets=index(target,true),controls=index(control,false);
    const reliable=[...targets.values(),...controls.values()].every(row=>row.sampleInterval===1);
    const hostDays=[...controls.values()].filter(row=>row.pageViews>0).map(row=>row.date).sort();
    for(const date of candidates){
      const observed=targets.get(date);
      if(observed){
        // A positive range response is stronger than the empty daily response.
        if(observed.sampleInterval===1) observations.push(observed);
      }else if(reliable&&(hostDays.includes(date)||hostDays.length>=2)){
        observations.push({date,pageViews:0,visits:0,sampleInterval:null,emptyEvidence:{from,to,hostDays}});
      }
    }
  }
  return observations;
}

export async function refreshSiteAnalytics({history,token,accountTag,siteTag,fetchImpl=fetch,now=new Date()}) {
  const observations=await collectDailyObservations({token,accountTag,siteTag,fetchImpl,now});
  const next=mergeHistory(history,observations,now);
  return {history:next,snapshot:buildSnapshot(next,now),observations};
}

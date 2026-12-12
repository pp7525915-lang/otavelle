/* Otavelle's local One Piece arc tracker snapshot.
 * Legacy arc boundaries were adapted from One Piece API /api/arcs (MIT-licensed
 * fan database); retain the applicable attribution/license when redistributing.
 * The current episode boundaries are not yet fully re-verified by Otavelle.
 * Episode ranges are explicit so an arc can contain non-contiguous episodes.
 * The Elbaf range is a historical snapshot through episode 1180, not a live count.
 */
(function(){
'use strict';
const OP_ARCS=[{"id":"romance-dawn","name":"Romance Dawn","saga":"East Blue Saga","type":"canon","start":1,"end":4,"ongoing":false},{"id":"orange-town","name":"Orange Town","saga":"East Blue Saga","type":"canon","start":4,"end":8,"ongoing":false},{"id":"syrup-village","name":"Syrup Village","saga":"East Blue Saga","type":"canon","start":9,"end":18,"ongoing":false},{"id":"baratie","name":"Baratie","saga":"East Blue Saga","type":"canon","start":19,"end":30,"ongoing":false},{"id":"arlong-park","name":"Arlong Park","saga":"East Blue Saga","type":"canon","start":31,"end":44,"ongoing":false},{"id":"loguetown","name":"Loguetown","saga":"East Blue Saga","type":"canon","start":45,"end":53,"ongoing":false},{"id":"warship-island","name":"Warship Island","saga":"Anime-only filler","type":"filler","start":54,"end":61,"ongoing":false},{"id":"reverse-mountain","name":"Reverse Mountain","saga":"Arabasta Saga","type":"canon","start":62,"end":63,"ongoing":false},{"id":"whisky-peak","name":"Whisky Peak","saga":"Arabasta Saga","type":"canon","start":64,"end":67,"ongoing":false},{"id":"little-garden","name":"Little Garden","saga":"Arabasta Saga","type":"canon","start":70,"end":77,"ongoing":false},{"id":"drum-island","name":"Drum Island","saga":"Arabasta Saga","type":"canon","start":78,"end":91,"ongoing":false},{"id":"arabasta-arc","name":"Arabasta","saga":"Arabasta Saga","type":"canon","start":92,"end":130,"ongoing":false},{"id":"post-arabasta","name":"Post-Arabasta","saga":"Anime-only filler","type":"filler","start":131,"end":135,"ongoing":false},{"id":"goat-island","name":"Goat Island","saga":"Anime-only filler","type":"filler","start":136,"end":138,"ongoing":false},{"id":"ruluka-island","name":"Ruluka Island","saga":"Anime-only filler","type":"filler","start":139,"end":143,"ongoing":false},{"id":"jaya","name":"Jaya","saga":"Sky Island Saga","type":"canon","start":144,"end":152,"ongoing":false},{"id":"skypiea","name":"Skypiea","saga":"Sky Island Saga","type":"canon","start":153,"end":195,"ongoing":false},{"id":"g8","name":"G-8","saga":"Anime-only filler","type":"filler","start":196,"end":206,"ongoing":false},{"id":"long-ring-long-land","name":"Long Ring Long Land","saga":"Water 7 Saga","type":"canon","start":207,"end":219,"ongoing":false},{"id":"water-seven-arc","name":"Water 7","saga":"Water 7 Saga","type":"canon","start":229,"end":263,"ongoing":false},{"id":"enies-lobby","name":"Enies Lobby","saga":"Water 7 Saga","type":"canon","start":264,"end":312,"ongoing":false},{"id":"post-enies-lobby","name":"Post-Enies Lobby","saga":"Water 7 Saga","type":"canon","start":313,"end":325,"ongoing":false},{"id":"oceans-dream","name":"Ocean's Dream","saga":"Anime-only filler","type":"filler","start":220,"end":224,"ongoing":false},{"id":"foxys-return","name":"Foxy's Return","saga":"Anime-only filler","type":"filler","start":225,"end":226,"ongoing":false},{"id":"ice-hunter","name":"Ice Hunter","saga":"Anime-only filler","type":"filler","start":326,"end":336,"ongoing":false},{"id":"thriller-bark-arc","name":"Thriller Bark","saga":"Thriller Bark Saga","type":"canon","start":337,"end":381,"ongoing":false},{"id":"spa-island","name":"Spa Island","saga":"Anime-only filler","type":"filler","start":382,"end":384,"ongoing":false},{"id":"sabaody","name":"Sabaody Archipelago","saga":"Summit War Saga","type":"canon","start":385,"end":405,"ongoing":false},{"id":"amazon-lily","name":"Amazon Lily","saga":"Summit War Saga","type":"canon","start":408,"end":421,"ongoing":false},{"id":"impel-down","name":"Impel Down","saga":"Summit War Saga","type":"canon","start":422,"end":452,"ongoing":false},{"id":"marineford","name":"Marineford","saga":"Summit War Saga","type":"canon","start":457,"end":489,"ongoing":false},{"id":"post-war","name":"Post-War","saga":"Summit War Saga","type":"canon","start":490,"end":516,"ongoing":false},{"id":"little-east-blue","name":"Little East Blue","saga":"Anime-only filler","type":"filler","start":426,"end":429,"ongoing":false},{"id":"return-sabaody","name":"Return to Sabaody","saga":"Fish-Man Island Saga","type":"canon","start":517,"end":522,"ongoing":false},{"id":"fishman-island-arc","name":"Fish-Man Island","saga":"Fish-Man Island Saga","type":"canon","start":523,"end":574,"ongoing":false},{"id":"zs-ambition","name":"Z's Ambition","saga":"Anime-only filler","type":"filler","start":575,"end":578,"ongoing":false},{"id":"punk-hazard","name":"Punk Hazard","saga":"Dressrosa Saga","type":"canon","start":579,"end":625,"ongoing":false},{"id":"dressrosa-arc","name":"Dressrosa","saga":"Dressrosa Saga","type":"canon","start":629,"end":746,"ongoing":false},{"id":"caesar-retrieval","name":"Caesar Retrieval","saga":"Anime-only filler","type":"filler","start":626,"end":628,"ongoing":false},{"id":"zou","name":"Zou","saga":"Whole Cake Island Saga","type":"canon","start":751,"end":779,"ongoing":false},{"id":"whole-cake-island","name":"Whole Cake Island","saga":"Whole Cake Island Saga","type":"canon","start":783,"end":877,"ongoing":false},{"id":"levely","name":"Levely / Reverie","saga":"Whole Cake Island Saga","type":"canon","start":878,"end":889,"ongoing":false},{"id":"silver-mine","name":"Silver Mine","saga":"Anime-only filler","type":"filler","start":747,"end":750,"ongoing":false},{"id":"marine-rookie","name":"Marine Rookie","saga":"Anime-only filler","type":"filler","start":780,"end":782,"ongoing":false},{"id":"wano-country","name":"Wano Country","saga":"Wano Country Saga","type":"canon","start":890,"end":1085,"ongoing":false},{"id":"cidre-guild","name":"Cidre Guild","saga":"Anime-only filler","type":"filler","start":895,"end":896,"ongoing":false},{"id":"utas-past","name":"Uta's Past","saga":"Anime-only filler","type":"filler","start":1029,"end":1030,"ongoing":false},{"id":"egghead","name":"Egghead","saga":"Final Saga","type":"canon","start":1086,"end":1155,"ongoing":false},{"id":"elbaph","name":"Elbaf","saga":"Final Saga","type":"canon","start":1156,"end":1180,"ongoing":true},{"id":"unassigned-68-69","name":"Unassigned episodes 68–69","saga":"Unassigned episodes","type":"unassigned","start":68,"end":69,"ongoing":false},{"id":"unassigned-227-228","name":"Unassigned episodes 227–228","saga":"Unassigned episodes","type":"unassigned","start":227,"end":228,"ongoing":false},{"id":"unassigned-406-407","name":"Unassigned episodes 406–407","saga":"Unassigned episodes","type":"unassigned","start":406,"end":407,"ongoing":false},{"id":"unassigned-453-456","name":"Unassigned episodes 453–456","saga":"Unassigned episodes","type":"unassigned","start":453,"end":456,"ongoing":false}];
// New data should use ranges: [[firstEpisode, lastEpisode], ...]. Keep
// start/end as a legacy fallback so existing saved progress and older entries
// remain readable while the catalogue is migrated.
function opRanges(arc){
  const source=Array.isArray(arc.ranges)&&arc.ranges.length?arc.ranges:[[arc.start,arc.end]];
  return source.filter(r=>Array.isArray(r)&&r.length===2&&Number.isInteger(r[0])&&Number.isInteger(r[1])&&r[0]>0&&r[1]>=r[0]);
}
function opEpisodes(arc){
  const episodes=new Set();
  opRanges(arc).forEach(([start,end])=>{for(let n=start;n<=end;n++)episodes.add(n)});
  return [...episodes].sort((a,b)=>a-b);
}
function opContains(arc,episode){return opRanges(arc).some(([start,end])=>episode>=start&&episode<=end)}
function opArcCount(arc){return opEpisodes(arc).length}
const opOpenSagas=new Set();
const opOpenArcs=new Set();
const opGroups=[...new Set(OP_ARCS.map(a=>a.saga))];
const OP_SEASON_NUMBER=new Map([...OP_ARCS].sort((a,b)=>opRanges(a)[0][0]-opRanges(b)[0][0]||opRanges(a).at(-1)[1]-opRanges(b).at(-1)[1]).map((arc,index)=>[arc.id,index+1]));
function onePieceEntry(){
  let entry=catalogue.find(x=>x.kind==='anime'&&[x.title,...(x.searchTerms||[])].some(n=>String(n||'').toLowerCase().replace(/[^a-z0-9]/g,'')==='onepiece'));
  if(!entry){
    entry={id:'one-piece-local',title:'One Piece',searchTerms:['One Piece','ワンピース'],kind:'anime',meta:'TV · Adventure · Fantasy',episodes:1180,localEpisodeCount:true,emoji:'☠️',tone:'blue',essential:true,seasons:[]};
    catalogue.unshift(entry);
    if(!state[entry.id])state[entry.id]={status:'planned',watched:0};
  }
  return entry;
}
function opProgress(entry){
  const p=state[entry.id]||(state[entry.id]={status:'planned',watched:0});
  p.arcProgress=p.arcProgress||{};
  return p.arcProgress;
}
function opArcWatched(progress,arc){
  const row=progress[arc.id];
  return Array.isArray(row?.watchedEpisodes)?row.watchedEpisodes.filter(n=>Number.isInteger(n)&&opContains(arc,n)):[];
}
function opPanel(entry){
  const progress=opProgress(entry);
  const allEpisodes=new Set(OP_ARCS.flatMap(opEpisodes));
  const watchedEpisodes=new Set(OP_ARCS.flatMap(a=>opArcWatched(progress,a)));
  const total=allEpisodes.size;
  const watched=watchedEpisodes.size;
  const pct=total?Math.round(watched/total*100):0;
  const groups=[...new Set(OP_ARCS.map(a=>a.saga))];
  return '<section class="op-arc-tracker"><div class="op-arc-head"><div><strong>One Piece — Arc Seasons</strong><small>One Piece · 1 series · '+groups.length+' sagas · '+OP_ARCS.filter(a=>a.type==='canon').length+' story arcs · '+OP_ARCS.filter(a=>a.type==='filler').length+' filler arcs</small></div><span>'+watched+' / '+total+' episodes watched</span></div><div class="op-franchise-summary"><div><b>1,180</b><span>Series episodes</span></div><div><b>'+groups.length+'</b><span>Sagas</span></div><div><b>'+OP_ARCS.filter(a=>a.type==='canon').length+'</b><span>Canon arcs</span></div><div><b>'+OP_ARCS.filter(a=>a.type==='filler').length+'</b><span>Filler arcs</span></div></div><div class="op-arc-progress"><i style="width:'+pct+'%"></i></div>'+
    groups.map((saga,index)=>{
      const list=OP_ARCS.filter(a=>a.saga===saga);
      const groupEpisodes=new Set(list.flatMap(opEpisodes));
      const groupWatchedEpisodes=new Set(list.flatMap(a=>opArcWatched(progress,a)));
      const groupTotal=groupEpisodes.size;
      const groupWatched=groupWatchedEpisodes.size;
      const open=opOpenSagas.has(saga);
      return '<div class="op-saga"><button class="op-saga-toggle" onclick=\'window.otavelleToggleSaga('+JSON.stringify(saga)+')\'><span>'+saga+'</span><span>'+groupWatched+' / '+groupTotal+' <b>'+(open?'−':'+')+'</b></span></button>'+
        (open?list.map(arc=>{
          const done=opArcWatched(progress,arc),episodes=opEpisodes(arc),count=episodes.length,isOpen=opOpenArcs.has(arc.id);
          return '<div class="op-arc"><button class="op-arc-toggle" onclick=\'window.otavelleToggleArc('+JSON.stringify(arc.id)+')\'><span><b class="op-season-name">Season '+OP_SEASON_NUMBER.get(arc.id)+' — '+arc.name+(arc.type==='unassigned'?'':' Arc')+'</b><i class="'+(arc.type==='filler'?'filler':arc.type==='unassigned'?'unassigned':'canon')+'">'+(arc.type==='filler'?'FILLER':arc.type==='unassigned'?'UNASSIGNED':'CANON')+'</i>'+(arc.ongoing?' · Ongoing':'')+'</span><span>'+done.length+' / '+count+' <b>'+(isOpen?'−':'+')+'</b></span></button>'+
            (isOpen?'<div class="op-episodes">'+episodes.map(ep=>'<label class="op-episode"><input type="checkbox" '+(done.includes(ep)?'checked':'')+' onchange=\'window.otavelleToggleArcEpisode('+JSON.stringify(entry.id)+','+JSON.stringify(arc.id)+','+ep+',this.checked)\'> '+ep+'</label>').join('')+'</div>':'')+
            '</div>';
        }).join(''):'')+'</div>';
    }).join('')+
    '<p class="op-arc-note">Every arc is listed as its own named season. Open a season to mark episodes watched. Your existing arc checkmarks are preserved.</p></section>';
}
const previousCard=window.card;
if(typeof previousCard==='function'){
  window.card=function(x){
    const html=previousCard(x);
    const isOnePiece=x.kind==='anime'&&[x.title,...(x.searchTerms||[])].some(n=>String(n||'').toLowerCase().replace(/[^a-z0-9]/g,'')==='onepiece');
    if(!isOnePiece)return html;
    const marker='</div></article>',at=html.lastIndexOf(marker);
    return at<0?html:html.slice(0,at)+opPanel(x)+html.slice(at);
  };
}
window.otavelleToggleSaga=function(saga){if(opOpenSagas.has(saga))opOpenSagas.delete(saga);else opOpenSagas.add(saga);renderCurrent()};
window.otavelleToggleArc=function(id){if(opOpenArcs.has(id))opOpenArcs.delete(id);else opOpenArcs.add(id);renderCurrent()};
window.otavelleToggleArcEpisode=function(entryId,arcId,episode,checked){
  const entry=catalogue.find(x=>String(x.id)===String(entryId));
  const arc=OP_ARCS.find(x=>x.id===arcId);
  if(!entry||!arc||!Number.isInteger(episode)||!opContains(arc,episode))return;
  const progress=opProgress(entry);
  const row=progress[arcId]||(progress[arcId]={watchedEpisodes:[]});
  const watched=new Set(Array.isArray(row.watchedEpisodes)?row.watchedEpisodes:[]);
  if(checked)watched.add(episode);else watched.delete(episode);
  row.watchedEpisodes=[...watched].sort((a,b)=>a-b);
  const allWatched=new Set(OP_ARCS.flatMap(item=>opArcWatched(progress,item)));
  const total=new Set(OP_ARCS.flatMap(opEpisodes)).size;
  state[entry.id].watched=allWatched.size;
  state[entry.id].status=allWatched.size===0?'planned':allWatched.size>=total?'completed':'watching';
  save();renderCurrent();
};
const style=document.createElement('style');
style.textContent=`
.cards>.card:has(.op-arc-tracker){grid-column:1/-1;display:grid;grid-template-columns:minmax(230px,.72fr) minmax(0,1.28fr);align-items:start}
.cards>.card:has(.op-arc-tracker)>.poster{grid-column:1;grid-row:1;min-height:100%;height:100%;min-height:320px}
.cards>.card:has(.op-arc-tracker)>.card-body{grid-column:2;grid-row:1;min-width:0}
.op-arc-tracker{margin-top:14px;padding:12px;border:1px solid #383250;border-radius:12px;background:#0d0d1b}
.op-arc-head{display:flex;justify-content:space-between;gap:8px;align-items:center;font-size:11px}
.op-arc-head strong{display:block;color:#f7f5ff;font-size:13px}
.op-arc-head small{display:block;color:#aaa6c3;font-size:10px}
.op-arc-head>span{color:#c5b4ff;white-space:nowrap;font-size:10px}
.op-franchise-summary{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px;margin:12px 0}.op-franchise-summary>div{padding:9px 7px;border:1px solid #302d49;border-radius:9px;background:#151426}.op-franchise-summary b{display:block;font-size:15px;color:#f7f5ff}.op-franchise-summary span{display:block;color:#aaa6c3;font-size:9px}.op-arc-progress{height:5px;background:#302d49;border-radius:8px;overflow:hidden;margin:10px 0}
.op-arc-progress i{display:block;height:100%;background:linear-gradient(90deg,#a18aff,#ed91d1)}
.op-saga{border-top:1px solid #292640}
.op-saga-toggle,.op-arc-toggle{width:100%;display:flex;justify-content:space-between;align-items:center;gap:8px;text-align:left;border:0;background:transparent;color:#eeeafc;padding:10px 2px;font-size:11px}
.op-saga-toggle{font-weight:700}.op-saga-toggle span:last-child,.op-arc-toggle span:last-child{color:#aaa6c3;white-space:nowrap;font-weight:400}
.op-saga-toggle b,.op-arc-toggle b{color:#c3adff;margin-left:5px}
.op-arc{padding-left:9px;border-left:2px solid #39324f}
.op-arc-toggle{padding:8px 2px;font-size:10px}
.op-season-name{display:inline;color:#eeeafc;font-size:10px;font-weight:650;margin-right:6px}.op-arc-toggle i{font-style:normal;font-size:8px;letter-spacing:.06em;padding:2px 5px;border-radius:5px;margin-right:4px}
.op-arc-toggle i.canon{background:#283d50;color:#9bcaff}.op-arc-toggle i.filler{background:#493344;color:#ffb8df}
.op-arc-toggle i.unassigned{background:#49412b;color:#f6d995}
.op-episodes{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:5px;padding:5px 0 10px}
.op-episode{display:flex;align-items:center;gap:4px;padding:6px 3px;border-radius:6px;background:#19182a;color:#d8d3ee;font-size:9px}
.op-episode input{accent-color:#a18aff;width:12px;height:12px;margin:0}
.op-arc-note{margin:10px 0 0;color:#817d9b;font-size:9px;line-height:1.5}
@media(max-width:700px){.cards>.card:has(.op-arc-tracker){display:block}.cards>.card:has(.op-arc-tracker)>.poster{height:clamp(155px,48vw,220px);min-height:0}}
@media(max-width:390px){.op-episodes{grid-template-columns:repeat(4,minmax(0,1fr))}.op-arc-head{align-items:flex-start;flex-direction:column}.op-franchise-summary{grid-template-columns:repeat(2,minmax(0,1fr))}}
`;
document.head.appendChild(style);
// Expose read-only helpers for diagnostics and future catalogue validation.
window.OTAVELLE_ONE_PIECE_ARCS=OP_ARCS;
window.OTAVELLE_ONE_PIECE_RANGE_TOOLS=Object.freeze({ranges:opRanges,episodes:opEpisodes,contains:opContains,count:opArcCount});
onePieceEntry();
renderCurrent();
})();

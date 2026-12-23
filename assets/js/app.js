let deferredInstallPrompt=null;
const installAppButton=document.getElementById("install-otavelle");
function hideInstallButton(){if(installAppButton)installAppButton.hidden=true;}
if(window.matchMedia?.("(display-mode: standalone)").matches||window.navigator.standalone===true)hideInstallButton();
window.addEventListener("beforeinstallprompt",event=>{event.preventDefault();deferredInstallPrompt=event;if(installAppButton)installAppButton.hidden=false;});
window.addEventListener("appinstalled",()=>{deferredInstallPrompt=null;hideInstallButton();showToast("Otavelle installed successfully");});
installAppButton?.addEventListener("click",async()=>{if(!deferredInstallPrompt)return;deferredInstallPrompt.prompt();const choice=await deferredInstallPrompt.userChoice;deferredInstallPrompt=null;if(choice?.outcome==="accepted")hideInstallButton();});
if("serviceWorker" in navigator){window.addEventListener("load",()=>{navigator.serviceWorker.register("./sw.js").catch(error=>console.warn("Otavelle offline support could not start:",error));});}
const STORAGE_KEY="otavelle-v2-progress";
const PROFILE_KEY="otavelle-v2-profile";
function readProfile(){try{const value=JSON.parse(localStorage.getItem(PROFILE_KEY)||"{}")||{};return {displayName:typeof value.displayName==="string"?value.displayName:"Guest profile",bio:typeof value.bio==="string"?value.bio:"Your personal space in the Otavelle universe.",avatar:typeof value.avatar==="string"&&!["✦","🌙","⚡","🌸","🔥","🐉","🎧","✨"].includes(value.avatar)?value.avatar:"default",equippedTitles:Array.isArray(value.equippedTitles)?value.equippedTitles.filter(x=>typeof x==="string").slice(0,3):[],favoriteAnimeId:typeof value.favoriteAnimeId==="string"?value.favoriteAnimeId:""};}catch{return {displayName:"Guest profile",bio:"Your personal space in the Otavelle universe.",avatar:"default",equippedTitles:[],favoriteAnimeId:""};}}
function saveProfile(profile){localStorage.setItem(PROFILE_KEY,JSON.stringify(profile));window.dispatchEvent(new CustomEvent("otavelle:profile-updated"));}
function equippedTitleIds(){return readProfile().equippedTitles;}
function saveEquippedTitleIds(ids){const profile=readProfile();profile.equippedTitles=ids.slice(0,3);saveProfile(profile);}
function hasStartedWatchingAnime(item){const record=appState.progress[item.id];if(!record)return false;if(record.status==="Watching"||record.status==="Completed")return true;if(Array.isArray(record.watchedEpisodes)&&record.watchedEpisodes.length>0)return true;return Object.values(record.watchedBySeason||{}).some(list=>Array.isArray(list)&&list.length>0);}
function populateFavouriteAnimeOptions(){const form=document.getElementById("account-profile-form"),select=form?.querySelector('[name="favoriteAnimeId"]');if(!select)return;const current=readProfile().favoriteAnimeId||"",anime=appState.catalogue.filter(item=>item.kind==="anime"&&!isGroupedAnime(item)&&hasStartedWatchingAnime(item)).sort((a,b)=>a.title.localeCompare(b.title));const placeholder=anime.length?"Choose your favourite anime...":appState.catalogue.some(item=>item.kind==="anime")?"Start watching an anime to unlock favourites...":"Anime catalogue is loading...";const search=form.querySelector("#favourite-anime-search"),query=(search?.value||"").trim().toLowerCase(),visible=anime.filter(item=>item.title.toLowerCase().includes(query));select.innerHTML=`<option value="">${placeholder}</option>${visible.map(item=>`<option value="${escapeHtml(item.id)}">${escapeHtml(item.title)}</option>`).join("")}`;select.value=visible.some(item=>item.id===current)?current:"";select.disabled=anime.length===0;select.setAttribute("aria-label",anime.length?"Choose a favourite from your watched anime":placeholder);}
function renderAccountProfile(){const profile=readProfile();const name=document.getElementById("account-display-name"),bio=document.getElementById("account-bio"),avatar=document.getElementById("account-avatar"),form=document.getElementById("account-profile-form"),favourite=document.getElementById("account-favourite-anime");if(name)name.textContent=profile.displayName&&profile.displayName!=="Guest profile"?profile.displayName:(window.OtavelleAuth?.getUser()?((window.OtavelleAuth.getUsername()?"@"+window.OtavelleAuth.getUsername():"Otavelle member")):"Guest profile");if(bio)bio.textContent=profile.bio||"Your personal space in the Otavelle universe.";if(avatar)avatar.innerHTML=`<img src="./assets/avatars/${/^[a-z0-9-]+$/.test(profile.avatar||"")?profile.avatar:"default"}.svg" alt="">`;const founderOption=form?.querySelector("[data-founder-option]");if(founderOption){const allowed=window.OtavelleAuth?.getUser?.()==="4da29d6d-1263-4a89-8a7f-b4b6887607d3";founderOption.hidden=!allowed;if(!allowed&&profile.avatar==="founder"){profile.avatar="default";saveProfile(profile);}}const anime=appState.catalogue.filter(item=>item.kind==="anime"&&!isGroupedAnime(item));if(form){populateFavouriteAnimeOptions();form.elements.displayName.value=profile.displayName==="Guest profile"?"":profile.displayName;form.elements.bio.value=profile.bio==="Your personal space in the Otavelle universe."?"":profile.bio;form.elements.avatar.value=profile.avatar;}if(favourite){const item=anime.find(entry=>entry.id===profile.favoriteAnimeId&&hasStartedWatchingAnime(entry));favourite.innerHTML=item?`<span>✧ FAVOURITE ANIME</span><strong>${escapeHtml(item.title)}</strong>`:`<span>✧ FAVOURITE ANIME</span><strong>No favourite selected yet</strong>`;}}
const appState={catalogue:[],progress:readProgress(),onePieceSagas:[],storyGuides:{},view:"home",previousView:"anime",selectedId:null,activeGenre:null,genreKind:"both"};
function readProgress(){try{const raw=JSON.parse(localStorage.getItem(STORAGE_KEY)||"{}")||{};return Object.fromEntries(Object.entries(raw).map(([id,value])=>{if(typeof value==="string")return[id,{status:value,watchedEpisodes:[],watchedBySeason:{}}];const v=value||{};return[id,{...v,status:v.status||"Plan to Watch",watchedEpisodes:Array.isArray(v.watchedEpisodes)?[...new Set(v.watchedEpisodes.map(Number).filter(n=>Number.isInteger(n)&&n>0))]:[],watchedBySeason:v.watchedBySeason&&typeof v.watchedBySeason==="object"?v.watchedBySeason:{}}]}));}catch{return {};}}
function progressFor(id){if(!appState.progress[id])appState.progress[id]={status:"Plan to Watch",watchedEpisodes:[],watchedBySeason:{}};const p=appState.progress[id];if(!Array.isArray(p.watchedEpisodes))p.watchedEpisodes=[];if(!p.watchedBySeason||typeof p.watchedBySeason!=="object")p.watchedBySeason={};return p;}
function seasonEpisodeRanges(item){let cursor=1;return (item?.seasons||[]).map((season,index)=>{const explicit=Number(season.episodeStart??season.startEpisode),start=Number.isInteger(explicit)&&explicit>0?explicit:cursor,count=Number(season.episodeCount??season.episodes)||0,end=count>0?start+count-1:start-1;cursor=Math.max(cursor,end+1);return {season,index,id:String(season.id||"season-"+(index+1)),start,end,count};}).filter(range=>range.count>0);}
function isExtraSeason(season){const label=[season?.title,season?.name].filter(Boolean).join(" ");return season?.isExtra===true||/\b(?:OVA|OAD|specials?|bonus stage|shorts?)\b/i.test(label);}
function mainSeasonEpisodeRanges(item){return seasonEpisodeRanges(item).filter(range=>!isExtraSeason(range.season));}
function extraSeasonEpisodeRanges(item){return seasonEpisodeRanges(item).filter(range=>isExtraSeason(range.season));}
function seasonProgress(id,seasonId){const p=progressFor(id);if(!p.watchedBySeason[seasonId])p.watchedBySeason[seasonId]=[];const list=p.watchedBySeason[seasonId],item=appState.catalogue.find(x=>x.id===id),range=seasonEpisodeRanges(item).find(entry=>entry.id===seasonId);if(range&&p.watchedEpisodes.length){const legacy=p.watchedEpisodes.filter(n=>n>=range.start&&n<=range.end);legacy.forEach(n=>{if(!list.includes(n))list.push(n);});if(legacy.length)p.watchedEpisodes=p.watchedEpisodes.filter(n=>n<range.start||n>range.end);list.sort((a,b)=>a-b);}return list;}
function syncAnimeWatchStatus(item,record,episodeWasChecked=false){
 if(!item||item.kind!=="anime")return;
 const ranges=seasonEpisodeRanges(item),guides=animeEpisodeGuides(item);
 let complete=false;
 if(guides.length){
  const total=guides.reduce((max,guide)=>Math.max(max,Number(guide.episodeRange?.[1])||0),0);
  const watched=new Set((record.watchedEpisodes||[]).map(Number).filter(n=>Number.isInteger(n)&&n>0));
  complete=total>0&&Array.from({length:total},(_,i)=>i+1).every(episode=>watched.has(episode));
 }else if(ranges.length){
  const mainRanges=mainSeasonEpisodeRanges(item);
  complete=mainRanges.length>0&&mainRanges.every(range=>{
   const watched=new Set(seasonProgress(item.id,range.id).map(Number));
   return Array.from({length:range.count},(_,i)=>range.start+i).every(episode=>watched.has(episode));
  });
 }else{
  const total=Number(item.episodes)||0;
  const watched=new Set((record.watchedEpisodes||[]).map(Number).filter(n=>Number.isInteger(n)&&n>0));
  complete=total>0&&Array.from({length:total},(_,i)=>i+1).every(episode=>watched.has(episode));
 }
 if(complete){record.status="Completed";return;}
 const hasWatched=(record.watchedEpisodes||[]).length>0||Object.values(record.watchedBySeason||{}).some(list=>Array.isArray(list)&&list.length>0);
 if(record.status==="Completed"){record.status=hasWatched?"Watching":"Plan to Watch";return;}
 if(episodeWasChecked&&["Plan to Watch","Dropped"].includes(record.status))record.status="Watching";
}
function saveProgress(){localStorage.setItem(STORAGE_KEY,JSON.stringify(appState.progress));window.dispatchEvent(new CustomEvent("otavelle:progress-updated"));updateStats();renderJourney();renderAccount();renderAnime();renderMovies();}window.addEventListener("otavelle:cloud-progress-loaded",()=>{appState.progress=readProgress();updateStats();renderJourney();renderAccount();renderAnime();renderMovies();});
function escapeHtml(value){return String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function statusOf(id){return appState.progress[id]?.status||"Plan to Watch";}
function releaseStatusBadge(status){const labels={airing:"Currently Airing",upcoming:"Upcoming",completed:"Completed"};return labels[status]?`<span class="release-status release-${status}">${labels[status]}</span>`:"";}
const ULTIMATE_ANIME_TITLES={"hell-mode-hardcore-gamer":"The Summoner Who Conquered Hell Mode","trapped-in-a-dating-sim":"The Mob Who Rewrote the Otome Game","welcome-to-demon-school-iruma-kun":"The Misfit Class’s Demon-School Legend","the-yakuzas-guide-to-babysitting":"The Sakuragi Family's Trusted Guardian","black-summoner":"The Battle-Hungry Summoner","campfire-cooking-in-another-world":"The World's Greatest Gourmet Adventurer","the-magical-revolution":"The Magical Revolution's True Partner","worlds-finest-assassin":"The World's Finest Assassin","strongest-exorcist-isekai":"The Reincarnated Master of Onmyō Arts","assassination-classroom":"The Ultimate Class 3-E Assassin","psycho-pass":"The Sibyl System's Chosen Inspector","the-seven-deadly-sins":"The Seventh Sin's Legend","k-on":"The Light Music Legend","the-quintessential-quintuplets":"The Quintuplet Heartkeeper","made-in-abyss":"Abyssal Explorer","violet":"The Legendary Auto Memory Doll","local-anime-naruto":"The Seventh Hokage","local-anime-narutoshippuden":"Hero of the Hidden Leaf","local-anime-borutonarutonextgenerations":"The Karma Master","local-anime-bleach":"Protector of the Three Worlds","local-anime-bleachthousandyearbloodwar":"Captain-Commander","local-anime-dragonball":"Legendary Saiyan","local-anime-dragonballz":"Earth's Ultimate Defender","local-anime-dragonballsuper":"Master of Ultra Instinct","local-anime-fairytail":"Wizard Saint","frieren":"The Keeper of Timeless Memories","local-anime-hunterxhunter":"Legendary Hunter","local-anime-gintama":"Legendary Yorozuya","local-anime-myheroacademia":"The Symbol of Peace","local-anime-attackontitan":"Wings of Freedom","local-anime-demonslayerkimetsunoyaiba":"The Ultimate Hashira","local-anime-haikyu":"The Little Giant","local-anime-fullmetalalchemistbrotherhood":"The Fullmetal Alchemist","local-anime-swordartonline":"The Black Swordsman","local-anime-tokyoghoul":"The One-Eyed King","local-anime-deathnote":"God of the New World","local-anime-steinsgate":"The Worldline Observer","local-anime-codegeass":"The Man Behind Zero","local-anime-yourlieinapril":"The Melody of Spring","local-anime-mobpsycho100":"The Ultimate Esper","local-anime-vinlandsaga":"The True Warrior","local-anime-drstone":"Founder of the Kingdom of Science","local-anime-kaguyasama":"Master of Love and Strategy","local-anime-tokyorevengers":"The Time-Leaping Guardian","local-anime-blackbutler":"The Queen’s Dark Phantomhive","local-anime-mushokutenseijoblessreincarnation":"The Reincarnated Sage","local-anime-therisingoftheshieldhero":"The Legendary Shield Guardian","solo-leveling":"The Shadow Monarch","spy-family":"The Perfectly Hidden Family","local-anime-onepiece":"King of the Pirates","local-anime-detectiveconan":"The Ultimate Truth Seeker","local-anime-pokmon":"The Pokémon Master","local-anime-blackclover":"The Wizard King","local-anime-jojosbizarreadventure":"The Joestar Legacy","local-anime-jujutsukaisen":"The Strongest Sorcerer","local-anime-onepunchman":"The Hero for Fun","local-anime-rezerostartinglifeinanotherworld":"The Return by Death Survivor","local-anime-chainsawman":"The Devil Hunter","local-anime-theapothecarydiaries":"The Imperial Medicine Sage","local-anime-bluelock":"The World's Greatest Striker","local-anime-slamdunk":"The Court Legend","fate-stay-night":"Master of the Holy Grail","fate-zero":"Master of the Holy Grail","fate-unlimited-blade-works":"Master of the Holy Grail","fate-apocrypha":"Master of the Holy Grail","fate-extra-last-encore":"Master of the Holy Grail","lord-el-melloi-ii-case-files":"Master of the Holy Grail","fate-grand-order-babylonia":"Master of the Holy Grail","neon-genesis-evangelion":"The Human Instrumentality Survivor","puella-magi-madoka-magica":"The Witch's Destiny Breaker","bungo-stray-dogs":"The Armed Detective Legend","rascal-does-not-dream":"The Puberty Syndrome Sage","free-iwatobi-swim-club":"The Eternal Champion of the Waves","sound-euphonium":"The Golden Baton","miss-kobayashis-dragon-maid":"The Dragon's Trusted Companion","overlord":"The Supreme Ruler of Nazarick","fire-force":"The Ultimate Fire Soldier","classroom-of-the-elite":"The White Room's Perfect Mastermind","konosuba":"The Crimson Demon's Greatest Adventurer","that-time-i-got-reincarnated-as-a-slime":"The Great Jura Tempest Ruler","blue-exorcist":"The Azure Flame Exorcist","kurokos-basketball":"The Phantom Sixth Man","irregular-at-magic-high-school":"The Ultimate Strategic Magician","oshi-no-ko":"The Star’s Reborn Legacy","dandadan":"The Turbo Granny Spirit Hunter","kaiju-no-8":"The Defense Force’s Living Weapon","the-promised-neverland":"Grace Field’s Escape Strategist","parasyte-the-maxim":"The Perfect Symbiosis","hells-paradise":"Seeker of the Elixir of Life","mashle-magic-and-muscles":"The Divine Visionary","tower-of-god":"The Irregular Who Conquered the Tower","the-eminence-in-shadow":"Master of the Shadow Garden","erased":"The Butterfly Effect Guardian","the-disastrous-life-of-saiki-k":"The Psychic Who Desires Peace","cowboy-bebop":"The Bounty Hunter Beyond the Stars","horimiya":"The Heart Behind the Hori Smile","toradora":"The Palmtop Tiger’s Trusted Ally","no-game-no-life":"The Unbeatable Blank","akame-ga-kill":"Night Raid’s Legendary Assassin","darling-in-the-franxx":"The Strelizia’s Chosen Partner","the-ancient-magus-bride":"The Thorned Mage’s Beloved","wind-breaker":"Bofurin’s Guardian","blue-box":"The Heart of the Court","sakamoto-days":"The Legendary Retired Assassin","delicious-in-dungeon":"The Dungeon’s Master Chef","the-fragrant-flower-blooms-with-dignity":"The Blooming Heart","gachiakuta":"The Sphere’s Relic Cleaner","my-dress-up-darling":"The Legendary Cosplay Artisan","bocchi-the-rock":"Kessoku Band's Courageous Guitarist","the-dangers-in-my-heart":"The Heart's Quiet Confession","oregairu":"The Service Club's True Answer","noragami":"The Stray God's Beloved Regalia","the-elusive-samurai":"The Uncatchable Hojo Heir","86-eighty-six":"The Spearhead Squadron’s Last Stand","shangri-la-frontier":"The Legendary Game Hunter","a-sign-of-affection":"The World Beyond Words","the-angel-next-door-spoils-me-rotten":"The Neighbourhood’s Guardian Angel","the-faraway-paladin":"The Faraway Paladin’s Oath","my-love-story-with-yamada-kun-at-lv999":"The Level 999 Love Story","samurai-champloo":"The Sunflower Samurai's Companion","great-pretender":"The World's Greatest Confidence Artist","hyouka":"The Classic Literature Club's Master Detective","durarara":"The Ikebukuro Urban Legend","zom-100":"The Ultimate Bucket List Survivor","a-place-further-than-the-universe":"The Antarctic Dream Chaser","monster":"The Truth Behind Johan Liebert","fruits-basket-2019":"The Zodiac's Heartkeeper","hellsing-ultimate":"The Hellsing Organization's Ultimate Weapon","the-tatami-galaxy":"The Master of the Four-and-a-Half Tatami","odd-taxi":"The Driver Who Unraveled the Mystery","death-parade":"The Arbiter of Souls","local-anime-dragonballgt":"The Shadow Dragon Conqueror","local-anime-dragonballzkai":"The Kaioken's True Master","local-anime-dragonballdaima":"The Demon Realm's Liberator","local-anime-honorstudentmagichighschool":"First High's Top Honor Student","local-anime-myheroacademiavigilantes":"The Underground Hero","berserk-1997":"The Black Swordsman’s Legacy","gurren-lagann":"The Man Who Pierced the Heavens","serial-experiments-lain":"The Wired's Omnipresent Observer","orb-on-the-movements-of-the-earth":"The Heliocentric Truth Seeker","lazarus":"The Last Hope of Humanity","the-summer-hikaru-died":"The Truth Behind the Returned Friend","girls-band-cry":"The Unbreakable Voice of Togenashi Togeari","apocalypse-hotel":"The Galaxy's Finest Hotelier","medalist":"The Ice-Rink Dream Chaser","zenshu":"The Animator Who Rewrote Her Favorite World","witch-watch":"The Witch's Fated Familiar","to-be-hero-x":"The Hero Who Rose Above Trust","kowloon-generic-romance":"The Memory Keeper of Kowloon","heavenly-delusion":"The Wanderer Who Searched for Heaven","makeine-too-many-losing-heroines":"The Background Boy Who Collected Losing Heroines","jellyfish-cant-swim-in-the-night":"The Artist Who Lit Up the Night","yatagarasu-raven-does-not-choose-its-master":"The Raven Who Unraveled Yamauchi","clevatess":"The Dark Beast Lord Who Became the World's Last Hope","city-the-animation":"The Resident Who Turned Every Day into an Adventure","ruri-rocks":"The Mineral Explorer Who Found Beauty in Every Stone","ameku-md-doctor-detective":"The Genius Doctor Who Diagnosed the Impossible","brilliant-healer-new-life-in-shadows":"The Shadow Clinic's Legendary Healer","too-perfect-saint":"The Saint Who Found Her True Worth","water-magician":"The World's Strongest Water Magician","takopis-original-sin":"The Happy Alien Who Faced the Truth","shiunji-family-children":"The Shiunji Family's Keeper of Bonds","banished-court-magician":"The Legendary Support Mage","akane-banashi":"The Rakugo Prodigy Who Defied Tradition","black-torch":"The Shinobi Who Befriended a Mononoke","magic-repo-man":"The Debt Collector of Infinite Magic","sentenced-to-be-a-hero":"The Undying Hero of Penal Unit 9004","hana-kimi":"The Girl Who Conquered the All-Boys Academy","journal-with-witch":"The Keeper of a Quiet, Unwritten Life"};
function showToast(message){const el=document.getElementById("toast");el.textContent=message;el.classList.add("show");clearTimeout(showToast.timer);showToast.timer=setTimeout(()=>el.classList.remove("show"),1900);}
function imageUrl(record){return record?.artwork?.url||record?.posterUrl||record?.imageUrl||"";}
function posterMarkup(record,kind="anime",extra=""){const url=imageUrl(record),title=record.title||record.name||"Poster";return `<div class="poster ${kind} ${extra}">${url?`<img src="${escapeHtml(url)}" alt="${escapeHtml(title)}" loading="lazy" referrerpolicy="no-referrer" data-failed-class="poster-failed" onerror="this.onerror=null;this.parentElement.classList.add(this.dataset.failedClass)">`:""}<span class="poster-fallback" aria-hidden="true"><span class="poster-fallback-mark">${kind==="movie"?"✦":"✧"}</span><span class="poster-fallback-title">${escapeHtml(title)}</span><span class="poster-fallback-note">Artwork unavailable</span></span></div>`;}
function cardMarkup(item){const status=statusOf(item.id),kind=item.kind==="movie"?"movie":"anime",progress=appState.progress[item.id]||{},watched=(progress.watchedEpisodes?.length||0)+Object.values(progress.watchedBySeason||{}).reduce((sum,list)=>sum+(Array.isArray(list)?list.length:0),0),wasTitleEarned=Boolean(progress.ultimateTitleEarned),titleProgress=kind==="anime"&&ULTIMATE_ANIME_TITLES[item.id]?animeTitleCompletion(item):null;if(titleProgress?.earned&&!wasTitleEarned)localStorage.setItem(STORAGE_KEY,JSON.stringify(appState.progress));const earnedTitle=titleProgress?`<small class="card-earned-title ${titleProgress.earned?"is-earned":"is-locked"}" aria-label="${titleProgress.earned?"Ultimate title earned":"Ultimate title locked"}">${titleProgress.earned?"👑":"🔒"} ${titleProgress.earned?"ULTIMATE TITLE EARNED":"ULTIMATE TITLE · LOCKED"}: ${escapeHtml(ULTIMATE_ANIME_TITLES[item.id])}</small>`:"";return `<article class="title-card"><a class="card-open" href="#detail" data-open-title="${escapeHtml(item.id)}" aria-label="View details for ${escapeHtml(item.title)}">${posterMarkup(item,kind)}<div class="card-body"><span class="card-kind">${kind==="movie"?"ANIME MOVIE":escapeHtml(item.relationType||"ANIME SERIES")}</span>${kind==="anime"?releaseStatusBadge(item.releaseStatus):""}<h3 class="card-title">${escapeHtml(item.title)}</h3>${kind==="anime"?`<small class="card-progress">${watched} episode${watched===1?"":"s"} watched</small>${earnedTitle}`:`<small class="card-progress">${item.releaseStatus==="upcoming"?escapeHtml(item.meta||"Upcoming"):item.year?String(item.year):""}</small>`}</div></a><div class="card-status"><select class="status-select" data-progress-id="${escapeHtml(item.id)}" aria-label="Watch status for ${escapeHtml(item.title)}">${["Plan to Watch","Watching","Completed","On Hold","Dropped"].map(x=>`<option ${status===x?"selected":""}>${x}</option>`).join("")}</select></div></article>`;}
function renderGrid(target,items,empty){const el=document.getElementById(target);el.innerHTML=items.length?items.map(cardMarkup).join(""):`<div class="empty-state">${empty}</div>`;}
function filtered(kind,query=""){const q=query.trim().toLowerCase();return appState.catalogue.filter(x=>x.kind===kind&&!isGroupedAnime(x)&&(!q||x.title.toLowerCase().includes(q)||(x.searchTerms||[]).some(t=>String(t).toLowerCase().includes(q))));}
function isGroupedAnime(item){return item.kind==="anime"&&Boolean(item.parentAnimeId);}
function updateStats(){const visible=appState.catalogue.filter(item=>!isGroupedAnime(item));document.getElementById("stat-total").textContent=visible.length;document.getElementById("stat-watching").textContent=visible.filter(item=>statusOf(item.id)==="Watching").length;document.getElementById("stat-completed").textContent=visible.filter(item=>statusOf(item.id)==="Completed").length;}
function renderAnime(){const input=document.getElementById("anime-search");if(!input)return;const items=filtered("anime",input.value);renderGrid("anime-grid",items,"No anime found. Try another search.");document.getElementById("anime-count").textContent=items.length+" titles";}
function renderMovies(){const input=document.getElementById("movies-search");if(!input)return;const items=filtered("movie",input.value);renderGrid("movies-grid",items,"No anime movies found. Try another search.");document.getElementById("movies-count").textContent=items.length+" films";}
function renderGenres(){const root=document.getElementById("genres-content");if(!root)return;const types=[{id:"anime",label:"Anime"},{id:"movie",label:"Movies"},{id:"both",label:"Both"}];const pool=appState.catalogue.filter(x=>!isGroupedAnime(x)&&(appState.genreKind==="both"||x.kind===appState.genreKind)),counts=new Map();pool.forEach(item=>(item.genres||[]).forEach(genre=>{if(!counts.has(genre))counts.set(genre,{anime:0,movie:0});counts.get(genre)[item.kind==="movie"?"movie":"anime"]++;}));const selector=`<div class="genre-type-switch" role="group" aria-label="Choose content type">${types.map(type=>`<button type="button" class="genre-type-button ${appState.genreKind===type.id?"active":""}" data-genre-kind="${type.id}" aria-pressed="${appState.genreKind===type.id}">${type.label}</button>`).join("")}</div>`;if(!appState.activeGenre){const names=[...counts.keys()].sort((a,b)=>a.localeCompare(b));root.innerHTML=selector+`<div class="genre-grid">${names.map(name=>{const count=counts.get(name),detail=appState.genreKind==="anime"?count.anime+" anime":appState.genreKind==="movie"?count.movie+" movies":count.anime+" anime · "+count.movie+" movies";return `<button type="button" class="genre-card" data-genre="${escapeHtml(name)}"><span>EXPLORE GENRE</span><strong>${escapeHtml(name)}</strong><small>${detail}</small></button>`;}).join("")}</div>`;return;}const matches=pool.filter(item=>(item.genres||[]).includes(appState.activeGenre));root.innerHTML=selector+`<div class="genre-results-heading"><button type="button" class="text-button" data-genre-back>← All genres</button><div><span class="eyebrow">${appState.genreKind==="both"?"ANIME & MOVIE GENRE":appState.genreKind==="movie"?"MOVIE GENRE":"ANIME GENRE"}</span><h3>${escapeHtml(appState.activeGenre)}</h3><p>${matches.length} result${matches.length===1?"":"s"} · ${matches.filter(x=>x.kind==="anime").length} anime · ${matches.filter(x=>x.kind==="movie").length} movies</p></div></div><div id="genre-results-grid" class="title-grid"></div>`;renderGrid("genre-results-grid",matches,"No titles currently listed in this genre.");}
function journeyEpisodeTotals(anime){
 let watched=0,total=0;
 anime.forEach(item=>{
  // Keep My Journey aligned with Watch Stats: count explicitly watched main-series
  // episodes only, excluding separately tracked OVAs and specials.
  watched+=watchStatsEpisodeCount(item);
  total+=watchStatsEpisodeTotal(item);
 });
 return {watched,total};
}
function animeTitleCompletion(item){
 const record=progressFor(item.id);
 if(record.ultimateTitleEarned)return {earned:true,missingData:false,total:0};
 const mainRanges=mainSeasonEpisodeRanges(item);
 if(mainRanges.length){
  const total=mainRanges.reduce((sum,range)=>sum+range.count,0);
  if(total<=0)return {earned:false,missingData:true,total:0};
  const complete=mainRanges.every(range=>{
   const watched=new Set(seasonProgress(item.id,range.id).map(Number));
   return Array.from({length:range.count},(_,i)=>range.start+i).every(number=>watched.has(number));
  });
  if(!complete)return {earned:false,missingData:false,total};
  record.ultimateTitleEarned=true;
  return {earned:true,missingData:false,total};
 }
 const guides=animeEpisodeGuides(item);
 const guideTotal=guides.length?guides.reduce((max,guide)=>Math.max(max,Number(guide.episodeRange?.[1])||0),0):0;
 const total=guideTotal>0?guideTotal:(Number(item.episodes)>0?Number(item.episodes):0);
 if(!Number.isInteger(total)||total<=0)return {earned:false,missingData:true,total:0};
 const watched=new Set((record.watchedEpisodes||[]).map(Number).filter(n=>Number.isInteger(n)&&n>0));
 for(let episode=1;episode<=total;episode++)if(!watched.has(episode))return {earned:false,missingData:false,total};
 record.ultimateTitleEarned=true;
 return {earned:true,missingData:false,total};
}
function renderUltimateAnimeTitles(){
 const root=document.getElementById('account-ultimate-titles');
 if(!root)return;
 let changed=false;
 const entries=appState.catalogue.filter(item=>item.kind==='anime'&&ULTIMATE_ANIME_TITLES[item.id]).map(item=>{
  const wasEarned=Boolean(appState.progress[item.id]?.ultimateTitleEarned);
  const progress=animeTitleCompletion(item);
  if(!wasEarned&&progress.earned)changed=true;
  return {item,title:ULTIMATE_ANIME_TITLES[item.id],...progress};
 });
 if(changed)localStorage.setItem(STORAGE_KEY,JSON.stringify(appState.progress));
 const earned=entries.filter(entry=>entry.earned).length;
 const count=document.getElementById('account-ultimate-count');
 if(count)count.textContent=earned+' / '+entries.length;
 const equipped=equippedTitleIds();
 root.innerHTML=entries.map(({item,title,earned,missingData,total})=>{
  const selected=equipped.includes(item.id);
  const button=earned?`<button type="button" class="title-equip-button ${selected?"selected":""}" data-equip-title="${escapeHtml(item.id)}">${selected?"Equipped ✓":"Equip title"}</button>`:"";
  return `<article class="anime-title-card ${earned?"earned":""}"><span class="anime-title-emblem" aria-hidden="true">${earned?"👑":"✧"}</span><div class="anime-title-copy"><span class="eyebrow">${escapeHtml(item.title)}</span><strong>${escapeHtml(title)}</strong><small>${earned?"ULTIMATE TITLE EARNED":missingData?"EPISODE DATA NEEDED":"WATCH ALL "+total+" EPISODES TO UNLOCK"}</small></div><span class="anime-title-state">${earned?"EARNED":missingData?"DATA NEEDED":"LOCKED"}</span>${button}</article>`;
 }).join("");
 renderEquippedTitles(entries.filter(entry=>entry.earned));
}
function journeyAchievement(title,detail,unlocked,icon){return `<article class="achievement-card ${unlocked?"unlocked":"locked"}"><span class="achievement-icon" aria-hidden="true">${icon}</span><div><strong>${title}</strong><p>${detail}</p></div><span class="achievement-state">${unlocked?"UNLOCKED":"IN PROGRESS"}</span></article>`;}
function renderJourneyStatusGroups(target,items,kind){
 const root=document.getElementById(target);if(!root)return;
 const statuses=["Watching","Completed","On Hold","Dropped","Plan to Watch"];
 root.innerHTML=statuses.map(status=>{
  const matches=items.filter(item=>statusOf(item.id)===status).sort((a,b)=>a.title.localeCompare(b.title));
  return `<section class="journey-status-group"><div class="journey-status-heading"><h4>${status}</h4><span class="result-count">${matches.length}</span></div><div class="title-grid">${matches.length?matches.map(cardMarkup).join(""):`<div class="empty-state">No ${kind==="anime"?"anime":"movies"} in this section yet.</div>`}</div></section>`;
 }).join("");
}
function renderJourney(){
 const tracked=appState.catalogue.filter(item=>!isGroupedAnime(item)&&statusOf(item.id)!=="Plan to Watch");
 const anime=tracked.filter(item=>item.kind==="anime"),movies=tracked.filter(item=>item.kind==="movie");
 const completedAnime=anime.filter(item=>statusOf(item.id)==="Completed").length;
 const completedMovies=movies.filter(item=>statusOf(item.id)==="Completed").length;
 const completed=tracked.filter(item=>statusOf(item.id)==="Completed").length;
 const episodes=journeyEpisodeTotals(appState.catalogue.filter(item=>item.kind==="anime"&&!isGroupedAnime(item)));
 const stats=[
  ["IN YOUR JOURNEY",tracked.length,"Anime & movies you're tracking","✧"],
  ["ANIME COMPLETED",completedAnime,"Series marked completed","◈"],
  ["MOVIES WATCHED",completedMovies,"Films marked completed","▣"],
  ["EPISODES WATCHED",episodes.watched,"Episodes you've marked watched","✦"]
 ];
 const statsRoot=document.getElementById("journey-stats");
 if(statsRoot)statsRoot.innerHTML=stats.map(([label,value,note,icon])=>`<article class="journey-stat-card"><span class="journey-stat-icon" aria-hidden="true">${icon}</span><span class="journey-stat-label">${label}</span><strong>${value}</strong><small>${note}</small></article>`).join("");
 const episodeTotal=document.getElementById("journey-episode-total"),bar=document.getElementById("journey-episode-bar"),note=document.getElementById("journey-progress-note");
 if(episodeTotal)episodeTotal.textContent=episodes.watched.toLocaleString();
 if(bar)bar.style.width=(episodes.total?Math.min(100,episodes.watched/episodes.total*100):0)+"%";
 if(note)note.textContent=episodes.total?episodes.watched.toLocaleString()+" watched out of "+episodes.total.toLocaleString()+" verified catalogue episodes. Titles without confirmed episode counts are not included in the total.":"Your watched episodes are counted above. Verified episode totals will appear here as catalogue data is added.";
 const achievements=document.getElementById("journey-achievements-grid");
 if(achievements)achievements.innerHTML=[
  journeyAchievement("First steps","Track your first anime or movie.",tracked.length>=1,"✧"),
  journeyAchievement("Episode explorer","Mark 10 episodes as watched.",episodes.watched>=10,"✦"),
  journeyAchievement("Story finisher","Complete your first anime series.",completedAnime>=1,"◈"),
  journeyAchievement("Movie night","Complete your first anime movie.",completedMovies>=1,"▣"),
  journeyAchievement("A growing collection","Complete 5 anime or movies.",completed>=5,"★"),
  journeyAchievement("Marathon spirit","Watch 100 episodes.",episodes.watched>=100,"✺")
 ].join("");
 renderUltimateAnimeTitles();
 const animeLibrary=appState.catalogue.filter(item=>item.kind==="anime"&&!isGroupedAnime(item)),movieLibrary=appState.catalogue.filter(item=>item.kind==="movie");
 const animeCount=document.getElementById("journey-anime-count"),movieCount=document.getElementById("journey-movie-count");
 if(animeCount)animeCount.textContent=anime.length+" tracked";
 if(movieCount)movieCount.textContent=movies.length+" tracked";
 renderJourneyStatusGroups("journey-anime-status-groups",animeLibrary,"anime");
 renderJourneyStatusGroups("journey-movie-status-groups",movieLibrary,"movie");
}

function watchStatsEpisodeCount(item){
 const record=appState.progress[item.id]||{};
 const ranges=mainSeasonEpisodeRanges(item);
 // Count only episodes explicitly present in saved progress. A manually selected
 // "Completed" status must never imply that every episode was watched.
 if(ranges.length){
  const counted=new Set();
  ranges.forEach(range=>{
   const seasonList=record.watchedBySeason?.[range.id];
   const saved=Array.isArray(seasonList)?seasonList:[];
   saved.concat(record.watchedEpisodes||[])
    .map(Number)
    .filter(n=>Number.isInteger(n)&&n>=range.start&&n<=range.end)
    .forEach(n=>counted.add(n));
  });
  const legacy=(record.watchedEpisodes||[]).map(Number)
   .filter(n=>Number.isInteger(n)&&n>0&&!ranges.some(range=>n>=range.start&&n<=range.end));
  return counted.size+new Set(legacy).size;
 }
 return new Set((record.watchedEpisodes||[]).map(Number).filter(n=>Number.isInteger(n)&&n>0)).size;
}
function watchStatsEpisodeTotal(item){
 const ranges=mainSeasonEpisodeRanges(item);
 if(ranges.length)return ranges.reduce((sum,range)=>sum+range.count,0);
 const guides=animeEpisodeGuides(item);
 if(guides.length)return guides.reduce((max,guide)=>Math.max(max,Number(guide.episodeRange?.[1])||0),0);
 return Number(item.episodes)>0?Number(item.episodes):0;
}
function watchStatsEpisodeRuntime(item){
 const actual=Number(item.episodeRuntimeMinutes||item.runtimePerEpisodeMinutes||item.episodeDurationMinutes);
 if(Number.isFinite(actual)&&actual>0)return actual;
 const format=String(item.format||item.meta||"").toLowerCase();
 return /\b(?:ona|short|web short)\b/.test(format)?12:24;
}
function watchStatsMovieRuntime(item){
 const actual=Number(item.runtimeMinutes||item.durationMinutes||item.runtime);
 if(Number.isFinite(actual)&&actual>0)return actual;
 const duration=String(item.duration||"").match(/(?:(\d+)\s*h)?\s*(?:(\d+)\s*m)?/i);
 if(duration&&(duration[1]||duration[2]))return Number(duration[1]||0)*60+Number(duration[2]||0);
 return 110;
}
function watchStatsProfileName(){
 const profile=readProfile();
 const authName=window.OtavelleAuth?.getUsername?.();
 return profile.displayName&&profile.displayName!=="Guest profile"?profile.displayName:(authName?"@"+authName:"Guest Explorer");
}
function watchStatsData(){
 const anime=appState.catalogue.filter(item=>item.kind==="anime"&&!isGroupedAnime(item));
 const movies=appState.catalogue.filter(item=>item.kind==="movie");
 let episodes=0,animeHours=0,movieHours=0,shortEpisodes=0,shortHours=0,tvEpisodes=0,tvHours=0,tracked=0,completed=0,trackedEpisodeTotal=0,animeCompleted=0,animeInProgress=0;
 const genreHours=new Map();
 const addGenres=(item,hours)=>{
  const genres=Array.isArray(item.genres)?[...new Set(item.genres.filter(Boolean))]:[];
  if(!genres.length)return;
  const share=hours/genres.length;
  genres.forEach(genre=>genreHours.set(genre,(genreHours.get(genre)||0)+share));
 };
 anime.forEach(item=>{
  const status=statusOf(item.id);
  if(status!=="Plan to Watch"){tracked++;if(status==="Completed")completed++;trackedEpisodeTotal+=watchStatsEpisodeTotal(item);}
  if(status==="Completed")animeCompleted++;
  if(status==="Watching")animeInProgress++;
  const count=watchStatsEpisodeCount(item);
  if(!count)return;
  episodes+=count;
  const hours=count*watchStatsEpisodeRuntime(item)/60;
  animeHours+=hours;
  if(/\b(?:ona|short|web short)\b/i.test(String(item.format||item.meta||""))){shortEpisodes+=count;shortHours+=hours;}else{tvEpisodes+=count;tvHours+=hours;}
  addGenres(item,hours);
 });
 let watchedMovies=0;
 movies.forEach(item=>{
  const status=statusOf(item.id);
  if(status!=="Plan to Watch"){tracked++;if(status==="Completed")completed++;}
  if(status!=="Completed")return;
  watchedMovies++;
  const hours=watchStatsMovieRuntime(item)/60;
  movieHours+=hours;
  addGenres(item,hours);
 });
 const totalHours=animeHours+movieHours;
 const xp=episodes*20+watchedMovies*50;
 const level=Math.floor(xp/500)+1;
 const xpProgress=xp%500;
 const completionRate=tracked?completed/tracked*100:0;
 const topGenres=[...genreHours.entries()].sort((a,b)=>b[1]-a[1]).slice(0,5);
 let title="Freshly Summoned",diagnosis="Your anime adventure is just getting started.";
 if(totalHours>=500){title="Anime Overlord";diagnosis="Touched grass recently? The records are inconclusive.";}
 else if(totalHours>=250){title="Sleep Negotiator";diagnosis="You and your sleep schedule are no longer on speaking terms.";}
 else if(totalHours>=100){title="Dedicated Binger";diagnosis="The phrase “one more episode” has become a lifestyle.";}
 else if(totalHours>=25){title="Weekend Warrior";diagnosis="Your watchlist is beginning to look like a second job.";}
 else if(totalHours>=5){title="Opening Enjoyer";diagnosis="You came for one episode. The algorithm knows what happened next.";}
 return {anime,movies,episodes,watchedMovies,animeCompleted,animeInProgress,animeHours,movieHours,shortEpisodes,shortHours,tvEpisodes,tvHours,totalHours,days:totalHours/24,xp,level,xpProgress,xpPercent:xpProgress/500*100,completionRate,tracked,completed,trackedEpisodeTotal,topGenres,genrePersona:watchStatsGenrePersona(topGenres),title,diagnosis,name:watchStatsProfileName()};
}

function watchStatsGenrePersona(topGenres){
 const lead=String(topGenres?.[0]?.[0]||"").toLowerCase();
 const personas={action:["The Adrenaline Seeker","Big battles, bold choices and stories that never sit still."],adventure:["The World Explorer","You love discovering new worlds and following a story wherever it leads."],comedy:["The Mood Lifter","Quick laughs and light-hearted stories are a big part of your watchlist."],drama:["The Story Devotee","You gravitate towards emotional journeys and characters that stay with you."],fantasy:["The Realm Wanderer","Magic, impossible worlds and imaginative adventures are your comfort zone."],romance:["The Heart Collector","Relationships, heartfelt moments and slow-burn stories stand out in your taste."],mystery:["The Clue Hunter","You enjoy connecting clues and staying one step ahead of a story."],thriller:["The Suspense Seeker","Tension, twists and unpredictable stories keep you hooked."],horror:["The Fearless Viewer","You are drawn to darker stories and the thrill of the unknown."],"sci-fi":["The Future Thinker","You enjoy bold ideas, strange worlds and stories that ask what comes next."],"science fiction":["The Future Thinker","You enjoy bold ideas, strange worlds and stories that ask what comes next."],"slice of life":["The Everyday Observer","You find meaning in character moments and the little details of everyday life."],sports:["The Competition Spirit","Training arcs, teamwork and hard-earned victories are your kind of story."],supernatural:["The Beyond-Seeker","You enjoy stories where the ordinary meets the mysterious."]};
 if(!lead)return {name:"The Genre Explorer",description:"Watch more stories and your personal genre profile will take shape."};
 const match=Object.entries(personas).find(([key])=>lead.includes(key));
 return {name:match?match[1][0]:"The Genre Explorer",description:match?match[1][1]:"Your watch history has its own mix of genres. Keep exploring to reveal your signature taste."};
}
function watchStatsRadarEntries(topGenres){
 const entries=(topGenres||[]).slice(0,6).map(([genre,hours])=>({genre:String(genre),hours:Number(hours)||0}));
 if(entries.length&&entries.length<3){const placeholders=["More genres","Discover"];while(entries.length<3)entries.push({genre:placeholders.shift(),hours:0});}
 return entries;
}
function watchStatsRadarMarkup(topGenres){
 const entries=watchStatsRadarEntries(topGenres);
 if(!entries.length)return '<p class="watch-stats-empty">Your genre radar will appear after you record watched episodes or completed movies with genre information.</p>';
 const cx=160,cy=126,r=82,max=Math.max(...entries.map(entry=>entry.hours),0.001),point=(index,scale)=>{const angle=-Math.PI/2+Math.PI*2*index/entries.length;return {x:cx+Math.cos(angle)*r*scale,y:cy+Math.sin(angle)*r*scale,angle};};
 const grid=[.25,.5,.75,1].map(scale=>'<polygon points="'+entries.map((_,i)=>{const p=point(i,scale);return p.x.toFixed(1)+','+p.y.toFixed(1);}).join(' ')+'" />').join('');
 const axes=entries.map((entry,i)=>{const p=point(i,1),label=point(i,1.28),anchor=Math.cos(p.angle)>.25?'start':Math.cos(p.angle)<-.25?'end':'middle';return '<line x1="'+cx+'" y1="'+cy+'" x2="'+p.x.toFixed(1)+'" y2="'+p.y.toFixed(1)+'" /><text x="'+label.x.toFixed(1)+'" y="'+(label.y+4).toFixed(1)+'" text-anchor="'+anchor+'">'+escapeHtml(entry.genre)+'</text>';}).join('');
 const values=entries.map((entry,i)=>{const p=point(i,entry.hours/max);return p.x.toFixed(1)+','+p.y.toFixed(1);}).join(' ');
 return '<svg class="watch-genre-radar" viewBox="0 0 320 260" role="img" aria-label="Genre affinity radar chart. The strongest genre is '+escapeHtml(entries[0].genre)+'." ><g class="radar-grid">'+grid+'</g><g class="radar-axes">'+axes+'</g><polygon class="radar-area" points="'+values+'" /><circle class="radar-centre" cx="'+cx+'" cy="'+cy+'" r="3" /></svg>';
}

function renderWatchStats(){
 const root=document.getElementById("watch-stats-content");
 if(!root)return;
 const data=watchStatsData();
 const hours=data.totalHours.toFixed(1);
 const genreMarkup=watchStatsRadarMarkup(data.topGenres);
  const genrePersona=data.genrePersona;
  const xpRemaining=500-data.xpProgress;
 const card=document.createElement("article");
 card.id="watch-stats-card";
 card.className="watch-stats-card";
 card.innerHTML=
  '<div class="watch-stats-card-header"><div><span class="watch-stats-brand-mark">✦</span><span class="watch-stats-brand">OTAVELLE</span><small>YOUR WATCH STATS</small></div><span class="watch-stats-season-tag">PROGRESSIVE STATUS · LV.'+data.level+'</span></div>'+
  '<div class="watch-stats-card-title"><div><span class="eyebrow">THE “NO LIFE” PROGRESSION</span><h2>YOUR ANIME JOURNEY</h2></div><span class="watch-stats-spark">✧</span></div>'+
  '<div class="watch-stats-main-grid">'+
   '<section class="watch-stats-profile-panel"><div class="watch-stats-avatar" aria-hidden="true">✦</div><div class="watch-stats-profile-copy"><span class="watch-stats-kicker">PLAYER PROFILE</span><h3>'+escapeHtml(data.name)+'</h3><span class="watch-stats-rank">'+escapeHtml(data.title)+'</span><p class="watch-stats-diagnosis">“'+escapeHtml(data.diagnosis)+'”</p></div><div class="watch-stats-hours"><span>ESTIMATED TIME WATCHED</span><strong>'+hours+'<small> HOURS</small></strong><p>'+data.days.toFixed(1)+' days in anime worlds · '+data.episodes.toLocaleString()+' episodes</p><em>Could have learned a new language. Chose anime instead. 😌</em></div></section>'+
   '<section class="watch-stats-runtime-panel"><div class="watch-stats-panel-heading"><div><span class="eyebrow">EPISODE LENGTH MATH</span><h3>The cold hard facts</h3></div><span class="watch-stats-equation">TIME × STORIES</span></div>'+
    '<div class="watch-runtime-row"><span class="watch-runtime-icon">▣</span><div><strong>TV anime</strong><small>24 min estimate / episode</small></div><b>'+data.tvEpisodes.toLocaleString()+' eps</b><strong>'+data.tvHours.toFixed(1)+'h</strong></div>'+
    '<div class="watch-runtime-row"><span class="watch-runtime-icon">◉</span><div><strong>Shorts / ONA</strong><small>12 min estimate / episode</small></div><b>'+data.shortEpisodes.toLocaleString()+' eps</b><strong>'+data.shortHours.toFixed(1)+'h</strong></div>'+
    '<div class="watch-runtime-row"><span class="watch-runtime-icon">🎬</span><div><strong>Anime movies</strong><small>110 min estimate / film</small></div><b>'+data.watchedMovies+' films</b><strong>'+data.movieHours.toFixed(1)+'h</strong></div>'+
    '<div class="watch-runtime-total"><span>TOTAL WATCH TIME</span><strong>'+hours+' hours</strong></div>'+
    '<p class="watch-stats-footnote">Runtime estimates use catalogue values when available; otherwise TV episodes default to 24 minutes and films to 110 minutes. Shorts/ONA default to 12 minutes.</p></section>'+
  '</div>'+
  '<section class="watch-stats-xp-panel"><div><span class="eyebrow">XP PROGRESS</span><h3>Level '+data.level+'</h3><p>'+Math.round(data.xpPercent)+'% to Level '+(data.level+1)+' · '+xpRemaining+' XP to go · '+data.completionRate.toFixed(1)+'% title completion</p></div><div class="watch-xp-bar"><i style="width:'+data.xpPercent+'%"></i></div><small>'+data.xp.toLocaleString()+' XP · 20 XP per episode · 50 XP per completed movie</small></section>'+
  '<div class="watch-stats-lower-grid"><section class="watch-stats-metrics"><div class="watch-metric"><span>EPISODES WATCHED</span><strong>'+data.episodes.toLocaleString()+'</strong><small>Explicitly saved episode progress</small></div><div class="watch-metric"><span>ANIME COMPLETED</span><strong>'+data.animeCompleted+'</strong><small>Series marked completed</small></div><div class="watch-metric"><span>ANIME IN PROGRESS</span><strong>'+data.animeInProgress+'</strong><small>Series currently being watched</small></div><div class="watch-metric"><span>MOVIES WATCHED</span><strong>'+data.watchedMovies+'</strong><small>Films marked completed</small></div></section>'+
    '<section class="watch-stats-genres"><div class="watch-stats-panel-heading"><div><span class="eyebrow">GENRE AFFINITY RADAR</span><h3>Your taste, visualised</h3></div><span class="watch-genre-star">✧</span></div><div class="watch-genre-insight"><div class="watch-genre-chart">'+genreMarkup+'</div><div class="watch-genre-persona"><span class="watch-stats-kicker">YOUR ANIME PERSONA</span><strong>'+escapeHtml(genrePersona.name)+'</strong><p>'+escapeHtml(genrePersona.description)+'</p></div></div><p class="watch-stats-footnote">Genre affinity is estimated from watch time. Each title’s time is shared across its listed genres.</p></section></div>'+
    '<div class="watch-stats-quote"><span>“Sleep is optional. Anime is eternal.”</span><strong>— Otavelle</strong><span class="watch-stats-quote-mark">✦</span></div>'+
  '<div class="watch-stats-card-footer"><span>YOUR JOURNEY. YOUR WORLDS. YOUR STORY.</span><span>ESTIMATES BASED ON YOUR SAVED PROGRESS</span></div>';
 root.replaceChildren(card);
}

function renderEquippedTitles(earnedEntries){const root=document.getElementById("account-equipped-titles");if(!root)return;const earned=new Map(earnedEntries.map(entry=>[entry.item.id,entry.title]));const ids=equippedTitleIds().filter(id=>earned.has(id));root.innerHTML=ids.length?ids.map(id=>`<span class="equipped-title-badge">👑 ${escapeHtml(earned.get(id))}</span>`).join(""):`<span class="equipped-title-empty">No titles equipped yet</span>`;}
function renderAccount(){
 const root=document.getElementById("account-stats");
 if(!root)return;
 const tracked=appState.catalogue.filter(item=>statusOf(item.id)!=="Plan to Watch");
 const anime=tracked.filter(item=>item.kind==="anime"),movies=tracked.filter(item=>item.kind==="movie");
 const completed=tracked.filter(item=>statusOf(item.id)==="Completed").length;
 const episodes=journeyEpisodeTotals(appState.catalogue.filter(item=>item.kind==="anime"));
 const stats=[
  ["TRACKED TITLES",tracked.length,"Anime & movies"],
  ["ANIME COMPLETED",anime.filter(item=>statusOf(item.id)==="Completed").length,"Series completed"],
  ["MOVIES COMPLETED",movies.filter(item=>statusOf(item.id)==="Completed").length,"Films completed"],
  ["EPISODES WATCHED",episodes.watched.toLocaleString(),"Across your anime journey"]
 ];
 root.innerHTML=stats.map(([label,value,note])=>`<article class="account-stat-card"><span>${label}</span><strong>${value}</strong><small>${note}</small></article>`).join("");
 renderAccountProfile();
 renderUltimateAnimeTitles();
}
function renderHome(){const picks=appState.catalogue.filter(x=>x.kind==="anime"&&!isGroupedAnime(x)).slice(0,4);renderGrid("featured-grid",picks,"Your catalogue is getting ready.");updateStats();}
function switchView(view,options={}){appState.view=view;document.querySelectorAll(".view").forEach(el=>el.classList.toggle("active",el.id===view+"-view"));document.querySelectorAll(".nav-link").forEach(el=>el.classList.toggle("active",el.dataset.view===view));const titles={home:"Welcome to Otavelle",anime:"Explore Anime",movies:"Explore Anime Movies",genres:"Explore Genres",journey:"My Journey",stats:"Watch Stats",account:"Your Account",detail:"Title Details"};document.getElementById("page-title").textContent=titles[view]||"Otavelle";if(view==="home")renderHome();if(view==="anime")renderAnime();if(view==="movies")renderMovies();if(view==="genres")renderGenres();if(view==="journey")renderJourney();if(view==="stats")renderWatchStats();if(view==="account")renderAccount();if(options.scroll!==false)window.scrollTo({top:0,behavior:"smooth"});}
function navigationState(){return {otavelle:true,view:appState.view,selectedId:appState.selectedId,previousView:appState.previousView,scrollY:window.scrollY};}
function navigateView(view,selectedId=null){if(appState.view===view&&(view!=="detail"||appState.selectedId===selectedId))return;history.replaceState(navigationState(),"",location.href);const previousView=appState.view==="detail"?appState.previousView:appState.view;const next={otavelle:true,view,selectedId:view==="detail"?selectedId:null,previousView,scrollY:0};history.pushState(next,"",location.href);appState.previousView=previousView;if(view==="detail"){appState.selectedId=selectedId;renderDetail();}else appState.selectedId=null;switchView(view);}
function initializeNavigation(){if("scrollRestoration" in history)history.scrollRestoration="manual";history.replaceState({otavelle:true,view:"home",selectedId:null,previousView:"anime",scrollY:0},"",location.href);switchView("home",{scroll:false});}
window.addEventListener("popstate",event=>{const state=event.state;if(!state?.otavelle)return;appState.previousView=state.previousView||"anime";appState.selectedId=state.selectedId||null;if(state.view==="detail")renderDetail();switchView(state.view||"home",{scroll:false});requestAnimationFrame(()=>window.scrollTo({top:Number(state.scrollY)||0,behavior:"auto"}));});
function animeEpisodeGuides(item){return appState.storyGuides[item.id]||(item.id==="local-anime-onepiece"?appState.onePieceSagas:[]);}
function animeEpisodeMaximum(item){const ranges=seasonEpisodeRanges(item),guides=animeEpisodeGuides(item),known=[Number(item.episodes),...ranges.map(range=>range.end),...guides.map(guide=>Number(guide.episodeRange?.[1]))].filter(n=>Number.isInteger(n)&&n>0);return known.length?Math.max(...known):2000;}
function markAnimeWatchedUpTo(item,through){const record=progressFor(item.id),seasons=mainSeasonEpisodeRanges(item),guides=animeEpisodeGuides(item);if(guides.length){const list=record.watchedEpisodes;for(let episode=1;episode<=through;episode++)if(!list.includes(episode))list.push(episode);list.sort((a,b)=>a-b);}else if(seasons.length){seasons.forEach(range=>seasonProgress(item.id,range.id));const covered=new Set();for(const range of seasons){const list=seasonProgress(item.id,range.id);for(let episode=range.start;episode<=Math.min(through,range.end);episode++){if(!list.includes(episode))list.push(episode);covered.add(episode);}list.sort((a,b)=>a-b);}for(let episode=1;episode<=through;episode++){if(!covered.has(episode)&&!record.watchedEpisodes.includes(episode))record.watchedEpisodes.push(episode);}record.watchedEpisodes.sort((a,b)=>a-b);}else{for(let episode=1;episode<=through;episode++)if(!record.watchedEpisodes.includes(episode))record.watchedEpisodes.push(episode);record.watchedEpisodes.sort((a,b)=>a-b);}if(record.status==="Plan to Watch")record.status="Watching";}
function markUpToMarkup(item){const max=animeEpisodeMaximum(item);return `<form class="mark-up-to-form" data-mark-up-to-form><div><strong>Mark watched up to</strong><small>Enter the last episode you have watched. Otavelle will mark every episode from 1 through that number, across all seasons.</small></div><label>Episode number<input type="number" name="through" min="1" max="${max}" inputmode="numeric" placeholder="e.g. 700" required></label><button class="primary-button" type="submit">Mark up to episode <span>→</span></button></form>`;}
function episodePicker(item,seasonId,label,episodes,count,startEpisode=1){const start=Math.max(1,Number(startEpisode)||1),limit=Number.isInteger(count)&&count>0?count:12,safeLimit=Math.min(2000,limit),end=start+safeLimit-1,watched=new Set(episodes),max=start+1999;return `<div class="episode-picker" data-picker-title="${escapeHtml(label)}"><div class="picker-toolbar"><div><strong>Choose watched episodes</strong><small>Tap a number to mark it watched or unwatched.</small></div><label>Show through <input type="number" min="${start}" max="${count?end:max}" value="${end}" data-episode-range data-range-start="${start}" data-range-absolute="true" data-season-id="${escapeHtml(seasonId||"")}" aria-label="Last episode number to show"></label></div><div class="episode-grid">${Array.from({length:safeLimit},(_,i)=>{const n=start+i;return `<button type="button" class="episode-number ${watched.has(n)?"is-watched":""}" data-toggle-episode="${n}" data-season-id="${escapeHtml(seasonId||"")}" aria-pressed="${watched.has(n)}" aria-label="Episode ${n}, ${watched.has(n)?"watched":"not watched"}">${n}</button>`;}).join("")}</div><form class="range-form" data-range-form data-season-id="${escapeHtml(seasonId||"")}" data-range-start="${start}" data-range-end="${count?end:max}"><label>Mark episodes ${start} through <input type="number" name="through" min="${start}" max="${count?end:max}" value="" placeholder="e.g. ${Math.min(count?end:max,start+11)}" required></label><button class="secondary-button" type="submit">Mark range watched</button></form></div>`;}
function sagaEpisodePicker(saga,watchedEpisodes,seriesTitle="One Piece"){const [start,end]=saga.episodeRange,watched=new Set(watchedEpisodes),count=end-start+1;return `<div class="episode-picker saga-episode-picker"><div class="picker-toolbar"><div><strong>Choose watched episodes</strong><small>All ${count} episodes are shown below. Episode numbers continue across ${escapeHtml(seriesTitle)}.</small></div></div><div class="episode-grid">${Array.from({length:count},(_,i)=>{const n=start+i,yes=watched.has(n);return `<button type="button" class="episode-number ${yes?"is-watched":""}" data-toggle-episode="${n}" aria-pressed="${yes}" aria-label="Episode ${n}, ${yes?"watched":"not watched"}">${n}</button>`;}).join("")}</div><form class="range-form" data-range-form data-saga-start="${start}" data-saga-end="${end}"><label>Mark episodes ${start} through <input type="number" name="through" min="${start}" max="${end}" value="" placeholder="${Math.min(end,start+11)}" required></label><button class="secondary-button" type="submit">Mark range watched</button></form><small class="saga-range-note">${count} episodes in this saga · progress is saved with your ${escapeHtml(seriesTitle)} episode list.</small></div>`;}
function renderDetail(){const item=appState.catalogue.find(x=>x.id===appState.selectedId);if(!item)return;const record=progressFor(item.id),isAnime=item.kind==="anime",isAttackOnTitan=item.id==="local-anime-attackontitan",isOnePiece=item.id==="local-anime-onepiece"&&appState.onePieceSagas.length>0,storySagas=appState.storyGuides[item.id]||[],storyGuide=isOnePiece?appState.onePieceSagas:storySagas,hasSagaGuide=storyGuide.length>0,seasons=Array.isArray(item.seasons)?item.seasons:[],genres=Array.isArray(item.genres)?item.genres:[],poster=imageUrl(item);const animeTitle= isAnime?ULTIMATE_ANIME_TITLES[item.id]:null;const animeTitleEarned=Boolean(animeTitle&&animeTitleCompletion(item).earned);if(animeTitleEarned)localStorage.setItem(STORAGE_KEY,JSON.stringify(appState.progress));const meta=[item.year,item.format||item.meta].filter(Boolean);const info=[item.studio&&`Studio: ${item.studio}`,item.duration&&`Duration: ${item.duration}`].filter(Boolean);const mainSeasons=seasons.filter(s=>!isExtraSeason(s)),extraSeasons=seasons.filter(s=>isExtraSeason(s));const seasonMarkup=isAnime&&mainSeasons.length?`<section class="detail-section"><span class="eyebrow">EXPLORE THE STORY</span><h3>Seasons</h3><p class="detail-help">Choose a season to see its poster and track its episodes.</p><div class="season-cards">${mainSeasons.map((s,i)=>{const sid=String(s.id||"season-"+(i+1)),name=typeof s==="string"?s:(s.title||s.name||"Season "+(i+1)),count=Number(s.episodeCount??s.episodes)||null,episodeStart=Number(s.episodeStart??s.startEpisode)||1,sp=imageUrl(s)||s.poster?.url||s.posterUrl||"",watched=seasonProgress(item.id,sid),seasonRecord={...s,title:name,artwork:{url:sp}};return `<article class="season-card">${posterMarkup(seasonRecord,"anime","season-poster")}<div class="season-card-copy"><h4>${escapeHtml(name)}</h4><p>${count?count+" episodes":"Episode count not confirmed"} · ${watched.length} watched ${releaseStatusBadge(s.releaseStatus)}</p>${isAttackOnTitan?`<label class="pilot-season-rating">Your season rating <select data-season-rating="${escapeHtml(sid)}" aria-label="Your rating for ${escapeHtml(name)}"><option value="">Not rated</option>${Array.from({length:10},(_,n)=>`<option value="${n+1}" ${Number(record.seasonRatings?.[sid])===n+1?"selected":""}>${n+1}/10</option>`).join("")}</select></label>`:""}<details class="season-episodes" data-season-panel="${escapeHtml(sid)}"><summary>Track this season</summary>${episodePicker(item,sid,name,watched,count,episodeStart)}</details></div></article>`;}).join("")}</div></section>`:"";
const generalEpisodes=record.watchedEpisodes||[],knownTotal=Number.isInteger(item.episodes)&&item.episodes>0?item.episodes:null;const sagaMarkup=hasSagaGuide?`<section class="detail-section"><span class="eyebrow">EXPLORE THE STORY</span><h3>Sagas</h3><p class="detail-help">Choose a saga to see its poster and track its episodes.</p><div class="season-cards">${storyGuide.map(saga=>{const [start,end]=saga.episodeRange,watched=generalEpisodes.filter(n=>n>=start&&n<=end).length,count=end-start+1,posterRecord={title:saga.title,posterUrl:saga.posterUrl,artwork:saga.artwork};return `<article class="season-card">${posterMarkup(posterRecord,"anime","season-poster")}<div class="season-card-copy"><h4>${escapeHtml(saga.title)}</h4><p>${count} episodes · ${watched} watched</p><details class="season-episodes" data-saga-panel="${escapeHtml(saga.id)}"><summary>Track this saga</summary>${sagaEpisodePicker(saga,generalEpisodes,item.title)}</details></div></article>`;}).join("")}</div></section>`:"";const detailProgress=isAnime?(sagaMarkup||seasonMarkup||episodePicker(item,"",item.title,generalEpisodes,knownTotal)):"";const franchiseMovies=isAnime?appState.catalogue.filter(x=>x.kind==="movie"&&x.franchiseId===item.id):[];const relatedAnime=isAnime?appState.catalogue.filter(x=>x.kind==="anime"&&x.parentAnimeId===item.id):[];const extraSeasonMarkup=extraSeasons.length?`<section class="detail-section related-anime"><span class="eyebrow">EXTRA EPISODES</span><h3>Specials, OVAs & OADs</h3><p class="detail-help">These are tracked separately and are not required to unlock the main anime Ultimate Title.</p><div class="season-cards">${extraSeasons.map((s,i)=>{const sid=String(s.id||"extra-"+(i+1)),name=typeof s==="string"?s:(s.title||s.name||"OVA "+(i+1)),count=Number(s.episodeCount??s.episodes)||null,episodeStart=Number(s.episodeStart??s.startEpisode)||1,sp=imageUrl(s)||s.poster?.url||s.posterUrl||"",watched=seasonProgress(item.id,sid),seasonRecord={...s,title:name,artwork:{url:sp}};return `<article class="season-card">${posterMarkup(seasonRecord,"anime","season-poster")}<div class="season-card-copy"><h4>${escapeHtml(name)}</h4><p>${count?count+" episodes":"Episode count not confirmed"} · ${watched.length} watched</p><details class="season-episodes" data-season-panel="${escapeHtml(sid)}"><summary>Track these extras</summary>${episodePicker(item,sid,name,watched,count,episodeStart)}</details></div></article>`;}).join("")}</div></section>`:"";const relatedAnimeMarkup=`<section class="detail-section related-anime"><span class="eyebrow">EXTRAS & SIDE STORIES</span><h3>Specials & OVAs</h3><p class="detail-help">OVAs, specials, shorts and spin-off stories from this anime franchise.</p>${extraSeasonMarkup}${relatedAnime.length ? `<div class="title-grid">${relatedAnime.map(cardMarkup).join("")}</div>` : (extraSeasons.length?"":'<div class="empty-state">Specials and OVAs for this anime will appear here when added.</div>')}</section>`;const parentAnime=isAnime&&item.parentAnimeId?appState.catalogue.find(x=>x.id===item.parentAnimeId):null;const parentLinkMarkup=parentAnime?`<p class="detail-help related-parent-link">Part of <button type="button" class="text-button" data-open-title="${escapeHtml(parentAnime.id)}">${escapeHtml(parentAnime.title)}</button></p>`:"";const franchiseMovieMarkup=franchiseMovies.length?`<section class="detail-section franchise-movies"><span class="eyebrow">FEATURE-LENGTH STORIES</span><h3>${escapeHtml(item.title)} Movies</h3><p class="detail-help">Movies from this anime franchise. These films also appear in the main Movies library.</p><div class="title-grid">${franchiseMovies.map(cardMarkup).join("")}</div></section>`:"";const progressMarkup=isAnime?`<section class="detail-section episode-panel"><div class="episode-heading"><div><span class="eyebrow">YOUR WATCH PROGRESS</span><h3>Episode tracker</h3></div><div class="episode-total"><strong>${seasons.length?seasons.reduce((n,s,i)=>n+(seasonProgress(item.id,String(s.id||"season-"+(i+1))).length),generalEpisodes.length):generalEpisodes.length}</strong><span>watched</span></div></div><p class="detail-help">${hasSagaGuide?`Your watched episodes are saved in the existing ${escapeHtml(item.title)} progress list, and each saga shows its own progress.`:seasons.length?"Your progress is saved separately for each season.":"Choose episode numbers below. The initial picker shows 1–12; change the range to show more."}</p>${markUpToMarkup(item)}${detailProgress}${knownTotal&&!seasons.length?`<p class="episode-stats">Total: <strong>${knownTotal}</strong> · Remaining: <strong>${Math.max(0,knownTotal-generalEpisodes.length)}</strong></p>`:""}</section>`:`<section class="detail-section movie-progress"><span class="eyebrow">YOUR WATCH PROGRESS</span><h3>Movie status</h3><p class="detail-help">Set this film to Completed when you've watched it.</p></section>`;
document.getElementById("detail-content").classList.toggle("aot-pilot",isAttackOnTitan);document.getElementById("detail-content").innerHTML=`<div class="detail-hero"><div class="detail-poster ${isAnime?"anime":"movie"}">${poster?`<img src="${escapeHtml(poster)}" alt="${escapeHtml(item.title)} poster" data-failed-class="poster-failed" onerror="this.onerror=null;this.parentElement.classList.add(this.dataset.failedClass)">`:""}<span class="poster-fallback" aria-hidden="true"><span class="poster-fallback-mark">✦</span><span class="poster-fallback-title">${escapeHtml(item.title)}</span><span class="poster-fallback-note">Artwork unavailable</span></span></div><div class="detail-copy"><span class="eyebrow">${isAnime?"ANIME SERIES":"ANIME MOVIE"}</span><h2>${escapeHtml(item.title)}</h2>${animeTitle?`<div class="detail-earned-title ${animeTitleEarned?"is-unlocked":"is-locked"}"><span aria-hidden="true">${animeTitleEarned?"👑":"🔒"}</span><span><small>${animeTitleEarned?"ULTIMATE TITLE UNLOCKED":"ULTIMATE TITLE · LOCKED"}</small><strong>${escapeHtml(animeTitle)}</strong></span></div>`:""}${releaseStatusBadge(item.releaseStatus)}<div class="detail-tags">${meta.map(x=>`<span>${escapeHtml(x)}</span>`).join("")}${genres.map(x=>`<span>${escapeHtml(x)}</span>`).join("")}</div>${parentLinkMarkup}<p>${escapeHtml(item.description||"A story in the Otavelle catalogue. A verified synopsis and more details will be added when available.")}</p><div class="detail-facts">${info.map(x=>`<span>${escapeHtml(x)}</span>`).join("")}</div><label class="detail-status-label" for="detail-status">Watch status</label><select id="detail-status" class="status-select">${["Plan to Watch","Watching","Completed","On Hold","Dropped"].map(x=>`<option ${record.status===x?"selected":""}>${x}</option>`).join("")}</select></div></div>${isAttackOnTitan?`<section class="aot-rating-panel"><div><span class="eyebrow">YOUR PERSONAL SCORE</span><h3>How much did you love this journey?</h3><p>Rate the complete series. Season ratings below stay separate.</p></div><label>Overall rating <select data-overall-rating aria-label="Your overall Attack on Titan rating"><option value="">Not rated</option>${Array.from({length:10},(_,n)=>`<option value="${n+1}" ${Number(record.userRating)===n+1?"selected":""}>${n+1}/10</option>`).join("")}</select></label></section>`:""}${isAnime?`<div class="detail-tabs" role="tablist" aria-label="Anime details"><button type="button" class="detail-tab-button active" data-detail-tab="seasons" role="tab" aria-selected="true">Seasons</button><button type="button" class="detail-tab-button" data-detail-tab="movies" role="tab" aria-selected="false">Movies <span>${franchiseMovies.length}</span></button><button type="button" class="detail-tab-button" data-detail-tab="extras" role="tab" aria-selected="false">Specials &amp; OVAs <span>${relatedAnime.length+extraSeasons.length}</span></button></div><div class="detail-tab-panel" data-detail-panel="seasons">${progressMarkup}</div><div class="detail-tab-panel" data-detail-panel="movies" hidden>${franchiseMovieMarkup||`<section class="detail-section franchise-movies"><div class="empty-state">Movies for this anime will appear here as they are added.</div></section>`}</div><div class="detail-tab-panel" data-detail-panel="extras" hidden>${relatedAnimeMarkup}</div>`:`${progressMarkup}`}`;
const detailRoot=document.getElementById("detail-content");
if(isAnime){const hero=detailRoot.querySelector(".detail-hero");if(hero){const overview=document.createElement("section");overview.className="detail-section detail-overview";overview.innerHTML='<span class="eyebrow">OVERVIEW</span>';overview.append(hero);detailRoot.insertBefore(overview,detailRoot.firstChild);}}
}

function openDetail(id){navigateView("detail",id);}
function updateEpisode(itemId,seasonId,number,checked){const record=progressFor(itemId),item=appState.catalogue.find(entry=>entry.id===itemId),selectedSeason=seasonId?seasonEpisodeRanges(item).find(range=>range.id===seasonId):null;if(checked&&!(selectedSeason&&isExtraSeason(selectedSeason.season))){markAnimeWatchedUpTo(item,number);}else{const list=seasonId?seasonProgress(itemId,seasonId):record.watchedEpisodes,exists=list.includes(number);if(checked&&!exists)list.push(number);if(!checked&&exists)list.splice(list.indexOf(number),1);list.sort((a,b)=>a-b);}syncAnimeWatchStatus(item,record,checked);saveProgress();renderDetail();}
async function loadCatalogue(){const [animeResponse,movieResponse,sagaResponse,storyGuideResponse]=await Promise.all([fetch("./catalogue/anime.json?refresh=20261220-current-anime-status-audit",{cache:"no-store"}),fetch("./catalogue/movies.json?refresh=20261220-fruits-basket-prelude",{cache:"no-store"}),fetch("./catalogue/one-piece-arcs.json?refresh=20261212b",{cache:"no-store"}).catch(()=>null),fetch("./catalogue/dragon-ball-sagas.json?refresh=20261212b",{cache:"no-store"}).catch(()=>null)]);if(!animeResponse.ok||!movieResponse.ok)throw new Error("Catalogue files could not be loaded");const [anime,movies]=await Promise.all([animeResponse.json(),movieResponse.json()]);if(sagaResponse?.ok){const sagaGuide=await sagaResponse.json();if(sagaGuide.catalogueType==="anime_saga_guide"&&sagaGuide.seriesId==="local-anime-onepiece"&&Array.isArray(sagaGuide.sagas))appState.onePieceSagas=sagaGuide.sagas.filter(s=>s.id&&s.title&&Array.isArray(s.episodeRange)&&s.episodeRange.length===2&&Number.isInteger(s.episodeRange[0])&&Number.isInteger(s.episodeRange[1])&&s.episodeRange[0]>0&&s.episodeRange[1]>=s.episodeRange[0]);}if(storyGuideResponse?.ok){const guides=await storyGuideResponse.json();if(guides.catalogueType==="anime_story_guides"&&Array.isArray(guides.series)){for(const guide of guides.series){if(!guide.seriesId||!Array.isArray(guide.sagas))continue;const valid=guide.sagas.filter(s=>s.id&&s.title&&Array.isArray(s.episodeRange)&&s.episodeRange.length===2&&Number.isInteger(s.episodeRange[0])&&Number.isInteger(s.episodeRange[1])&&s.episodeRange[0]>0&&s.episodeRange[1]>=s.episodeRange[0]);if(valid.length)appState.storyGuides[guide.seriesId]=valid;}}}if(anime.catalogueType!=="anime"||movies.catalogueType!=="movie"||!Array.isArray(anime.entries)||!Array.isArray(movies.entries))throw new Error("Catalogue format is invalid");const map=(items,kind)=>items.map(item=>({...item,kind}));const franchiseMovies=anime.entries.flatMap(series=>(Array.isArray(series.movies)?series.movies:[]).map(movie=>({...movie,kind:"movie",franchiseId:series.id,franchiseTitle:series.title,franchiseMovie:true})));const ids=new Set();appState.catalogue=[...map(anime.entries,"anime"),...map(movies.entries,"movie"),...franchiseMovies].filter(item=>item.id&&item.title&&!ids.has(item.id)&&ids.add(item.id));populateFavouriteAnimeOptions();renderHome();initializeNavigation();}
document.addEventListener("click",event=>{const equipTitle=event.target.closest("[data-equip-title]");if(equipTitle){const id=equipTitle.dataset.equipTitle,earned=[...document.querySelectorAll("#account-ultimate-titles .anime-title-card.earned [data-equip-title]")].map(button=>button.dataset.equipTitle);if(!earned.includes(id))return;let ids=equippedTitleIds();if(ids.includes(id)){ids=ids.filter(value=>value!==id);}else{if(ids.length>=3){showToast("You can equip up to 3 titles");return;}ids.push(id);}saveEquippedTitleIds(ids);renderAccount();showToast(ids.includes(id)?"Title equipped":"Title removed");}const accountTab=event.target.closest("[data-account-tab]");if(accountTab){const selected=accountTab.dataset.accountTab;document.querySelectorAll("[data-account-tab]").forEach(button=>{const active=button===accountTab;button.classList.toggle("active",active);button.setAttribute("aria-selected",String(active));});document.querySelectorAll("[data-account-panel]").forEach(panel=>{panel.hidden=panel.dataset.accountPanel!==selected;});}const nav=event.target.closest("[data-view]"),go=event.target.closest("[data-go]"),open=event.target.closest("[data-open-title]"),detailTab=event.target.closest("[data-detail-tab]"),genreOpen=event.target.closest("[data-genre]"),genreKind=event.target.closest("[data-genre-kind]"),genreBack=event.target.closest("[data-genre-back]"),remove=event.target.closest("[data-remove-episode]"),toggle=event.target.closest("[data-toggle-episode]");if(nav)navigateView(nav.dataset.view);if(go)navigateView(go.dataset.go);if(genreKind){appState.genreKind=genreKind.dataset.genreKind;appState.activeGenre=null;renderGenres();}if(genreOpen){appState.activeGenre=genreOpen.dataset.genre;renderGenres();}if(genreBack){appState.activeGenre=null;renderGenres();}if(open){event.preventDefault();openDetail(open.dataset.openTitle);}if(detailTab){const selected=detailTab.dataset.detailTab;document.querySelectorAll("[data-detail-tab]").forEach(button=>{const active=button===detailTab;button.classList.toggle("active",active);button.setAttribute("aria-selected",String(active));});document.querySelectorAll("[data-detail-panel]").forEach(panel=>{panel.hidden=panel.dataset.detailPanel!==selected;});}if(remove){const record=progressFor(appState.selectedId),item=appState.catalogue.find(entry=>entry.id===appState.selectedId);record.watchedEpisodes=record.watchedEpisodes.filter(n=>n!==Number(remove.dataset.removeEpisode));syncAnimeWatchStatus(item,record,false);saveProgress();renderDetail();showToast("Episode removed");}if(toggle){const n=Number(toggle.dataset.toggleEpisode),sid=toggle.dataset.seasonId,sagaPanel=toggle.closest("[data-saga-panel]"),sagaId=sagaPanel?.dataset.sagaPanel,list=sid?seasonProgress(appState.selectedId,sid):progressFor(appState.selectedId).watchedEpisodes;updateEpisode(appState.selectedId,sid,n,!list.includes(n));if(sid){const panel=[...document.querySelectorAll("[data-season-panel]")].find(el=>el.dataset.seasonPanel===sid);if(panel)panel.open=true;}if(sagaId){const panel=[...document.querySelectorAll("[data-saga-panel]")].find(el=>el.dataset.sagaPanel===sagaId);if(panel)panel.open=true;}showToast("Episode updated");}});
document.addEventListener("change",event=>{if(event.target.matches("[data-overall-rating]")){progressFor(appState.selectedId).userRating=event.target.value?Number(event.target.value):null;saveProgress();showToast("Your rating saved");return;}if(event.target.matches("[data-season-rating]")){const record=progressFor(appState.selectedId);record.seasonRatings=record.seasonRatings||{};const sid=event.target.dataset.seasonRating;if(event.target.value)record.seasonRatings[sid]=Number(event.target.value);else delete record.seasonRatings[sid];saveProgress();showToast("Season rating saved");return;}const select=event.target.closest("[data-progress-id]");if(select){progressFor(select.dataset.progressId).status=select.value;saveProgress();renderJourney();showToast("Journey updated");}if(event.target.id==="detail-status"){progressFor(appState.selectedId).status=event.target.value;saveProgress();renderJourney();showToast("Journey updated");}if(event.target.matches("[data-episode-range]")){const input=event.target,range=Math.max(Number(input.min)||1,Math.min(Number(input.max)||2000,Number(input.value)||12)),sid=input.dataset.seasonId,start=Number(input.dataset.rangeStart)||1,end=input.dataset.rangeAbsolute==="true"?range:start+range-1;input.value=range;const picker=input.closest(".episode-picker"),list=sid?seasonProgress(appState.selectedId,sid):progressFor(appState.selectedId).watchedEpisodes;picker.querySelector(".episode-grid").innerHTML=Array.from({length:Math.max(0,end-start+1)},(_,i)=>{const n=start+i,yes=list.includes(n);return `<button type="button" class="episode-number ${yes?"is-watched":""}" data-toggle-episode="${n}" ${sid?`data-season-id="${escapeHtml(sid)}"`:""} aria-pressed="${yes}">${n}</button>`;}).join("");}});
document.addEventListener("submit",event=>{const profileForm=event.target.closest("#account-profile-form");if(profileForm){event.preventDefault();const profile=readProfile();profile.displayName=(profileForm.elements.displayName.value||"").trim().slice(0,24)||"Guest profile";profile.bio=(profileForm.elements.bio.value||"").trim().slice(0,100);profile.avatar=profileForm.elements.avatar.value||"default";if(profile.avatar==="founder"&&window.OtavelleAuth?.getUser?.()!=="4da29d6d-1263-4a89-8a7f-b4b6887607d3"){profile.avatar="default";showToast("Founder avatar is reserved");}profile.favoriteAnimeId=profileForm.elements.favoriteAnimeId.value||"";saveProfile(profile);renderAccountProfile();document.getElementById("account-profile-editor").hidden=true;document.getElementById("account-edit-profile").hidden=false;showToast("Profile saved");return;}const markUpForm=event.target.closest("[data-mark-up-to-form]");if(markUpForm){event.preventDefault();const item=appState.catalogue.find(entry=>entry.id===appState.selectedId),input=markUpForm.querySelector('input[name="through"]'),through=Number(input.value),max=animeEpisodeMaximum(item||{});if(!item||!Number.isInteger(through)||through<1||through>max){showToast(`Enter an episode from 1 to ${max}`);return;}markAnimeWatchedUpTo(item,through);syncAnimeWatchStatus(item,progressFor(item.id),true);saveProgress();renderDetail();showToast(`Episodes 1–${through} marked watched`);return;}const form=event.target.closest("[data-range-form]");if(!form)return;event.preventDefault();const input=form.querySelector('input[name="through"]'),n=Number(input.value),sid=form.dataset.seasonId,start=Number(form.dataset.rangeStart)||Number(form.dataset.sagaStart)||1,end=Number(form.dataset.rangeEnd)||Number(form.dataset.sagaEnd)||2000;if(!Number.isInteger(n)||n<start||n>end){showToast(`Enter an episode from ${start} to ${end}`);return;}const record=progressFor(appState.selectedId),list=sid?seasonProgress(appState.selectedId,sid):record.watchedEpisodes;for(let i=start;i<=n;i++)if(!list.includes(i))list.push(i);list.sort((a,b)=>a-b);syncAnimeWatchStatus(appState.catalogue.find(item=>item.id===appState.selectedId),record,true);saveProgress();renderDetail();if(sid){const panel=[...document.querySelectorAll("[data-season-panel]")].find(el=>el.dataset.seasonPanel===sid);if(panel)panel.open=true;}else if(form.dataset.sagaStart){const panel=[...document.querySelectorAll("[data-saga-panel]")].find(el=>{const guides=appState.storyGuides[appState.selectedId]||appState.onePieceSagas;const range=guides.find(s=>s.id===el.dataset.sagaPanel)?.episodeRange;return range&&n>=range[0]&&n<=range[1];});if(panel)panel.open=true;}showToast(`Episodes ${start}–${n} saved`);});

function watchStatsSvgMarkup(data){
 const W=1200,H=1760,parts=[];
 const esc=value=>String(value??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&apos;");
 const rect=(x,y,w,h,fill,stroke="#514477",rx=20)=>parts.push('<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+rx+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="2"/>');
 const txt=(x,y,value,size=22,color="#f3efff",weight=500,anchor="start",letterSpacing=0)=>parts.push('<text x="'+x+'" y="'+y+'" fill="'+color+'" font-family="Arial,Helvetica,sans-serif" font-size="'+size+'" font-weight="'+weight+'" text-anchor="'+anchor+'" letter-spacing="'+letterSpacing+'">'+esc(value)+'</text>');
 const line=(x1,y1,x2,y2,color="#47375e",width=2)=>parts.push('<path d="M'+x1+' '+y1+' H'+x2+'" stroke="'+color+'" stroke-width="'+width+'"/>');
 const fmt=n=>Number(n||0).toLocaleString("en-US");
 parts.push('<svg xmlns="http://www.w3.org/2000/svg" width="'+W+'" height="'+H+'" viewBox="0 0 '+W+' '+H+'"><defs><linearGradient id="bg" x2="1" y2="1"><stop stop-color="#090b19"/><stop offset=".58" stop-color="#151127"/><stop offset="1" stop-color="#0b0b19"/></linearGradient><linearGradient id="panel" x2="1" y2="1"><stop stop-color="#172038"/><stop offset="1" stop-color="#11101f"/></linearGradient><linearGradient id="cyan" x2="1"><stop stop-color="#0b2940"/><stop offset="1" stop-color="#17213a"/></linearGradient></defs>');
 parts.push('<rect width="1200" height="1760" fill="url(#bg)"/>');
 for(let y=28;y<H;y+=42)for(let x=28;x<W;x+=42)parts.push('<circle cx="'+x+'" cy="'+y+'" r="1.4" fill="#d8c7ff" opacity=".17"/>');
 parts.push('<rect x="18" y="18" width="1164" height="1704" rx="28" fill="none" stroke="#5c4b83" stroke-width="2"/>');
 txt(58,82,"✦",42,"#c9a7ff",700);txt(112,68,"OTAVELLE",28,"#f3efff",800,"start",3);txt(112,94,"YOUR WATCH STATS",13,"#9d92b8",700,"start",3);
 rect(820,42,320,54,"#211b36","#8067b8",26);txt(980,76,"PROGRESSIVE STATUS · LV."+data.level,16,"#d3baff",800,"middle",1);
 txt(58,168,"THE “NO LIFE” PROGRESSION",15,"#a99ac8",800,"start",2);txt(58,218,"YOUR ANIME JOURNEY",42,"#f3efff",800);
 line(58,248,1142,248);
 // Profile panel
 rect(58,278,510,380,"url(#panel)");rect(82,304,86,86,"#30254d","#a486e8",44);txt(125,362,"✦",48,"#f0dfff",700,"middle");
 txt(192,326,"PLAYER PROFILE",14,"#9d92b8",800,"start",2);txt(192,365,data.name,29,"#f3efff",800);rect(192,382,Math.min(330,Math.max(150,String(data.title).length*13+32)),38,"#2b2042","#865ec1",10);txt(208,408,data.title,16,"#d6b2ff",800);
 const diagnosisWords=String(data.diagnosis||"").trim().split(" ");let diagnosisLine1="",diagnosisLine2="";for(const word of diagnosisWords){if((diagnosisLine1+" "+word).trim().length<=42)diagnosisLine1=(diagnosisLine1+" "+word).trim();else diagnosisLine2=(diagnosisLine2+" "+word).trim();}txt(192,452,"“"+diagnosisLine1,15,"#7ce9ff",700);if(diagnosisLine2)txt(192,474,diagnosisLine2+"”",15,"#7ce9ff",700);else txt(192,474,"”",15,"#7ce9ff",700);
 rect(82,492,462,140,"url(#cyan)","#1caccd",14);txt(106,526,"ESTIMATED TIME WATCHED",14,"#8ecde1",800,"start",2);txt(106,582,data.totalHours.toFixed(1)+" HOURS",44,"#f3efff",800);txt(106,614,data.days.toFixed(1)+" days in anime worlds · "+fmt(data.episodes)+" episodes",16,"#c4d9eb");txt(106,644,"Could have learned a new language. Chose anime instead.",13,"#a5c7d9");
 // Runtime panel
 rect(590,278,552,380,"url(#panel)");txt(624,326,"EPISODE LENGTH MATH",14,"#9d92b8",800,"start",2);txt(624,364,"The cold hard facts",26,"#f3efff",800);txt(1108,364,"TIME × STORIES",13,"#9d92b8",800,"end",1);
 const runtime=[["TV anime","24 min estimate / episode",fmt(data.tvEpisodes)+" eps",data.tvHours.toFixed(1)+"h"],["Shorts / ONA","12 min estimate / episode",fmt(data.shortEpisodes)+" eps",data.shortHours.toFixed(1)+"h"],["Anime movies","110 min estimate / film",fmt(data.watchedMovies)+" films",data.movieHours.toFixed(1)+"h"]];
 runtime.forEach((r,i)=>{const y=404+i*56;line(624,y-22,1108,y-22,"#403653",1);txt(624,y,r[0],19,"#f3efff",700);txt(624,y+23,r[1],13,"#9d92b8");txt(930,y,r[2],16,"#c9b9e6",700,"end");txt(1108,y,r[3],20,"#7ce9ff",800,"end");});
 line(624,558,1108,558);txt(624,584,"TOTAL WATCH TIME",13,"#9d92b8",800,"start",2);txt(1108,584,data.totalHours.toFixed(1)+" hours",20,"#f3efff",800,"end");txt(624,610,"Runtime uses catalogue values when available; otherwise TV 24 min,",12,"#8f84a5");txt(624,628,"shorts/ONA 12 min, films 110 min.",12,"#8f84a5");
 // XP panel
 rect(58,700,1084,154,"url(#panel)");txt(88,744,"XP PROGRESS",14,"#9d92b8",800,"start",2);txt(88,788,"Level "+data.level,27,"#f3efff",800);txt(88,822,Math.round(data.xpPercent)+"% to Level "+(data.level+1)+" · "+(500-data.xpProgress)+" XP to go · "+data.completionRate.toFixed(1)+"% title completion",16,"#c8b9e7");
 rect(600,754,500,22,"#29213e","#514477",11);rect(600,754,Math.max(4,500*Math.max(0,Math.min(100,data.xpPercent))/100),22,"#a879e8","#a879e8",11);txt(600,814,fmt(data.xp)+" XP · 20 XP per episode · 50 XP per completed movie",14,"#9d92b8");
 // Metrics grid
 const metrics=[["EPISODES WATCHED",fmt(data.episodes),"Saved episode progress"],["ANIME COMPLETED",fmt(data.animeCompleted),"Series marked completed"],["ANIME IN PROGRESS",fmt(data.animeInProgress),"Currently being watched"],["MOVIES WATCHED",fmt(data.watchedMovies),"Films marked completed"]];
 const mx=[58,334,610,886];
 metrics.forEach((m,i)=>{rect(mx[i],882,256,164,"url(#panel)");txt(mx[i]+20,922,m[0],12,"#9d92b8",800,"start",1);txt(mx[i]+20,982,m[1],32,"#f3efff",800);txt(mx[i]+20,1020,m[2],12,"#b3a7c9");});
 // Genre affinity radar and persona
 rect(58,1076,1084,380,"url(#panel)");txt(88,1126,"GENRE AFFINITY RADAR",14,"#9d92b8",800,"start",2);txt(88,1166,"Your taste, visualised",26,"#f3efff",800);
 if(data.topGenres.length){
  const entries=watchStatsRadarEntries(data.topGenres),cx=330,cy=1300,r=112,max=Math.max(...entries.map(entry=>entry.hours),0.001);
  [.25,.5,.75,1].forEach(scale=>{const pts=entries.map((entry,i)=>{const a=-Math.PI/2+Math.PI*2*i/entries.length;return (cx+Math.cos(a)*r*scale).toFixed(1)+","+(cy+Math.sin(a)*r*scale).toFixed(1);}).join(" ");parts.push('<polygon points="'+pts+'" fill="none" stroke="#514477" stroke-width="2"/>');});
  entries.forEach((entry,i)=>{const a=-Math.PI/2+Math.PI*2*i/entries.length,x=cx+Math.cos(a)*r,y=cy+Math.sin(a)*r,lx=cx+Math.cos(a)*(r+28),ly=cy+Math.sin(a)*(r+28);parts.push('<line x1="'+cx+'" y1="'+cy+'" x2="'+x.toFixed(1)+'" y2="'+y.toFixed(1)+'" stroke="#514477" stroke-width="2"/>');txt(lx,ly+5,entry.genre,13,"#d5cfe6",700,Math.cos(a)>.25?"start":Math.cos(a)<-.25?"end":"middle");});
  const values=entries.map((entry,i)=>{const a=-Math.PI/2+Math.PI*2*i/entries.length,scale=entry.hours/max;return (cx+Math.cos(a)*r*scale).toFixed(1)+","+(cy+Math.sin(a)*r*scale).toFixed(1);}).join(" ");
  parts.push('<polygon points="'+values+'" fill="#8e68d5" fill-opacity=".28" stroke="#b18be9" stroke-width="4"/>');
  const persona=data.genrePersona;txt(650,1240,"YOUR ANIME PERSONA",14,"#9d92b8",800,"start",2);txt(650,1292,persona.name,25,"#d6b2ff",800);txt(650,1332,persona.description.slice(0,54),15,"#c4bfd8");txt(650,1358,persona.description.slice(54,108),15,"#c4bfd8");
 }else txt(88,1240,"Your genre profile will appear after you record watched episodes or completed movies.",16,"#b3a7c9");
 txt(88,1426,"Genre affinity is estimated from watch time shared across each title’s listed genres.",13,"#8f84a5");
 // Quote and footer
 rect(58,1486,1084,142,"#171329","#514477",18);txt(92,1548,"“Sleep is optional. Anime is eternal.”",28,"#e9d9ff",700);txt(92,1590,"— Otavelle",17,"#b89ce4",700);txt(1100,1566,"✦",42,"#c9a7ff",700,"end");
 txt(58,1676,"YOUR JOURNEY. YOUR WORLDS. YOUR STORY.",13,"#817995",800,"start",2);txt(1142,1676,"ESTIMATES BASED ON YOUR SAVED PROGRESS",11,"#817995",800,"end",1);
 parts.push("</svg>");
 return parts.join("");
}
async function downloadWatchStatsPng(data){
 const svgBlob=new Blob([watchStatsSvgMarkup(data)],{type:"image/svg+xml;charset=utf-8"});
 const svgUrl=URL.createObjectURL(svgBlob),image=new Image();
 try{
  await new Promise((resolve,reject)=>{
   const timeout=setTimeout(()=>reject(new Error("Stats image render timed out")),10000);
   image.onload=()=>{clearTimeout(timeout);resolve();};
   image.onerror=()=>{clearTimeout(timeout);reject(new Error("Stats SVG could not be rendered"));};
   image.src=svgUrl;
  });
  const canvas=document.createElement("canvas");canvas.width=1200;canvas.height=1760;
  const context=canvas.getContext("2d");if(!context)throw new Error("Canvas is unavailable");
  context.fillStyle="#0b0a18";context.fillRect(0,0,canvas.width,canvas.height);
  context.drawImage(image,0,0,canvas.width,canvas.height);
  const pngBlob=await new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error("PNG encoding failed")),"image/png"));
  const pngUrl=URL.createObjectURL(pngBlob),link=document.createElement("a");
  const safeName=watchStatsProfileName().toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")||"guest";
  link.href=pngUrl;link.download="otavelle-watch-stats-"+safeName+".png";link.style.display="none";
  document.body.appendChild(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(pngUrl),30000);
 }finally{URL.revokeObjectURL(svgUrl);}
}
document.getElementById("watch-stats-download")?.addEventListener("click",async event=>{
 const button=event.currentTarget;
 if(!document.getElementById("watch-stats-card"))return;
 button.disabled=true;button.textContent="Preparing image…";
 try{
  await new Promise(resolve=>requestAnimationFrame(resolve));
  await downloadWatchStatsPng(watchStatsData());
  showToast("Your Otavelle stats image is ready!");
 }catch(error){console.error("Otavelle stats export error:",error);showToast("Could not create the stats image. Please try again.");}
 finally{button.disabled=false;button.innerHTML='<span aria-hidden="true">↓</span> Download Stats PNG';}
 });
 document.getElementById("account-edit-profile")?.addEventListener("click",()=>{const editor=document.getElementById("account-profile-editor");if(!editor)return;editor.hidden=false;document.getElementById("account-edit-profile").hidden=true;editor.scrollIntoView({behavior:"smooth",block:"start"});editor.querySelector('[name="displayName"]')?.focus({preventScroll:true});});
document.getElementById("account-cancel-profile")?.addEventListener("click",()=>{const editor=document.getElementById("account-profile-editor");if(!editor)return;renderAccountProfile();editor.hidden=true;document.getElementById("account-edit-profile").hidden=false;});
document.getElementById("favourite-anime-search")?.addEventListener("input",populateFavouriteAnimeOptions);
document.getElementById("detail-back").addEventListener("click",()=>{if(history.state?.otavelle)history.back();else navigateView(appState.previousView);});
document.getElementById("anime-search").addEventListener("input",renderAnime);
document.getElementById("movies-search").addEventListener("input",renderMovies);
loadCatalogue().catch(error=>{console.error("Otavelle catalogue error:",error);document.querySelectorAll(".title-grid").forEach(el=>el.innerHTML='<div class="empty-state">Otavelle could not load its catalogue. Please refresh and try again.</div>');});

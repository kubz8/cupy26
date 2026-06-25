// ===== WC2026 Hub — client logic =====
// Calls the Netlify proxy at /api/wc?resource=... (token stays server-side).
// Falls back to verified static draw data when the proxy isn't available
// (e.g. opening index.html directly without `netlify dev`).

const PROXY = '/api/wc';
const CACHE_TTL = 60000;

const FLAG = {'Mexico':'mx','South Africa':'za','South Korea':'kr','Korea Republic':'kr','Czechia':'cz','Canada':'ca','Bosnia and Herzegovina':'ba','Qatar':'qa','Switzerland':'ch','Brazil':'br','Morocco':'ma','Haiti':'ht','Scotland':'gb-sct','United States':'us','USA':'us','Paraguay':'py','Australia':'au','Turkey':'tr','Türkiye':'tr','Germany':'de','Curaçao':'cw','Ivory Coast':'ci','Ecuador':'ec','Netherlands':'nl','Japan':'jp','Sweden':'se','Tunisia':'tn','Belgium':'be','Egypt':'eg','Iran':'ir','New Zealand':'nz','Spain':'es','Cape Verde':'cv','Saudi Arabia':'sa','Uruguay':'uy','France':'fr','Senegal':'sn','Iraq':'iq','Norway':'no','Argentina':'ar','Algeria':'dz','Austria':'at','Jordan':'jo','Portugal':'pt','DR Congo':'cd','Congo DR':'cd','Uzbekistan':'uz','Colombia':'co','England':'gb-eng','Croatia':'hr','Ghana':'gh','Panama':'pa','Cape Verde Islands':'cv','Bosnia-Herzegovina':'ba','Bosnia-H.':'ba'};
const FE = {'mx':'🇲🇽','za':'🇿🇦','kr':'🇰🇷','cz':'🇨🇿','ca':'🇨🇦','ba':'🇧🇦','qa':'🇶🇦','ch':'🇨🇭','br':'🇧🇷','ma':'🇲🇦','ht':'🇭🇹','us':'🇺🇸','py':'🇵🇾','au':'🇦🇺','tr':'🇹🇷','de':'🇩🇪','cw':'🇨🇼','ci':'🇨🇮','ec':'🇪🇨','nl':'🇳🇱','jp':'🇯🇵','se':'🇸🇪','tn':'🇹🇳','be':'🇧🇪','eg':'🇪🇬','ir':'🇮🇷','nz':'🇳🇿','es':'🇪🇸','cv':'🇨🇻','sa':'🇸🇦','uy':'🇺🇾','fr':'🇫🇷','sn':'🇸🇳','iq':'🇮🇶','no':'🇳🇴','ar':'🇦🇷','dz':'🇩🇿','at':'🇦🇹','jo':'🇯🇴','pt':'🇵🇹','cd':'🇨🇩','uz':'🇺🇿','co':'🇨🇴'};

// Verified WC2026 draw (Dec 5 2025 + March 2026 playoff results)
const GROUPS = {A:['Mexico','South Africa','South Korea','Czechia'],B:['Canada','Bosnia and Herzegovina','Qatar','Switzerland'],C:['Brazil','Morocco','Haiti','Scotland'],D:['United States','Paraguay','Australia','Turkey'],E:['Germany','Curaçao','Ivory Coast','Ecuador'],F:['Netherlands','Japan','Sweden','Tunisia'],G:['Belgium','Egypt','Iran','New Zealand'],H:['Spain','Cape Verde','Saudi Arabia','Uruguay'],I:['France','Senegal','Iraq','Norway'],J:['Argentina','Algeria','Austria','Jordan'],K:['Portugal','DR Congo','Uzbekistan','Colombia'],L:['England','Croatia','Ghana','Panama']};

const STADIUMS = [['MetLife Stadium','New York / New Jersey','us','גמר · 19 יולי','metlife'],['Estadio Azteca','Mexico City','mx','פתיחה · 11 יוני','azteca'],['SoFi Stadium','Los Angeles','us','','sofi'],['AT&T Stadium','Dallas','us','','att'],['Mercedes-Benz Stadium','Atlanta','us','','mercedes'],['NRG Stadium','Houston','us','','nrg'],['Arrowhead Stadium','Kansas City','us','','arrowhead'],['Lincoln Financial Field','Philadelphia','us','','lincoln'],['Lumen Field','Seattle','us','','lumen'],["Levi's Stadium",'San Francisco Bay','us','','levis'],['Gillette Stadium','Boston','us','','gillette'],['Hard Rock Stadium','Miami','us','','hardrock'],['Estadio BBVA','Monterrey','mx','','bbva'],['Estadio Akron','Guadalajara','mx','','akron'],['BMO Field','Toronto','ca','','bmo'],['BC Place','Vancouver','ca','','bcplace']];

// Compact display names for long countries (keeps fixture cards from breaking).
const SHORT = {
  'Bosnia and Herzegovina': 'Bosnia',
  'United States': 'USA',
  'South Africa': 'S. Africa',
  'South Korea': 'S. Korea',
  'Saudi Arabia': 'Saudi Arabia',
  'New Zealand': 'New Zealand',
  'Ivory Coast': 'Ivory Coast',
  'Czechia': 'Czechia'
};

// Hebrew names for all 48 teams (API returns English only).
const HE = {
  'Mexico':'מקסיקו','South Africa':'דרום אפריקה','South Korea':'דרום קוריאה','Korea Republic':'דרום קוריאה','Czechia':'צ׳כיה','Czech Republic':'צ׳כיה',
  'Canada':'קנדה','Bosnia and Herzegovina':'בוסניה','Bosnia-Herzegovina':'בוסניה','Bosnia & Herzegovina':'בוסניה','Qatar':'קטאר','Switzerland':'שווייץ',
  'Brazil':'ברזיל','Morocco':'מרוקו','Haiti':'האיטי','Scotland':'סקוטלנד',
  'United States':'ארה״ב','USA':'ארה״ב','Paraguay':'פרגוואי','Australia':'אוסטרליה','Turkey':'טורקיה','Türkiye':'טורקיה','Turkiye':'טורקיה',
  'Germany':'גרמניה','Curaçao':'קוראסאו','Curacao':'קוראסאו','Ivory Coast':'חוף השנהב',"Côte d'Ivoire":'חוף השנהב','Ecuador':'אקוודור',
  'Netherlands':'הולנד','Japan':'יפן','Sweden':'שוודיה','Tunisia':'תוניסיה',
  'Belgium':'בלגיה','Egypt':'מצרים','Iran':'איראן','IR Iran':'איראן','New Zealand':'ניו זילנד',
  'Spain':'ספרד','Cape Verde':'כף ורדה','Cabo Verde':'כף ורדה','Saudi Arabia':'ערב הסעודית','Uruguay':'אורוגוואי',
  'France':'צרפת','Senegal':'סנגל','Iraq':'עיראק','Norway':'נורווגיה',
  'Argentina':'ארגנטינה','Algeria':'אלג׳יריה','Austria':'אוסטריה','Jordan':'ירדן',
  'Portugal':'פורטוגל','DR Congo':'קונגו','Congo DR':'קונגו','Congo':'קונגו','Uzbekistan':'אוזבקיסטן','Colombia':'קולומביה',
  'England':'אנגליה','Croatia':'קרואטיה','Ghana':'גאנה','Panama':'פנמה',
  // API name variants (so live fixtures/scorers translate too)
  'Korea Republic':'דרום קוריאה','Congo DR':'קונגו','Cape Verde Islands':'כף ורדה',
  'Bosnia-Herzegovina':'בוסניה','Türkiye':'טורקיה'
};

// Display name: Hebrew if known, else the compact/raw English fallback.
function heName(name){
  if (HE[name]) return HE[name];
  // normalize common API variants before falling back
  const norm = String(name||'').replace(/\s*&\s*/g,' and ').replace(/-/g,' ').trim();
  if (HE[norm]) return HE[norm];
  return SHORT[name] || name;
}
function shortName(name){ return heName(name); }

// Historical World Cup data per team.
// apps = number of WC appearances (including 2026); best = best result;
// story = shown in a tooltip for finalists/champions (year, opponent, scorer...).
const TEAM_INFO = {
  'Brazil':{apps:23,best:'אלופה (5)',story:'ברזיל היא האלופה המוצלחת בהיסטוריה עם 5 זכיות (1958, 1962, 1970, 1994, 2002). בגמר 2002 ניצחה את גרמניה 0:2 עם צמד של רונאלדו.'},
  'Germany':{apps:21,best:'אלופה (4)',story:'גרמניה זכתה 4 פעמים (1954, 1974, 1990, 2014). בגמר 2014 ניצחה את ארגנטינה 0:1 בשער של מריו גצה בתוספת הזמן.'},
  'Argentina':{apps:19,best:'אלופה (3)',story:'ארגנטינה זכתה 3 פעמים (1978, 1986, 2022). בגמר 2022 ניצחה את צרפת בדו-קרב פנדלים אחרי 3:3, בהובלת ליאו מסי.'},
  'France':{apps:17,best:'אלופה (2)',story:'צרפת זכתה פעמיים (1998, 2018). בגמר 2018 ניצחה את קרואטיה 2:4, עם שער של אמבפה הצעיר.'},
  'Uruguay':{apps:15,best:'אלופה (2)',story:'אורוגוואי זכתה במונדיאל הראשון (1930) ושוב ב-1950, אז ניצחה את ברזיל 1:2 ב"מרקנאסו" המפורסם.'},
  'Spain':{apps:17,best:'אלופה (1)',story:'ספרד זכתה ב-2010. בגמר נגד הולנד ניצחה 0:1 בשער של אנדרס איניאסטה בתוספת הזמן.'},
  'England':{apps:17,best:'אלופה (1)',story:'אנגליה זכתה ב-1966 על אדמת ביתה, בניצחון 2:4 על גרמניה בגמר עם האט-טריק של ג׳ף הרסט.'},
  'Netherlands':{apps:12,best:'סגנית (3)',story:'הולנד הגיעה לגמר 3 פעמים (1974, 1978, 2010) אך מעולם לא זכתה — "האלופה ללא כתר".'},
  'Croatia':{apps:7,best:'סגנית',story:'קרואטיה הגיעה לגמר 2018 והפסידה 2:4 לצרפת, בהישג שיא לנבחרת הקטנה.'},
  'Mexico':{apps:18,best:'רבע גמר'},
  'Belgium':{apps:15,best:'מקום שלישי'},
  'Portugal':{apps:9,best:'מקום שלישי'},
  'Sweden':{apps:13,best:'סגנית'},
  'Morocco':{apps:7,best:'מקום רביעי'},
  'United States':{apps:12,best:'מקום שלישי'},
  'Japan':{apps:8,best:'שמינית גמר'},
  'South Korea':{apps:12,best:'מקום רביעי'},
  'Switzerland':{apps:13,best:'רבע גמר'},
  'Australia':{apps:7,best:'שמינית גמר'},
  'Ghana':{apps:5,best:'רבע גמר'},
  'Senegal':{apps:4,best:'רבע גמר'},
  'Colombia':{apps:7,best:'רבע גמר'},
  'Paraguay':{apps:9,best:'רבע גמר'},
  'Saudi Arabia':{apps:7,best:'שמינית גמר'},
  'Scotland':{apps:9,best:'שלב הבתים'},
  'Norway':{apps:4,best:'שמינית גמר'},
  'Austria':{apps:8,best:'מקום שלישי'},
  'Czechia':{apps:10,best:'סגנית'},
  'Denmark':{apps:6,best:'רבע גמר'},
  'Iran':{apps:7,best:'שלב הבתים'},
  'Ecuador':{apps:5,best:'שמינית גמר'},
  'Tunisia':{apps:7,best:'שלב הבתים'},
  'Egypt':{apps:4,best:'שלב הבתים'},
  'Algeria':{apps:5,best:'שמינית גמר'},
  'Canada':{apps:3,best:'שלב הבתים'},
  'Qatar':{apps:2,best:'שלב הבתים'},
  'Ivory Coast':{apps:4,best:'שלב הבתים'},
  'New Zealand':{apps:3,best:'שלב הבתים'},
  'Bosnia and Herzegovina':{apps:2,best:'שלב הבתים'},
  'Iraq':{apps:2,best:'שלב הבתים'},
  'South Africa':{apps:4,best:'שלב הבתים'},
  'Panama':{apps:2,best:'שלב הבתים'},
  'Haiti':{apps:2,best:'שלב הבתים'},
  'Jordan':{apps:1,best:'הופעת בכורה'},
  'Cape Verde':{apps:1,best:'הופעת בכורה'},
  'Curaçao':{apps:1,best:'הופעת בכורה'},
  'Uzbekistan':{apps:1,best:'הופעת בכורה'},
  'DR Congo':{apps:2,best:'שלב הבתים'}
};
function teamInfo(name){ return TEAM_INFO[name] || {apps:'—',best:'—'}; }

// TLA (3-letter code) per team — used to match API standings rows reliably,
// since the API returns a single flat table with group:null and varying names.
const TLA = {'Mexico':'MEX','South Africa':'RSA','South Korea':'KOR','Czechia':'CZE','Canada':'CAN','Bosnia and Herzegovina':'BIH','Qatar':'QAT','Switzerland':'SUI','Brazil':'BRA','Morocco':'MAR','Haiti':'HAI','Scotland':'SCO','United States':'USA','Paraguay':'PAR','Australia':'AUS','Turkey':'TUR','Germany':'GER','Curaçao':'CUW','Ivory Coast':'CIV','Ecuador':'ECU','Netherlands':'NED','Japan':'JPN','Sweden':'SWE','Tunisia':'TUN','Belgium':'BEL','Egypt':'EGY','Iran':'IRN','New Zealand':'NZL','Spain':'ESP','Cape Verde':'CPV','Saudi Arabia':'KSA','Uruguay':'URU','France':'FRA','Senegal':'SEN','Iraq':'IRQ','Norway':'NOR','Argentina':'ARG','Algeria':'ALG','Austria':'AUT','Jordan':'JOR','Portugal':'POR','DR Congo':'COD','Uzbekistan':'UZB','Colombia':'COL','England':'ENG','Croatia':'CRO','Ghana':'GHA','Panama':'PAN'};

let allFixtures = [], allStandings = [], usingLiveData = false, fixturesSort = 'date', groupsView = 'all';

// --- Security: escape any value that originates from the API before it
// touches innerHTML. Never trust external data, even from a known source. ---
function esc(v){
  return String(v == null ? '' : v)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function flagImg(name, sm){
  const code = FLAG[name];               // exact-match lookup against our own allow-list
  if (!code){
    const init = esc((name||'?').slice(0,3).toUpperCase());
    const sz = sm ? 'width:18px;height:13px;font-size:8px' : 'width:24px;height:18px;font-size:9px';
    return '<span class="flag-placeholder" style="'+sz+'">'+init+'</span>';
  }
  // `code` is from our hard-coded FLAG map, so it's safe; `name` is escaped for the alt attr.
  return '<img src="https://flagcdn.com/w40/'+code+'.png" class="flag '+(sm?'flag-sm':'')+'" loading="lazy" alt="'+esc(name)+'">';
}

async function apiFetch(resource, extra){
  const qs = new URLSearchParams({ resource });
  if (extra) Object.entries(extra).forEach(([k,v]) => qs.set(k, v));
  const key = 'wc_' + qs.toString();
  try { const c = sessionStorage.getItem(key); if (c){ const o = JSON.parse(c); if (Date.now()-o.t < CACHE_TTL) return o.d; } } catch(e){}
  const r = await fetch(PROXY + '?' + qs.toString());
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const d = await r.json();
  try { sessionStorage.setItem(key, JSON.stringify({ t: Date.now(), d })); } catch(e){}
  return d;
}

function setStatus(live){
  usingLiveData = live;
  document.getElementById('data-status').innerHTML = live
    ? '<span class="data-status live">● נתונים חיים</span>'
    : '<span class="data-status demo">◐ נתוני הגרלה רשמיים (טען דרך proxy לנתונים חיים)</span>';
}

function fmtDate(s){ return new Date(s).toLocaleDateString('he-IL',{day:'numeric',month:'long',weekday:'long'}); }
function fmtTime(s){ return new Date(s).toLocaleTimeString('he-IL',{hour:'2-digit',minute:'2-digit'}); }
function fmtDateShort(s){ return new Date(s).toLocaleDateString('he-IL',{day:'numeric',month:'short'}); }

function updateCountdown(){
  const t = new Date('2026-06-11T18:00:00Z'), n = new Date(), diff = t - n;
  if (diff <= 0){ document.getElementById('countdown').innerHTML = '<div class="hero-badge" style="font-size:14px">המונדיאל התחיל! 🎉</div>'; return; }
  const d = Math.floor(diff/86400000), h = Math.floor(diff%86400000/3600000), m = Math.floor(diff%3600000/60000), s = Math.floor(diff%60000/1000);
  const set = (id,v)=>{ const e = document.getElementById(id); if (e) e.textContent = String(v).padStart(2,'0'); };
  set('cd-days',d); set('cd-hours',h); set('cd-mins',m); set('cd-secs',s);
}
setInterval(updateCountdown, 1000); updateCountdown();

document.querySelectorAll('.nav-btn').forEach(b => b.addEventListener('click', () => {
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.nav-btn').forEach(x => x.classList.remove('active'));
  document.getElementById('section-' + b.dataset.sec).classList.add('active');
  b.classList.add('active');
  if (b.dataset.sec === 'scorers') loadScorers();
  if (b.dataset.sec === 'knockout') renderKnockout();
  if (b.dataset.sec === 'stadiums') renderStadiums();
}));

document.getElementById('group-letter-btns').innerHTML = Object.keys(GROUPS).map(l => '<button class="toggle-btn" data-grp="'+l+'">בית '+l+'</button>').join(' ');
document.querySelectorAll('.groups-toggle .toggle-btn').forEach(b => b.addEventListener('click', () => {
  groupsView = b.dataset.grp;
  document.querySelectorAll('.groups-toggle .toggle-btn').forEach(x => x.classList.remove('active'));
  b.classList.add('active'); renderGroups();
}));
document.querySelectorAll('.fixtures-controls .toggle-btn').forEach(b => b.addEventListener('click', () => {
  fixturesSort = b.dataset.sort;
  document.querySelectorAll('.fixtures-controls .toggle-btn').forEach(x => x.classList.remove('active'));
  b.classList.add('active'); renderFixtures();
}));

async function loadGroups(){
  try {
    const data = await apiFetch('standings');
    if (data.standings && data.standings.length){ allStandings = data.standings; setStatus(true); }
    else throw new Error('empty');
  } catch(e){ setStatus(false); allStandings = null; }
  renderGroups();
}

// The API may return EITHER one flat TOTAL table (group:null, 48 rows) OR
// 12 separate per-group TOTAL tables (4 rows each). Either way, we merge every
// TOTAL table into one TLA->row index, then slice into our groups.
function buildTlaIndex(standings){
  if (!Array.isArray(standings)) return null;
  const idx = {};
  let any = false;
  standings.forEach(s => {
    if ((!s.type || s.type === 'TOTAL') && Array.isArray(s.table)){
      s.table.forEach(r => { const t = r.team && r.team.tla; if (t){ idx[t] = r; any = true; } });
    }
  });
  return any ? idx : null;
}
function groupRows(L, tlaIdx){
  const teams = GROUPS[L] || [];
  const rows = teams.map(name => {
    const r = tlaIdx[TLA[name]];
    if (!r) return { name, rawName:name, pl:0,w:0,d:0,l:0,gf:0,ga:0,pts:0 };
    return { name, rawName:name, pl:r.playedGames, w:r.won, d:r.draw, l:r.lost, gf:r.goalsFor, ga:r.goalsAgainst, pts:r.points };
  });
  // sort: points, then goal diff, then goals for
  rows.sort((a,b) => b.pts-a.pts || (b.gf-b.ga)-(a.gf-a.ga) || b.gf-a.gf);
  return rows;
}

function renderGroups(){
  const c = document.getElementById('groups-container');
  const letters = groupsView === 'all' ? Object.keys(GROUPS) : [groupsView];
  const tlaIdx = (usingLiveData && allStandings) ? buildTlaIndex(allStandings) : null;
  let html = '<div class="groups-grid">';
  for (const L of letters){
    const rows = tlaIdx ? groupRows(L, tlaIdx) : GROUPS[L].map(n => ({ name: n, rawName: n, pl:0, w:0, d:0, l:0, gf:0, ga:0, pts:0 }));
    html += '<div class="group-card"><div class="group-header"><span class="group-name">בית '+L+'</span></div><table class="standings-table"><thead><tr><th>נבחרת</th><th>מ׳</th><th>נ</th><th>ת</th><th>ה</th><th>גב</th><th>גנ</th><th>הפ</th><th>נק׳</th></tr></thead><tbody>';
    rows.forEach((r,i) => {
      const cls = i<2 ? 'qualify' : (i===2 ? 'maybe-qualify' : '');
      const num = x => Number(x) || 0;                 // coerce API numbers
      const gf = num(r.gf), ga = num(r.ga), gd = gf - ga, gds = gd>0 ? '+'+gd : gd;
      html += '<tr class="'+cls+'"><td><div class="team-cell team-link" data-team="'+esc(r.rawName||r.name)+'" role="button" tabindex="0">'+flagImg(r.name)+'<span>'+esc(shortName(r.name))+'</span></div></td><td>'+num(r.pl)+'</td><td>'+num(r.w)+'</td><td>'+num(r.d)+'</td><td>'+num(r.l)+'</td><td>'+gf+'</td><td>'+ga+'</td><td>'+gds+'</td><td><strong class="pts-badge">'+num(r.pts)+'</strong></td></tr>';
    });
    html += '</tbody></table></div>';
  }
  html += '</div><div style="margin-top:14px;display:flex;gap:18px;font-size:12px;color:var(--text-secondary);flex-wrap:wrap"><span style="border-right:3px solid var(--green-win);padding-right:8px">מתקדמות (1-2)</span><span style="border-right:3px solid var(--blue-draw);padding-right:8px">סיכוי כמקום 3</span></div>';
  c.innerHTML = html;
}

async function loadFixtures(){
  try {
    const data = await apiFetch('matches');
    if (data.matches && data.matches.length){ allFixtures = data.matches.map(assignGroup); }
    else throw new Error('empty');
  } catch(e){ allFixtures = null; }
  renderFixtures();
}

// API returns group:null on matches, so derive it from the teams' TLAs.
let _tlaToGroup = null;
function tlaToGroup(){
  if (_tlaToGroup) return _tlaToGroup;
  _tlaToGroup = {};
  for (const [L, teams] of Object.entries(GROUPS)) teams.forEach(n => { if (TLA[n]) _tlaToGroup[TLA[n]] = L; });
  return _tlaToGroup;
}
function assignGroup(m){
  if (m.group) return m;
  const map = tlaToGroup();
  const ht = m.homeTeam && m.homeTeam.tla, at = m.awayTeam && m.awayTeam.tla;
  const g = (ht && map[ht]) || (at && map[at]);
  // only tag as a group match if it's actually a group-stage game
  if (g && (!m.stage || m.stage === 'GROUP_STAGE')) m.group = 'GROUP_' + g;
  return m;
}

function renderFixtures(){
  const c = document.getElementById('fixtures-container');
  if (!allFixtures){
    c.innerHTML = '<div class="info-banner"><span>ℹ️</span><div><b>לוח המשחקים יטען מהנתונים החיים</b> ברגע שהאתר רץ דרך ה-proxy (Netlify) והעונה פתוחה ב-API. אז יוצגו כל 104 המשחקים עם שעות, ערים ואצטדיונים. בינתיים — לשונית "בתים" מציגה את ההרכב המלא.</div></div>';
    return;
  }
  let html = '';
  if (fixturesSort === 'date'){
    const by = {}; allFixtures.forEach(m => { const d = m.utcDate.slice(0,10); (by[d]=by[d]||[]).push(m); });
    Object.keys(by).sort().forEach(d => { html += '<div class="fixture-group-header">📅 '+fmtDate(d)+'</div>'; by[d].forEach(m => html += matchCard(m)); });
  } else {
    const by = {}; allFixtures.forEach(m => { const g = m.group || m.stage || 'אחר'; (by[g]=by[g]||[]).push(m); });
    Object.keys(by).forEach(g => { html += '<div class="fixture-group-header">🏟️ '+g.replace('GROUP_','בית ').replace(/_/g,' ')+'</div>'; by[g].sort((a,b)=>new Date(a.utcDate)-new Date(b.utcDate)).forEach(m => html += matchCard(m)); });
  }
  c.innerHTML = html;
}

function matchCard(m){
  const live = m.status==='IN_PLAY'||m.status==='PAUSED', fin = m.status==='FINISHED';
  const h = (m.homeTeam&&m.homeTeam.name)||'TBD', a = (m.awayTeam&&m.awayTeam.name)||'TBD';
  // scores: only accept finite numbers, otherwise '-'
  const numOr = (x,f) => Number.isFinite(x) ? x : f;
  const sh = (m.score&&m.score.fullTime)?numOr(m.score.fullTime.home,'-'):'-';
  const sa = (m.score&&m.score.fullTime)?numOr(m.score.fullTime.away,'-'):'-';
  let st = live?'<span class="live-badge">LIVE</span>':fin?'<span style="font-size:10px;color:var(--text-secondary)">סיום</span>':'<span class="score-time">'+esc(fmtTime(m.utcDate))+'</span>';
  // top bar: group tag + date (date shown in both date and group sort modes)
  const dateStr = m.utcDate ? fmtDateShort(m.utcDate) : '';
  const grpTag = m.group?'<span class="fixture-group-tag">'+esc(m.group.replace('GROUP_','בית '))+'</span>':'';
  const dateTag = dateStr?'<span class="fixture-date-tag">'+esc(dateStr)+'</span>':'';
  const top = (grpTag||dateTag)?'<div class="fixture-top">'+grpTag+dateTag+'</div>':'';
  const venueBottom = m.venue?'<div class="fixture-venue"><span class="city">'+esc(m.venue)+'</span></div>':'';
  return '<div class="fixture-card '+(live?'live':'')+' '+(fin?'finished':'')+'">'+top+'<div class="fixture-main"><div class="fixture-team home team-link" data-team="'+esc(h)+'" role="button" tabindex="0">'+flagImg(h)+'<span>'+esc(shortName(h))+'</span></div><div class="fixture-score"><div class="score-nums">'+((fin||live)?esc(sh)+' - '+esc(sa):'vs')+'</div>'+st+'</div><div class="fixture-team away team-link" data-team="'+esc(a)+'" role="button" tabindex="0">'+flagImg(a)+'<span>'+esc(shortName(a))+'</span></div></div>'+venueBottom+'</div>';
}
// shorten "First Last" -> "F. Last" for compact scorer display
function scorerShort(name){
  const parts = String(name||'').trim().split(/\s+/);
  if (parts.length<2) return name;
  return parts[0][0]+'. '+parts.slice(1).join(' ');
}

// Official Round-of-32 pairings
// Each entry = [home-slot, away-slot]. Slots: "1X"=winner, "2X"=runner-up of group X.
// "3:C/E/F/H/I" = best third-placed team coming from one of those groups (decided
// only after the group stage). We show the real descriptor instead of a bare TBD.
const R32 = [
  ['1A', '3:C/E/F/H/I'],
  ['1C', '2F'],
  ['1F', '2C'],
  ['1E', '3:A/B/C/D/F'],
  ['1I', '3:C/D/F/G/H'],
  ['1L', '3:E/H/I/J/K'],
  ['1G', '3:A/E/H/I/J'],
  ['1D', '3:B/E/F/I/J'],
  ['1K', '3:D/E/I/J/L'],
  ['1B', '3:A/B/C/D/F'],
  ['1J', '2H'],
  ['1H', '2J'],
  ['2A', '2B'],
  ['2E', '2I'],
  ['2D', '2G'],
  ['2K', '2L'],
];

// Match dates for Round of 32 (official schedule: 28 Jun – 3 Jul 2026).
const R32_DATES = [
  '28 יוני','28 יוני','29 יוני','29 יוני','30 יוני','30 יוני','30 יוני','1 יולי',
  '1 יולי','1 יולי','2 יולי','2 יולי','2 יולי','3 יולי','3 יולי','3 יולי'
];
// Date range shown under each round title.
const ROUND_DATES = {
  'ROUND_OF_32':'28 יוני – 3 יולי',
  'ROUND_OF_16':'4 – 7 יולי',
  'QUARTER_FINALS':'9 – 11 יולי',
  'SEMI_FINALS':'14 – 15 יולי',
  'FINAL':'19 יולי'
};

// Turn a slot code into a readable Hebrew label.
function slotLabel(slot){
  if (slot.startsWith('3:')) {
    return 'מקום 3 (' + slot.slice(2) + ')';
  }
  const pos = slot[0], grp = slot.slice(1);
  const base = (pos === '1' ? 'מנצחת' : 'סגנית') + ' בית ' + grp;
  // append the team currently in that position (live), e.g. "מנצחת בית A (מקסיקו)"
  const cur = currentTeamInSlot(pos, grp);
  return cur ? base + ' (' + cur + ')' : base;
}

// Find the team currently sitting in position `pos` (1=winner, 2=runner-up) of
// group `grp`, using the live standings. Returns a Hebrew name or null.
function currentTeamInSlot(pos, grp){
  if (!usingLiveData || !allStandings) return null;
  const tlaIdx = buildTlaIndex(allStandings);
  if (!tlaIdx) return null;
  const rows = groupRows(grp, tlaIdx);          // already sorted by pts/GD/GF
  if (!rows || !rows.length) return null;
  // only show once at least one game has been played (otherwise order is arbitrary)
  const played = rows.some(r => r.pl > 0);
  if (!played) return null;
  const idx = pos === '1' ? 0 : 1;
  const row = rows[idx];
  return row ? heName(row.rawName || row.name) : null;
}

async function renderKnockout(){
  let matches = [];
  try { const data = await apiFetch('matches'); matches = (data.matches||[]).filter(m => m.stage && m.stage !== 'GROUP_STAGE'); } catch(e){}
  const rounds = [['ROUND_OF_32','סיבוב 32',16],['ROUND_OF_16','סיבוב 16',8],['QUARTER_FINALS','רבע גמר',4],['SEMI_FINALS','חצי גמר',2],['FINAL','גמר',1]];
  // route numbering: R32 matches are routes 1..16. Each later match is fed by two
  // routes from the previous round; its own route id is its index+1 within its round.
  // feeders(round r, match i) = routes (2i+1, 2i+2) of round r-1.
  let html = '<div class="scroll-hint">← גלול הצידה לכל השלבים →</div><div class="knockout-container"><div class="bracket">';
  for (let ri=0; ri<rounds.length; ri++){
    const [key,label,n] = rounds[ri];
    const rm = matches.filter(m => m.stage === key);
    html += '<div class="bracket-round"><div class="bracket-round-title">'+label+'<small>'+(ROUND_DATES[key]||'')+'</small></div><div class="bracket-matches">';
    for (let i=0;i<n;i++){
      const m = rm[i];
      const routeNo = i+1;
      const dateLabel = key==='ROUND_OF_32' ? (R32_DATES[i]||'') : '';
      // header row of each match: route number + date
      const feeders = ri>0 ? [2*i+1, 2*i+2] : null;
      const routeTxt = ri===0 ? ('מסלול '+routeNo) : ('מסלול '+routeNo+' · ממסלולים '+feeders[0]+'–'+feeders[1]);
      const dateTxt = (m && m.utcDate) ? fmtDateShort(m.utcDate) : dateLabel;
      const headRow = '<div class="bracket-head"><span class="bracket-route">'+esc(routeTxt)+'</span>'+(dateTxt?'<span class="bracket-date-inline">'+esc(dateTxt)+'</span>':'')+'</div>';

      let teamRows;
      if (m){
        const h = (m.homeTeam&&m.homeTeam.name)||null, a = (m.awayTeam&&m.awayTeam.name)||null;
        const w = (m.score&&m.score.winner==='HOME_TEAM')?h:(m.score&&m.score.winner==='AWAY_TEAM')?a:null;
        const tn = s => { const t = s.length>11?s.slice(0,11)+'…':s; return esc(t); };
        const hh = h ? (flagImg(h,true)+' '+tn(h)) : placeholderSlot(key,i,0,feeders);
        const aa = a ? (flagImg(a,true)+' '+tn(a)) : placeholderSlot(key,i,1,feeders);
        teamRows = '<div class="bracket-team '+(w&&w===h?'winner':'')+'">'+hh+'</div><div class="bracket-team '+(w&&w===a?'winner':'')+'">'+aa+'</div>';
      } else {
        teamRows = '<div class="bracket-team slot">'+placeholderSlot(key,i,0,feeders)+'</div><div class="bracket-team slot">'+placeholderSlot(key,i,1,feeders)+'</div>';
      }
      html += '<div class="bracket-match-wrap"><div class="bracket-match">'+headRow+teamRows+'</div></div>';
    }
    html += '</div></div>';
  }
  html += '</div><div style="margin-top:1rem;font-size:12px;color:var(--text-secondary);text-align:center;line-height:1.6">פורמט 48 נבחרות: 2 הראשונות מכל בית + 8 השלישיות הטובות → <b style="color:var(--gold)">32 לנוקאאוט</b>. כל משחק מסומן במספר מסלול; משלב סיבוב 16 מצוין אילו שני מסלולים מתמזגים. "מקום 3" נקבע בסיום שלב הבתים.</div></div>';
  document.getElementById('knockout-container').innerHTML = html;
}

// Returns a readable placeholder for a given round/match/side.
// R32 has FIFA descriptors; later rounds show the feeding route winners.
function placeholderSlot(stage, matchIdx, side, feeders){
  if (stage === 'ROUND_OF_32' && R32[matchIdx]) {
    return '<span class="slot-label">'+esc(slotLabel(R32[matchIdx][side]))+'</span>';
  }
  if (feeders) {
    return '<span class="slot-label">מנצחת מסלול '+feeders[side]+'</span>';
  }
  return '<span class="slot-label tbd">—</span>';
}

async function loadScorers(){
  let scorers = null;
  try { const data = await apiFetch('scorers', { limit: 100 }); if (data.scorers && data.scorers.length) scorers = data.scorers; } catch(e){}
  const c = document.getElementById('scorers-container');
  if (!scorers){
    c.innerHTML = '<div class="info-banner"><span>📊</span><div><b>טבלת הסטטיסטיקה תתמלא עם תחילת המונדיאל</b> (11 יוני 2026). ברגע שמשחקים מתחילים והנתונים זורמים דרך ה-proxy, כאן יופיעו מובילי הכובשים, המבשלים והכרטיסים — מתעדכן בזמן אמת.</div></div>';
    return;
  }
  // build three ranked lists from the API scorer rows
  const goalsList = scorers.map(s => ({ nm:(s.player&&s.player.name)||'—', tm:(s.team&&s.team.name)||'', v:Number(s.goals||s.numberOfGoals)||0 })).filter(x=>x.v>0).sort((a,b)=>b.v-a.v);
  const assistsList = scorers.map(s => ({ nm:(s.player&&s.player.name)||'—', tm:(s.team&&s.team.name)||'', v:Number(s.assists)||0 })).filter(x=>x.v>0).sort((a,b)=>b.v-a.v);
  const cardsList = scorers.map(s => ({ nm:(s.player&&s.player.name)||'—', tm:(s.team&&s.team.name)||'', y:Number(s.yellowCards)||0, r:Number(s.redCards)||0 })).map(x=>({...x,v:x.y+x.r})).filter(x=>x.v>0).sort((a,b)=>b.v-a.v||b.r-a.r);

  const totalGoals = goalsList.reduce((s,r)=>s+r.v,0);
  const topGoals = goalsList.length?goalsList[0].v:0;
  let html = '<div style="display:flex;gap:12px;margin-bottom:1.5rem;flex-wrap:wrap"><div class="cd-unit" style="flex:1;min-width:100px"><span class="cd-num">'+totalGoals+'</span><span class="cd-label">סה"כ שערים</span></div><div class="cd-unit" style="flex:1;min-width:100px"><span class="cd-num">'+goalsList.length+'</span><span class="cd-label">כובשים</span></div><div class="cd-unit" style="flex:1;min-width:100px"><span class="cd-num">'+topGoals+'</span><span class="cd-label">מלך השערים</span></div></div>';

  html += '<div class="stats-cols">';
  html += statColumn('⚽ כובשים', goalsList, 'goals');
  html += statColumn('🅰️ מבשלים', assistsList, 'assists');
  html += statColumn('🟨 כרטיסים', cardsList, 'cards');
  html += '</div>';

  c.innerHTML = html;
  // wire expand toggles
  c.querySelectorAll('.stat-expand').forEach(btn => btn.addEventListener('click', () => {
    const more = btn.previousElementSibling; // the hidden rows container
    const open = more.classList.toggle('open');
    btn.textContent = open ? 'הצג פחות ▲' : btn.dataset.label;
  }));
}

// Builds one statistics column. Leaders (top value group) always shown;
// the next ranks shown; the rest collapsed under "עוד X שחקנים".
function statColumn(title, list, type){
  if (!list.length) return '<div class="stat-col"><div class="stat-col-title">'+title+'</div><div class="stat-empty">אין נתונים עדיין</div></div>';
  const fmtVal = (x) => {
    if (type==='cards') {
      let s = '';
      if (x.y) s += '<span class="card-badge yellow">'+x.y+'</span>';
      if (x.r) s += '<span class="card-badge red">'+x.r+'</span>';
      return s || '0';
    }
    return '<span class="stat-val">'+x.v+'</span>';
  };
  const row = (x,rank) => '<div class="stat-row"><span class="stat-rank">'+(rank!=null?rank:'')+'</span>'+flagImg(x.tm)+'<span class="stat-name">'+esc(x.nm)+'</span><span class="stat-team">'+esc(shortName(x.tm))+'</span><span class="stat-figure">'+fmtVal(x)+'</span></div>';

  // group leaders: everyone tied at the top value
  const topV = list[0].v;
  const leaders = list.filter(x => x.v === topV);
  const rest = list.filter(x => x.v < topV);

  let html = '<div class="stat-col"><div class="stat-col-title">'+title+'</div>';
  // leaders block (highlighted)
  html += '<div class="stat-leaders">';
  leaders.forEach(x => html += row(x, '★'));
  html += '</div>';

  // show next 5 ranks openly, collapse the remainder
  const VISIBLE = 5;
  const shown = rest.slice(0, VISIBLE);
  const hidden = rest.slice(VISIBLE);
  let rank = leaders.length + 1;
  shown.forEach(x => { html += row(x, rank); rank++; });

  if (hidden.length){
    html += '<div class="stat-more">';
    let r2 = rank;
    hidden.forEach(x => { html += row(x, r2); r2++; });
    html += '</div><button class="stat-expand" data-label="עוד '+hidden.length+' שחקנים ▼">עוד '+hidden.length+' שחקנים ▼</button>';
  }
  html += '</div>';
  return html;
}

function renderStadiums(){
  const c = document.getElementById('stadiums-container');
  if (c.dataset.loaded) return;
  let html = '<div class="info-banner"><span>🏟️</span><div>16 האצטדיונים הרשמיים של מונדיאל 2026 ב-3 מדינות מארחות. <b>הפתיחה</b> באצטקה במקסיקו סיטי, <b>הגמר</b> ב-MetLife ניו יורק.</div></div><div class="stadiums-grid">';
  STADIUMS.forEach(s => {
    const name = s[0], city = s[1], cc = s[2], tag = s[3], img = s[4];
    const photo = img
      ? '<div class="stadium-photo"><img src="stadiums/'+img+'.jpg" loading="lazy" alt="'+esc(name)+'" onerror="this.parentNode.classList.add(\'noimg\')"><span class="stadium-noimg">🏟️</span></div>'
      : '<div class="stadium-photo noimg"><span class="stadium-noimg">🏟️</span></div>';
    html += '<div class="stadium-card">'+photo+'<div class="stadium-body"><div class="stadium-name">'+esc(name)+'</div><div class="stadium-city"><span class="stadium-flag">'+(FE[cc]||'🏴')+'</span>'+esc(city)+'</div>'+(tag?'<div style="margin-top:8px"><span class="fixture-group-tag">'+esc(tag)+'</span></div>':'')+'</div></div>';
  });
  html += '</div>';
  c.innerHTML = html; c.dataset.loaded = '1';
}

// ===== TEAM DETAIL PAGE =====
function findTeamGroup(name){
  for (const [L, teams] of Object.entries(GROUPS)) if (teams.includes(name)) return L;
  return null;
}

function showTeam(name){
  const info = teamInfo(name);
  const grp = findTeamGroup(name);
  const he = heName(name);
  const flag = flagImg(name);
  // best-result line, with optional tooltip story for finalists/champions
  const bestHtml = info.story
    ? '<span class="info-val tip" tabindex="0">'+esc(info.best)+' <span class="tip-icon">ⓘ</span><span class="tip-box">'+esc(info.story)+'</span></span>'
    : '<span class="info-val">'+esc(info.best)+'</span>';

  let html = '';
  html += '<button class="back-btn" id="team-back">→ חזרה</button>';
  html += '<div class="team-hero">'+flag.replace('class="flag"','class="team-hero-flag"')+'<div><div class="team-hero-name">'+esc(he)+'</div>'+(grp?'<div class="team-hero-group">בית '+grp+'</div>':'')+'</div></div>';

  // sub-tabs
  html += '<div class="team-tabs"><button class="team-tab active" data-tt="info">מידע כללי</button><button class="team-tab" data-tt="squad">סגל הנבחרת</button></div>';

  const squad = (window.SQUADS && window.SQUADS[name]) || null;
  const coach = squad && squad.coach ? squad.coach : null;

  // info tab
  html += '<div id="tt-info" class="team-tab-panel active">';
  html += '<div class="info-grid">';
  html += '<div class="info-card"><div class="info-label">הופעות בגביע העולם</div><div class="info-val">'+esc(String(info.apps))+'</div></div>';
  html += '<div class="info-card"><div class="info-label">הישג מירבי</div>'+bestHtml+'</div>';
  if (coach) html += '<div class="info-card"><div class="info-label">מאמן</div><div class="info-val" style="font-size:20px">'+esc(coach)+'</div></div>';
  html += '</div></div>';

  // squad tab
  html += '<div id="tt-squad" class="team-tab-panel">';
  if (squad && (squad.gk.length || squad.def.length || squad.mid.length || squad.fwd.length)) {
    const groups = [['gk','שוערים','🧤'],['def','הגנה','🛡️'],['mid','קישור','⚙️'],['fwd','התקפה','⚽']];
    html += '<div class="squad-wrap">';
    for (const [key,label,icon] of groups) {
      const players = squad[key] || [];
      if (!players.length) continue;
      html += '<div class="squad-group"><div class="squad-group-title">'+icon+' '+label+' <span class="squad-count">'+players.length+'</span></div><div class="squad-list">';
      players.forEach(p => {
        html += '<div class="player-row"><span class="player-name">'+esc(p.n)+'</span><span class="player-club">'+esc(p.c)+'</span></div>';
      });
      html += '</div></div>';
    }
    html += '</div>';
  } else {
    html += '<div class="info-banner"><span>👥</span><div><b>סגל הנבחרת יוכרז בהמשך.</b> כאן יופיעו השחקנים לפי עמדה (שוערים, הגנה, קישור, התקפה).</div></div>';
  }
  html += '</div>';

  const c = document.getElementById('team-container');
  c.innerHTML = html;

  // wire sub-tabs
  c.querySelectorAll('.team-tab').forEach(b => b.addEventListener('click', () => {
    c.querySelectorAll('.team-tab').forEach(x => x.classList.remove('active'));
    c.querySelectorAll('.team-tab-panel').forEach(x => x.classList.remove('active'));
    b.classList.add('active');
    c.querySelector('#tt-'+b.dataset.tt).classList.add('active');
  }));
  // back button returns to groups
  c.querySelector('#team-back').addEventListener('click', () => activateSection('groups'));

  activateSection('team');
}

// switch visible section without a nav button (used by team page + back)
function activateSection(id){
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.nav-btn').forEach(x => x.classList.remove('active'));
  const sec = document.getElementById('section-'+id);
  if (sec) sec.classList.add('active');
  const btn = document.querySelector('.nav-btn[data-sec="'+id+'"]');
  if (btn) btn.classList.add('active');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// delegated click + keyboard handler for any .team-link
document.addEventListener('click', (e) => {
  const link = e.target.closest('.team-link');
  if (link && link.dataset.team) showTeam(link.dataset.team);
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    const link = e.target.closest && e.target.closest('.team-link');
    if (link && link.dataset.team) { e.preventDefault(); showTeam(link.dataset.team); }
  }
});

loadGroups();
loadFixtures();

// ===== SMART AUTO-REFRESH =====
// Refreshes standings + fixtures automatically. Polls fast (60s) while any match
// is live, and slow (10min) when nothing is live — keeps data fresh without
// wasting requests or hitting the API rate limit. Pauses when the tab is hidden.
const POLL_FAST = 60 * 1000;       // 60s during live games
const POLL_SLOW = 10 * 60 * 1000;  // 10min when idle
let pollTimer = null;

function anyLiveMatch(){
  try {
    return Array.isArray(allFixtures) && allFixtures.some(m => m.status === 'IN_PLAY' || m.status === 'PAUSED');
  } catch(e){ return false; }
}

async function pollRefresh(){
  if (document.hidden) return schedulePoll(); // skip while tab hidden, reschedule
  try {
    // clear caches so we actually fetch fresh data
    if (window.sessionStorage) { try { sessionStorage.clear(); } catch(e){} }
    const groupsC = document.getElementById('groups-container');
    if (groupsC) groupsC.dataset.loaded = '';
    await loadGroups();
    await loadFixtures();
    // if knockout is visible, refresh it too
    const ks = document.getElementById('section-knockout');
    if (ks && ks.classList.contains('active')) renderKnockout();
  } catch(e){ /* keep going on errors */ }
  schedulePoll();
}

function schedulePoll(){
  clearTimeout(pollTimer);
  const delay = anyLiveMatch() ? POLL_FAST : POLL_SLOW;
  pollTimer = setTimeout(pollRefresh, delay);
}

// kick off polling, and refresh promptly when the user returns to the tab
schedulePoll();
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) { clearTimeout(pollTimer); pollTimer = setTimeout(pollRefresh, 1500); }
});

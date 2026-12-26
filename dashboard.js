'use strict';

const plan = window.ROAD_PLAN;
const stops = plan.schedule.slice(0, -1);
const back = plan.schedule.at(-1);
const leadById = new Map(plan.leads.map(lead => [lead.lead_id, lead]));
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = id => document.getElementById(id);
const icon = name => '<svg aria-hidden="true"><use href="#i-' + name + '"/></svg>';
const clean = value => String(value ?? '').replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[character]);

function timeOfDay(seconds, showSeconds = false) {
  const rounded = Math.round(seconds);
  const h = Math.floor(rounded / 3600);
  const m = Math.floor(rounded / 60) % 60;
  const s = rounded % 60;
  return (h % 12 || 12) + ':' + String(m).padStart(2, '0') +
    (showSeconds ? ':' + String(s).padStart(2, '0') : '') + (h >= 12 && h < 24 ? ' PM' : ' AM');
}

function minutes(seconds) {
  return Math.round(seconds / 60) + ' min';
}

function openingHours(lead) {
  if (!lead.intervals.length) return 'No Monday hours listed';
  return lead.intervals.map(([open, close]) =>
    open === 0 && close >= 86340 ? 'Open 24 hours' : timeOfDay(open) + ' – ' + timeOfDay(close)
  ).join(' · ');
}

function category(lead) {
  return lead.product_categories.split('|').join(' + ');
}

function getCoordinate(point) {
  return [Number(point.latitude), Number(point.longitude)];
}

function displayStat(id, value) {
  $(id).textContent = value;
}

displayStat('stat-return', timeOfDay(plan.return_time));
displayStat('stat-slack', minutes(plan.slack_seconds) + ' before noon');
displayStat('stat-stops', stops.length + ' / 5');
displayStat('stat-eligible', plan.eligible_count + ' leads with Monday availability');
displayStat('stat-distance', (plan.total_meters / 1000).toFixed(2) + ' km');
displayStat('stat-drive', minutes(plan.driving_seconds) + ' estimated driving');
displayStat('stat-score', String(plan.total_points) + ' pts');
displayStat('stat-score-note', '3 points per matched product category');
displayStat('itinerary-count', stops.length + ' visits');
$('itinerary-foot').innerHTML = icon('clock') + '<span><strong>' +
  minutes(plan.service_seconds) + ' visiting</strong> · ' + minutes(plan.waiting_seconds) + ' waiting</span>';

const map = L.map('map', {zoomControl: false, minZoom: 10, maxZoom: 17, scrollWheelZoom: false});
map.attributionControl.setPrefix(false);
map.attributionControl.addAttribution('<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a>');
const renderer = L.canvas({padding: 0.5});
for (const [key, color, weight] of [
  ['water', '#9ccad2', 3], ['residential', '#fbfcf9', 1.25],
  ['minor', '#ffffff', 2.05], ['major', '#d8dfce', 3.0]
]) {
  const paths = window.ROAD_BASE_MAP[key] || [];
  L.polyline(paths, {renderer, color, weight, opacity: 1, interactive: false, smoothFactor: 1.1}).addTo(map);
}
L.polyline(window.ROAD_BASE_MAP.major, {
  renderer, color: '#fbf9ee', weight: 1.25, opacity: 1, interactive: false
}).addTo(map);

for (const [label, lat, lon] of [
  ['Basundhara',27.7426,85.3230], ['Balaju',27.7304,85.2952],
  ['Lazimpat',27.7226,85.3212], ['Naxal',27.7129,85.3246],
  ['Thamel',27.7144,85.3093], ['Swayambhu',27.7120,85.2871],
  ['Dillibazar',27.7050,85.3269], ['Ason',27.7047,85.3131],
  ['Maitidevi',27.7047,85.3383], ['Boudha',27.7210,85.3589],
  ['Kalanki',27.6936,85.2838], ['Chabahil',27.7196,85.3440]
]) {
  L.marker([lat, lon], {
    icon: L.divIcon({className:'map-label', html:label, iconAnchor:[0,0]}),
    keyboard:false, interactive:false, zIndexOffset:-700
  }).addTo(map);
}

const pathOutline = L.polyline(plan.geometry, {color:'#fff', weight:8.8, opacity:.96, interactive:false}).addTo(map);
const routePath = L.polyline(plan.geometry, {color:'#176b50', weight:5, opacity:1, interactive:false, className:'route-path'}).addTo(map);
const journeyBounds = L.latLngBounds([...plan.geometry,...stops.map(getCoordinate),getCoordinate(plan.depot)]);
const leadBounds = L.latLngBounds([...plan.leads.map(getCoordinate),getCoordinate(plan.depot)]);
const overviewPins = L.layerGroup().addTo(map);
const routePins = new Map();
let allPins = new Map();
let mode = 'route';
let selection = 'depart';
let frameId = 0;
let replayDot = null;

function fit(animate = true) {
  map.fitBounds(mode === 'route' ? journeyBounds : leadBounds, {
    paddingTopLeft:[49,35], paddingBottomRight:[54,54], maxZoom:14,
    animate:animate && !reducedMotion
  });
}

function makePin(point, html, size, selectedKey, label) {
  const marker = L.marker(getCoordinate(point), {
    icon:L.divIcon({className:'pin-outer',html,iconSize:[size,size],iconAnchor:[size/2,size/2]}),
    title:label,alt:label,riseOnHover:true, keyboard:true, zIndexOffset:size>12 ? 300 : 10
  });
  marker.on('click',()=>select(selectedKey,false));
  return marker;
}

routePins.set('depart',makePin(plan.depot,'<span class="pin-symbol depot">'+icon('depot')+'</span>',30,'depart','Herald College Kathmandu depot').addTo(map));
for (const stop of stops) {
  routePins.set(stop.lead_id, makePin(stop,
    '<span class="pin-symbol">' + stop.order + '</span>',30,stop.lead_id,stop.name).addTo(map));
}

function writeLegend() {
  const items = mode==='route'
    ? [['route','Driving route'],['depot','Depot']]
    : [['','Packaging'],['cleaning','Cleaning'],['both','Both'],['depot','Depot']];
  $('map-key').innerHTML = items.map(([cls,label]) =>
    '<span class="legend-entry"><span class="legend-dot '+cls+'"></span>'+label+'</span>'
  ).join('');
}

function writeSelectionPins() {
  for (const [key,marker] of [...routePins,...allPins]) {
    marker.getElement()?.classList.toggle('pin-selected', key === selection || (key==='depart' && selection==='return'));
  }
}

function refreshOverviewPins() {
  overviewPins.clearLayers();
  allPins = new Map();
  if (mode==='all') {
    for (const lead of filteredLeads()) {
      if (routePins.has(lead.lead_id)) continue;
      const type = lead.product_categories.includes('|') ? 'both' :
        lead.product_categories === 'Cleaning' ? 'cleaning' : 'packaging';
      const marker = makePin(lead,'<span class="pin-symbol point '+type+'"></span>',11,lead.lead_id,lead.name);
      marker.addTo(overviewPins);
      allPins.set(lead.lead_id,marker);
    }
  }
  writeSelectionPins();
}

function setMode(next, zoom = true) {
  mode = next;
  $('route-mode').setAttribute('aria-pressed', String(mode==='route'));
  $('all-mode').setAttribute('aria-pressed', String(mode==='all'));
  $('map-caption').textContent = mode==='route' ? 'OSRM road geometry' : 'Supplier pins for the selected filters';
  writeLegend();
  refreshOverviewPins();
  if (zoom) fit();
}

$('route-mode').addEventListener('click',()=>setMode('route'));
$('all-mode').addEventListener('click',()=>setMode('all'));
$('fit-map').addEventListener('click',()=>fit());
$('zoom-in').addEventListener('click',()=>map.zoomIn());
$('zoom-out').addEventListener('click',()=>map.zoomOut());

function animatePath() {
  if (reducedMotion) return;
  const path = routePath.getElement();
  if (!path || !path.getTotalLength()) return;
  const length=path.getTotalLength();
  path.classList.remove('is-drawing');
  path.style.setProperty('--route-length',String(length));
  path.style.strokeDasharray=length+' '+length;
  void path.getBoundingClientRect();
  path.classList.add('is-drawing');
  path.addEventListener('animationend', () => {
    path.classList.remove('is-drawing');
    path.style.strokeDasharray='';
  }, {once:true});
}

function play() {
  setMode('route',false);
  if (reducedMotion) {
    fit(false);
    return;
  }
  if (frameId) cancelAnimationFrame(frameId);
  if (replayDot) replayDot.remove();
  fit(false);
  animatePath();
  $('replay').disabled=true;
  const route=plan.geometry.map(p=>L.latLng(p));
  const distances=[0];
  for (let i=1;i<route.length;i++) distances.push(distances[i-1]+map.distance(route[i-1],route[i]));
  replayDot=L.marker(route[0],{
    icon:L.divIcon({className:'replay-dot',html:'<div></div>',iconSize:[14,14],iconAnchor:[7,7]}),
    interactive:false, keyboard:false, zIndexOffset:900
  }).addTo(map);
  const started=performance.now();
  let i=1;
  function move(now) {
    const progress=Math.min(1,(now-started)/4800);
    const covered=distances.at(-1)*progress;
    while (i<route.length-1 && distances[i]<covered) i++;
    const fraction=(covered-distances[i-1])/(distances[i]-distances[i-1]||1);
    const from=route[i-1],to=route[i];
    replayDot.setLatLng([from.lat+(to.lat-from.lat)*fraction,from.lng+(to.lng-from.lng)*fraction]);
    if (progress<1) {
      frameId=requestAnimationFrame(move);
    } else {
      replayDot.remove();
      replayDot=null;
      frameId=0;
      $('replay').disabled=false;
    }
  }
  frameId=requestAnimationFrame(move);
}
$('replay').addEventListener('click',play);

function timelineEntry(key, badge, name, note, time, endpoint = false, waiting = false) {
  return '<li class="timeline-row'+(endpoint ? ' endpoint' : '')+'"><button type="button" class="timeline-button" data-stop="'+clean(key)+'" aria-pressed="false">' +
    '<span class="timeline-marker">'+badge+'</span><span class="timeline-text"><span class="timeline-name">'+clean(name)+'</span>' +
    '<span class="timeline-meta'+(waiting?' wait':'')+'">'+clean(note)+'</span></span><span class="timeline-time">'+clean(time)+'</span></button></li>';
}

$('timeline').innerHTML =
  timelineEntry('depart',icon('depot'),plan.depot.name,'Depart · Naxal',timeOfDay(stops[0].depart),true) +
  stops.map(stop=>timelineEntry(stop.lead_id,stop.order,stop.name,
    stop.wait ? 'Wait '+minutes(stop.wait)+' for opening' : stop.categories.split('|').join(' + '),
    timeOfDay(stop.start),false,stop.wait>0)).join('') +
  timelineEntry('return',icon('check'),'Back at Herald College','Return · ' + minutes(plan.slack_seconds) + ' before noon',timeOfDay(back.arrive),true);
$('timeline').addEventListener('click',event=>{
  const button=event.target.closest('[data-stop]');
  if (button) select(button.dataset.stop,true);
});

function stat(label,value) {
  return '<div><dt>'+clean(label)+'</dt><dd>'+clean(value)+'</dd></div>';
}
function stepInstruction(step) {
  const turn = step.modifier ? ' '+step.modifier : '';
  const road = step.name ? ' onto '+step.name : '';
  switch (step.type) {
    case 'depart': return 'Depart'+(step.name?' on '+step.name:'');
    case 'arrive': return 'Arrive'+(step.modifier?' on the '+step.modifier:'');
    case 'roundabout':
    case 'rotary': return 'Enter the roundabout'+road;
    case 'new name': return 'Continue'+road;
    case 'turn': return 'Turn'+turn+road;
    case 'fork': return 'Keep'+turn+road;
    case 'merge': return 'Merge'+turn+road;
    default: return 'Continue'+turn+road;
  }
}

function select(key, pan) {
  selection=key;
  const isDepot=key==='depart'||key==='return';
  const scheduled=key==='return' ? back : stops.find(stop=>stop.lead_id===key);
  const lead=isDepot ? plan.depot : leadById.get(key);
  if (!lead) return;
  $('selection-kicker').textContent = isDepot ? (key==='depart' ? 'Departure depot' : 'Return to depot')
    : scheduled ? 'Stop '+scheduled.order+' · '+scheduled.lead_id : lead.lead_id+' · Supplier lead';
  $('selection-name').textContent=lead.name;
  $('selection-place').textContent=isDepot ? 'Naxal Bhagawati Marga, Kathmandu' : lead.locality;
  $('selection-directions').href='https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(getCoordinate(lead).join(','));
  if (scheduled && !isDepot) {
    $('selection-stats').innerHTML=stat('Arrival',timeOfDay(scheduled.arrive,true)) +
      stat('Visit starts',timeOfDay(scheduled.start,true))+stat('Visit ends',timeOfDay(scheduled.finish,true))+
      stat('Wait',minutes(scheduled.wait))+stat('Monday hours',openingHours(lead));
  } else if (isDepot) {
    $('selection-stats').innerHTML=stat('Departure','9:00 AM')+stat('Estimated return',timeOfDay(plan.return_time,true))+
      stat('Deadline','12:00 PM')+stat('Time to spare',minutes(plan.slack_seconds));
  } else {
    $('selection-stats').innerHTML=stat('Industry',category(lead))+stat('Business type',lead.business_label)+
      stat('Monday hours',openingHours(lead))+stat('Product-match points',lead.score);
  }
  $('turns').hidden=!scheduled?.steps?.length;
  $('turns').open=false;
  $('turn-list').innerHTML=scheduled?.steps?.map(step=>'<li>'+clean(stepInstruction(step))+
    (step.distance>1 ? ' <small>· '+Math.round(step.distance)+' m</small>' : '')+'</li>').join('') ?? '';
  $('selection-note').textContent=isDepot ? 'Both directions use the mapped Herald College Kathmandu campus on Naxal Bhagawati Marga.'
    : lead.hours_note;
  const link=document.createElement('a');
  link.textContent=isDepot ? ' Campus source' : ' Hours source';
  link.href=isDepot ? plan.depot.source_url : lead.hours_source_url;
  link.target='_blank';
  link.rel='noopener';
  if (link.href.startsWith('https:')) $('selection-note').append(link);
  for (const button of $('timeline').querySelectorAll('[data-stop]')) {
    button.setAttribute('aria-pressed',String(button.dataset.stop===key));
  }
  writeSelectionPins();
  if (pan) map.panTo(getCoordinate(lead),{animate:!reducedMotion,duration:0.45});
}

function filteredLeads() {
  const query=$('lead-search').value.trim().toLowerCase();
  const kind=$('category').value;
  return plan.leads.filter(lead=>{
    const items=lead.product_categories.split('|');
    const matchesKind=!kind || (kind==='Both' ? items.length===2 : items.includes(kind));
    const matchesText=!query || [lead.name,lead.locality,lead.lead_id,lead.municipality].some(item=>item.toLowerCase().includes(query));
    return matchesKind && matchesText;
  });
}

function updateDirectory() {
  const filtered=filteredLeads();
  $('directory-count').textContent=filtered.length+' of '+plan.leads.length+' leads';
  $('lead-rows').innerHTML=filtered.length ? filtered.map(lead=>
    '<tr><td><span class="business-name">'+clean(lead.name)+'</span><small>'+clean(lead.lead_id)+'</small></td>'+
    '<td>'+clean(category(lead))+'</td><td>'+clean(lead.municipality)+'</td><td>'+clean(openingHours(lead))+'</td>'+
    '<td><button type="button" class="table-open" data-lead="'+clean(lead.lead_id)+'">View '+icon('arrow')+'</button></td></tr>'
  ).join('') : '<tr><td class="empty-row" colspan="5">No leads match your filters.</td></tr>';
  refreshOverviewPins();
}
$('lead-search').addEventListener('input',updateDirectory);
$('category').addEventListener('change',updateDirectory);
$('lead-rows').addEventListener('click',event=>{
  const button=event.target.closest('[data-lead]');
  if (!button) return;
  const lead=leadById.get(button.dataset.lead);
  setMode('all',false);
  select(lead.lead_id,false);
  map.setView(getCoordinate(lead),14,{animate:!reducedMotion});
  $('map-title').closest('section').scrollIntoView({behavior:reducedMotion?'instant':'smooth',block:'start'});
});
document.querySelectorAll('.nav-link').forEach(link=>link.addEventListener('click',()=>{
  document.querySelectorAll('.nav-link').forEach(item=>item.classList.toggle('current',item===link));
}));

fit(false);
updateDirectory();
writeLegend();
select(stops[0].lead_id,false);
requestAnimationFrame(animatePath);

// Keep unverified OSM candidates separate from the precomputed Monday matrix.
$('osm-load').addEventListener('click', async function () {
  this.disabled = true;
  displayStat('osm-status', 'Looking up wholesalers on OpenStreetMap…');
  try {
    const rows = await window.RoadOSM.getWholesalers();
    if (!rows.length) {
      displayStat('osm-status', 'No named wholesalers found in the search area.');
      return;
    }
    $('osm-rows').innerHTML = rows.map(row =>
      '<tr><td><span class="business-name">'+clean(row.name)+'</span></td>'+
      '<td>'+clean(row.locality || row.street || 'Unlisted')+'</td>'+
      '<td>'+clean(row.osm_hours || 'Unlisted')+'</td><td>'+clean(row.pin_type)+'</td>'+
      '<td><a class="table-open" href="'+clean(row.source_url)+'" target="_blank" rel="noopener">OSM '+icon('arrow')+'</a></td></tr>'
    ).join('');
    $('osm-results').hidden = false;
    displayStat('osm-status', rows.length+' candidates outside the Monday plan. Verify hours and entrances before visiting.');
    const link = document.createElement('a');
    link.className = 'secondary-button';
    link.download = 'kathmandu-wholesalers.csv';
    link.href = URL.createObjectURL(new Blob([window.RoadOSM.csv(rows)], {type:'text/csv;charset=utf-8'}));
    link.textContent = 'Download wholesalers';
    this.replaceWith(link);
  } catch (error) {
    displayStat('osm-status', 'Could not load OpenStreetMap data. Check your connection or retry later.');
  } finally {
    this.disabled = false;
  }
});

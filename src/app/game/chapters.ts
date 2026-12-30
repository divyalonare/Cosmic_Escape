const earth = [
  {id:1,name:'First Contact',goal:'Shoot 10 rocks, defeat two Veyr formations and destroy their commander.',limit:20,
   ending:'The last fighter breaks apart. Three blue lights blink beyond the wreck of Horizon. Survivors.'},
  {id:2,name:'Broken Formation',goal:'Protect the transport, clear both patrols and catch three blue pods. Space launches a missile.',limit:32,
   ending:'The convoy jumps to safety. A rescued pilot hands Nova a recorder. It’s transmitting her call sign.'},
  {id:3,name:'Last Transmission',goal:'Break four jammers, collect four gold crystals, defeat the Hive Sentinel and recover the violet beacon.',limit:45,
   ending:'“Nova, shut down Helios. They follow the light.” The signal came from the Moon. The timestamp is tomorrow.'}
];

// IDs are permanent and follow story order. Draft missions have no flight configuration.
export const chapters = [
  { title: 'Broken Sky', location: 'Earth orbit', missions: earth },
  { title: 'Echoes of the Moon', location: 'Lunar orbit', missions: [
    { id: 4, name: 'Lunar Approach', limit: 60, goal: 'Break 8 asteroids and eliminate the Veyr patrol near LUNAR-7.', ending: 'The last fighter falls. Inside the abandoned station, a transmitter is replaying Nova’s voice.' },
    { id: 5, name: 'Silent Outpost', limit: 75, goal: 'Break 5 relays, recover 5 cyan files and clear the guards.', ending: 'The files contain a flight log dated tomorrow. Nova hears herself give the order to shut down Helios.' },
    { id: 6, name: 'Hostile Skies', limit: 90, goal: 'Destroy 15 drones. Press E or tap Pulse to clear enemy fire.', ending: 'The drones fall silent. AEGIS-09 rises from the dust and seals the lunar transmitter.' },
    { id: 7, name: 'The Guardian', limit: 150, goal: 'Use Pulse (E) to open the shield for 5 seconds. Shoot the core of AEGIS-09.', ending: 'The tower goes dark. One last packet escapes to Jupiter. The Veyr fleet has Earth’s coordinates. Nova sets course to intercept.' }
  ] },
  { title:'The Jupiter Intercept', location:'Jupiter', missions:[
    {id:8,name:'Storm Front',limit:0,goal:'Intercept two squadrons of 10 and 15 fighters. Use Pulse (E) to clear incoming fire.',ending:'The convoy slips through the storm. Lyra traces three gold signals to the flagship. Together they can unlock Helios.'},
    {id:12,name:'Shatter Belt',limit:0,goal:'Break 12 rocks, then clear the rotating patrol and heavy grid.',ending:'The rocks scatter. A lone scout marks the path to the relays, trailing smoke.'},
    {id:13,name:'The Long Tow',limit:0,goal:'Defend the scout against three waves. Intercept red shots and use Pulse.',ending:'The scout escapes and sends three coordinates. The flagship is hiding inside the storm.'},
    {id:9,name:'The Helios Key',limit:0,goal:'Break three relays, catch three gold fragments and destroy the flagship.',ending:'The key fits Astra’s console. A channel opens to Earth, exactly one day ago. On the other end, Nova hears her younger self ask where to go.'}
  ] },
  { title:'Last Light', location:'Earth · Finale', missions:[
    {id:14,name:'Dead Air',limit:0,goal:'Break five jammers and defeat two guard formations to open the Earth gate.',ending:'Earth answers. The key is working, but the transmitter needs cover while Nova records her warning.'},
    {id:10,name:'Yesterday Calling',limit:0,goal:'Protect the transmitter through two waves. Shoot red bolts or press E to clear them.',ending:'The message reaches yesterday’s lunar relay. A violet beacon flashes on the recorder aboard Horizon. The warning that started this flight was Nova’s own.'},
    {id:15,name:'The Last Transport',limit:0,goal:'Clear two patrols and destroy the evacuation blockade’s carrier.',ending:'The carrier splits open. Dawn makes the jump with all two hundred patients. Only Helios remains.'},
    {id:11,name:'Last Light',limit:0,goal:'Break four anchors. Press E to open the shield for five seconds and destroy the Helios core.',ending:'Helios goes dark. With no signal to follow, the Veyr fleet turns away. The last transport lands at sunrise. For the first time in a day, Nova hears a message from the present. “Welcome home, Astra.”'}
  ] }
];

// Existing route, medal and recording IDs stay stable when missions are inserted.
export const storyOrder=chapters.flatMap(chapter=>chapter.missions);
export const missions=[...storyOrder].sort((a,b)=>a.id-b.id);
export const position=(id:number)=>storyOrder.findIndex(m=>m.id===id)+1;

export function canFly(id: number, completed: number) {
  return position(id)>0 && position(id)<=completed+1;
}

export function chapterFinished(id: number) {
  return chapters.some(c => c.missions[c.missions.length - 1].id === id);
}

export function readProgress(raw: string, legacy: boolean, medalCount: number) {
  const data = JSON.parse(raw);
  const ids = legacy && Number.isInteger(data.completed) && data.completed >= 0 && data.completed <= 3
    ? earth.slice(0, data.completed).map(m => m.id)
    : !legacy && Array.isArray(data.cleared) ? data.cleared : [];
  let completed = 0;
  for (const m of storyOrder) {
    if (!ids.includes(m.id)) break;
    completed++;
  }
  const earned = Array.from({length: medalCount}, (_, i) => i)
    .filter(i => Array.isArray(data.earned) && data.earned.includes(i));
  return { completed, earned, introSeen: data.introSeen === true };
}

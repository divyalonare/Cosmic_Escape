const earth = [
  { id: 1, name: 'First Flight', goal: 'Survive the breakup for 20 seconds.', limit: 20,
    ending: 'You clear the blast. Three voices break through the static, all calling from the same convoy.' },
  { id: 2, name: 'Broken Formation', goal: 'Catch three blue rescue pods in 32 seconds.', limit: 32,
    ending: 'Three crews aboard. Their navigator hands you a recorder still tuned to a dead station.' },
  { id: 3, name: 'Last Transmission', goal: 'Collect four crystals, then catch the violet beacon within 45 seconds.', limit: 45,
    ending: 'The recorder clicks. “Nova, shut down Helios. They follow the light.” The timestamp is tomorrow. The signal came from the Moon.' }
];

// IDs are permanent and follow story order. Draft missions have no flight configuration.
export const chapters = [
  { title: 'Broken Sky', location: 'Earth orbit', missions: earth },
  { title: 'Echoes of the Moon', location: 'Lunar orbit', missions: [
    { id: 4, name: 'Lunar Approach', limit: 60, goal: 'Survive 60s and catch 5 gold fuel cells. Keep fuel above zero.', ending: 'Astra has reached LUNAR-7. The warning repeats on every channel.' },
    { id: 5, name: 'Silent Outpost', limit: 75, goal: 'Scan and catch five cyan archives in 75 seconds. Avoid live electrical nodes.', ending: 'The ECLIPSE archive lists Nova Arden as a test subject.' },
    { id: 6, name: 'First Contact', limit: 90, goal: 'Destroy 15 drones in 90s. Lasers fire automatically. Tap EMP or press E.', ending: 'The drone network falls silent. AEGIS-09 awakens.' },
    { id: 7, name: 'The Guardian', limit: 150, goal: 'Defeat AEGIS-09 in 150s. Dodge red beams and target the exposed core.', ending: 'Beyond Jupiter, hundreds of signals turn towards Earth.' }
  ] }
];

export const missions: typeof earth = chapters.flatMap(chapter => chapter.missions)
  .filter((item): item is typeof earth[number] => 'limit' in item && 'ending' in item);

export function canFly(id: number, completed: number) {
  return missions.some(m => m.id === id) && id <= completed + 1;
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
  for (const m of missions) {
    if (!ids.includes(m.id) || m.id !== completed + 1) break;
    completed++;
  }
  const earned = Array.from({length: medalCount}, (_, i) => i)
    .filter(i => Array.isArray(data.earned) && data.earned.includes(i));
  return { completed, earned, introSeen: data.introSeen === true };
}

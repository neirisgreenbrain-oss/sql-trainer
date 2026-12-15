export function parseCourse(source) {
  const chapters = [];
  for (const line of source.trim().split(/\r?\n/)) {
    if (!line.trim()) continue;
    const [first, second, third, fourth, fifth] = line.split(' § ');
    if (first.startsWith('# ')) {
      const schema = fifth ?? (second === 'РГЗ' ? 'notary' : 'air');
      chapters.push({ title:first.slice(2), lab:second, theory:third, example:fourth, schema, tasks:[] });
    } else {
      chapters.at(-1).tasks.push({ prompt:first, hint:second, answer:third, check:fourth, extra:fifth });
    }
  }
  return chapters;
}

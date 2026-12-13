interface SearchableSkill {
  name: string;
  note?: string;
}

/** Lowercase and strip diacritics so "Automatización" matches "automatizacion". */
export function normalizeText(text: string): string {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

/** True when the query appears in the skill's name or note. A blank query matches everything. */
export function skillMatches(skill: SearchableSkill, query: string): boolean {
  const needle = normalizeText(query.trim());
  if (!needle) return true;
  return normalizeText(`${skill.name} ${skill.note ?? ''}`).includes(needle);
}

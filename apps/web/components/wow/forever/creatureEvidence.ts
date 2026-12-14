type AbilityEvidence = { recorded?: { count: number } };

export function archiveEvidence(historical: string[] | undefined, skills: AbilityEvidence[]) {
  const logged = skills.filter(s => s.recorded && s.recorded.count > 0).length;
  const fromArchive = historical?.includes("skills") ?? false;
  const fullyLogged = skills.length > 0 && logged === skills.length;
  return {
    fields: historical?.filter(key => key !== "skills" || !fullyLogged) ?? [],
    logged: fromArchive ? logged : 0,
  };
}

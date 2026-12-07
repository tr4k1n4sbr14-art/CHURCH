export const specialFields: Record<string, string[]> = {
    music_songs: ['ministry_id', 'title', 'artist', 'youtube_url', 'spotify_url', 'chord_url', 'lyrics_url', 'musical_key', 'notes'], schedule_songs: ['schedule_id', 'song_id', 'vocal_id', 'musical_key', 'sort_order', 'notes'],
    choreographies: ['ministry_id', 'title', 'music', 'artist', 'reference_url', 'description'], dance_presentations: ['schedule_id', 'choreography_id', 'title', 'music', 'artist', 'music_url', 'choreography_url', 'final_url', 'formation', 'walkthrough_at', 'reference_url', 'costume', 'instructions', 'sequence', 'rehearsal_at'],
    operational_checklists: ['schedule_id', 'title', 'phase', 'responsible_id', 'sort_order', 'done'], library_materials: ['ministry_id', 'schedule_id', 'title', 'category', 'url', 'description', 'status'],
    children_lessons: ['class_id', 'schedule_id', 'title', 'theme', 'bible_passage', 'objective', 'teacher_id', 'start_at', 'materials', 'activity', 'reference_url'], children_class_team: ['class_id', 'member_id', 'position'],
    service_sectors: ['ministry_id', 'name', 'description'], service_assignments: ['schedule_id', 'sector_id', 'member_id', 'instructions'], children_guardians: ['enrollment_id', 'member_id', 'relationship', 'authorized'], children_visits: ['enrollment_id', 'schedule_id', 'pickup_guardian_id', 'notes']
};
export const specialRequired: Record<string, string[]> = { music_songs: ['ministry_id', 'title'], schedule_songs: ['schedule_id', 'song_id'], choreographies: ['ministry_id', 'title'], dance_presentations: ['schedule_id', 'title'], operational_checklists: ['schedule_id', 'title'], library_materials: ['ministry_id', 'title'], children_lessons: ['class_id', 'title', 'teacher_id', 'start_at'], children_class_team: ['class_id', 'member_id', 'position'], service_sectors: ['ministry_id', 'name'], service_assignments: ['schedule_id', 'sector_id', 'member_id'], children_guardians: ['enrollment_id', 'member_id', 'relationship'], children_visits: ['enrollment_id', 'schedule_id'] };
export const specialKind: Record<string, string[]> = { music_songs: ['Louvor'], schedule_songs: ['Louvor'], choreographies: ['Dança'], dance_presentations: ['Dança'], operational_checklists: ['Mídia', 'Diaconato'], children_lessons: ['Infantil'], children_class_team: ['Infantil'], service_sectors: ['Diaconato'], service_assignments: ['Diaconato'], children_guardians: ['Infantil'], children_visits: ['Infantil'] };
export const specialRefs: Record<string, string> = { song_id: 'music_songs', vocal_id: 'members', choreography_id: 'choreographies', teacher_id: 'members', sector_id: 'service_sectors', enrollment_id: 'children_enrollments', pickup_guardian_id: 'children_guardians' };
export function validLink(value: unknown) { if (typeof value !== 'string')
    return false; try {
    const u = new URL(value);
    return ['https:', 'http:'].includes(u.protocol) && !u.username && !u.password;
}
catch {
    return false;
} }

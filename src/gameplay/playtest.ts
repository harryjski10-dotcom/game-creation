// Opt in only for the max-mastery release. Normal builds keep their original saves.
export const maxPlaytest=import.meta.env.VITE_MAX_PLAYTEST==='1'
export const savePrefix=maxPlaytest?'max-playtest.v1.':''

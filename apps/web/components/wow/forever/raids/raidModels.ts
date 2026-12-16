import type { Display } from "../modelAppearance";

// Display IDs, not NPC IDs. Visual references, never Forever identities.
// Multi-actor encounters include more than one shape when available.
export const raidModels: Record<string, Display[]> = {
  "Chillhowl": [13990],
  "Elder Tangleclaw": [6211],
  "Khalith the Dreadspinner": [15928, 520],
  "Well of Sorrow": [{ retail: 27028 }, 110],
  "Amethrax": [{ retail: 17074 }],
  "Del’lynar Songwood": [14386],
  "Ravus and Darlissa": [1014],
  "Sonya Darkhallow": [14393],
  "Bandalar": [{ retail: 150 }],
  "Ancient of Decay": [14383],
  "Time-Lost Battalion": [4211, 1918, 1267],
  "Sylvestris Dusksong": [14400, 6756],
  "Old Gloomlurker": [{ retail: 40976 }],
  "Gharalis the Abyssal": [13210, 915],
  "Kathris the Haunted": [915],
  "Anara Chillwind": [14410],
  "Elder Minderel": [4246, 1455],
  "Tracker Stillwind": [4211],
  "Council of Thorns": [14386, 14411, 14412, 14421],
  "Nythus the Dreambound": [{ retail: 113777 }],
  "The Wild King": [892, 15928, { retail: 53687 }, 2179, 4211],
  "Onyxia": [8570],
};

import {savePrefix,maxPlaytest} from './playtest'
import type {CharacterId} from './characters'
export const forms={
 "Ironclad": {
  "upgrades": [
   "Sword strikes generate energy crescents",
   "Double spinning finisher",
   "Perfect blocks trigger automatic counterattacks"
  ],
  "skins": [
   [
    "Original",
    ""
   ],
   [
    "Royal Guard",
    "365985 203450 d9e4ee ae3347 91deff"
   ],
   [
    "Blacksteel",
    "48505f 232636 cca875 ce3447 ff784e"
   ],
   [
    "Sun Knight",
    "efe4c8 775139 e5ad45 993537 ffe695"
   ],
   [
    "Sovereign",
    "343451 211f38 f1c05b eadac1 fff2bf"
   ]
  ],
  "alt": "Legion of the Fallen",
  "cd": 38
 },
 "Embermage": {
  "upgrades": [
   "Fireballs leave burning trails",
   "Explosions release smaller fireballs",
   "Every fifth cast forms a giant fireball"
  ],
  "skins": [
   [
    "Original",
    ""
   ],
   [
    "Blue Flame",
    "3762a2 24314f e5cf9d 71bed1 69eaff"
   ],
   [
    "Hellfire",
    "87362d 382537 efab55 df663c ff8336"
   ],
   [
    "Violet Inferno",
    "8350ac 402856 f0b9af cd588d ff81cd"
   ],
   [
    "White Phoenix",
    "fff0d1 8c3138 e7ac42 c64f37 ff6034"
   ]
  ],
  "alt": "Phoenix Ascension",
  "cd": 45
 },
 "Thornwalker": {
  "upgrades": [
   "Arrows ricochet",
   "Seven-arrow spread finisher",
   "Fully drawn arrows generate explosive shockwaves"
  ],
  "skins": [
   [
    "Original",
    ""
   ],
   [
    "Autumn Hunter",
    "a54e2d 4b352d f5bd60 e99b49 ffc76c"
   ],
   [
    "Moon Hunter",
    "405884 222d50 d2e1ea 779baa 94daff"
   ],
   [
    "Venomwood",
    "286345 213733 bfc978 87ca58 62f89c"
   ],
   [
    "Ancient Hunt",
    "e6dec1 245443 e2b457 76975f ffd781"
   ]
  ],
  "alt": "The Great Hunt",
  "cd": 40
 },
 "Rift Rider": {
  "upgrades": [
   "Permanent damaging board trail",
   "Rotating energy projectiles",
   "High-speed attacks generate dimensional copies"
  ],
  "skins": [
   [
    "Original",
    ""
   ],
   [
    "Neon Current",
    "28677d 20283d 5ed9da b4d9ef 5bffff"
   ],
   [
    "Void Rider",
    "573778 28213f bd88eb 615bb2 c898ff"
   ],
   [
    "Solar Rift",
    "d06833 3a3036 ffd485 9f4341 ffa550"
   ],
   [
    "Singularity",
    "e7e0f2 35294f bfa8f0 814bc5 c27aff"
   ]
  ],
  "alt": "Fractured Reality",
  "cd": 38
 },
 "Runegolem": {
  "upgrades": [
   "Secondary ground fractures",
   "Double hammer ground smash",
   "Heavy impacts launch rock fragments"
  ],
  "skins": [
   [
    "Original",
    ""
   ],
   [
    "Magma",
    "62453d 34313b c98859 df6146 ff682d"
   ],
   [
    "Amethyst",
    "725c8b 443b5a c8a7ec aa81db ca82ff"
   ],
   [
    "Emerald Titan",
    "477364 293e41 b7cb83 6fc395 54ffac"
   ],
   [
    "Celestial Titan",
    "dedfd8 697a96 e8bd61 91b9ed 64adff"
   ]
  ],
  "alt": "Colossus Form",
  "cd": 50
 },
 "Gravecaller": {
  "upgrades": [
   "Summoned warriors gain armour",
   "Every third summoned warrior becomes an archer",
   "Converted enemies release damaging souls upon expiry"
  ],
  "skins": [
   [
    "Original",
    ""
   ],
   [
    "Plague Lord",
    "718644 303d37 d8b971 91ba57 bdf765"
   ],
   [
    "Crimson Death",
    "913644 352435 e3b589 b84845 ff4756"
   ],
   [
    "Phantom",
    "b6d3da 526080 e5efff 8bacca 83ddff"
   ],
   [
    "Death Emperor",
    "29565a 192c3b e3b653 4bb69a 65ffc8"
   ]
  ],
  "alt": "Army of the Damned",
  "cd": 60
 },
 "Bloodforged": {
  "upgrades": [
   "Axe attacks generate crimson crescents",
   "Triple rotating axe finisher",
   "Defeating enemies extends Bloodrage when equipped and active"
  ],
  "skins": [
   [
    "Original",
    ""
   ],
   [
    "Iron Fury",
    "8493a4 374354 d8c699 a92d43 ff5863"
   ],
   [
    "Obsidian",
    "473e58 242332 d7a178 aa3049 ff434d"
   ],
   [
    "Warborn",
    "b7764b 552f3c f2ce80 852b40 ff9456"
   ],
   [
    "Blood Emperor",
    "642c41 281f31 efbd56 c53447 ff3945"
   ]
  ],
  "alt": "Reaper's Dance",
  "cd": 35
 },
 "Rootkeeper": {
  "upgrades": [
   "Roots spread between enemies",
   "Double ground-pound combination",
   "Immobilised enemies generate additional attacking roots"
  ],
  "skins": [
   [
    "Original",
    ""
   ],
   [
    "Autumn Oak",
    "c3692e 704424 f5c558 854032 ffbc54"
   ],
   [
    "Winterwood",
    "d8e6ee 537385 a4e7ee 809cba 97edff"
   ],
   [
    "Corrupted Grove",
    "815795 453558 c3a1ed 613988 bf6bff"
   ],
   [
    "Worldtree",
    "42976e 275449 f2c355 9fc65e 6affb0"
   ]
  ],
  "alt": "Ancient Awakening",
  "cd": 50
 },
 "Scrapling": {
  "upgrades": [
   "Scrap projectiles fragment",
   "Explosive rotary barrage",
   "Periodically deploy a temporary miniature drone"
  ],
  "skins": [
   [
    "Original",
    ""
   ],
   [
    "Rustworks",
    "846456 433337 f0c282 bf6a44 ff9a47"
   ],
   [
    "Industrial",
    "495363 292e36 fbe182 e4ad38 ffc634"
   ],
   [
    "Arc Engineer",
    "bbcddd 344c73 edce90 4284ca 55caff"
   ],
   [
    "Master Machinist",
    "34435b 202438 f1c56b b17a45 5df7ff"
   ]
  ],
  "alt": "Scrap Titan",
  "cd": 48
 },
 "Runesmith": {
  "upgrades": [
   "Every weapon gains runic damage",
   "Weapon-specific ultimate finishers",
   "Previous weapon temporarily fights alongside the newly equipped weapon"
  ],
  "skins": [
   [
    "Original",
    ""
   ],
   [
    "Bronze Forge",
    "ae7549 4f3531 f0be70 90522e ffab4c"
   ],
   [
    "Frost Forge",
    "c0d6e6 345771 e9f7ff 689dc5 84eaff"
   ],
   [
    "Volcano Forge",
    "614348 372932 f1b45d ca522e ff772f"
   ],
   [
    "Divine Smith",
    "f1e6cd 374b78 f1c45b c58c44 70adff"
   ]
  ],
  "alt": "Forge of the Ancients",
  "cd": 42
 },
 "Windstrider": {
  "upgrades": [
   "Staff attacks generate wind crescents",
   "Extended aerial martial arts combination",
   "Every fifth successful strike creates a damaging afterimage"
  ],
  "skins": [
   [
    "Original",
    ""
   ],
   [
    "Temple Guard",
    "de8037 64383c f5c467 9c4329 ffd279"
   ],
   [
    "Storm Monk",
    "466997 212f52 d0e5e4 31899b 69eaff"
   ],
   [
    "Silent Wind",
    "505871 272b42 d8d9cf 608e91 a3efe6"
   ],
   [
    "Enlightened",
    "faeac3 286260 f2b646 46a994 71ffe1"
   ]
  ],
  "alt": "Hundred Strikes",
  "cd": 35
 },
 "Frostweaver": {
  "upgrades": [
   "Permanent damaging skating trails",
   "Five-shard fan attack",
   "Frozen enemies create chain-shattering explosions"
  ],
  "skins": [
   [
    "Original",
    ""
   ],
   [
    "Glacier",
    "98c5de 426786 e5f3fc 739bc6 a4efff"
   ],
   [
    "Midnight Frost",
    "43598b 21294e e1e8fa 768bc5 8ebfff"
   ],
   [
    "Aurora",
    "48b8b4 513974 e0b4ec 955dc1 7fffee"
   ],
   [
    "Winter Queen",
    "fff5ed 635786 e8c780 9984cc 90ecff"
   ]
  ],
  "alt": "Eternal Winter",
  "cd": 45
 }
}
export const weapons=[{"level": 1, "name": "Forge Hammer", "power": 1.0, "speed": 1.0, "reach": 2.7}, {"level": 3, "name": "Runic Longsword", "power": 1.1, "speed": 1.2, "reach": 3}, {"level": 5, "name": "Battle Axe", "power": 1.4, "speed": 0.9, "reach": 3.1}, {"level": 8, "name": "Runic Spear", "power": 1.25, "speed": 1.15, "reach": 4.8}, {"level": 12, "name": "Twin Warhammers", "power": 0.9, "speed": 1.45, "reach": 2.4}, {"level": 16, "name": "Greatsword", "power": 1.85, "speed": 0.75, "reach": 3.8}, {"level": 20, "name": "Colossal Forge Hammer", "power": 2.4, "speed": 0.6, "reach": 3.5}, {"level": 25, "name": "Worldbreaker", "power": 2.6, "speed": 0.75, "reach": 4}]
if(maxPlaytest)for(const weapon of weapons)weapon.level=1
export const gates=[1,15,30,45,50]
const choices=new Map<string,number>()
export function choice(id:CharacterId,key:string){
 const k=savePrefix+'ash.165.'+id+key
 if(key==='skin'&&choices.has(k))return choices.get(k)!
 try{
  const n=Number(localStorage.getItem(k))
  const safe=Number.isInteger(n)&&n>=0&&n<5?n:0
  if(key==='skin')choices.set(k,safe)
  return safe
 }catch{return 0}
}
export function saveChoice(id:CharacterId,key:string,value:number){
 choices.set(savePrefix+'ash.165.'+id+key,value)
 try{localStorage.setItem(savePrefix+'ash.165.'+id+key,String(value))}catch{}
}
export function xpAt(level:number){
 if(level<=30)return level*(level-1)*50
 const i=Math.min(3,Math.floor((level-30)/5))
 return [43500,58000,74000,91500][i]!+(level-30-i*5)*[2900,3200,3500,3700][i]!
}
export function levelAt(xp:number){
 if(xp<43500)return Math.floor((1+Math.sqrt(1+.08*xp))/2)
 let level=30
 while(level<50&&xp>=xpAt(level+1))level++
 return level
}

/** Permanent mastery health, independent of temporary run upgrades. */
export const masteryHealth=(level:number)=>(level>=12?12:0)+4*Math.floor(level/5)

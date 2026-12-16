import type { ComponentProps, JSX } from 'solid-js';
import { MONSTER_DEFS } from '../content/monsters/defs';
import { isPairKind } from '../content/monsters/defs/kinds';
import GiAnvilImpact from '~icons/game-icons/anvil-impact';
import GiShiningHeart from '~icons/game-icons/shining-heart';
import GiBellShield from '~icons/game-icons/bell-shield';
import GiBiceps from '~icons/game-icons/biceps';
import GiBlackKnightHelm from '~icons/game-icons/black-knight-helm';
import GiBowman from '~icons/game-icons/bowman';
import GiBrain from '~icons/game-icons/brain';
import GiBroadsword from '~icons/game-icons/broadsword';
import GiBrokenBone from '~icons/game-icons/broken-bone';
import GiBrokenShield from '~icons/game-icons/broken-shield';
import GiBullseye from '~icons/game-icons/bullseye';
import GiBurstBlob from '~icons/game-icons/burst-blob';
import GiCampfire from '~icons/game-icons/campfire';
import GiCardPickup from '~icons/game-icons/card-pickup';
import GiCog from '~icons/game-icons/cog';
import GiCrossMark from '~icons/game-icons/cross-mark';
import GiCrossedSwords from '~icons/game-icons/crossed-swords';
import GiCrownedSkull from '~icons/game-icons/crowned-skull';
import GiCultist from '~icons/game-icons/cultist';
import GiCutDiamond from '~icons/game-icons/cut-diamond';
import GiDeathSkull from '~icons/game-icons/death-skull';
import GiDervishSwords from '~icons/game-icons/dervish-swords';
import GiDiabloSkull from '~icons/game-icons/diablo-skull';
import GiEarthCrack from '~icons/game-icons/earth-crack';
import GiEarthSpit from '~icons/game-icons/earth-spit';
import GiElectric from '~icons/game-icons/electric';
import GiFallingRocks from '~icons/game-icons/falling-rocks';
import GiFeather from '~icons/game-icons/feather';
import GiFencer from '~icons/game-icons/fencer';
import GiFlagObjective from '~icons/game-icons/flag-objective';
import GiFlyingFlag from '~icons/game-icons/flying-flag';
import GiGemPendant from '~icons/game-icons/gem-pendant';
import GiGuardedTower from '~icons/game-icons/guarded-tower';
import GiGhost from '~icons/game-icons/ghost';
import GiHangingSpider from '~icons/game-icons/hanging-spider';
import GiHealing from '~icons/game-icons/healing';
import GiHealthPotion from '~icons/game-icons/health-potion';
import GiHeartBottle from '~icons/game-icons/heart-bottle';
import GiHeartPlus from '~icons/game-icons/heart-plus';
import GiHelp from '~icons/game-icons/help';
import GiCowled from '~icons/game-icons/cowled';
import GiRingingBell from '~icons/game-icons/ringing-bell';
import GiHoodedAssassin from '~icons/game-icons/hooded-assassin';
import GiHoodedFigure from '~icons/game-icons/hooded-figure';
import GiHouse from '~icons/game-icons/house';
import GiHuntingHorn from '~icons/game-icons/hunting-horn';
import GiKnapsack from '~icons/game-icons/knapsack';
import GiKnightBanner from '~icons/game-icons/knight-banner';
import GiLaurelCrown from '~icons/game-icons/laurel-crown';
import GiLinkedRings from '~icons/game-icons/linked-rings';
import GiCheckMark from '~icons/game-icons/check-mark';
import GiLockedChest from '~icons/game-icons/locked-chest';
import GiMagicPotion from '~icons/game-icons/magic-potion';
import GiMaze from '~icons/game-icons/maze';
import GiMeditation from '~icons/game-icons/meditation';
import GiMountains from '~icons/game-icons/mountains';
import GiMusicSpell from '~icons/game-icons/music-spell';
import GiOpenBook from '~icons/game-icons/open-book';
import GiOverlordHelm from '~icons/game-icons/overlord-helm';
import GiPadlock from '~icons/game-icons/padlock';
import GiMagnifyingGlass from '~icons/game-icons/magnifying-glass';
import GiCycle from '~icons/game-icons/cycle';
import GiCancel from '~icons/game-icons/cancel';
import GiHeartWings from '~icons/game-icons/heart-wings';
import GiRank3 from '~icons/game-icons/rank-3';
import GiTargetArrows from '~icons/game-icons/target-arrows';
import GiBrokenHeart from '~icons/game-icons/broken-heart';
import GiMagicSwirl from '~icons/game-icons/magic-swirl';
import GiStarsStack from '~icons/game-icons/stars-stack';
import GiRunningNinja from '~icons/game-icons/running-ninja';
import GiItemStoneSphere from '~icons/game-icons/stone-sphere';
import GiItemGloves from '~icons/game-icons/gloves';
import GiItemInkSwirl from '~icons/game-icons/ink-swirl';
import GiItemFireGem from '~icons/game-icons/fire-gem';
import GiItemLeafSwirl from '~icons/game-icons/leaf-swirl';
import GiItemCrystalGrowth from '~icons/game-icons/crystal-growth';
import GiItemPearlNecklace from '~icons/game-icons/pearl-necklace';
import GiItemBreastplate from '~icons/game-icons/breastplate';
import GiItemCloak from '~icons/game-icons/cloak';
import GiItemSpyglass from '~icons/game-icons/spyglass';
import GiItemBookCover from '~icons/game-icons/book-cover';
import GiItemOldLantern from '~icons/game-icons/old-lantern';
import GiItemFangs from '~icons/game-icons/fangs';
import GiItemBattleAxe from '~icons/game-icons/battle-axe';
import GiItemSpikedArmor from '~icons/game-icons/spiked-armor';
import GiItemRing from '~icons/game-icons/ring';
import GiItemCheckedShield from '~icons/game-icons/checked-shield';
import GiItemCrown from '~icons/game-icons/crown';
import GiItemHourglass from '~icons/game-icons/hourglass';
import GiItemFountain from '~icons/game-icons/fountain';
import GiItemCrossedChains from '~icons/game-icons/crossed-chains';
import GiItemEvilEyes from '~icons/game-icons/evil-eyes';
import GiItemBolas from '~icons/game-icons/bolas';
import GiItemHeartNecklace from '~icons/game-icons/heart-necklace';
import GiItemChurch from '~icons/game-icons/church';
import GiItemPrayerBeads from '~icons/game-icons/prayer-beads';
import GiItemSpikedShell from '~icons/game-icons/spiked-shell';
import GiItemRobe from '~icons/game-icons/robe';
import GiItemHood from '~icons/game-icons/hood';
import GiItemSpinningBlades from '~icons/game-icons/spinning-blades';
import GiItemCurvyKnife from '~icons/game-icons/curvy-knife';
import GiItemCrystalBall from '~icons/game-icons/crystal-ball';
import GiItemRopeCoil from '~icons/game-icons/rope-coil';
import GiPerspectiveDiceSixFacesRandom from '~icons/game-icons/perspective-dice-six-faces-random';
import GiPentagramRose from '~icons/game-icons/pentagram-rose';
import GiPopeCrown from '~icons/game-icons/pope-crown';
import GiReturnArrow from '~icons/game-icons/return-arrow';
import GiRoundShield from '~icons/game-icons/round-shield';
import GiScrollQuill from '~icons/game-icons/scroll-quill';
import GiScrollUnfurled from '~icons/game-icons/scroll-unfurled';
import GiShamblingZombie from '~icons/game-icons/shambling-zombie';
import GiShield from '~icons/game-icons/shield';
import GiShieldBash from '~icons/game-icons/shield-bash';
import GiShieldEchoes from '~icons/game-icons/shield-echoes';
import GiShieldOpposition from '~icons/game-icons/shield-opposition';
import GiShieldReflect from '~icons/game-icons/shield-reflect';
import GiShoppingBag from '~icons/game-icons/shopping-bag';
import GiStoneBust from '~icons/game-icons/stone-bust';
import GiSkullCrack from '~icons/game-icons/skull-crack';
import GiSkullCrossedBones from '~icons/game-icons/skull-crossed-bones';
import GiSling from '~icons/game-icons/sling';
import GiSpartanHelmet from '~icons/game-icons/spartan-helmet';
import GiSpiderAlt from '~icons/game-icons/spider-alt';
import GiSpiderFace from '~icons/game-icons/spider-face';
import GiSpikedHalo from '~icons/game-icons/spiked-halo';
import GiSprint from '~icons/game-icons/sprint';
import GiStoneWall from '~icons/game-icons/stone-wall';
import GiSunPriest from '~icons/game-icons/sun-priest';
import GiSunbeams from '~icons/game-icons/sunbeams';
import GiSupersonicArrow from '~icons/game-icons/supersonic-arrow';
import GiSwordman from '~icons/game-icons/swordman';
import GiTargetDummy from '~icons/game-icons/target-dummy';
import GiTargeted from '~icons/game-icons/targeted';
import GiTargeting from '~icons/game-icons/targeting';
import GiThreeFriends from '~icons/game-icons/three-friends';
import GiTowerFlag from '~icons/game-icons/tower-flag';
import GiTrashCan from '~icons/game-icons/trash-can';
import GiTreasureMap from '~icons/game-icons/treasure-map';
import GiTwoCoins from '~icons/game-icons/two-coins';
import GiUpgrade from '~icons/game-icons/upgrade';
import GiWizardFace from '~icons/game-icons/wizard-face';
import GiChainMail from '~icons/game-icons/chain-mail';
import GiPocketBow from '~icons/game-icons/pocket-bow';
import GiVisoredHelm from '~icons/game-icons/visored-helm';

// Icons from game-icons.net, by Lorc, Delapouite and others, under CC BY 3.0.
// Each is compiled into the bundle only as it is imported here.

export type IconComponent = (props: ComponentProps<'svg'>) => JSX.Element;

export const ICONS = {
  // Items, by base
  armingSword: GiBroadsword,
  buckler: GiRoundShield,
  amulet: GiGemPendant,
  healingDraught: GiHealthPotion,
  manaTincture: GiMagicPotion,
  greaterDraught: GiHeartBottle,
  gold: GiTwoCoins,
  card: GiCardPickup,
  mastery: GiLaurelCrown,
  life: GiShiningHeart,
  gem: GiCutDiamond,
  bone: GiBrokenBone,
  radiantEssence: GiSunbeams,
  blessing: GiAnvilImpact,
  // Skills and tree nodes, by id
  bastion: GiShieldEchoes,
  rampart: GiStoneWall,
  immovable: GiMountains,
  sunder: GiBrokenShield,
  shieldBash: GiShieldBash,
  faultLine: GiEarthCrack,
  earthshaker: GiEarthSpit,
  vow: GiShieldReflect,
  sharedBurden: GiLinkedRings,
  banner: GiKnightBanner,
  lastLine: GiShieldOpposition,
  piercingArrow: GiSupersonicArrow,
  bait: GiTargetDummy,
  static: GiElectric,
  // The Cleric's Heal brings its own copy.
  heal: GiHealing,
  aegis: GiBellShield,
  hymn: GiMusicSpell,
  // Units, by kind
  bearer: GiScrollUnfurled,
  vanguard: GiBlackKnightHelm,
  ranger: GiBowman,
  cleric: GiSunPriest,
  sellsword: GiSwordman,
  warden: GiSpartanHelmet,
  duelist: GiFencer,
  arcanist: GiWizardFace,
  hollowSoldier: GiDeathSkull,
  hornBearer: GiHuntingHorn,
  hollowShieldbearer: GiGuardedTower,
  hollowArcher: GiPocketBow,
  penitentSlinger: GiSling,
  hornPost: GiHuntingHorn,
  penitent: GiCultist,
  cantor: GiHoodedFigure,
  hollowed: GiShamblingZombie,
  husk: GiGhost,
  mite: GiSpiderAlt,
  crawler: GiHangingSpider,
  bloat: GiBurstBlob,
  broodMother: GiSpiderFace,
  gatekeeper: GiOverlordHelm,
  abbess: GiPopeCrown,
  hollowedSaint: GiSpikedHalo,
  creditor: GiCrownedSkull,
  ossuaryPriest: GiSkullCrack,
  titheTaker: GiShoppingBag,
  confessor: GiChainMail,
  flagellant: GiBrokenBone,
  revenantKnight: GiVisoredHelm,
  gildedEffigy: GiStoneBust,
  drownedBell: GiRingingBell,
  whisperer: GiCowled,
  skulker: GiHoodedAssassin,
  // Places on the map
  combat: GiCrossedSwords,
  elite: GiSkullCrossedBones,
  camp: GiCampfire,
  event: GiHelp,
  boss: GiDiabloSkull,
  start: GiHouse,
  waystation: GiTowerFlag,
  hunt: GiTargeted,
  horde: GiDervishSwords,
  labyrinth: GiMaze,
  escort: GiThreeFriends,
  // The interface
  close: GiCrossMark,
  locked: GiPadlock,
  dice: GiPerspectiveDiceSixFacesRandom,
  search: GiMagnifyingGlass,
  // The merc sheet: spell orders, standing, targets
  modeAuto: GiCycle,
  modeElites: GiCrownedSkull,
  modeOff: GiCancel,
  morale: GiHeartWings,
  discipline: GiRank3,
  nearest: GiTargetArrows,
  weakest: GiBrokenHeart,
  casters: GiMagicSwirl,
  trait: GiStarsStack,
  chase: GiRunningNinja,
  weapon: GiCrossedSwords,
  // Shop items by id, until the painted icons are chosen
  whetstone: GiItemStoneSphere,
  quickGloves: GiItemGloves,
  inkStone: GiItemInkSwirl,
  bloodstone: GiItemFireGem,
  mendingMoss: GiItemLeafSwirl,
  manaCrystal: GiItemCrystalGrowth,
  sagesPearl: GiItemPearlNecklace,
  ironPlate: GiItemBreastplate,
  wardingCloth: GiItemCloak,
  hawkLens: GiItemSpyglass,
  featherBand: GiFeather,
  luckyCoin: GiTwoCoins,
  hymnal: GiItemBookCover,
  pilgrimsLantern: GiItemOldLantern,
  sanctuaryBell: GiRingingBell,
  reaversFang: GiItemFangs,
  executionersEdge: GiItemBattleAxe,
  warHorn: GiHuntingHorn,
  briarPlate: GiItemSpikedArmor,
  oathRing: GiItemRing,
  bastionShield: GiItemCheckedShield,
  sorcerersCrown: GiItemCrown,
  hourglass: GiItemHourglass,
  manaFont: GiItemFountain,
  bindersChain: GiItemCrossedChains,
  hexingLens: GiItemEvilEyes,
  bindingBolas: GiItemBolas,
  vitalCharm: GiItemHeartNecklace,
  chapelBell: GiItemChurch,
  prayerLocket: GiItemPrayerBeads,
  spikedPlate: GiItemSpikedShell,
  wardMantle: GiItemRobe,
  shadowVeil: GiItemHood,
  bladeRing: GiItemSpinningBlades,
  killersEdge: GiItemCurvyKnife,
  marksmansLens: GiTargeting,
  focusStone: GiGemPendant,
  scholarsLocket: GiScrollQuill,
  seersLens: GiItemCrystalBall,
  snareCord: GiItemRopeCoil,
  back: GiReturnArrow,
  pack: GiKnapsack,
  rally: GiFlyingFlag,
  focus: GiTargeting,
  fallBack: GiReturnArrow,
  hold: GiFlagObjective,
  guard: GiShield,
  advance: GiSprint,
  market: GiShoppingBag,
  vault: GiLockedChest,
  ritual: GiPentagramRose,
  collapse: GiFallingRocks,
  compendium: GiOpenBook,
  settings: GiCog,
  points: GiUpgrade,
  drop: GiTrashCan,
  map: GiTreasureMap,
  seed: GiScrollQuill,
  link: GiLinkedRings,
  check: GiCheckMark,
  str: GiBiceps,
  agi: GiFeather,
  vit: GiHeartPlus,
  int: GiBrain,
  dex: GiBullseye,
  wil: GiMeditation,
} satisfies Record<string, IconComponent>;

export type IconName = keyof typeof ICONS;

export const isIconName = (name: string): name is IconName => Object.hasOwn(ICONS, name);

/** The icon by a name from the game, such as a unit's kind, or a fallback. */
export const iconOr = (name: string, fallback: IconName): IconName => {
  if (isIconName(name)) {
    return name;
  }
  return (isPairKind(name) ? MONSTER_DEFS.get(name)?.icon : undefined) ?? fallback;
};

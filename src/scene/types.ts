export type HorrorCharacterId =
  | 'pocong'
  | 'kuntilanak'
  | 'zombie'
  | 'suster'
  | 'alien'
  | 'anjing'
  | 'kingkong'
  | 'tuyul'
  | 'maop';

export type ArmadaId = 'ufo' | 'roket' | 'astronot' | 'robot';

export type SenjataId =
  | 'pistol'
  | 'ak47'
  | 'sniper'
  | 'm14'
  | 'pisau'
  | 'tombak'
  | 'plasma';

export type SoloCharacterId =
  | 'bayu'
  | 'risma'
  | 'zezen'
  | 'dekdun'
  | 'omyek'
  | 'budi'
  | 'nekdin'
  | 'cekdan'
  | 'walimah'
  | 'scoopy';

export type CharacterId =
  | SoloCharacterId
  | HorrorCharacterId
  | ArmadaId
  | SenjataId
  | 'seram'
  | 'armada'
  | 'senjata'
  | 'all';

export type DownloadableHtmlId = Exclude<CharacterId, 'all'>;

export type Expression = 'normal' | 'happy' | 'angry' | 'surprised';

export type Pose = 'idle' | 'walk' | 'wave';

export type ThemeMode = 'light' | 'dark';

export type TimeOfDay = 'siang' | 'sore' | 'malam';

export type EnvironmentPreset =
  | 'full'
  | 'village'
  | 'city'
  | 'mountain'
  | 'space'
  | 'studio';

export type ShipBoardingState = 'hidden' | 'outside' | 'inside';

export type ShipCameraMode = 'exterior' | 'cockpit';

export interface CharacterController {
  setActiveCharacter: (id: CharacterId) => void;
  setExpression: (expr: Expression) => void;
  setPose: (pose: Pose) => void;
  setTalking: (talking: boolean) => void;
  setTheme: (theme: ThemeMode) => void;
  setTimeOfDay: (time: TimeOfDay) => void;
  setAutoCycle: (auto: boolean) => void;
  setEnvironmentPreset?: (preset: EnvironmentPreset) => void;
  setSpaceOrbitEnabled?: (enabled: boolean) => void;
  setShipBoarding?: (state: ShipBoardingState) => void;
  setShipCameraMode?: (mode: ShipCameraMode) => void;
  setRobotCombatMode?: (enabled: boolean) => void;
  setRobotShieldActive?: (enabled: boolean) => void;
  resetCamera: () => void;
  dispose: () => void;
}

export interface CharacterMeta {
  id: CharacterId;
  label: string;
}

export interface ExpressionMeta {
  id: Expression;
  label: string;
  shortcut: string;
}

export interface PoseMeta {
  id: Pose;
  label: string;
}

export const HORROR_IDS: HorrorCharacterId[] = [
  'pocong',
  'kuntilanak',
  'zombie',
  'suster',
  'alien',
  'anjing',
  'kingkong',
  'tuyul',
  'maop',
];

export const ARMADA_IDS: ArmadaId[] = ['ufo', 'roket', 'astronot', 'robot'];

export const SENJATA_IDS: SenjataId[] = [
  'pistol',
  'ak47',
  'sniper',
  'm14',
  'pisau',
  'tombak',
  'plasma',
];

export function isHorrorCharacterId(id: CharacterId): id is HorrorCharacterId {
  return (HORROR_IDS as string[]).includes(id);
}

export function isHorrorView(id: CharacterId): boolean {
  return id === 'seram' || isHorrorCharacterId(id);
}

export function isArmadaId(id: CharacterId): id is ArmadaId {
  return (ARMADA_IDS as string[]).includes(id);
}

export function isArmadaView(id: CharacterId): boolean {
  return id === 'armada' || isArmadaId(id) || id === 'scoopy';
}

export function isSenjataId(id: CharacterId): id is SenjataId {
  return (SENJATA_IDS as string[]).includes(id);
}

export function isSenjataView(id: CharacterId): boolean {
  return id === 'senjata' || isSenjataId(id);
}

export const CHARACTERS: CharacterMeta[] = [
  { id: 'bayu', label: 'Bayu' },
  { id: 'risma', label: 'Risma' },
  { id: 'zezen', label: 'Zezen' },
  { id: 'dekdun', label: 'Dek Dun' },
  { id: 'omyek', label: 'Om Yek' },
  { id: 'budi', label: 'Budi' },
  { id: 'nekdin', label: 'Nek Din' },
  { id: 'cekdan', label: 'Cek Dan' },
  { id: 'walimah', label: 'Wa Limah' },
  { id: 'seram', label: 'Seram' },
  { id: 'armada', label: 'Armada' },
  { id: 'senjata', label: 'Senjata' },
  { id: 'all', label: 'Semua' },
];

export const HORROR_CHARACTERS: CharacterMeta[] = [
  { id: 'seram', label: 'Semua Seram' },
  { id: 'pocong', label: 'Pocong' },
  { id: 'kuntilanak', label: 'Kuntilanak' },
  { id: 'zombie', label: 'Zombie' },
  { id: 'suster', label: 'Suster Ngesot' },
  { id: 'alien', label: 'Alien' },
  { id: 'anjing', label: 'Anjing Gila' },
  { id: 'kingkong', label: 'Kingkong Gila' },
  { id: 'tuyul', label: 'Tuyul' },
  { id: 'maop', label: 'Maop' },
];

export const ARMADA_ITEMS: CharacterMeta[] = [
  { id: 'armada', label: 'Semua Armada' },
  { id: 'scoopy', label: 'Scoopy' },
  { id: 'ufo', label: 'UFO' },
  { id: 'roket', label: 'Pesawat Angkasa ERBEA' },
  { id: 'astronot', label: 'Baju Astronot' },
  { id: 'robot', label: 'Robot Tempur' },
];

export const SENJATA_ITEMS: CharacterMeta[] = [
  { id: 'senjata', label: 'Semua Senjata' },
  { id: 'pistol', label: 'Pistol' },
  { id: 'ak47', label: 'AK-47' },
  { id: 'sniper', label: 'Sniper' },
  { id: 'm14', label: 'M14' },
  { id: 'pisau', label: 'Pisau Army' },
  { id: 'tombak', label: 'Pedang Tombak' },
  { id: 'plasma', label: 'Plasma' },
];

export const EXPRESSIONS: ExpressionMeta[] = [
  { id: 'normal', label: 'Normal', shortcut: '1' },
  { id: 'happy', label: 'Senang', shortcut: '2' },
  { id: 'angry', label: 'Marah', shortcut: '3' },
  { id: 'surprised', label: 'Kaget', shortcut: '4' },
];

export const POSES: PoseMeta[] = [
  { id: 'idle', label: 'Idle' },
  { id: 'walk', label: 'Jalan' },
  { id: 'wave', label: 'Melambai' },
];

export interface TimeOfDayMeta {
  id: TimeOfDay;
  label: string;
}

export const TIME_OF_DAY_LIST: TimeOfDayMeta[] = [
  { id: 'siang', label: 'Siang' },
  { id: 'sore', label: 'Golden Hour' },
  { id: 'malam', label: 'Malam' },
];

export interface EnvironmentPresetMeta {
  id: EnvironmentPreset;
  label: string;
  subtitle: string;
}

export const ENVIRONMENT_PRESETS: EnvironmentPresetMeta[] = [
  { id: 'full', label: 'Full World', subtitle: 'Kota, Gunung, Desa & Kereta' },
  { id: 'village', label: 'Desa Asri', subtitle: 'Warkop, Rumah & Pohon Tropis' },
  { id: 'city', label: 'Kota Modern', subtitle: 'Gedung, Taman & Jalan Raya' },
  { id: 'mountain', label: 'Gunung Villa', subtitle: 'Villa Kaca, Kolam & Pinus' },
  { id: 'space', label: 'Outer Space', subtitle: 'Tata Surya 8 Planet' },
  { id: 'studio', label: 'Studio Grid', subtitle: 'Latar Polos Inspeksi Karakter' },
];

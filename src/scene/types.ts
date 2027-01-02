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

export type TaniId =
  | 'cangkul'
  | 'sabit'
  | 'semprot'
  | 'thresher'
  | 'caping'
  | 'traktor'
  | 'transplanter'
  | 'drone'
  | 'controller'
  | 'harvester'
  | 'iot'
  | 'tablet'
  | 'saung'
  | 'kopi'
  | 'sawah_lumpur'
  | 'sawah_hijau'
  | 'sawah_kuning'
  | 'karung'
  | 'meja_makan'
  | 'nasi_panas'
  | 'sambal'
  | 'ikan_telur'
  | 'ikan_jagung_bakar';

export type LokasiId =
  | 'pematang'
  | 'saung_eksterior'
  | 'rumah_desa'
  | 'ruang_tamu'
  | 'ruang_makan'
  | 'kamar_tidur'
  | 'toilet'
  | 'sawah_sunset'
  | 'pangkalan_erbea';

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
  | TaniId
  | LokasiId
  | 'seram'
  | 'armada'
  | 'senjata'
  | 'tani'
  | 'lokasi'
  | 'all';

export type DownloadableHtmlId = Exclude<CharacterId, 'all' | 'tani' | TaniId | 'lokasi' | LokasiId>;

export type Expression = 'normal' | 'happy' | 'angry' | 'surprised';

export type Pose =
  | 'idle'
  | 'walk'
  | 'run'
  | 'wave'
  | 'point'
  | 'sit'
  | 'crouch'
  | 'fall'
  | 'punch'
  | 'cover_mouth'
  | 'scratch_head'
  | 'facepalm'
  | 'sembunyi'
  | 'breakdance';

export type ExploreStuntId =
  | 'none'
  | 'salto'
  | 'kepeleset'
  | 'jatuh_sakit'
  | 'sembunyi'
  | 'breakdance'
  | 'lempar';

export type ThemeMode = 'light' | 'dark';

export type TimeOfDay = 'siang' | 'sore' | 'malam';

export type ShipBoardingState = 'hidden' | 'outside' | 'inside';

export type ShipCameraMode = 'exterior' | 'cockpit';

export type ExploreActorId = Exclude<SoloCharacterId, 'scoopy'>;

export type ExploreVehicleId =
  | 'foot'
  | 'scoopy'
  | 'sepeda'
  | 'traktor'
  | 'transplanter'
  | 'harvester'
  | 'drone'
  | 'roket'
  | 'robot'
  | 'ufo';

export type ExplorePropId =
  | 'none'
  | 'cangkul'
  | 'sabit'
  | 'semprot'
  | 'caping'
  | 'controller'
  | 'pistol'
  | 'ak47'
  | 'sniper'
  | 'm14'
  | 'pisau'
  | 'tombak'
  | 'plasma'
  | 'kapak'
  | 'palu'
  | 'obeng'
  | 'bor'
  | 'teropong'
  | 'gergaji'
  | 'lem'
  | 'lakban'
  | 'tangga'
  | 'pancing'
  | 'tas_camping';

export type ExploreStance = 'stand' | 'crouch' | 'prone';

export interface ExploreDoorPrompt {
  id: 'front' | 'bedroom' | 'toilet';
  label: string;
  open: boolean;
}

export interface ExploreVehiclePrompt {
  id: Exclude<ExploreVehicleId, 'foot'>;
  label: string;
}

export type ExploreFishingPhase = 'idle' | 'casting' | 'waiting' | 'biting' | 'reeling';

export interface ExploreFishingStatus {
  nearWater: boolean;
  phase: ExploreFishingPhase;
  fishCount: number;
  lastCatchName: string | null;
}

export interface ExploreLadderStatus {
  placed: boolean;
  canPlace: boolean;
  climbing: boolean;
  targetLabel: string | null;
  heightM: number;
}

export interface CharacterController {
  setActiveCharacter: (id: CharacterId) => void;
  setExpression: (expr: Expression) => void;
  setPose: (pose: Pose) => void;
  setTalking: (talking: boolean) => void;
  setTheme: (theme: ThemeMode) => void;
  setTimeOfDay: (time: TimeOfDay) => void;
  setAutoCycle: (auto: boolean) => void;
  setShipBoarding?: (state: ShipBoardingState) => void;
  setShipCameraMode?: (mode: ShipCameraMode) => void;
  setRobotCombatMode?: (enabled: boolean) => void;
  setRobotShieldActive?: (enabled: boolean) => void;
  setHouseRoofOpen?: (open: boolean) => void;
  setLightPreviewMode?: (enabled: boolean) => void;
  onFpsUpdate?: (cb: ((fps: number) => void) | null) => void;
  setPangkalanStage?: (stage: 0 | 1 | 2 | 3) => void;
  setHangarDoorOpen?: (open: boolean) => void;
  setExploreMode?: (enabled: boolean, actorId: ExploreActorId) => void;
  setExploreVehicle?: (vehicle: ExploreVehicleId) => void;
  setExploreProp?: (prop: ExplorePropId) => void;
  setExploreMoveInput?: (
    x: number,
    z: number,
    vertical?: number,
    sprint?: boolean,
    backpedal?: boolean,
  ) => void;
  setExploreStance?: (stance: ExploreStance) => void;
  triggerExploreJump?: () => void;
  triggerExplorePickup?: () => void;
  triggerExploreStunt?: (stunt: Exclude<ExploreStuntId, 'none'>) => void;
  setExploreToolPressed?: (pressed: boolean) => void;
  setExploreMachineWorking?: (working: boolean) => void;
  setExploreCampingPack?: (equipped: boolean) => void;
  toggleExploreLadderPlace?: () => void;
  adjustExploreLadderHeight?: (deltaM: number) => void;
  dismountExploreVehicle?: () => void;
  mountNearestExploreVehicle?: () => void;
  toggleNearestDoor?: () => void;
  onExploreDoorPrompt?: (cb: (prompt: ExploreDoorPrompt | null) => void) => void;
  onExploreVehiclePrompt?: (cb: (prompt: ExploreVehiclePrompt | null) => void) => void;
  onExploreVehicleChange?: (cb: (vehicle: ExploreVehicleId) => void) => void;
  onExploreFishingStatus?: (cb: (status: ExploreFishingStatus | null) => void) => void;
  onExploreLadderStatus?: (cb: (status: ExploreLadderStatus | null) => void) => void;
  onExploreStuntChange?: (cb: (stunt: ExploreStuntId) => void) => void;
  getCustomizerSnapshot?: () => import('./characters/shared/characterCustomizer').CustomizerSnapshot;
  getAvailableOptionalAssets?: (
    actorId: ExploreActorId,
  ) => import('./characters/shared/characterCustomizer').OptionalAssetMeta[];
  updateCharacterColor?: (
    actorId: ExploreActorId,
    category: import('./characters/shared/characterCustomizer').CustomizerColorCategory,
    hex: string | null,
  ) => void;
  updateSharedSkin?: (hex: string | null) => void;
  setCharacterAsset?: (
    actorId: ExploreActorId,
    slot: import('./characters/shared/characterCustomizer').OptionalAssetSlot,
    value: string | null,
  ) => void;
  randomizeCharacter?: (
    actorId: ExploreActorId,
  ) => import('./characters/shared/characterCustomizer').CustomizerSnapshot;
  resetCharacterCustomization?: (
    actorId: ExploreActorId,
  ) => import('./characters/shared/characterCustomizer').CustomizerSnapshot;
  exportGlb?: (
    target?: 'active' | 'lokasi' | string,
    options?: import('../utils/exportGlb').GlbExportOptions,
  ) => Promise<import('../utils/exportGlb').GlbExportResult>;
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

export const TANI_IDS: TaniId[] = [
  'cangkul',
  'sabit',
  'semprot',
  'thresher',
  'caping',
  'traktor',
  'transplanter',
  'drone',
  'controller',
  'harvester',
  'iot',
  'tablet',
  'saung',
  'kopi',
  'sawah_lumpur',
  'sawah_hijau',
  'sawah_kuning',
  'karung',
  'meja_makan',
  'nasi_panas',
  'sambal',
  'ikan_telur',
  'ikan_jagung_bakar',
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

export function isTaniId(id: CharacterId): id is TaniId {
  return (TANI_IDS as string[]).includes(id);
}

export function isTaniView(id: CharacterId): boolean {
  return id === 'tani' || isTaniId(id);
}

export const LOKASI_IDS: LokasiId[] = [
  'pematang',
  'saung_eksterior',
  'rumah_desa',
  'ruang_tamu',
  'ruang_makan',
  'kamar_tidur',
  'toilet',
  'sawah_sunset',
  'pangkalan_erbea',
];

export function isLokasiId(id: CharacterId): id is LokasiId {
  return (LOKASI_IDS as string[]).includes(id);
}

export function isLokasiView(id: CharacterId): boolean {
  return id === 'lokasi' || isLokasiId(id);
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
  { id: 'tani', label: 'Pertanian' },
  { id: 'lokasi', label: 'Lokasi' },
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

export type TaniCategory = 'semua' | 'tradisional' | 'modern' | 'smart' | 'lingkungan' | 'ending';

export interface TaniItemMeta {
  id: TaniId | 'tani';
  label: string;
  category: TaniCategory;
}

export const TANI_CATEGORIES: Array<{ id: TaniCategory; label: string }> = [
  { id: 'semua', label: 'Semua' },
  { id: 'tradisional', label: 'Tradisional' },
  { id: 'modern', label: 'Modern' },
  { id: 'smart', label: 'Smart IoT' },
  { id: 'lingkungan', label: 'Lingkungan' },
  { id: 'ending', label: 'Ending' },
];

export const TANI_ITEMS: TaniItemMeta[] = [
  { id: 'tani', label: 'Semua Aset', category: 'semua' },
  { id: 'cangkul', label: 'Cangkul', category: 'tradisional' },
  { id: 'sabit', label: 'Sabit Padi', category: 'tradisional' },
  { id: 'semprot', label: 'Tangki Semprot', category: 'tradisional' },
  { id: 'thresher', label: 'Perontok Pedal', category: 'tradisional' },
  { id: 'caping', label: 'Caping Bambu', category: 'tradisional' },
  { id: 'traktor', label: 'Traktor Tangan', category: 'modern' },
  { id: 'transplanter', label: 'Rice Transplanter', category: 'modern' },
  { id: 'drone', label: 'Drone Pertanian', category: 'modern' },
  { id: 'controller', label: 'Remote Drone', category: 'modern' },
  { id: 'harvester', label: 'Combine Harvester', category: 'modern' },
  { id: 'iot', label: 'Sensor IoT', category: 'smart' },
  { id: 'tablet', label: 'Tablet Analitik', category: 'smart' },
  { id: 'saung', label: 'Saung Sawah', category: 'lingkungan' },
  { id: 'kopi', label: 'Kopi Panas', category: 'lingkungan' },
  { id: 'sawah_lumpur', label: 'Sawah Lumpur', category: 'lingkungan' },
  { id: 'sawah_hijau', label: 'Padi Hijau', category: 'lingkungan' },
  { id: 'sawah_kuning', label: 'Padi Menguning', category: 'lingkungan' },
  { id: 'karung', label: 'Karung Gabah', category: 'lingkungan' },
  { id: 'meja_makan', label: 'Meja Makan Set', category: 'ending' },
  { id: 'nasi_panas', label: 'Nasi Panas', category: 'ending' },
  { id: 'sambal', label: 'Sambal Merah', category: 'ending' },
  { id: 'ikan_telur', label: 'Ikan Asin & Telur', category: 'ending' },
  { id: 'ikan_jagung_bakar', label: 'Ikan & Jagung Bakar', category: 'ending' },
];

export interface LokasiItemMeta {
  id: LokasiId;
  label: string;
  subtitle: string;
  defaultTime: TimeOfDay;
}

export const LOKASI_ITEMS: LokasiItemMeta[] = [
  { id: 'pematang', label: 'Pematang Sawah', subtitle: 'Transisi / Hook', defaultTime: 'siang' },
  { id: 'saung_eksterior', label: 'Saung Sawah', subtitle: 'Teras & Sawah', defaultTime: 'siang' },
  { id: 'rumah_desa', label: 'Rumah Nek Din & Wa Limah', subtitle: 'Rumah Utama Desa (Eksterior)', defaultTime: 'sore' },
  { id: 'ruang_tamu', label: 'Ruang Tamu', subtitle: 'TV, Sound, Jam & Foto Nek Din - Wa Limah', defaultTime: 'sore' },
  { id: 'ruang_makan', label: 'Ruang Makan', subtitle: 'Dalam Rumah · View Sawah', defaultTime: 'sore' },
  { id: 'kamar_tidur', label: 'Kamar Tidur', subtitle: 'Kasur, Lampu & Lemari', defaultTime: 'sore' },
  { id: 'toilet', label: 'Toilet', subtitle: 'Kloset, Wastafel & Shower', defaultTime: 'siang' },
  { id: 'sawah_sunset', label: 'Sawah Menguning', subtitle: 'Golden Hour B-Roll', defaultTime: 'sore' },
  { id: 'pangkalan_erbea', label: 'Pangkalan ERBEA', subtitle: 'Landasan, Hanggar & Menara', defaultTime: 'siang' },
];

export const EXPLORE_ACTORS: Array<{ id: ExploreActorId; label: string }> = [
  { id: 'bayu', label: 'Bayu' },
  { id: 'risma', label: 'Risma' },
  { id: 'zezen', label: 'Zezen' },
  { id: 'dekdun', label: 'Dek Dun' },
  { id: 'omyek', label: 'Om Yek' },
  { id: 'budi', label: 'Budi' },
  { id: 'nekdin', label: 'Nek Din' },
  { id: 'cekdan', label: 'Cek Dan' },
  { id: 'walimah', label: 'Wa Limah' },
];

export const EXPLORE_VEHICLES: Array<{ id: ExploreVehicleId; label: string }> = [
  { id: 'foot', label: 'Jalan Kaki' },
  { id: 'scoopy', label: 'Scoopy' },
  { id: 'sepeda', label: 'Sepeda' },
  { id: 'traktor', label: 'Traktor Tangan' },
  { id: 'transplanter', label: 'Transplanter' },
  { id: 'harvester', label: 'Harvester' },
  { id: 'drone', label: 'Drone Tani' },
  { id: 'roket', label: 'Pesawat' },
  { id: 'robot', label: 'Robot' },
  { id: 'ufo', label: 'UFO' },
];

export const EXPLORE_PROPS: Array<{ id: ExplorePropId; label: string }> = [
  { id: 'none', label: 'Kosong' },
  { id: 'cangkul', label: 'Cangkul' },
  { id: 'sabit', label: 'Sabit' },
  { id: 'semprot', label: 'Semprot' },
  { id: 'caping', label: 'Caping' },
  { id: 'controller', label: 'Remote Drone' },
  { id: 'pistol', label: 'Pistol' },
  { id: 'ak47', label: 'AK-47' },
  { id: 'sniper', label: 'Sniper' },
  { id: 'm14', label: 'M14' },
  { id: 'pisau', label: 'Pisau' },
  { id: 'tombak', label: 'Tombak' },
  { id: 'plasma', label: 'Plasma' },
  { id: 'kapak', label: 'Kapak' },
  { id: 'palu', label: 'Palu' },
  { id: 'obeng', label: 'Obeng' },
  { id: 'bor', label: 'Bor' },
  { id: 'teropong', label: 'Teropong' },
  { id: 'gergaji', label: 'Gergaji' },
  { id: 'lem', label: 'Lem' },
  { id: 'lakban', label: 'Lakban' },
  { id: 'tangga', label: 'Tangga' },
  { id: 'pancing', label: 'Pancing & Timba' },
  { id: 'tas_camping', label: 'Tas Camping' },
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
  { id: 'run', label: 'Lari' },
  { id: 'wave', label: 'Melambai' },
  { id: 'point', label: 'Tunjuk' },
  { id: 'sit', label: 'Duduk' },
  { id: 'crouch', label: 'Jongkok' },
  { id: 'fall', label: 'Jatuh' },
  { id: 'punch', label: 'Memukul' },
  { id: 'cover_mouth', label: 'Tutup Mulut' },
  { id: 'scratch_head', label: 'Garuk Kepala' },
  { id: 'facepalm', label: 'Raup Muka' },
  { id: 'sembunyi', label: 'Sembunyi' },
  { id: 'breakdance', label: 'Breakdance' },
];

export interface TimeOfDayMeta {
  id: TimeOfDay;
  label: string;
}

export const TIME_OF_DAY_LIST: TimeOfDayMeta[] = [
  { id: 'siang', label: 'Siang' },
  { id: 'sore', label: 'Sore' },
  { id: 'malam', label: 'Malam' },
];

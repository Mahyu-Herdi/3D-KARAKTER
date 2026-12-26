export type CharacterId = 'bayu' | 'risma' | 'zezen' | 'dekdun' | 'omyek' | 'scoopy' | 'mobil' | 'jalan' | 'rumah' | 'all';

export type SoloCharacterId = 'bayu' | 'risma' | 'zezen' | 'dekdun' | 'omyek' | 'scoopy' | 'mobil' | 'jalan' | 'rumah';

export type Expression = 'normal' | 'happy' | 'angry' | 'surprised';

export type Pose = 'idle' | 'walk' | 'wave';

export type ThemeMode = 'light' | 'dark';

export type TimeOfDay = 'siang' | 'sore' | 'malam';

export type CameraNavMode = 'orbit' | 'pan';

export type CameraFocusId =
  | 'desa'
  | 'lapangan'
  | 'rumahMewah'
  | 'sawah'
  | 'kampung'
  | 'kampung2'
  | 'kolam'
  | 'perkebunan'
  | 'bukit'
  | 'kedai';

export interface CarColorMeta {
  id: string;
  label: string;
  hex: string;
}

export const CAR_COLORS: CarColorMeta[] = [
  { id: 'merah', label: 'Merah Bata', hex: '#b93a32' },
  { id: 'putih', label: 'Putih Mutiara', hex: '#ecebe6' },
  { id: 'biru', label: 'Biru Samudra', hex: '#2b5d8a' },
  { id: 'hijau', label: 'Hijau Sage', hex: '#476e5c' },
  { id: 'kuning', label: 'Kuning Mustard', hex: '#d89b2d' },
  { id: 'hitam', label: 'Abu Grafit', hex: '#2e3540' },
];

export interface CharacterController {
  setActiveCharacter: (id: CharacterId) => void;
  setExpression: (expr: Expression) => void;
  setPose: (pose: Pose) => void;
  setTalking: (talking: boolean) => void;
  setTheme: (theme: ThemeMode) => void;
  setTimeOfDay: (time: TimeOfDay) => void;
  setAutoCycle: (auto: boolean) => void;
  setCarColor: (hex: string) => void;
  focusArea: (focus: CameraFocusId) => void;
  setNavMode: (mode: CameraNavMode) => void;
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

export const CHARACTERS: CharacterMeta[] = [
  { id: 'bayu', label: 'Bayu' },
  { id: 'risma', label: 'Risma' },
  { id: 'zezen', label: 'Zezen' },
  { id: 'dekdun', label: 'Dek Dun' },
  { id: 'omyek', label: 'Om Yek' },
  { id: 'scoopy', label: 'Scoopy' },
  { id: 'mobil', label: 'Mobil' },
  { id: 'jalan', label: 'Jalan' },
  { id: 'rumah', label: 'Rumah' },
  { id: 'all', label: 'Semua' },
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

export const CAMERA_FOCUSES: { id: CameraFocusId; label: string }[] = [
  { id: 'desa', label: 'Desa' },
  { id: 'lapangan', label: 'Lapangan' },
  { id: 'rumahMewah', label: 'Rumah Mewah' },
  { id: 'sawah', label: 'Sawah' },
  { id: 'kampung', label: 'Kampung' },
  { id: 'kampung2', label: 'Kampung 2' },
  { id: 'kolam', label: 'Kolam' },
  { id: 'perkebunan', label: 'Perkebunan' },
  { id: 'bukit', label: 'Bukit' },
  { id: 'kedai', label: 'Kedai Cek Dan' },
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



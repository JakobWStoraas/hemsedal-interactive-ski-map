// Strictly opaque-box contract types mirroring PROJECT.md §2 HTTP API Contract.
// ZERO imports from src/, server/, or shared/.

export type DataSource = 'live' | 'cache' | 'fallback';
export type ItemCategory = 'lift' | 'slope';
export type LiftType = 'chairlift' | 't-bar' | 'button' | 'conveyor';
export type SlopeDifficulty =
  | 'green'
  | 'blue'
  | 'red'
  | 'black'
  | 'green-park'
  | 'blue-park';
export type QueueLevel = 'none' | 'green' | 'orange' | 'red';
export type StatusKey = 'open' | 'closed' | 'closed-for-the-season' | 'info';

export interface GeoLineGeometry {
  type: 'LineString' | 'MultiLineString';
  coordinates: number[][] | number[][][];
}

export interface PisteMapPin {
  x: number;
  y: number;
  offsetX: number;
  offsetY: number;
}

export interface LiftItem {
  id: string;
  category: 'lift';
  code: string;
  name: string;
  liftType: LiftType;
  liftSubType?: string;
  isOpen: boolean;
  statusKey: StatusKey;
  openingHours: string | null;
  queueLevel: QueueLevel;
  queueTextNo: string | null;
  detailedAlert: { text: string; timestamp?: string } | null;
  geometry: GeoLineGeometry;
  markerCoord: [number, number];
  pistePin: PisteMapPin;
  geometrySource: 'skistar' | 'osm-patch' | 'fallback';
}

export interface SlopeItem {
  id: string;
  category: 'slope';
  number: string;
  name: string;
  difficulty: SlopeDifficulty;
  isOpen: boolean;
  statusKey: StatusKey;
  isLit: boolean;
  detailedAlert: { text: string; timestamp?: string } | null;
  geometry: GeoLineGeometry;
  markerCoord: [number, number];
  pistePin: PisteMapPin;
  geometrySource: 'skistar' | 'fallback';
}

export interface ResortStatusResponse {
  resort: 'hemsedal';
  source: DataSource;
  fetchedAt: string;
  skistarUpdatedText: string | null;
  dailyMessage: string | null;
  summary: {
    liftsOpen: number;
    liftsTotal: number;
    slopesOpen: number;
    slopesTotal: number;
  };
  weather: {
    condition: string | null;
    iconUrl: string | null;
    peakTempC: number | null;
    peakWindMs: number | null;
    peakWindGustMs: number | null;
    valleyTempC: number | null;
    valleyWindMs: number | null;
    valleyWindGustMs: number | null;
  };
  snow: {
    terrainCm: number | null;
    pisteCm: number | null;
    last24hCm: number | null;
    last72hCm: number | null;
  };
  pisteMap: {
    imageUrl: string;
    upstreamUrl: string;
    naturalWidth: number;
    naturalHeight: number;
  };
  lifts: LiftItem[];
  slopes: SlopeItem[];
  warnings: string[];
}

export const FIXTURE_IDS = {
  // Notable Lifts
  HOLLVIN_EXPRESS: 'l-178',
  TWIN_A1: 'l-170',
  TWIN_A2: 'l-171',
  TWIN_B1: 'l-172',
  TWIN_B2: 'l-173',
  EVENING_C: 'l-181',
  EVENING_D: 'l-182',
  RONIHEISEN_F: 'l-183',
  TINDENHEISEN_G: 'l-184',
  ASENHEISEN_I: 'l-186',
  CONVEYOR_J: 'l-187',
  CONVEYOR_K: 'l-188',
  TWIN_M1: 'l-189',
  TWIN_M2: 'l-190',
  CLOSED_SEASON_Q: 'l-191',
  FJELLNEST_S: 'l-512',
  FJELLNEST_T: 'l-513',

  // Notable Slopes
  TROLLOYPA: 's-234',
  TURISTLOYPA: 's-202',
  BLABAERLOYPA: 's-203',
  FAMILIELOYPA: 's-204',
  HEMSEDALSLOYPA: 's-205',
  SOLLOYPA: 's-210',
  TOTTENLOYPA: 's-212',
  ROSSLYNGLOYPA: 's-218',
  MULTILINE_24: 's-224',
  SVARTLOYPA: 's-230',
  RONI_SVART: 's-231',
  SNOWPARK_GREEN: 's-241',
  SNOWPARK_BLUE: 's-242',
  FUN_RIDE_PARK: 's-243',
  BARNEBAKKEN: 's-250',
  SENTRUMLOYPA: 's-255',
  MINIPARK_GREEN: 's-282',
} as const;

function makeLine(
  lng0: number,
  lat0: number,
  lng1: number,
  lat1: number,
): { geometry: GeoLineGeometry; markerCoord: [number, number] } {
  const midLng = Number(((lng0 + lng1) / 2).toFixed(5));
  const midLat = Number(((lat0 + lat1) / 2).toFixed(5));
  return {
    geometry: {
      type: 'LineString',
      coordinates: [
        [Number(lng0.toFixed(5)), Number(lat0.toFixed(5))],
        [midLng, midLat],
        [Number(lng1.toFixed(5)), Number(lat1.toFixed(5))],
      ],
    },
    markerCoord: [midLng, midLat],
  };
}

type LiftTuple = [
  id: string,
  code: string,
  name: string,
  liftType: LiftType,
  liftSubType: string,
  isOpen: boolean,
  hours: string | null,
  queue: QueueLevel,
  queueNo: string | null,
  pin: PisteMapPin,
  lng0: number,
  lat0: number,
  lng1: number,
  lat1: number,
  opts?: {
    statusKey?: StatusKey;
    detailedAlert?: { text: string; timestamp?: string } | null;
    geometrySource?: 'skistar' | 'osm-patch' | 'fallback';
  },
];

const BASE_LIFT_TUPLES: LiftTuple[] = [
  [FIXTURE_IDS.HOLLVIN_EXPRESS, 'E', 'Hollvin Express', 'chairlift', 'chair-8', true, '09:00 – 15:30', 'green', 'Ingen kø', { x: 1180, y: 720, offsetX: 0, offsetY: 0 }, 8.514, 60.854, 8.522, 60.873],
  [FIXTURE_IDS.TWIN_A1, 'A1', 'Totten 1', 't-bar', 'tbar', true, '09:00 – 15:30', 'orange', 'Litt kø', { x: 640, y: 520, offsetX: -18, offsetY: 0 }, 8.494, 60.859, 8.498, 60.875],
  [FIXTURE_IDS.TWIN_A2, 'A2', 'Totten 2', 't-bar', 'tbar', false, null, 'none', null, { x: 640, y: 520, offsetX: 18, offsetY: 0 }, 8.495, 60.859, 8.499, 60.875],
  [FIXTURE_IDS.TWIN_B1, 'B1', 'Holdeskaret 1', 'chairlift', 'chair-6', true, '09:00 – 15:30', 'red', 'Mye kø', { x: 1020, y: 540, offsetX: -18, offsetY: 0 }, 8.506, 60.861, 8.512, 60.878, { detailedAlert: { text: 'Vind i toppområdet — redusert hastighet', timestamp: '08:45' } }],
  [FIXTURE_IDS.TWIN_B2, 'B2', 'Holdeskaret 2', 't-bar', 'tbar', true, '09:00 – 15:30', 'green', 'Ingen kø', { x: 1020, y: 540, offsetX: 18, offsetY: 0 }, 8.507, 60.861, 8.513, 60.878],
  [FIXTURE_IDS.EVENING_C, 'C', 'Skogsheisen', 'chairlift', 'chair-6', true, '09:00 – 19:00', 'green', 'Ingen kø', { x: 840, y: 660, offsetX: 0, offsetY: 0 }, 8.501, 60.852, 8.508, 60.867],
  [FIXTURE_IDS.EVENING_D, 'D', 'Fjellheisen', 'chairlift', 'chair-6', true, '09:00 – 19:00', 'green', 'Ingen kø', { x: 920, y: 460, offsetX: 0, offsetY: 0 }, 8.510, 60.858, 8.518, 60.876],
  [FIXTURE_IDS.RONIHEISEN_F, 'F', 'Roniheisen', 't-bar', 'tbar', true, '09:00 – 15:30', 'orange', 'Litt kø', { x: 480, y: 420, offsetX: 0, offsetY: 0 }, 8.486, 60.865, 8.492, 60.882],
  [FIXTURE_IDS.TINDENHEISEN_G, 'G', 'Tindenheisen', 'button', 'button', false, null, 'none', null, { x: 560, y: 310, offsetX: 0, offsetY: 0 }, 8.491, 60.871, 8.497, 60.886, { detailedAlert: { text: 'Stengt pga. sterk vind på toppen', timestamp: '08:40' } }],
  ['l-185', 'H', 'Hamaren', 'button', 'button', true, '09:00 – 15:30', 'green', 'Ingen kø', { x: 1320, y: 620, offsetX: 0, offsetY: 0 }, 8.524, 60.857, 8.530, 60.870],
  [FIXTURE_IDS.ASENHEISEN_I, 'I', 'Åsenheisen', 'button', 'button', true, '09:00 – 15:30', 'green', 'Ingen kø', { x: 1410, y: 510, offsetX: 0, offsetY: 0 }, 8.528, 60.860, 8.535, 60.874],
  [FIXTURE_IDS.CONVEYOR_J, 'J', 'Barneheisen', 'conveyor', 'conveyorbelt', true, '09:00 – 15:30', 'green', 'Ingen kø', { x: 1260, y: 980, offsetX: 0, offsetY: 0 }, 8.519, 60.848, 8.521, 60.851],
  [FIXTURE_IDS.CONVEYOR_K, 'K', 'Rullebånd Valle', 'conveyor', 'conveyorbelt', true, '09:00 – 15:30', 'green', 'Ingen kø', { x: 1350, y: 1020, offsetX: 0, offsetY: 0 }, 8.523, 60.847, 8.525, 60.850],
  ['l-192', 'L', 'Olaheisen', 't-bar', 'tbar', false, null, 'none', null, { x: 740, y: 380, offsetX: 0, offsetY: 0 }, 8.499, 60.866, 8.504, 60.881],
  [FIXTURE_IDS.TWIN_M1, 'M1', 'Alpin Lodge 1', 'button', 'button', true, '09:00 – 15:30', 'green', 'Ingen kø', { x: 1460, y: 820, offsetX: -18, offsetY: 0 }, 8.532, 60.852, 8.537, 60.863],
  [FIXTURE_IDS.TWIN_M2, 'M2', 'Alpin Lodge 2', 'button', 'button', false, null, 'none', null, { x: 1460, y: 820, offsetX: 18, offsetY: 0 }, 8.533, 60.852, 8.538, 60.863],
  ['l-193', 'N', 'Solløypa Heis', 'button', 'button', true, '09:00 – 15:30', 'none', null, { x: 1580, y: 690, offsetX: 0, offsetY: 0 }, 8.539, 60.855, 8.545, 60.868],
  ['l-194', 'O', 'Totteskogen', 't-bar', 'tbar', false, null, 'none', null, { x: 420, y: 620, offsetX: 0, offsetY: 0 }, 8.483, 60.856, 8.489, 60.869],
  ['l-195', 'P', 'Hemsedalsløypa Heis', 'button', 'button', true, '09:00 – 15:30', 'orange', 'Litt kø', { x: 1650, y: 890, offsetX: 0, offsetY: 0 }, 8.543, 60.850, 8.549, 60.862],
  [FIXTURE_IDS.CLOSED_SEASON_Q, 'Q', 'Parkheisen', 'button', 'button', false, null, 'none', null, { x: 1100, y: 860, offsetX: 0, offsetY: 0 }, 8.515, 60.850, 8.520, 60.861, { statusKey: 'closed-for-the-season', detailedAlert: { text: 'Stengt for sesongen grunnet snøforhold', timestamp: '07:15' } }],
  [FIXTURE_IDS.FJELLNEST_S, 'S', 'Fjellnest 1', 'button', 'button', true, '09:00 – 15:30', 'green', 'Ingen kø', { x: 1820, y: 760, offsetX: 0, offsetY: 0 }, 8.548, 60.854, 8.554, 60.865, { geometrySource: 'osm-patch' }],
  [FIXTURE_IDS.FJELLNEST_T, 'T', 'Fjellnest 2', 'conveyor', 'conveyorbelt', false, null, 'none', null, { x: 1920, y: 830, offsetX: 0, offsetY: 0 }, 8.552, 60.852, 8.556, 60.858, { statusKey: 'closed', detailedAlert: { text: 'Stengt pga. vedlikehold', timestamp: '08:20' }, geometrySource: 'osm-patch' }],
];

type SlopeTuple = [
  id: string,
  number: string,
  name: string,
  difficulty: SlopeDifficulty,
  isOpen: boolean,
  isLit: boolean,
  opts?: {
    statusKey?: StatusKey;
    detailedAlert?: { text: string; timestamp?: string } | null;
    multiLine?: boolean;
  },
];

// 47 slopes: 32 open, 15 closed; 17 lit (12 open, 5 closed); 0 open lit black.
const BASE_SLOPE_TUPLES: SlopeTuple[] = [
  // Green (9: 6 open, 3 closed; lit: 4 open, 1 closed)
  [FIXTURE_IDS.TROLLOYPA, '1', 'Trolløypa', 'green', true, true],
  [FIXTURE_IDS.TURISTLOYPA, '2', 'Turistløypa', 'green', true, true],
  [FIXTURE_IDS.BLABAERLOYPA, '3', 'Blåbærløypa', 'green', true, false],
  [FIXTURE_IDS.FAMILIELOYPA, '4', 'Familieløypa', 'green', false, false],
  [FIXTURE_IDS.BARNEBAKKEN, '14', 'Barnebakken', 'green', true, false],
  ['s-251', '15', 'Vallebakken', 'green', true, true],
  ['s-252', '16', 'Snømannsløypa', 'green', true, true],
  ['s-253', '17', 'Grendeløypa', 'green', false, true],
  ['s-254', '19', 'Myrløypa', 'green', false, false],

  // Blue (14: 10 open, 4 closed; lit: 4 open, 2 closed)
  [FIXTURE_IDS.HEMSEDALSLOYPA, '5', 'Hemsedalsløypa', 'blue', true, true],
  [FIXTURE_IDS.SENTRUMLOYPA, '6', 'Sentrumsløypa', 'blue', true, true],
  ['s-256', '7', 'Bjørneløypa', 'blue', true, true],
  ['s-257', '8', 'Rådyrløypa', 'blue', true, true],
  ['s-258', '9', 'Sørhellinga', 'blue', true, false],
  [FIXTURE_IDS.SOLLOYPA, '10', 'Solløypa', 'blue', false, true],
  ['s-259', '11', 'Åslyngbakken', 'blue', true, false],
  ['s-260', '20', 'Holdeskarløypa', 'blue', true, false],
  ['s-261', '21', 'Skigaardsløypa', 'blue', true, false],
  ['s-262', '22', 'Dalaløypa', 'blue', true, false],
  ['s-263', '23', 'Alpinløypa', 'blue', false, true],
  [FIXTURE_IDS.MULTILINE_24, '24', 'Skogsløypa', 'blue', true, false, { multiLine: true }],
  ['s-264', '25', 'Kveldsløypa Øst', 'blue', false, false],
  ['s-265', '26', 'Vindløypa', 'blue', false, false],

  // Red (13: 9 open, 4 closed; lit: 3 open, 2 closed)
  [FIXTURE_IDS.TOTTENLOYPA, '12', 'Tottenløypa', 'red', true, true],
  ['s-266', '13', 'Midtløypa', 'red', true, true],
  [FIXTURE_IDS.ROSSLYNGLOYPA, '18', 'Røsslyngløypa', 'red', false, false, { detailedAlert: { text: 'Stengt for trening frem til kl. 12:00', timestamp: '08:15' } }],
  ['s-267', '27', 'Høgfjellet', 'red', true, true],
  ['s-268', '28', 'Tindenløypa', 'red', true, false],
  ['s-269', '29', 'Fjellløypa', 'red', true, false],
  ['s-270', '32', 'Brattbakken', 'red', true, false],
  ['s-271', '33', 'Vardeløypa', 'red', true, false],
  ['s-272', '34', 'Stølsbakken', 'red', true, false],
  ['s-273', '35', 'Hamarenløypa', 'red', true, false],
  ['s-274', '36', 'Knausløypa', 'red', false, true],
  ['s-275', '37', 'Skavløypa', 'red', false, true],
  ['s-276', '38', 'Storløypa', 'red', false, false],

  // Black (7: 4 open, 3 closed; lit: 0 -> guarantees 0 open lit black slopes)
  [FIXTURE_IDS.SVARTLOYPA, '30', 'Svartløypa', 'black', true, false],
  [FIXTURE_IDS.RONI_SVART, '31', 'Roni Express Svart', 'black', false, false, { detailedAlert: { text: 'Stengt på grunn av snøproduksjon og isete forhold', timestamp: '08:15' } }],
  ['s-277', '39', 'Bjørgovarden', 'black', true, false],
  ['s-278', '40', 'Ekstremløypa', 'black', true, false],
  ['s-279', '44', 'Toppstien', 'black', true, false],
  ['s-280', '45', 'Rennbakken', 'black', false, false, { statusKey: 'closed-for-the-season' }],
  ['s-281', '46', 'Klippehenget', 'black', false, false],

  // Park (4: 3 open, 1 closed; lit: 1 open)
  [FIXTURE_IDS.SNOWPARK_GREEN, '41', 'SnowPark Green', 'green-park', true, false],
  [FIXTURE_IDS.SNOWPARK_BLUE, '42', 'SnowPark Blue', 'blue-park', true, true],
  [FIXTURE_IDS.FUN_RIDE_PARK, '43', 'Fun Ride Park', 'blue-park', false, false],
  [FIXTURE_IDS.MINIPARK_GREEN, '47', 'MiniPark Green', 'green-park', true, false],
];

function buildBaseLifts(): LiftItem[] {
  return BASE_LIFT_TUPLES.map(
    ([id, code, name, liftType, liftSubType, isOpen, openingHours, queueLevel, queueTextNo, pistePin, lng0, lat0, lng1, lat1, opts]) => {
      const { geometry, markerCoord } = makeLine(lng0, lat0, lng1, lat1);
      return {
        id,
        category: 'lift',
        code,
        name,
        liftType,
        liftSubType,
        isOpen,
        statusKey: opts?.statusKey ?? (isOpen ? 'open' : 'closed'),
        openingHours,
        queueLevel,
        queueTextNo,
        detailedAlert: opts?.detailedAlert ? { ...opts.detailedAlert } : null,
        geometry,
        markerCoord,
        pistePin: { ...pistePin },
        geometrySource: opts?.geometrySource ?? 'skistar',
      };
    },
  );
}

function buildBaseSlopes(): SlopeItem[] {
  return BASE_SLOPE_TUPLES.map(([id, number, name, difficulty, isOpen, isLit, opts], index) => {
    const col = index % 8;
    const row = Math.floor(index / 8);
    const pinX = Math.min(2200, 220 + col * 265 + (row % 2 === 0 ? 0 : 40));
    const pinY = Math.min(1260, 190 + row * 195 + (col % 2 === 0 ? 0 : 30));

    const lngBase = 8.484 + col * 0.009;
    const latBase = 60.847 + row * 0.006;

    const built = opts?.multiLine
      ? {
          geometry: {
            type: 'MultiLineString' as const,
            coordinates: [
              [
                [8.504, 60.872],
                [8.509, 60.866],
                [8.514, 60.861],
              ],
              [
                [8.511, 60.869],
                [8.516, 60.864],
                [8.521, 60.858],
              ],
            ],
          },
          markerCoord: [8.5125, 60.865] as [number, number],
        }
      : makeLine(lngBase, latBase + 0.009, lngBase + 0.004, latBase);

    return {
      id,
      category: 'slope',
      number,
      name,
      difficulty,
      isOpen,
      statusKey: opts?.statusKey ?? (isOpen ? 'open' : 'closed'),
      isLit,
      detailedAlert: opts?.detailedAlert ? { ...opts.detailedAlert } : null,
      geometry: built.geometry,
      markerCoord: built.markerCoord,
      pistePin: { x: pinX, y: pinY, offsetX: 0, offsetY: 0 },
      geometrySource: 'skistar',
    };
  });
}

export function createResortStatusFixture(
  overrides: Partial<ResortStatusResponse> = {},
): ResortStatusResponse {
  const lifts = (overrides.lifts ?? buildBaseLifts()).map((lift) => ({
    ...lift,
    pistePin: { ...lift.pistePin },
    detailedAlert: lift.detailedAlert ? { ...lift.detailedAlert } : null,
    geometry: {
      type: lift.geometry.type,
      coordinates: structuredClone(lift.geometry.coordinates),
    },
    markerCoord: [...lift.markerCoord] as [number, number],
  }));

  const slopes = (overrides.slopes ?? buildBaseSlopes()).map((slope) => ({
    ...slope,
    pistePin: { ...slope.pistePin },
    detailedAlert: slope.detailedAlert ? { ...slope.detailedAlert } : null,
    geometry: {
      type: slope.geometry.type,
      coordinates: structuredClone(slope.geometry.coordinates),
    },
    markerCoord: [...slope.markerCoord] as [number, number],
  }));

  const computedSummary = {
    liftsOpen: lifts.filter((l) => l.isOpen).length,
    liftsTotal: lifts.length,
    slopesOpen: slopes.filter((s) => s.isOpen).length,
    slopesTotal: slopes.length,
  };

  return {
    resort: 'hemsedal',
    source: overrides.source ?? 'live',
    fetchedAt: overrides.fetchedAt ?? '2026-12-23T08:55:00.000Z',
    skistarUpdatedText:
      'skistarUpdatedText' in overrides
        ? (overrides.skistarUpdatedText ?? null)
        : 'Oppdatert: I dag 08:54',
    dailyMessage:
      'dailyMessage' in overrides
        ? (overrides.dailyMessage ?? null)
        : 'Flotte forhold i hele anlegget i dag! Kveldskjøring kl. 18:00–20:30.',
    summary: overrides.summary ? { ...overrides.summary } : computedSummary,
    weather: overrides.weather
      ? { ...overrides.weather }
      : {
          condition: 'Delvis skyet',
          iconUrl: null,
          peakTempC: -7,
          peakWindMs: 6,
          peakWindGustMs: 10,
          valleyTempC: -3,
          valleyWindMs: 2,
          valleyWindGustMs: 4,
        },
    snow: overrides.snow
      ? { ...overrides.snow }
      : {
          terrainCm: 145,
          pisteCm: 110,
          last24hCm: 12,
          last72hCm: 28,
        },
    pisteMap: overrides.pisteMap
      ? { ...overrides.pisteMap }
      : {
          imageUrl: '/api/hemsedal/piste-map-image',
          upstreamUrl: 'https://www.skistar.com/globalassets/kart/hemsedal-pistekart.jpg',
          naturalWidth: 2387,
          naturalHeight: 1440,
        },
    lifts,
    slopes,
    warnings: overrides.warnings ? [...overrides.warnings] : [],
  };
}

export function createLiveFixture(
  overrides: Partial<ResortStatusResponse> = {},
): ResortStatusResponse {
  return createResortStatusFixture({ source: 'live', ...overrides });
}

export function createCachedFixture(
  overrides: Partial<ResortStatusResponse> = {},
): ResortStatusResponse {
  return createResortStatusFixture({
    source: 'cache',
    fetchedAt: '2026-12-23T08:53:30.000Z',
    ...overrides,
  });
}

export function createFallbackFixture(
  overrides: Partial<ResortStatusResponse> = {},
): ResortStatusResponse {
  const base = createResortStatusFixture();
  const lifts = (overrides.lifts ?? base.lifts).map((lift) => ({
    ...lift,
    geometrySource:
      lift.geometrySource === 'osm-patch' ? ('osm-patch' as const) : ('fallback' as const),
  }));
  const slopes = (overrides.slopes ?? base.slopes).map((slope) => ({
    ...slope,
    geometrySource: 'fallback' as const,
  }));

  return createResortStatusFixture({
    source: 'fallback',
    warnings: ['Live SkiStar upstream unavailable; serving bundled Hemsedal snapshot.'],
    ...overrides,
    lifts,
    slopes,
  });
}

export function createRefreshedFixture(
  overrides: Partial<ResortStatusResponse> = {},
): ResortStatusResponse {
  const base = createLiveFixture();
  const flippedLiftIds = new Set<string>([
    FIXTURE_IDS.TWIN_A2,
    FIXTURE_IDS.TINDENHEISEN_G,
  ]);
  const flippedSlopeIds = new Set<string>([
    FIXTURE_IDS.FAMILIELOYPA,
    FIXTURE_IDS.SOLLOYPA,
  ]);

  const lifts = base.lifts.map((lift) =>
    flippedLiftIds.has(lift.id)
      ? {
          ...lift,
          isOpen: true,
          statusKey: 'open' as const,
          openingHours: '09:00 – 15:30',
          queueLevel: 'green' as const,
          queueTextNo: 'Ingen kø',
          detailedAlert: null,
        }
      : lift,
  );

  const slopes = base.slopes.map((slope) =>
    flippedSlopeIds.has(slope.id)
      ? {
          ...slope,
          isOpen: true,
          statusKey: 'open' as const,
          detailedAlert: null,
        }
      : slope,
  );

  return createResortStatusFixture({
    source: 'live',
    fetchedAt: '2026-12-23T09:30:00.000Z',
    skistarUpdatedText: 'Oppdatert: I dag 09:30',
    dailyMessage: 'Flere heiser og løyper åpnet etter morgenvind.',
    lifts,
    slopes,
    ...overrides,
  });
}

export function createNullableFixture(
  overrides: Partial<ResortStatusResponse> = {},
): ResortStatusResponse {
  const base = createLiveFixture();
  return createResortStatusFixture({
    skistarUpdatedText: null,
    dailyMessage: null,
    weather: {
      condition: null,
      iconUrl: null,
      peakTempC: null,
      peakWindMs: null,
      peakWindGustMs: null,
      valleyTempC: null,
      valleyWindMs: null,
      valleyWindGustMs: null,
    },
    snow: {
      terrainCm: null,
      pisteCm: null,
      last24hCm: null,
      last72hCm: null,
    },
    lifts: base.lifts.map((lift) => ({
      ...lift,
      openingHours: null,
      queueLevel: 'none',
      queueTextNo: null,
      detailedAlert: null,
    })),
    slopes: base.slopes.map((slope) => ({
      ...slope,
      detailedAlert: null,
    })),
    ...overrides,
  });
}

export function createAllClosedFixture(
  overrides: Partial<ResortStatusResponse> = {},
): ResortStatusResponse {
  const base = createLiveFixture();
  return createResortStatusFixture({
    lifts: base.lifts.map((lift) => ({
      ...lift,
      isOpen: false,
      statusKey: 'closed',
      openingHours: null,
      queueLevel: 'none',
      queueTextNo: null,
    })),
    slopes: base.slopes.map((slope) => ({
      ...slope,
      isOpen: false,
      statusKey: 'closed',
    })),
    ...overrides,
  });
}

export function createAllOpenFixture(
  overrides: Partial<ResortStatusResponse> = {},
): ResortStatusResponse {
  const base = createLiveFixture();
  return createResortStatusFixture({
    lifts: base.lifts.map((lift) => ({
      ...lift,
      isOpen: true,
      statusKey: 'open',
      openingHours: lift.openingHours ?? '09:00 – 15:30',
      queueLevel: lift.queueLevel === 'none' ? 'green' : lift.queueLevel,
      queueTextNo: lift.queueTextNo ?? 'Ingen kø',
    })),
    slopes: base.slopes.map((slope) => ({
      ...slope,
      isOpen: true,
      statusKey: 'open',
    })),
    ...overrides,
  });
}

// Dynamically computed from createLiveFixture() so counts stay 100% consistent across Tiers 1-4.
const _canonical = createLiveFixture();
const _refreshed = createRefreshedFixture();

export const FIXTURE_COUNTS = {
  liftsTotal: _canonical.lifts.length,
  liftsOpen: _canonical.summary.liftsOpen,
  liftsClosed: _canonical.lifts.length - _canonical.summary.liftsOpen,
  slopesTotal: _canonical.slopes.length,
  slopesOpen: _canonical.summary.slopesOpen,
  slopesClosed: _canonical.slopes.length - _canonical.summary.slopesOpen,
  allTotal: _canonical.lifts.length + _canonical.slopes.length,
  allOpen: _canonical.summary.liftsOpen + _canonical.summary.slopesOpen,
  allClosed:
    _canonical.lifts.length -
    _canonical.summary.liftsOpen +
    (_canonical.slopes.length - _canonical.summary.slopesOpen),
  byDifficulty: {
    green: _canonical.slopes.filter((s) => s.difficulty === 'green').length,
    blue: _canonical.slopes.filter((s) => s.difficulty === 'blue').length,
    red: _canonical.slopes.filter((s) => s.difficulty === 'red').length,
    black: _canonical.slopes.filter((s) => s.difficulty === 'black').length,
    park: _canonical.slopes.filter(
      (s) => s.difficulty === 'green-park' || s.difficulty === 'blue-park',
    ).length,
  },
  openByDifficulty: {
    green: _canonical.slopes.filter((s) => s.isOpen && s.difficulty === 'green').length,
    blue: _canonical.slopes.filter((s) => s.isOpen && s.difficulty === 'blue').length,
    red: _canonical.slopes.filter((s) => s.isOpen && s.difficulty === 'red').length,
    black: _canonical.slopes.filter((s) => s.isOpen && s.difficulty === 'black').length,
    park: _canonical.slopes.filter(
      (s) => s.isOpen && (s.difficulty === 'green-park' || s.difficulty === 'blue-park'),
    ).length,
  },
  closedByDifficulty: {
    green: _canonical.slopes.filter((s) => !s.isOpen && s.difficulty === 'green').length,
    blue: _canonical.slopes.filter((s) => !s.isOpen && s.difficulty === 'blue').length,
    red: _canonical.slopes.filter((s) => !s.isOpen && s.difficulty === 'red').length,
    black: _canonical.slopes.filter((s) => !s.isOpen && s.difficulty === 'black').length,
    park: _canonical.slopes.filter(
      (s) => !s.isOpen && (s.difficulty === 'green-park' || s.difficulty === 'blue-park'),
    ).length,
  },
  litTotal: _canonical.slopes.filter((s) => s.isLit).length,
  litOpen: _canonical.slopes.filter((s) => s.isLit && s.isOpen).length,
  litClosed: _canonical.slopes.filter((s) => s.isLit && !s.isOpen).length,
  litOpenGreen: _canonical.slopes.filter(
    (s) => s.isLit && s.isOpen && s.difficulty === 'green',
  ).length,
  litOpenBlack: _canonical.slopes.filter(
    (s) => s.isLit && s.isOpen && s.difficulty === 'black',
  ).length,
  litOpenPark: _canonical.slopes.filter(
    (s) =>
      s.isLit &&
      s.isOpen &&
      (s.difficulty === 'green-park' || s.difficulty === 'blue-park'),
  ).length,
  refreshedLiftsOpen: _refreshed.summary.liftsOpen,
  refreshedSlopesOpen: _refreshed.summary.slopesOpen,
} as const;

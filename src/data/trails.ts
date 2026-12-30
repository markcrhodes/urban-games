import type { NarrativeMode, TrailDefinition } from '../types/mystery';
import { EXTENDED_TRAILS } from './extendedModes';

export const NARRATIVE_MODES: NarrativeMode[] = [
  'Murder Mystery',
  'Paranormal & Ghost Hunt',
  'Espionage & Cold War Thriller',
  'Treasure Hunt & Cryptic Heist',
  'Sci-Fi Survival & Outbreak',
  'Culinary & Pub Crawl Quest',
  'The Relic Hunt',
  'The Chrono-Anomaly',
  'The Reverse Heist',
  'AR Cryptozoology',
  'Risk',
  'Asset Extraction',
];

export const DEFAULT_NARRATIVE_MODE: NarrativeMode = 'Murder Mystery';

export const TRAILS: Record<NarrativeMode, TrailDefinition> = {
  'Murder Mystery': {
    mode: 'Murder Mystery',
    caseCode: 'CASE-MCR-CANAL',
    title: 'The Canal Pusher',
    subtitle: 'Manchester Gaslit Towpath Homicide',
    districtName: 'Manchester Canal & Cotton Mill Quarter',
    coverImage: '/covers/murder-mystery.jpg',
    accentHex: '#FBBF24',
    briefing:
      'For years, a cold dread has hung over the black, winding canals of Manchester. Beneath the flickering glow of gaslamps and winter fog, a shadowy phantom haunts the water’s edge: the Canal Pusher. Before dawn breaks, the killer claims their boldest victim yet—wealthy cotton-mill owner Arthur Blackwood, pulled lifeless from the freezing water. Armed with only a brass lantern and a keen eye for deception, you step into the gaslit mist to drag the Canal Pusher’s secrets out of the depths.',
    resolutionSummary:
      'Lord Nathaniel Sterling ("The Mill Owner") staged the towpath ambush to stop Blackwood from signing the exclusive rail-and-canal freight monopoly—leaving behind fine Egyptian cotton threads from Sterling Spinning Works.',
    defaultOrigin: { lat: 53.4783, lng: -2.2435 },
    waypoints: [
      {
        id: 'wp-mm1',
        name: 'Gatehouse Archway',
        coordinates: { lat: 51.4826, lng: -0.0073 },
        geofenceRadiusMeters: 15,
        targetDescription:
          'Locate the iron Admiralty lantern plinth beside the north archway. Read the four-digit Armistice year cast beneath the brass anchor crest.',
        clueId: 'clue-mm1',
        deadDropCode: '1918',
      },
      {
        id: 'wp-mm2',
        name: 'Old River Pier Bollard',
        coordinates: { lat: 51.4833, lng: -0.0085 },
        geofenceRadiusMeters: 15,
        targetDescription:
          'Inspect the weathered tide-gauge post facing the river steps. Combine the two-digit high-water mark (04) with the berth number etched below (27).',
        clueId: 'clue-mm2',
        deadDropCode: '0427',
      },
      {
        id: 'wp-mm3',
        name: 'Wireless Mast Terrace',
        coordinates: { lat: 51.4819, lng: -0.0061 },
        geofenceRadiusMeters: 15,
        targetDescription:
          'Align the compass reticle toward the limestone sundial plinth on the upper terrace. Extract the 4-digit Admiralty waveband stamp on the copper bezel.',
        clueId: 'clue-mm3',
        deadDropCode: '8841',
      },
      {
        id: 'wp-mm4',
        name: 'Meridian Brass Line',
        coordinates: { lat: 51.4809, lng: -0.0076 },
        geofenceRadiusMeters: 15,
        targetDescription:
          'Stand over the brass transit meridian strip. Read the four-digit calibration engraving adjacent to the north-facing azimuth plate.',
        clueId: 'clue-mm4',
        deadDropCode: '3075',
      },
    ],
    fieldIntel: {
      'wp-mm1': {
        waypointId: 'wp-mm1',
        sectorCode: 'SEC-01 // ARCHWAY',
        plaqueTranscription:
          'ROYAL NAVAL GATEHOUSE — NIGHT WATCH COMMEMORATIVE LANTERN. CAST NOVEMBER MCMXVIII (1918). ALL DAY PASSES SURRENDERED AT 17:00 SHARP.',
        observationPrompt: 'Enter the 4-digit casting year stamped below the brass anchor crest.',
        signalHint: 'Armistice year cast on the lantern plinth: 1-9-1-8.',
        compassBearingTarget: 42,
      },
      'wp-mm2': {
        waypointId: 'wp-mm2',
        sectorCode: 'SEC-02 // PIER',
        plaqueTranscription:
          'THAMES HYDROGRAPHIC TIDE MARK — HIGH WATER SPRING: 04 FATHOMS. ADMIRALTY LAUNCH BERTH NO. 27 — PERMIT HOLDERS ONLY AFTER DUSK.',
        observationPrompt: 'Combine the 2-digit tide mark and 2-digit berth number.',
        signalHint: 'Pair high water (04) + launch berth (27) → 0-4-2-7.',
        compassBearingTarget: 318,
      },
      'wp-mm3': {
        waypointId: 'wp-mm3',
        sectorCode: 'SEC-03 // TERRACE',
        plaqueTranscription:
          'ADMIRALTY WIRELESS TELEGRAPHY TEST BENCH — SIGNAL BOOK VII CARRIER WAVE: 8841 KHZ. AUTHORIZED SIGNAL OFFICERS ONLY.',
        observationPrompt: 'Decode the 4-digit carrier waveband engraved on the copper bezel.',
        signalHint: 'Carrier waveband stamped in kHz: 8-8-4-1.',
        compassBearingTarget: 116,
        audioMorseText: 'ADMIRALTY SIGNAL BOOK VII CONFIRMED AT 2140 HRS',
      },
      'wp-mm4': {
        waypointId: 'wp-mm4',
        sectorCode: 'SEC-04 // MERIDIAN',
        plaqueTranscription:
          'PRIME TRANSIT AZIMUTH PLATE — PRECISION INDEX 3075. NOTE: LEFT-HANDED CALLIPER SCRIBE MARKS DETECTED ON THE SEAL RING.',
        observationPrompt: 'Read the 4-digit precision index adjacent to the brass meridian strip.',
        signalHint: 'Transit azimuth calibration index: 3-0-7-5.',
        compassBearingTarget: 205,
      },
    },
    clues: [
      {
        id: 'clue-mm1',
        waypointId: 'wp-mm1',
        title: 'Gatehouse Watchman Ledger',
        evidenceType: 'Physical',
        narrativeExcerpt:
          'Charred carbon paper tucked behind the iron lantern records every brass key turned in at 17:00. Both the Archivist’s Ward and the Harbor Watchman logged off-site hours before the murder.',
        targetEliminationRule: {
          attributeToClear: 'No Night Observatory Access (logged out before 18:00)',
          suspectIdsToEliminate: ['sus-mm2', 'sus-mm3', 'sus-mm7'],
        },
      },
      {
        id: 'clue-mm2',
        waypointId: 'wp-mm2',
        title: 'Waterlogged Pier Manifest',
        evidenceType: 'Document',
        narrativeExcerpt:
          'A wax-sealed boarding voucher recovered at Berth 27 proves the killer possessed an active Admiralty launch pass. Civilian horologists were barred from the river gates during wartime curfew.',
        targetEliminationRule: {
          attributeToClear: 'No Maritime Pier Launch Clearance',
          suspectIdsToEliminate: ['sus-mm4', 'sus-mm8'],
        },
      },
      {
        id: 'clue-mm3',
        waypointId: 'wp-mm3',
        title: 'Intercepted 8841 kHz Spark Transmission',
        evidenceType: 'Audio',
        narrativeExcerpt:
          'A 14-second wireless burst sent at 21:40 used Royal Navy Signal Book VII shorthand to signal a waiting launch. Foreign merchant couriers never held British Naval cipher tables.',
        targetEliminationRule: {
          attributeToClear: 'No Admiralty Signal Book VII Clearance',
          suspectIdsToEliminate: ['sus-mm5', 'sus-mm9'],
        },
      },
      {
        id: 'clue-mm4',
        waypointId: 'wp-mm4',
        title: 'Left-Handed Brass Calliper Rubric',
        evidenceType: 'Cipher',
        narrativeExcerpt:
          'Micro-grooves pressed into the wax dead-drop cylinder were scored by a left-handed brass sextant divider—ruling out right-handed telegraph clerks.',
        targetEliminationRule: {
          attributeToClear: 'Right-Handed / No Brass Hydrographic Sextant',
          suspectIdsToEliminate: ['sus-mm6', 'sus-mm10'],
        },
      },
    ],
    suspects: [
      {
        id: 'sus-mm1',
        alias: 'The Mill Owner',
        title: 'Lord Nathaniel Sterling — Rival Spinning Works',
        backstory:
          'Presides over Sterling Spinning Works three locks down the canal. Locked in a ruinous price war with Blackwood over Egyptian cotton shipments—and had night towpath access, motive over the freight monopoly, and fine Egyptian cotton threads on his cuff.',
        isGuilty: true,
        status: 'Active',
      },
      {
        id: 'sus-mm2',
        alias: 'The Policeman',
        title: 'Sergeant Thomas Barnaby — Ancoats Beat',
        backstory:
          'Twenty-year veteran who argued with Blackwood over an old boiler-collapse ledger, but logged in at the Station House watch desk before the midnight toll.',
        isGuilty: false,
        status: 'Active',
      },
      {
        id: 'sus-mm3',
        alias: 'The Headmistress',
        title: 'Miss Clara Whitmore — Parish Charity School',
        backstory:
          'Defied Blackwood to shelter runaway mill children in her schoolhouse cellar. The unbroken wax seal on Blackwood’s eviction notice proves she never met him.',
        isGuilty: false,
        status: 'Active',
      },
      {
        id: 'sus-mm4',
        alias: 'The Vicar',
        title: 'Reverend Edmund Thorne — St. Jude’s-by-the-Canal',
        backstory:
          'Quietly returned stolen tenement deeds to displaced families, but holds no river barge or freight-pier clearance.',
        isGuilty: false,
        status: 'Active',
      },
      {
        id: 'sus-mm5',
        alias: 'The Baker',
        title: 'Barnaby “Bram” Hollis — Canal-Side Bakehouse',
        backstory:
          'Furious over Blackwood doubling his bakehouse rent, yet his ovens were banked and he holds zero maritime or Signal Book freight access.',
        isGuilty: false,
        status: 'Active',
      },
      {
        id: 'sus-mm6',
        alias: 'The Butcher',
        title: 'Gideon Vance — Salted Beef Supplier',
        backstory:
          'Waiting by the canal locks since Blackwood cancelled his contract and dismissed his daughter’s disappearance, but wears heavy leather cleaver gear—never fine Egyptian cotton.',
        isGuilty: false,
        status: 'Active',
      },
      {
        id: 'sus-mm7',
        alias: 'The Florist',
        title: 'Miss Evelyn Shaw — Corner Florist',
        backstory:
          'Quiet and observant, Evelyn refused to continue Blackwood’s secret Friday white-lily errands to a pauper’s grave—yet her shop was locked before dusk.',
        isGuilty: false,
        status: 'Active',
      },
      {
        id: 'sus-mm8',
        alias: 'The Local Drunk',
        title: '“Old” Paddy Doyle — Former Weaving Partner',
        backstory:
          'Twenty years ago Blackwood bought him out with a forged promissory note, leaving Doyle haunting the towpath arches with zero freight-pier access.',
        isGuilty: false,
        status: 'Active',
      },
      {
        id: 'sus-mm9',
        alias: 'The Nurse',
        title: 'Sister Agnes Mercer — Fever Ward Matron',
        backstory:
          'Vowed to publish the true death toll of Blackwood’s night shifts after he threw her medical ledgers in the mud, with no Signal Book clearance.',
        isGuilty: false,
        status: 'Active',
      },
      {
        id: 'sus-mm10',
        alias: 'The Chimney Sweep',
        title: 'Pippin “Pip” Finch — Rooftop Sweep',
        backstory:
          'Knows every mill catwalk and rooftop ledge, threatened with the workhouse by Blackwood—but owns zero brass surveying dividers.',
        isGuilty: false,
        status: 'Active',
      },
    ],
    suspectMeta: {
      'sus-mm1': {
        suspectId: 'sus-mm1',
        realName: 'Lord Nathaniel Sterling',
        clearanceLevel: 'RIVAL MILL OWNER',
        knownTraits: ['Night Towpath Key', 'Freight Monopoly', 'Signal Clearance', 'Egyptian Cotton'],
        alibiSummary: 'Claims he spent the night at his gentleman’s club.',
        avatarCode: 'NS',
        portraitImage: '/suspects/sus-mm1.jpg',
      },
      'sus-mm2': {
        suspectId: 'sus-mm2',
        realName: 'Sgt. Thomas Barnaby',
        clearanceLevel: 'CONSTABULARY',
        knownTraits: ['Logged Off-Beat', 'Size-9 Cleats'],
        alibiSummary: 'At Ancoats Station desk at 23:00.',
        avatarCode: 'TB',
        portraitImage: '/suspects/sus-mm2.jpg',
      },
      'sus-mm3': {
        suspectId: 'sus-mm3',
        realName: 'Miss Clara Whitmore',
        clearanceLevel: 'CHARITY SCHOOL',
        knownTraits: ['Unbroken Wax Seal', 'Schoolhouse Cellar'],
        alibiSummary: 'Guarding the charity school dormitory.',
        avatarCode: 'CW',
        portraitImage: '/suspects/sus-mm3.jpg',
      },
      'sus-mm4': {
        suspectId: 'sus-mm4',
        realName: 'Rev. Edmund Thorne',
        clearanceLevel: 'ST. JUDE’S PARISH',
        knownTraits: ['Vestry Keys', 'No Pier Launch Pass'],
        alibiSummary: 'Tending the vestry stove.',
        avatarCode: 'ET',
        portraitImage: '/suspects/sus-mm4.jpg',
      },
      'sus-mm5': {
        suspectId: 'sus-mm5',
        realName: 'Barnaby Hollis',
        clearanceLevel: 'BAKEHOUSE',
        knownTraits: ['Rye Flour', 'No Freight Signal'],
        alibiSummary: 'Kneading dough in the bakehouse.',
        avatarCode: 'BH',
        portraitImage: '/suspects/sus-mm5.svg',
      },
      'sus-mm6': {
        suspectId: 'sus-mm6',
        realName: 'Gideon Vance',
        clearanceLevel: 'BUTCHER SHOP',
        knownTraits: ['Leather Apron', 'No Egyptian Cotton'],
        alibiSummary: 'Sharpening cleavers in his shop.',
        avatarCode: 'GV',
        portraitImage: '/suspects/sus-mm6.svg',
      },
      'sus-mm7': {
        suspectId: 'sus-mm7',
        realName: 'Evelyn Shaw',
        clearanceLevel: 'FLORIST SHOP',
        knownTraits: ['White Lilies', 'Locked Shop at 19:00'],
        alibiSummary: 'Closing the corner greenhouse.',
        avatarCode: 'ES',
        portraitImage: '/suspects/sus-mm7.svg',
      },
      'sus-mm8': {
        suspectId: 'sus-mm8',
        realName: 'Paddy Doyle',
        clearanceLevel: 'TOWPATH ARCHES',
        knownTraits: ['Tin Flask', 'No Pier Launch Pass'],
        alibiSummary: 'Beneath the brick canal culvert.',
        avatarCode: 'PD',
        portraitImage: '/suspects/sus-mm8.svg',
      },
      'sus-mm9': {
        suspectId: 'sus-mm9',
        realName: 'Sister Agnes Mercer',
        clearanceLevel: 'FEVER WARD',
        knownTraits: ['Medical Ledgers', 'No Signal Book VII'],
        alibiSummary: 'Tending night-shift ward patients.',
        avatarCode: 'AM',
        portraitImage: '/suspects/sus-mm9.svg',
      },
      'sus-mm10': {
        suspectId: 'sus-mm10',
        realName: 'Pippin Finch',
        clearanceLevel: 'MILL ROOFS',
        knownTraits: ['Sooty Cap', 'No Brass Sextant'],
        alibiSummary: 'Scrambling along chimney flues.',
        avatarCode: 'PF',
        portraitImage: '/suspects/sus-mm10.svg',
      },
    },
  },

  'Paranormal & Ghost Hunt': {
    mode: 'Paranormal & Ghost Hunt',
    caseCode: 'EMF-MCR-VEIL',
    title: 'The Spectral Veil',
    subtitle: 'Manchester Haunted Landmarks & Master Ghost',
    districtName: 'Manchester Cathedral, Northern Quarter & Castlefield',
    coverImage: '/covers/paranormal-ghost.jpg',
    accentHex: '#2DD4BF',
    briefing:
      'A cold mist has settled over Manchester’s streets, and tonight, every shadow hides a restless spirit. Flickering streetlamps, disembodied whispers, and ancient monuments pulsing with eerie light mark where a single Master Ghost has torn open a spectral veil. Follow the trail from Piccadilly to Castlefield, solve each haunting puzzle to banish the lesser spirits, and unmask the Master Ghost before the veil tears open for good.',
    resolutionSummary:
      'The Bellman of Piccadilly ("1898 Station Watchman") tore open the spectral veil from Station Approach, projecting phantom hoofbeats, phosphorescent fog, and ultrasonic EVP echoes across the city.',
    defaultOrigin: { lat: 53.4783, lng: -2.2435 },
    waypoints: [
      {
        id: 'wp-pg1',
        name: 'Weeping Yew Cloister',
        coordinates: { lat: 51.4826, lng: -0.0073 },
        geofenceRadiusMeters: 15,
        targetDescription:
          'Inspect the iron cemetery gatepost beside the ancient yew. Read the four-digit consecration year forged into the wrought-iron arch.',
        clueId: 'clue-pg1',
        deadDropCode: '1894',
      },
      {
        id: 'wp-pg2',
        name: 'Sunken Crypt Vent',
        coordinates: { lat: 51.4833, lng: -0.0085 },
        geofenceRadiusMeters: 15,
        targetDescription:
          'Check the stone drainage grate above the lower catacombs. Enter the 4-digit EMF baseline frequency (in Hz) stenciled on the brass survey tag.',
        clueId: 'clue-pg2',
        deadDropCode: '4320',
      },
      {
        id: 'wp-pg3',
        name: 'Bell-Tower Belfry Steps',
        coordinates: { lat: 51.4819, lng: -0.0061 },
        geofenceRadiusMeters: 15,
        targetDescription:
          'Align the AR reticle toward the sandstone gargoyle ledge. Decode the 4-digit bell-casting foundry mark on the corner plaque.',
        clueId: 'clue-pg3',
        deadDropCode: '6712',
      },
      {
        id: 'wp-pg4',
        name: 'Abbey Sundial Altar',
        coordinates: { lat: 51.4809, lng: -0.0076 },
        geofenceRadiusMeters: 15,
        targetDescription:
          'Stand beside the cracked marble plinth. Read the 4-digit occult ward index carved into the south-facing base.',
        clueId: 'clue-pg4',
        deadDropCode: '0955',
      },
    ],
    fieldIntel: {
      'wp-pg1': {
        waypointId: 'wp-pg1',
        sectorCode: 'SPECTRAL-01 // CLOISTER',
        plaqueTranscription:
          'ST. JUDE ABBEY CLOISTER — CONSECRATED 1894. CRYPT IRONWORK SEALED BY DIOCESAN KEYWARDENS AT DUSK.',
        observationPrompt: 'Enter the 4-digit consecration year on the wrought-iron arch.',
        signalHint: 'Consecration year forged on the arch: 1-8-9-4.',
        compassBearingTarget: 48,
      },
      'wp-pg2': {
        waypointId: 'wp-pg2',
        sectorCode: 'SPECTRAL-02 // CRYPT',
        plaqueTranscription:
          'PARANORMAL SURVEY MARKER — ANOMALOUS RESONANCE PEAK: 4320 HZ. LIQUID-NITROGEN MIST RESIDUE DETECTED ON GRATE.',
        observationPrompt: 'Enter the 4-digit anomalous resonance frequency in Hz.',
        signalHint: 'Resonance peak stamped on survey tag: 4-3-2-0.',
        compassBearingTarget: 312,
      },
      'wp-pg3': {
        waypointId: 'wp-pg3',
        sectorCode: 'SPECTRAL-03 // BELFRY',
        plaqueTranscription:
          'WHITECHAPEL FOUNDRY BELL #6712. EVP AUDIO LOG: "THE LANTERN HARNESS HUNG FROM PULLEY HOOK B."',
        observationPrompt: 'Enter the 4-digit foundry bell mark on the corner plaque.',
        signalHint: 'Foundry bell number: 6-7-1-2.',
        compassBearingTarget: 120,
        audioMorseText: 'EVP CARRIER 6712 PULLEY RIGGED IN BELFRY',
      },
      'wp-pg4': {
        waypointId: 'wp-pg4',
        sectorCode: 'SPECTRAL-04 // ALTAR',
        plaqueTranscription:
          'SOLSTICE SUNDIAL ALTAR — WARD INDEX 0955. BOOTPRINT IN ECTOPLASM WAX MATCHES SIZE-10 HOBNAIL SOLE.',
        observationPrompt: 'Read the 4-digit ward index carved into the marble base.',
        signalHint: 'Altar ward index: 0-9-5-5.',
        compassBearingTarget: 198,
      },
    },
    clues: [
      {
        id: 'clue-pg1',
        waypointId: 'wp-pg1',
        title: 'Crypt Skeleton Key Impression',
        evidenceType: 'Physical',
        narrativeExcerpt:
          'Fresh candle wax inside the cloister keyhole proves the "apparition" unlocked the iron crypt gate from the outside—eliminating non-physical folklore and daytime tour guides.',
        targetEliminationRule: {
          attributeToClear: 'No After-Hours Crypt Gate Key',
          suspectIdsToEliminate: ['sus-pg2', 'sus-pg3', 'sus-pg7'],
        },
      },
      {
        id: 'clue-pg2',
        waypointId: 'wp-pg2',
        title: 'Cryogenic Mist Valve Receipt',
        evidenceType: 'Document',
        narrativeExcerpt:
          'A crumpled theater-supply invoice at 4320 Hz links the cold spots to a portable CO2 fogger—ruling out acoustic researchers who carry no cryogenic gear.',
        targetEliminationRule: {
          attributeToClear: 'No Portable Cold-Mist / CO2 Rig',
          suspectIdsToEliminate: ['sus-pg4', 'sus-pg8'],
        },
      },
      {
        id: 'clue-pg3',
        waypointId: 'wp-pg3',
        title: '6712 Hz EVP Ultrasonic Loop',
        evidenceType: 'Audio',
        narrativeExcerpt:
          'Spectral playback isolates a concealed directional speaker broadcasting sub-audible dread tones from the belfry—beyond the gear of traditional bell-ringers.',
        targetEliminationRule: {
          attributeToClear: 'No Ultrasonic EVP Transmitter',
          suspectIdsToEliminate: ['sus-pg5', 'sus-pg9'],
        },
      },
      {
        id: 'clue-pg4',
        waypointId: 'wp-pg4',
        title: 'Phosphorescent Ectoplasm Residue',
        evidenceType: 'Cipher',
        narrativeExcerpt:
          'Chemical swabbing reveals theatrical luminol mixed with antique lantern oil—used exclusively by stage spiritualists, not municipal surveyors.',
        targetEliminationRule: {
          attributeToClear: 'No Theatrical Luminol / Séance Kit',
          suspectIdsToEliminate: ['sus-pg6', 'sus-pg10'],
        },
      },
    ],
    suspects: [
      {
        id: 'sus-pg1',
        alias: 'The Bellman of Piccadilly',
        title: '1898 Station Watchman — Master Ghost',
        backstory:
          'Former Victorian station watchman who vanished in the 1898 fog. His spectral lantern now flickers along Station Approach, luring travelers toward the rift.',
        isGuilty: true,
        status: 'Active',
      },
      {
        id: 'sus-pg2',
        alias: 'Lord Aurelius of St Ann’s',
        title: '18th-Century Nobleman Specter',
        backstory:
          'Restless 18th-century nobleman whose spirit haunts St Ann’s Square with a glowing spectral phial, luring curious passersby toward his unmarked grave.',
        isGuilty: false,
        status: 'Active',
      },
      {
        id: 'sus-pg3',
        alias: 'The Cipher Weaver',
        title: 'Sackville Gardens Wartime Code-Clerk',
        backstory:
          'Wartime code-clerk whose spirit haunts Sackville Gardens, twisting carved inscriptions into ghostly riddles that jam every investigator’s compass.',
        isGuilty: false,
        status: 'Active',
      },
      {
        id: 'sus-pg4',
        alias: 'The Canal Wraith',
        title: 'Medlock Viaduct Apparition',
        backstory:
          'Mournful apparition born from the old Medlock viaduct arches. Thick river mist rises wherever it drifts, masking the trail of newly released spirits.',
        isGuilty: false,
        status: 'Active',
      },
      {
        id: 'sus-pg5',
        alias: 'The Apothecary Shade',
        title: '1908 Granby Row Herbalist',
        backstory:
          '1908 Granby Row herbalist whose spirit brews eerie phosphorescent vapors, leaving glowing footprints around Manchester’s oldest monuments.',
        isGuilty: false,
        status: 'Active',
      },
      {
        id: 'sus-pg6',
        alias: 'The Iron Bailiff',
        title: '1819 Peter Street Cavalry Phantom',
        backstory:
          'Ruthless 1819 cavalry phantom who patrols Peter Street at midnight, guarding the spectral seals with the echo of phantom hoofbeats.',
        isGuilty: false,
        status: 'Active',
      },
      {
        id: 'sus-pg7',
        alias: 'The Clockwork Poltergeist',
        title: 'Obsessed Victorian Rooftop Inventor',
        backstory:
          'Possesses rooftop weathervanes and streetlights across the Civic Quarter, but cannot unlock the iron crypt gate.',
        isGuilty: false,
        status: 'Active',
      },
      {
        id: 'sus-pg8',
        alias: 'The Silent Verger',
        title: '15th-Century Cathedral Caretaker',
        backstory:
          'Glides through medieval stonework locking ancient doors, with zero cryogenic cold-mist gear.',
        isGuilty: false,
        status: 'Active',
      },
      {
        id: 'sus-pg9',
        alias: 'The Velvet Mimic',
        title: 'King Street Theatre Shape-Shifter',
        backstory:
          'Wears the faces of passersby to spread false sightings, lacking any ultrasonic EVP transmitter.',
        isGuilty: false,
        status: 'Active',
      },
      {
        id: 'sus-pg10',
        alias: 'The Foundry Spectre',
        title: 'Industrial Tunnel Furnace Spirit',
        backstory:
          'Scorches physical clues to ash from subterranean tunnels, leaving no theatrical luminol séance residue.',
        isGuilty: false,
        status: 'Active',
      },
    ],
    suspectMeta: {
      'sus-pg1': {
        suspectId: 'sus-pg1',
        realName: 'Corvus Thorne',
        clearanceLevel: 'TOUR OPERATOR',
        knownTraits: ['Crypt Key', 'CO2 Fogger', 'Ultrasonic EVP', 'Luminol Séance Kit'],
        alibiSummary: 'Claims he ended his midnight tour at 23:30.',
        avatarCode: 'CT',
        portraitImage: '/suspects/sus-pg1.svg',
      },
      'sus-pg2': {
        suspectId: 'sus-pg2',
        realName: 'Unknown Entity',
        clearanceLevel: 'FOLKLORE',
        knownTraits: ['No Physical Key', '1680s Myth'],
        alibiSummary: 'Supposedly tethered to the 1684 fire.',
        avatarCode: 'GF',
        portraitImage: '/suspects/sus-pg2.svg',
      },
      'sus-pg3': {
        suspectId: 'sus-pg3',
        realName: 'Miriam Vance',
        clearanceLevel: 'DAY DOCENT',
        knownTraits: ['Daytime Only', 'No Night Key'],
        alibiSummary: 'Logged out at 16:30.',
        avatarCode: 'MV',
        portraitImage: '/suspects/sus-pg3.svg',
      },
      'sus-pg4': {
        suspectId: 'sus-pg4',
        realName: 'Leo Park',
        clearanceLevel: 'PODCASTER',
        knownTraits: ['Crypt Access', 'No CO2 Fogger', 'EVP Mic'],
        alibiSummary: 'Recording outside north wall.',
        avatarCode: 'LP',
        portraitImage: '/suspects/sus-pg4.svg',
      },
      'sus-pg5': {
        suspectId: 'sus-pg5',
        realName: 'Barnaby Locke',
        clearanceLevel: 'CARETAKER',
        knownTraits: ['Crypt Key', 'Dry-Ice Props', 'No Ultrasonic Rig'],
        alibiSummary: 'Oiling belfry gears.',
        avatarCode: 'BL',
        portraitImage: '/suspects/sus-pg5.svg',
      },
      'sus-pg6': {
        suspectId: 'sus-pg6',
        realName: 'Dr. Helena Cross',
        clearanceLevel: 'GEOPHYSICS',
        knownTraits: ['Crypt Key', 'Tracer Gas', 'Ultrasonic Array', 'No Luminol Kit'],
        alibiSummary: 'Measuring foundation subsidence.',
        avatarCode: 'HC',
        portraitImage: '/suspects/sus-pg6.svg',
      },
      'sus-pg7': {
        suspectId: 'sus-pg7',
        realName: 'Clockwork Poltergeist',
        clearanceLevel: 'ROOFTOP ANOMALY',
        knownTraits: ['Weathervane Signals', 'No Crypt Key'],
        alibiSummary: 'Spinning Civic Quarter vanes.',
        avatarCode: 'CP',
        portraitImage: '/suspects/sus-pg7.svg',
      },
      'sus-pg8': {
        suspectId: 'sus-pg8',
        realName: 'The Silent Verger',
        clearanceLevel: 'MEDIEVAL STONE',
        knownTraits: ['Ancient Keys', 'No Cold-Mist Rig'],
        alibiSummary: 'Gliding through Cathedral arches.',
        avatarCode: 'SV',
        portraitImage: '/suspects/sus-pg8.svg',
      },
      'sus-pg9': {
        suspectId: 'sus-pg9',
        realName: 'The Velvet Mimic',
        clearanceLevel: 'KING ST STAGE',
        knownTraits: ['False Sightings', 'No Ultrasonic Rig'],
        alibiSummary: 'Shifting faces near King Street.',
        avatarCode: 'VM',
        portraitImage: '/suspects/sus-pg9.svg',
      },
      'sus-pg10': {
        suspectId: 'sus-pg10',
        realName: 'The Foundry Spectre',
        clearanceLevel: 'SUB-TUNNELS',
        knownTraits: ['Furnace Ash', 'No Luminol Kit'],
        alibiSummary: 'Stoking subterranean rifts.',
        avatarCode: 'FS',
        portraitImage: '/suspects/sus-pg10.svg',
      },
    },
  },

  'Espionage & Cold War Thriller': {
    mode: 'Espionage & Cold War Thriller',
    caseCode: 'MI5-MCR-1963',
    title: 'Web of Deception',
    subtitle: 'Manchester Dead Drops & The Insider Leak',
    districtName: 'Manchester Industrial Alleys & Modern Grid',
    coverImage: '/covers/espionage-thriller.jpg',
    accentHex: '#38BDF8',
    briefing:
      'The rain-slicked streets keep their secrets, and tonight, every shadow hides a watcher. Somewhere between coded dead drops and whispered frequencies, a critical breach has shattered the network. From the fog-drenched alleys of Manchester’s old industrial heart to the neon-lit corridors of the modern grid, the clock is ticking: the leak isn’t coming from the outside—it’s coming from within. Expose the traitor before the countdown hits zero.',
    resolutionSummary:
      'The Spymaster orchestrated the network breach from within—coordinating diplomatic pouch drops, Minox film strips, and one-time pad frequencies across Manchester’s compromised safe houses.',
    defaultOrigin: { lat: 53.4783, lng: -2.2435 },
    waypoints: [
      {
        id: 'wp-es1',
        name: 'Embassy Kiosk Dead Drop',
        coordinates: { lat: 51.4826, lng: -0.0073 },
        geofenceRadiusMeters: 15,
        targetDescription:
          'Inspect the cast-iron postbox opposite the consulate corner. Read the 4-digit diplomatic district postal code.',
        clueId: 'clue-es1',
        deadDropCode: '1963',
      },
      {
        id: 'wp-es2',
        name: 'Canal Lock Bridge',
        coordinates: { lat: 51.4833, lng: -0.0085 },
        geofenceRadiusMeters: 15,
        targetDescription:
          'Check the steel depth plate bolted to the canal lock gate. Enter the 4-digit sector boundary marker.',
        clueId: 'clue-es2',
        deadDropCode: '5014',
      },
      {
        id: 'wp-es3',
        name: 'Shortwave Relay Rooftop',
        coordinates: { lat: 51.4819, lng: -0.0061 },
        geofenceRadiusMeters: 15,
        targetDescription:
          'Aim the compass reticle toward the antenna mast plaque. Extract the 4-digit numbers-station kHz frequency.',
        clueId: 'clue-es3',
        deadDropCode: '7720',
      },
      {
        id: 'wp-es4',
        name: 'Border Crossing Guardhouse',
        coordinates: { lat: 51.4809, lng: -0.0076 },
        geofenceRadiusMeters: 15,
        targetDescription:
          'Stand beside the checkpoint bollard. Enter the 4-digit Sector Pass B clearance stamp.',
        clueId: 'clue-es4',
        deadDropCode: '4891',
      },
    ],
    fieldIntel: {
      'wp-es1': {
        waypointId: 'wp-es1',
        sectorCode: 'SECTOR-01 // EMBASSY',
        plaqueTranscription:
          'DIPLOMATIC POSTAL DROP — ZONE 1963. ENVELOPE SEALED WITH MINOX 8X11MM FILM STRIP.',
        observationPrompt: 'Enter the 4-digit diplomatic postal drop code.',
        signalHint: 'Diplomatic postal code on box: 1-9-6-3.',
        compassBearingTarget: 36,
      },
      'wp-es2': {
        waypointId: 'wp-es2',
        sectorCode: 'SECTOR-02 // CANAL',
        plaqueTranscription:
          'CANAL LOCK BOUNDARY #5014. DIPLOMATIC POUCH EXEMPTED FROM CUSTOMS INSPECTION AT 20:00.',
        observationPrompt: 'Enter the 4-digit canal lock boundary marker.',
        signalHint: 'Canal boundary plate: 5-0-1-4.',
        compassBearingTarget: 315,
      },
      'wp-es3': {
        waypointId: 'wp-es3',
        sectorCode: 'SECTOR-03 // RELAY',
        plaqueTranscription:
          'NUMBERS STATION "LINCOLNSHIRE POACHER" — CARRIER 7720 KHZ. ENCRYPTED ONE-TIME PAD BURST.',
        observationPrompt: 'Extract the 4-digit shortwave carrier frequency.',
        signalHint: 'Shortwave carrier in kHz: 7-7-2-0.',
        compassBearingTarget: 112,
        audioMorseText: 'SPARROW CONFIRMED 7720 KHZ ONE TIME PAD',
      },
      'wp-es4': {
        waypointId: 'wp-es4',
        sectorCode: 'SECTOR-04 // CHECKPOINT',
        plaqueTranscription:
          'CHECKPOINT ZERO TRANSIT LOG — SECTOR PASS B #4891. ONLY CULTURAL ATTACHÉS CLEARED FOR NIGHT CROSSING.',
        observationPrompt: 'Enter the 4-digit Sector Pass B clearance stamp.',
        signalHint: 'Checkpoint Pass B stamp: 4-8-9-1.',
        compassBearingTarget: 210,
      },
    },
    clues: [
      {
        id: 'clue-es1',
        waypointId: 'wp-es1',
        title: 'Minox 8×11mm Film Negative',
        evidenceType: 'Physical',
        narrativeExcerpt:
          'Micro-perforations on the dropped strip come from a sub-miniature Minox spy camera—ruling out embassy chauffeurs and press photographers using standard 35mm SLRs.',
        targetEliminationRule: {
          attributeToClear: 'No Minox Sub-Miniature Camera',
          suspectIdsToEliminate: ['sus-es2', 'sus-es3', 'sus-es7'],
        },
      },
      {
        id: 'clue-es2',
        waypointId: 'wp-es2',
        title: 'Diplomatic Pouch Customs Waiver',
        evidenceType: 'Document',
        narrativeExcerpt:
          'Canal checkpoint logs confirm the microfilm bypassed baggage search inside a sealed diplomatic pouch—impossible for freelance smugglers.',
        targetEliminationRule: {
          attributeToClear: 'No Diplomatic Pouch Immunity',
          suspectIdsToEliminate: ['sus-es4', 'sus-es8'],
        },
      },
      {
        id: 'clue-es3',
        waypointId: 'wp-es3',
        title: '7720 kHz One-Time Pad Broadcast',
        evidenceType: 'Audio',
        narrativeExcerpt:
          'Signal triangulation caught a five-group numbers burst sent on 7720 kHz using a Soviet-bloc one-time pad—eliminating Western trade attachés.',
        targetEliminationRule: {
          attributeToClear: 'No Shortwave One-Time Pad Key',
          suspectIdsToEliminate: ['sus-es5', 'sus-es9'],
        },
      },
      {
        id: 'clue-es4',
        waypointId: 'wp-es4',
        title: 'Sector Pass B Border Stamp',
        evidenceType: 'Cipher',
        narrativeExcerpt:
          'Gatehouse carbon receipts show the mole crossed at 22:05 on Sector Pass B—ruling out junior clerks restricted to Zone A.',
        targetEliminationRule: {
          attributeToClear: 'Restricted to Zone A (No Sector Pass B)',
          suspectIdsToEliminate: ['sus-es6', 'sus-es10'],
        },
      },
    ],
    suspects: [
      {
        id: 'sus-es1',
        alias: 'The Spymaster',
        title: 'Target 01 — Shadow Network Architect',
        backstory:
          'Mastermind pulling the strings from the shadows, orchestrating the network breach with diplomatic pouch immunity, Minox film strips, and Sector Pass B clearance.',
        isGuilty: true,
        status: 'Active',
      },
      {
        id: 'sus-es2',
        alias: 'Sir Lionel',
        title: 'Target 02 — High-Society Front Financier',
        backstory:
          'Disgraced aristocrat funding covert operations through high-society front companies, without direct field photographic gear.',
        isGuilty: false,
        status: 'Active',
      },
      {
        id: 'sus-es3',
        alias: 'Code-Breaker',
        title: 'Target 03 — Rogue State Cryptographer',
        backstory:
          'Former cryptographer who sells decrypted state secrets to the highest bidder, working strictly with paper ciphers rather than Minox cameras.',
        isGuilty: false,
        status: 'Active',
      },
      {
        id: 'sus-es4',
        alias: 'Cyber-Shadow',
        title: 'Target 04 — Surveillance Grid Hacker',
        backstory:
          'Ghost-like hacker capable of hijacking citywide surveillance grids without a trace, operating outside diplomatic pouch channels.',
        isGuilty: false,
        status: 'Active',
      },
      {
        id: 'sus-es5',
        alias: 'The Chemist',
        title: 'Target 05 — Covert Countermeasures Scientist',
        backstory:
          'Rogue scientist engineering untraceable toxins and chemical countermeasures, lacking Soviet shortwave one-time pad keys.',
        isGuilty: false,
        status: 'Active',
      },
      {
        id: 'sus-es6',
        alias: 'The Enforcer',
        title: 'Target 06 — Safe House Operative',
        backstory:
          'Ruthless operative tasked with silencing informants and guarding safe houses, restricted to Zone A.',
        isGuilty: false,
        status: 'Active',
      },
      {
        id: 'sus-es7',
        alias: 'Dr. Icarus',
        title: 'Target 07 — Aerial Surveillance Inventor',
        backstory:
          'Obsessed inventor specializing in experimental drones and aerial surveillance—never carries a handheld Minox camera.',
        isGuilty: false,
        status: 'Active',
      },
      {
        id: 'sus-es8',
        alias: 'Silent Strike',
        title: 'Target 08 — Biometric Lock Infiltrator',
        backstory:
          'Precision infiltrator who bypasses biometric locks before alarms sound, holding zero diplomatic pouch immunity.',
        isGuilty: false,
        status: 'Active',
      },
      {
        id: 'sus-es9',
        alias: 'The Phantom',
        title: 'Target 09 — Master of Disguise',
        backstory:
          'Slips past checkpoints using forged identities and clearances, without a Soviet shortwave one-time pad.',
        isGuilty: false,
        status: 'Active',
      },
      {
        id: 'sus-es10',
        alias: 'The Smelter',
        title: 'Target 10 — Underground Route Saboteur',
        backstory:
          'Industrial saboteur who destroys physical evidence and controls underground routes, lacking Sector Pass B.',
        isGuilty: false,
        status: 'Active',
      },
    ],
    suspectMeta: {
      'sus-es1': {
        suspectId: 'sus-es1',
        realName: 'Viktor Kroll',
        clearanceLevel: 'ATTACHÉ // PASS B',
        knownTraits: ['Minox Camera', 'Diplomatic Pouch', 'One-Time Pad', 'Sector Pass B'],
        alibiSummary: 'Claims he attended an opera gala in Zone B.',
        avatarCode: 'VK',
        portraitImage: '/suspects/sus-es1.svg',
      },
      'sus-es2': {
        suspectId: 'sus-es2',
        realName: 'Hans Becker',
        clearanceLevel: 'MOTOR POOL',
        knownTraits: ['No Camera', 'Sector Pass B'],
        alibiSummary: 'Idling outside the consulate.',
        avatarCode: 'HB',
        portraitImage: '/suspects/sus-es2.svg',
      },
      'sus-es3': {
        suspectId: 'sus-es3',
        realName: 'Julian Croft',
        clearanceLevel: 'PRESS CORPS',
        knownTraits: ['35mm Leica Only', 'No Minox'],
        alibiSummary: 'Developing film at Press Club.',
        avatarCode: 'JC',
        portraitImage: '/suspects/sus-es3.svg',
      },
      'sus-es4': {
        suspectId: 'sus-es4',
        realName: 'Lukas Novak',
        clearanceLevel: 'CIVILIAN BARGE',
        knownTraits: ['Minox Camera', 'No Diplomatic Pouch'],
        alibiSummary: 'Moored at Lock 4.',
        avatarCode: 'LN',
        portraitImage: '/suspects/sus-es4.svg',
      },
      'sus-es5': {
        suspectId: 'sus-es5',
        realName: 'Claire Beaumont',
        clearanceLevel: 'TRADE MISSION',
        knownTraits: ['Minox Camera', 'Diplomatic Pouch', 'No One-Time Pad'],
        alibiSummary: 'Drafting tariff cables.',
        avatarCode: 'CB',
        portraitImage: '/suspects/sus-es5.svg',
      },
      'sus-es6': {
        suspectId: 'sus-es6',
        realName: 'Sergei Volkov',
        clearanceLevel: 'ZONE A CLERK',
        knownTraits: ['Minox Camera', 'Diplomatic Pouch', 'One-Time Pad', 'Zone A Only'],
        alibiSummary: 'Filing cables in Consulate basement.',
        avatarCode: 'SV',
        portraitImage: '/suspects/sus-es6.svg',
      },
      'sus-es7': {
        suspectId: 'sus-es7',
        realName: 'Dr. Icarus',
        clearanceLevel: 'DRONE RECON',
        knownTraits: ['Aerial Drones', 'No Minox Camera'],
        alibiSummary: 'Calibrating rooftop transmitters.',
        avatarCode: 'DI',
        portraitImage: '/suspects/sus-es7.svg',
      },
      'sus-es8': {
        suspectId: 'sus-es8',
        realName: 'Silent Strike',
        clearanceLevel: 'INFILTRATOR',
        knownTraits: ['Biometric Bypass', 'No Diplomatic Pouch'],
        alibiSummary: 'Testing perimeter sensors.',
        avatarCode: 'SS',
        portraitImage: '/suspects/sus-es8.svg',
      },
      'sus-es9': {
        suspectId: 'sus-es9',
        realName: 'The Phantom',
        clearanceLevel: 'DISGUISE OPS',
        knownTraits: ['Forged IDs', 'No One-Time Pad'],
        alibiSummary: 'Crossing Sector checkpoint.',
        avatarCode: 'TP',
        portraitImage: '/suspects/sus-es9.svg',
      },
      'sus-es10': {
        suspectId: 'sus-es10',
        realName: 'The Smelter',
        clearanceLevel: 'SUB-ROUTES',
        knownTraits: ['Underground Tunnels', 'Zone A Only'],
        alibiSummary: 'Inside canal culvert.',
        avatarCode: 'TS',
        portraitImage: '/suspects/sus-es10.svg',
      },
    },
  },

  'Treasure Hunt & Cryptic Heist': {
    mode: 'Treasure Hunt & Cryptic Heist',
    caseCode: 'HEIST-MCR-VAULT',
    title: 'The Manchester Cipher Heist',
    subtitle: 'Stolen Guild Master Key & Cobblestone Vault',
    districtName: 'Piccadilly to Medieval Quarter Vault Trail',
    coverImage: '/covers/treasure-heist.jpg',
    accentHex: '#F59E0B',
    briefing:
      'Beneath Manchester’s rain-slicked cobblestones lies a vault no lockpick can open—and tonight, someone has stolen the master key. Under cover of darkness, a notorious crew of thieves cracked the first seal and scattered coded dead drops across the city. Decode the stone and brass inscriptions before the final getaway train departs.',
    resolutionSummary:
      'The Spymaster ("Mastermind") split the vault combination across Manchester’s landmarks using a Guild master key, salvage charter, astrolabe cipher, and Antwerp assay stamp.',
    defaultOrigin: { lat: 53.4783, lng: -2.2435 },
    waypoints: [
      {
        id: 'wp-th1',
        name: 'Guildhall Lion Gate',
        coordinates: { lat: 51.4826, lng: -0.0073 },
        geofenceRadiusMeters: 15,
        targetDescription:
          'Count the gilded teeth and read the 4-digit Guild Charter year cast beneath the stone lion.',
        clueId: 'clue-th1',
        deadDropCode: '1742',
      },
      {
        id: 'wp-th2',
        name: 'Drydock Salvage Capstan',
        coordinates: { lat: 51.4833, lng: -0.0085 },
        geofenceRadiusMeters: 15,
        targetDescription:
          'Inspect the iron mooring capstan. Combine the fathom depth (08) and slipway bay (15) into a 4-digit code.',
        clueId: 'clue-th2',
        deadDropCode: '0815',
      },
      {
        id: 'wp-th3',
        name: 'Clocktower Astrolabe',
        coordinates: { lat: 51.4819, lng: -0.0061 },
        geofenceRadiusMeters: 15,
        targetDescription:
          'Sight the brass zodiac ring on the clocktower plinth. Enter the 4-digit chime resonance code.',
        clueId: 'clue-th3',
        deadDropCode: '3390',
      },
      {
        id: 'wp-th4',
        name: 'Royal Assay Obelisk',
        coordinates: { lat: 51.4809, lng: -0.0076 },
        geofenceRadiusMeters: 15,
        targetDescription:
          'Examine the bullion purity stamp on the obelisk base. Enter the 4-digit 999.9 assay index.',
        clueId: 'clue-th4',
        deadDropCode: '9994',
      },
    ],
    fieldIntel: {
      'wp-th1': {
        waypointId: 'wp-th1',
        sectorCode: 'VAULT-01 // LION GATE',
        plaqueTranscription:
          'WORSHIPFUL GUILD OF ASSAYERS — CHARTERED 1742. TUMBLER LOCK OPENED WITHOUT FORCE.',
        observationPrompt: 'Enter the 4-digit Guild Charter year.',
        signalHint: 'Guild Charter year: 1-7-4-2.',
        compassBearingTarget: 44,
      },
      'wp-th2': {
        waypointId: 'wp-th2',
        sectorCode: 'VAULT-02 // CAPSTAN',
        plaqueTranscription:
          'SALVAGE SLIPWAY — DEPTH 08 FATHOMS, BAY 15. DIVING-BELL HOIST LOGGED AT MIDNIGHT.',
        observationPrompt: 'Combine fathom depth (08) and slipway bay (15).',
        signalHint: 'Depth + Bay → 0-8-1-5.',
        compassBearingTarget: 309,
      },
      'wp-th3': {
        waypointId: 'wp-th3',
        sectorCode: 'VAULT-03 // ASTROLABE',
        plaqueTranscription:
          'ASTRONOMICAL CHIME SEQUENCE 3390 — RELEASES THE HIDDEN COMPASS DIAL INSIDE THE TREASURE MAP.',
        observationPrompt: 'Enter the 4-digit chime resonance code.',
        signalHint: 'Astrolabe chime code: 3-3-9-0.',
        compassBearingTarget: 124,
        audioMorseText: 'CHIME 3390 COMPASS LOCK RELEASED',
      },
      'wp-th4': {
        waypointId: 'wp-th4',
        sectorCode: 'VAULT-04 // ASSAY',
        plaqueTranscription:
          'SOVEREIGN BULLION ASSAY MARK #9994. SMELTED WITH ANTWERP GOLD-TESTER FLUX.',
        observationPrompt: 'Enter the 4-digit bullion assay mark.',
        signalHint: 'Bullion assay mark: 9-9-9-4.',
        compassBearingTarget: 202,
      },
    },
    clues: [
      {
        id: 'clue-th1',
        waypointId: 'wp-th1',
        title: 'Unforced Chubb Tumbler Pin',
        evidenceType: 'Physical',
        narrativeExcerpt:
          'The Guildhall vault shows zero drill marks—someone used an original Guild master key, clearing street pickpockets and dockyard brawlers.',
        targetEliminationRule: {
          attributeToClear: 'No Guildhall Master Key Access',
          suspectIdsToEliminate: ['sus-th2', 'sus-th3', 'sus-th7'],
        },
      },
      {
        id: 'clue-th2',
        waypointId: 'wp-th2',
        title: 'Slipway 15 Salvage Charter',
        evidenceType: 'Document',
        narrativeExcerpt:
          'Harbor customs stamped a midnight diving-bell permit to hide the chest underwater—ruling out landlocked antique dealers.',
        targetEliminationRule: {
          attributeToClear: 'No Maritime Salvage / Diving-Bell Charter',
          suspectIdsToEliminate: ['sus-th4', 'sus-th8'],
        },
      },
      {
        id: 'clue-th3',
        waypointId: 'wp-th3',
        title: '3390 Clocktower Chime Cipher',
        evidenceType: 'Audio',
        narrativeExcerpt:
          'The vault’s secondary acoustic lock responds only to a 3390 astrolabe harmonic—unknown to brute-force safe crackers.',
        targetEliminationRule: {
          attributeToClear: 'No Astrolabe Harmonic Knowledge',
          suspectIdsToEliminate: ['sus-th5', 'sus-th9'],
        },
      },
      {
        id: 'clue-th4',
        waypointId: 'wp-th4',
        title: 'Antwerp Assay Flux Stamp',
        evidenceType: 'Cipher',
        narrativeExcerpt:
          'Wax seals left on the obelisk bear a rare Antwerp goldsmithing stamp—eliminating pure horologists who never touch bullion.',
        targetEliminationRule: {
          attributeToClear: 'No Gold Assaying / Smelting Tools',
          suspectIdsToEliminate: ['sus-th6', 'sus-th10'],
        },
      },
    ],
    suspects: [
      {
        id: 'sus-th1',
        alias: 'The Spymaster',
        title: 'Target 01 — Vault Heist Mastermind',
        backstory:
          'Mastermind who planned the museum vault heist, splitting the master combination across Manchester ciphers while holding the Guild master key and assay stamp.',
        isGuilty: true,
        status: 'Active',
      },
      {
        id: 'sus-th2',
        alias: 'Sir Lionel',
        title: 'Target 02 — Disgraced Relic Collector',
        backstory:
          'Disgraced collector bankrolling the heist to add stolen Manchester relics to his private subterranean vault, with no Guildhall key.',
        isGuilty: false,
        status: 'Active',
      },
      {
        id: 'sus-th3',
        alias: 'Code-Breaker',
        title: 'Target 03 — Rogue Cryptographer',
        backstory:
          'Rogue cryptographer who forged the riddle trail and encrypted the vault’s final lock without physical key access.',
        isGuilty: false,
        status: 'Active',
      },
      {
        id: 'sus-th4',
        alias: 'Cyber-Shadow',
        title: 'Target 04 — Laser Grid Saboteur',
        backstory:
          'Digital thief who disabled the gallery’s laser grid and rerouted city cameras, lacking a maritime salvage charter.',
        isGuilty: false,
        status: 'Active',
      },
      {
        id: 'sus-th5',
        alias: 'The Chemist',
        title: 'Target 05 — Alchemical Specialist',
        backstory:
          'Alchemical specialist who used custom acid compounds to lift wax seals, unfamiliar with astrolabe chime harmonics.',
        isGuilty: false,
        status: 'Active',
      },
      {
        id: 'sus-th6',
        alias: 'Silent Strike',
        title: 'Target 06 — Skylight Cat Burglar',
        backstory:
          'Acrobatic cat burglar who scaled the skylight and cracked the inner safe, carrying no gold assaying tools.',
        isGuilty: false,
        status: 'Active',
      },
      {
        id: 'sus-th7',
        alias: 'The Enforcer',
        title: 'Target 07 — Loot Guard & Muscle',
        backstory:
          'Muscle of the crew tasked with guarding the stolen loot, lacking any Guildhall master key.',
        isGuilty: false,
        status: 'Active',
      },
      {
        id: 'sus-th8',
        alias: 'Dr. Icarus',
        title: 'Target 08 — Micro-Drone Gadgeteer',
        backstory:
          'Deployed silent micro-drones to scout rooftop escapes and drop decoy clues, with no maritime salvage charter.',
        isGuilty: false,
        status: 'Active',
      },
      {
        id: 'sus-th9',
        alias: 'The Phantom',
        title: 'Target 09 — Counterfeit Curator',
        backstory:
          'Posed as a night curator to swap priceless relics with counterfeit replicas, unfamiliar with astrolabe chime harmonics.',
        isGuilty: false,
        status: 'Active',
      },
      {
        id: 'sus-th10',
        alias: 'The Smelter',
        title: 'Target 10 — Sewer & Canal Smuggler',
        backstory:
          'Mapped Victorian sewers and underground canals to smuggle treasure out of reach, with no Antwerp assaying tools.',
        isGuilty: false,
        status: 'Active',
      },
    ],
    suspectMeta: {
      'sus-th1': {
        suspectId: 'sus-th1',
        realName: 'Silas Rook',
        clearanceLevel: 'MASTER VAULTSMITH',
        knownTraits: ['Guild Master Key', 'Salvage Charter', 'Astrolabe Cipher', 'Assay Stamp'],
        alibiSummary: 'Claims he was re-keying Mint Lane doors.',
        avatarCode: 'SR',
        portraitImage: '/suspects/sus-th1.svg',
      },
      'sus-th2': {
        suspectId: 'sus-th2',
        realName: 'Jack Mercer',
        clearanceLevel: 'STREET THIEF',
        knownTraits: ['No Guild Key'],
        alibiSummary: 'Spotted at Tavern Row.',
        avatarCode: 'JM',
        portraitImage: '/suspects/sus-th2.svg',
      },
      'sus-th3': {
        suspectId: 'sus-th3',
        realName: 'Callum Trent',
        clearanceLevel: 'WHARF CREW',
        knownTraits: ['No Guild Key', 'Stevedore Hook'],
        alibiSummary: 'Unloading Baltic timber.',
        avatarCode: 'CT',
        portraitImage: '/suspects/sus-th3.svg',
      },
      'sus-th4': {
        suspectId: 'sus-th4',
        realName: 'Madame Vesper',
        clearanceLevel: 'ANTIQUE FENCE',
        knownTraits: ['Guild Key Copy', 'No Salvage Charter'],
        alibiSummary: 'Closing shop at 19:00.',
        avatarCode: 'MV',
        portraitImage: '/suspects/sus-th4.svg',
      },
      'sus-th5': {
        suspectId: 'sus-th5',
        realName: 'Enzo Moretti',
        clearanceLevel: 'EXCAVATOR',
        knownTraits: ['Guild Key', 'Salvage Skiff', 'No Astrolabe Skill'],
        alibiSummary: 'Clearing sewer culverts.',
        avatarCode: 'EM',
        portraitImage: '/suspects/sus-th5.svg',
      },
      'sus-th6': {
        suspectId: 'sus-th6',
        realName: 'Alistair Wren',
        clearanceLevel: 'HOROLOGIST',
        knownTraits: ['Guild Key', 'Salvage Skiff', 'Astrolabe Cipher', 'No Assay Tools'],
        alibiSummary: 'Winding Clocktower weights.',
        avatarCode: 'AW',
        portraitImage: '/suspects/sus-th6.svg',
      },
      'sus-th7': {
        suspectId: 'sus-th7',
        realName: 'The Enforcer',
        clearanceLevel: 'CREW MUSCLE',
        knownTraits: ['Vault Guard', 'No Guild Key'],
        alibiSummary: 'Guarding getaway carriage.',
        avatarCode: 'TE',
        portraitImage: '/suspects/sus-th7.svg',
      },
      'sus-th8': {
        suspectId: 'sus-th8',
        realName: 'Dr. Icarus',
        clearanceLevel: 'GADGETEER',
        knownTraits: ['Micro-Drones', 'No Salvage Charter'],
        alibiSummary: 'Scouting rooftop escapes.',
        avatarCode: 'DI',
        portraitImage: '/suspects/sus-th8.svg',
      },
      'sus-th9': {
        suspectId: 'sus-th9',
        realName: 'The Phantom',
        clearanceLevel: 'FORGER',
        knownTraits: ['Relic Replicas', 'No Astrolabe Skill'],
        alibiSummary: 'Swapping display cases.',
        avatarCode: 'TP',
        portraitImage: '/suspects/sus-th9.svg',
      },
      'sus-th10': {
        suspectId: 'sus-th10',
        realName: 'The Smelter',
        clearanceLevel: 'SEWER ROUTES',
        knownTraits: ['Victorian Sewers', 'No Assay Tools'],
        alibiSummary: 'Waiting in canal culvert.',
        avatarCode: 'TS',
        portraitImage: '/suspects/sus-th10.svg',
      },
    },
  },

  'Sci-Fi Survival & Outbreak': {
    mode: 'Sci-Fi Survival & Outbreak',
    caseCode: 'HELIX9-MCR-0214',
    title: 'Protocol Zero: Manchester Outbreak',
    subtitle: 'Helix-9 Bio-Grid Lockdown & Antidote Synthesis',
    districtName: 'Piccadilly Containment Lab 4 & Quarantined Grid',
    coverImage: '/covers/scifi-outbreak.jpg',
    accentHex: '#34D399',
    briefing:
      'At 02:14 hours, a synthetic pathogen—Helix-9—breached Containment Lab 4 beneath Piccadilly. Within hours, the city’s automated bio-grid locked down, trapping survivors inside a labyrinth of contaminated zones and failing airlocks. Ten rogue operatives of the Helix Syndicate are scattering across Manchester. Crack each landmark bio-lock, isolate Patient Zero, and synthesize the cure before zero hour.',
    resolutionSummary:
      'Vector Prime engineered the Helix-9 outbreak beneath Piccadilly—using BSL-4 bio-containment clearance, cryo-transport rigs, and the Level-7 Antidote Root Token.',
    defaultOrigin: { lat: 53.4783, lng: -2.2435 },
    waypoints: [
      {
        id: 'wp-sf1',
        name: 'Quarantine Airlock Gate',
        coordinates: { lat: 51.4826, lng: -0.0073 },
        geofenceRadiusMeters: 15,
        targetDescription:
          'Scan the yellow bio-hazard pylon at the perimeter gate. Enter the 4-digit containment commission year.',
        clueId: 'clue-sf1',
        deadDropCode: '2034',
      },
      {
        id: 'wp-sf2',
        name: 'Cryo-Relay Junction',
        coordinates: { lat: 51.4833, lng: -0.0085 },
        geofenceRadiusMeters: 15,
        targetDescription:
          'Check the pressurized coolant manifold. Enter the 4-digit cryo-valve routing tag.',
        clueId: 'clue-sf2',
        deadDropCode: '7419',
      },
      {
        id: 'wp-sf3',
        name: 'Atmospheric Scrubber Node',
        coordinates: { lat: 51.4819, lng: -0.0061 },
        geofenceRadiusMeters: 15,
        targetDescription:
          'Align the AR reticle toward the acoustic siren tower. Extract the 4-digit emergency beacon pin.',
        clueId: 'clue-sf3',
        deadDropCode: '5902',
      },
      {
        id: 'wp-sf4',
        name: 'Antidote Vault Overlook',
        coordinates: { lat: 51.4809, lng: -0.0076 },
        geofenceRadiusMeters: 15,
        targetDescription:
          'Inspect the south-facing solar telemetry kiosk. Enter the 4-digit Sector-7 antidote vault ID.',
        clueId: 'clue-sf4',
        deadDropCode: '6180',
      },
    ],
    fieldIntel: {
      'wp-sf1': {
        waypointId: 'wp-sf1',
        sectorCode: 'BIO-01 // AIRLOCK',
        plaqueTranscription:
          'SECTOR-7 BIO-CONTAINMENT — COMMISSIONED 2034. BSL-4 PALM-SCAN OVERRIDE LOGGED AT 01:12.',
        observationPrompt: 'Enter the 4-digit containment commission year.',
        signalHint: 'Commission year on airlock pylon: 2-0-3-4.',
        compassBearingTarget: 58,
      },
      'wp-sf2': {
        waypointId: 'wp-sf2',
        sectorCode: 'BIO-02 // CRYO-JUNCTION',
        plaqueTranscription:
          'CRYO-SPORE MANIFOLD #7419 — SUB-ZERO TRANSPORT SEAL BROKEN BY AUTHORIZED CRYO-HANDLER.',
        observationPrompt: 'Enter the 4-digit cryo-valve routing tag.',
        signalHint: 'Cryo manifold tag: 7-4-1-9.',
        compassBearingTarget: 304,
      },
      'wp-sf3': {
        waypointId: 'wp-sf3',
        sectorCode: 'BIO-03 // SCRUBBER',
        plaqueTranscription:
          'QUARANTINE SIREN BEACON — PIN 5902. ENCRYPTED DISTRESS PULSE SENT OVER EMERGENCY MESH.',
        observationPrompt: 'Read the 4-digit emergency beacon pin.',
        signalHint: 'Beacon pin: 5-9-0-2.',
        compassBearingTarget: 128,
        audioMorseText: 'QUARANTINE OVERRIDE 5902 VECTOR NINE ACTIVE',
      },
      'wp-sf4': {
        waypointId: 'wp-sf4',
        sectorCode: 'BIO-04 // OVERLOOK',
        plaqueTranscription:
          'ANTIDOTE VAULT TERMINAL — ROOT ID 6180. HARDWARE ROOT TOKEN REQUIRED TO UNLOCK VACCINE.',
        observationPrompt: 'Decode the 4-digit antidote vault ID.',
        signalHint: 'Antidote vault ID: 6-1-8-0.',
        compassBearingTarget: 192,
      },
    },
    clues: [
      {
        id: 'clue-sf1',
        waypointId: 'wp-sf1',
        title: 'BSL-4 Airlock Palm Log',
        evidenceType: 'Physical',
        narrativeExcerpt:
          'Airlock telemetry confirms the canister left the lab using a BSL-4 bio-lock badge—ruling out surface drone pilots and civilian medics.',
        targetEliminationRule: {
          attributeToClear: 'No BSL-4 Bio-Containment Clearance',
          suspectIdsToEliminate: ['sus-sf2', 'sus-sf3', 'sus-sf7'],
        },
      },
      {
        id: 'clue-sf2',
        waypointId: 'wp-sf2',
        title: 'Cryo-Canister Thermal Trace',
        evidenceType: 'Document',
        narrativeExcerpt:
          'The spore strain requires a -80°C cryo-transport cylinder to survive outdoors—eliminating night-shift auditors who lack cryo-handling rigs.',
        targetEliminationRule: {
          attributeToClear: 'No Portable Cryo-Transport Rig',
          suspectIdsToEliminate: ['sus-sf4', 'sus-sf8'],
        },
      },
      {
        id: 'clue-sf3',
        waypointId: 'wp-sf3',
        title: '5902 Mesh Override Burst',
        evidenceType: 'Audio',
        narrativeExcerpt:
          'Acoustic receivers logged an encrypted mesh command disabling the rooftop air scrubbers—beyond the scope of passive sensor engineers.',
        targetEliminationRule: {
          attributeToClear: 'No Emergency Mesh Override Transceiver',
          suspectIdsToEliminate: ['sus-sf5', 'sus-sf9'],
        },
      },
      {
        id: 'clue-sf4',
        waypointId: 'wp-sf4',
        title: 'Antidote Vault Root Checksum',
        evidenceType: 'Cipher',
        narrativeExcerpt:
          'Only a Level-7 Root Token could lock the antidote vault behind a 6180 cipher—clearing read-only transit dispatchers.',
        targetEliminationRule: {
          attributeToClear: 'No Level-7 Antidote Root Token',
          suspectIdsToEliminate: ['sus-sf6', 'sus-sf10'],
        },
      },
    ],
    suspects: [
      {
        id: 'sus-sf1',
        alias: 'Vector Prime',
        title: 'Target 01 — Helix-9 Architect',
        backstory:
          'Mastermind who engineered the Helix-9 outbreak and triggered the citywide containment breach with BSL-4 clearance, cryo-rig, and Level-7 Root Token.',
        isGuilty: true,
        status: 'Active',
      },
      {
        id: 'sus-sf2',
        alias: 'Lord Vexis',
        title: 'Target 02 — Biotech Shell Financier',
        backstory:
          'Disgraced biotech financier funding illegal pathogen trials through quarantined shell labs, with no BSL-4 airlock badge.',
        isGuilty: false,
        status: 'Active',
      },
      {
        id: 'sus-sf3',
        alias: 'Cipher-X',
        title: 'Target 03 — Genomics Cryptographer',
        backstory:
          'Rogue genomics cryptographer selling encrypted antidote sequences to black-market syndicates, barred from BSL-4 containment.',
        isGuilty: false,
        status: 'Active',
      },
      {
        id: 'sus-sf4',
        alias: 'Null-Pulse',
        title: 'Target 04 — Ghost-Net Grid Hacker',
        backstory:
          'Ghost-net hacker hijacking Manchester’s quarantine grid and airlock sensors, carrying no portable cryo-transport rig.',
        isGuilty: false,
        status: 'Active',
      },
      {
        id: 'sus-sf5',
        alias: 'Dr. Spore',
        title: 'Target 05 — Renegade Virologist',
        backstory:
          'Renegade virologist weaponizing airborne mutagen strains and aerosolized spore clouds, lacking an emergency mesh override transceiver.',
        isGuilty: false,
        status: 'Active',
      },
      {
        id: 'sus-sf6',
        alias: 'Ironclad',
        title: 'Target 06 — Augmented Bio-Mercenary',
        backstory:
          'Augmented bio-mercenary silencing lab whistleblowers and guarding contaminated exclusion zones, with no Level-7 Antidote Root Token.',
        isGuilty: false,
        status: 'Active',
      },
      {
        id: 'sus-sf7',
        alias: 'Dr. Aether',
        title: 'Target 07 — Autonomous Drone Inventor',
        backstory:
          'Obsessed cybernetics inventor deploying autonomous dispersal drones over the quarantined skyline, lacking BSL-4 lab clearance.',
        isGuilty: false,
        status: 'Active',
      },
      {
        id: 'sus-sf8',
        alias: 'Wraith-9',
        title: 'Target 08 — Hazmat Stealth Infiltrator',
        backstory:
          'Stealth infiltrator who bypasses hazmat airlocks to steal live pathogen samples, carrying no portable cryo-transport rig.',
        isGuilty: false,
        status: 'Active',
      },
      {
        id: 'sus-sf9',
        alias: 'Mimic',
        title: 'Target 09 — Biometric Pass Smuggler',
        backstory:
          'Identity-forging smuggler slipping past Sector checkpoints using cloned biometric passes, with no emergency mesh override.',
        isGuilty: false,
        status: 'Active',
      },
      {
        id: 'sus-sf10',
        alias: 'Ashmaker',
        title: 'Target 10 — Underground Tunnel Saboteur',
        backstory:
          'Underground incinerator saboteur destroying lab evidence and controlling flooded subterranean tunnels, with no Level-7 Root Token.',
        isGuilty: false,
        status: 'Active',
      },
    ],
    suspectMeta: {
      'sus-sf1': {
        suspectId: 'sus-sf1',
        realName: 'Dr. Kira Thorne',
        clearanceLevel: 'BSL-4 // ROOT-7',
        knownTraits: ['BSL-4 Badge', 'Cryo-Transport Rig', 'Mesh Override', 'Root Token'],
        alibiSummary: 'Claims she was sealing Culture Room C.',
        avatarCode: 'KT',
        portraitImage: '/suspects/sus-sf1.jpg',
      },
      'sus-sf2': {
        suspectId: 'sus-sf2',
        realName: 'Devon Reyes',
        clearanceLevel: 'AIRSPACE ONLY',
        knownTraits: ['No BSL-4 Clearance', 'Thermal Drone'],
        alibiSummary: 'Hovering over West Gate.',
        avatarCode: 'DR',
        portraitImage: '/suspects/sus-sf2.jpg',
      },
      'sus-sf3': {
        suspectId: 'sus-sf3',
        realName: 'Nadia Okafor',
        clearanceLevel: 'OUTER TRIAGE',
        knownTraits: ['No BSL-4 Clearance', 'Med Kit'],
        alibiSummary: 'Treating evacuees at Gate 2.',
        avatarCode: 'NO',
        portraitImage: '/suspects/sus-sf3.jpg',
      },
      'sus-sf4': {
        suspectId: 'sus-sf4',
        realName: 'Julian Mercer',
        clearanceLevel: 'COMPLIANCE',
        knownTraits: ['BSL-4 Badge', 'No Cryo Rig'],
        alibiSummary: 'Reviewing airlock checklists.',
        avatarCode: 'JM',
        portraitImage: '/suspects/sus-sf4.jpg',
      },
      'sus-sf5': {
        suspectId: 'sus-sf5',
        realName: 'Sora Takahashi',
        clearanceLevel: 'BIOSENSORS',
        knownTraits: ['BSL-4 Badge', 'Cryo Vials', 'No Mesh Override'],
        alibiSummary: 'Calibrating particulate counters.',
        avatarCode: 'ST',
        portraitImage: '/suspects/sus-sf5.jpg',
      },
      'sus-sf6': {
        suspectId: 'sus-sf6',
        realName: 'Marcus Bell',
        clearanceLevel: 'TRAM OPS',
        knownTraits: ['BSL-4 Tunnel', 'Cryo-Rail', 'Mesh Comms', 'No Root Token'],
        alibiSummary: 'Routing quarantine trams.',
        avatarCode: 'MB',
        portraitImage: '/suspects/sus-sf6.jpg',
      },
      'sus-sf7': {
        suspectId: 'sus-sf7',
        realName: 'Dr. Aether',
        clearanceLevel: 'CYBERNETICS',
        knownTraits: ['Dispersal Drones', 'No BSL-4 Clearance'],
        alibiSummary: 'Launching drones from viaduct roof.',
        avatarCode: 'DA',
        portraitImage: '/suspects/sus-sf7.jpg',
      },
      'sus-sf8': {
        suspectId: 'sus-sf8',
        realName: 'Wraith-9',
        clearanceLevel: 'INFILTRATOR',
        knownTraits: ['Hazmat Bypass', 'No Cryo Rig'],
        alibiSummary: 'Slipping past Sector 3 airlock.',
        avatarCode: 'W9',
        portraitImage: '/suspects/sus-sf8.jpg',
      },
      'sus-sf9': {
        suspectId: 'sus-sf9',
        realName: 'Mimic',
        clearanceLevel: 'FORGED PASSES',
        knownTraits: ['Cloned Biometrics', 'No Mesh Override'],
        alibiSummary: 'Crossing Sector 4 checkpoint.',
        avatarCode: 'MM',
        portraitImage: '/suspects/sus-sf9.jpg',
      },
      'sus-sf10': {
        suspectId: 'sus-sf10',
        realName: 'Ashmaker',
        clearanceLevel: 'SUB-TUNNELS',
        knownTraits: ['Incinerator Rig', 'No Root Token'],
        alibiSummary: 'Flooding subterranean conduits.',
        avatarCode: 'AM',
        portraitImage: '/suspects/sus-sf10.jpg',
      },
    },
  },

  'Culinary & Pub Crawl Quest': {
    mode: 'Culinary & Pub Crawl Quest',
    caseCode: 'PUB-MCR-ESCORT',
    title: 'Manchester Safe-Home & Gastropub Trail',
    subtitle: 'Last Orders, Venue Ciphers & Tipsy Regulars',
    districtName: 'Piccadilly Arches, Northern Quarter & Castlefield',
    coverImage: '/covers/culinary-pub.jpg',
    accentHex: '#FB923C',
    briefing:
      'Last orders have rung across Manchester, and the pub regulars are far too tipsy to make it home on their own. Armed with a route map, a pocketful of cab tokens, and a nose for good grub, tour the city’s best local pubs, taverns, and culinary hotspots—settle their tab by cracking each venue’s clue and dispatch every regular safely home before curfew.',
    resolutionSummary:
      'Barnaby "Two-Pints" lingered longest by the Reserve Cask in the cellar—once his cab PIN was unlocked, Margaret welcomed him home with hot soup.',
    defaultOrigin: { lat: 53.4783, lng: -2.2435 },
    waypoints: [
      {
        id: 'wp-cp1',
        name: 'The Anchor & Kettle Inn',
        coordinates: { lat: 51.4826, lng: -0.0073 },
        geofenceRadiusMeters: 15,
        targetDescription:
          'Check the brass tavern sign beside the oak cellar hatch. Enter the 4-digit founding year.',
        clueId: 'clue-cp1',
        deadDropCode: '1887',
      },
      {
        id: 'wp-cp2',
        name: 'Copper Kettle Courtyard',
        coordinates: { lat: 51.4833, lng: -0.0085 },
        geofenceRadiusMeters: 15,
        targetDescription:
          'Inspect the vintage fermentation vat plaque. Enter the 4-digit specific gravity (1064) brew mark.',
        clueId: 'clue-cp2',
        deadDropCode: '1064',
      },
      {
        id: 'wp-cp3',
        name: 'Spice & Malt Arcade',
        coordinates: { lat: 51.4819, lng: -0.0061 },
        geofenceRadiusMeters: 15,
        targetDescription:
          'Sight the hanging pewter tankard above the corner booth. Extract the 4-digit Guild barrel batch code.',
        clueId: 'clue-cp3',
        deadDropCode: '2509',
      },
      {
        id: 'wp-cp4',
        name: 'Maltster’s Cellar Steps',
        coordinates: { lat: 51.4809, lng: -0.0076 },
        geofenceRadiusMeters: 15,
        targetDescription:
          'Read the 4-digit Reserve Cask seal stamped on the cellar keystone.',
        clueId: 'clue-cp4',
        deadDropCode: '4418',
      },
    ],
    fieldIntel: {
      'wp-cp1': {
        waypointId: 'wp-cp1',
        sectorCode: 'TAP-01 // ANCHOR INN',
        plaqueTranscription:
          'THE ANCHOR & KETTLE — EST. 1887. CELLAR PADLOCK OPENED WITH GUILD BREWER MASTER KEY.',
        observationPrompt: 'Enter the 4-digit tavern founding year.',
        signalHint: 'Founding year on brass sign: 1-8-8-7.',
        compassBearingTarget: 40,
      },
      'wp-cp2': {
        waypointId: 'wp-cp2',
        sectorCode: 'TAP-02 // COURTYARD',
        plaqueTranscription:
          'COPPER VAT #1064 — TRACES OF RARE CORIANDER & PARADISE-SEED SPICE BLEND FOUND ON TAP.',
        observationPrompt: 'Enter the 4-digit specific gravity brew mark.',
        signalHint: 'Specific gravity mark: 1-0-6-4.',
        compassBearingTarget: 316,
      },
      'wp-cp3': {
        waypointId: 'wp-cp3',
        sectorCode: 'TAP-03 // ARCADE',
        plaqueTranscription:
          'BATCH #2509 — HOLLOW SOUND WHEN TAPPED WITH A TRADITIONAL OAK BUNGING MALLET.',
        observationPrompt: 'Enter the 4-digit Guild barrel batch code.',
        signalHint: 'Barrel batch code: 2-5-0-9.',
        compassBearingTarget: 118,
        audioMorseText: 'BATCH 2509 HOLLOW CASK SEALED IN CELLAR',
      },
      'wp-cp4': {
        waypointId: 'wp-cp4',
        sectorCode: 'TAP-04 // CELLAR',
        plaqueTranscription:
          'GUILD RESERVE KEYSTONE #4418. STAMPED WITH CRIMSON BEESWAX GUILD SEAL.',
        observationPrompt: 'Read the 4-digit Reserve Cask seal on the keystone.',
        signalHint: 'Reserve Cask seal: 4-4-1-8.',
        compassBearingTarget: 204,
      },
    },
    clues: [
      {
        id: 'clue-cp1',
        waypointId: 'wp-cp1',
        title: 'Cellar Brass Key Shavings',
        evidenceType: 'Physical',
        narrativeExcerpt:
          'Zero crowbar marks on the oak hatch—the culprit held a Guild Cellar key, clearing daytime delivery drivers and festival tourists.',
        targetEliminationRule: {
          attributeToClear: 'No Guild Cellar Key Access',
          suspectIdsToEliminate: ['sus-cp2', 'sus-cp3', 'sus-cp7'],
        },
      },
      {
        id: 'clue-cp2',
        waypointId: 'wp-cp2',
        title: 'Paradise-Seed & Coriander Ledger',
        evidenceType: 'Document',
        narrativeExcerpt:
          'Spilled botanicals around Vat 1064 match an imported Belgian spice pouch—ruling out strict ale purists who brew only water, malt, and hops.',
        targetEliminationRule: {
          attributeToClear: 'No Imported Botanical Spice Blend',
          suspectIdsToEliminate: ['sus-cp4', 'sus-cp8'],
        },
      },
      {
        id: 'clue-cp3',
        waypointId: 'wp-cp3',
        title: '2509 Hollow Cask Acoustic Tap',
        evidenceType: 'Audio',
        narrativeExcerpt:
          'Audio resonance confirms the swapped barrel was re-sealed with a traditional cooper’s oak bunging mallet—not modern aluminum keg clamps.',
        targetEliminationRule: {
          attributeToClear: 'No Traditional Oak Cask Bunging Kit',
          suspectIdsToEliminate: ['sus-cp5', 'sus-cp9'],
        },
      },
      {
        id: 'clue-cp4',
        waypointId: 'wp-cp4',
        title: 'Crimson Beeswax Reserve Seal',
        evidenceType: 'Cipher',
        narrativeExcerpt:
          'Only a Guild Reserve Wax Signet could stamp Keystone 4418 cleanly—clearing apprentice line-cooks.',
        targetEliminationRule: {
          attributeToClear: 'No Guild Reserve Wax Signet',
          suspectIdsToEliminate: ['sus-cp6', 'sus-cp10'],
        },
      },
    ],
    suspects: [
      {
        id: 'sus-cp1',
        alias: 'Barnaby “Two-Pints”',
        title: 'Regular 01 — Retired Dockworker (Partner: Margaret)',
        backstory:
          'Never stops at one pint of bitter and wandered down to the Reserve Cask cellar; partner Margaret is waiting at home with hot soup.',
        isGuilty: true,
        status: 'Active',
      },
      {
        id: 'sus-cp2',
        alias: 'Lord Lionel',
        title: 'Regular 02 — Vintage Port Connoisseur (Partner: Lady Eleanor)',
        backstory:
          'Posh regular fond of vintage port and stilton boards; already picked up his coat at the front bar.',
        isGuilty: false,
        status: 'Active',
      },
      {
        id: 'sus-cp3',
        alias: 'Ale-House Arthur',
        title: 'Regular 03 — Steak-and-Ale Pie Buff (Partner: Brenda)',
        backstory:
          'Trivia buff who loses track of time over steak-and-ale pies; Brenda is holding the front door.',
        isGuilty: false,
        status: 'Active',
      },
      {
        id: 'sus-cp4',
        alias: 'Whiskey Wally',
        title: 'Regular 04 — Night-Shift DJ (Partner: Sam)',
        backstory:
          'Celebrating with smoky bourbon and ribs; Sam already has the kettle on at home.',
        isGuilty: false,
        status: 'Active',
      },
      {
        id: 'sus-cp5',
        alias: 'Gin-Soaked Gavin',
        title: 'Regular 05 — Botanical Gin Enthusiast (Partner: Priya)',
        backstory:
          'Sampling spiced tapas plates and botanicals; Priya is tracking his cab.',
        isGuilty: false,
        status: 'Active',
      },
      {
        id: 'sus-cp6',
        alias: 'Stout-Hearted Sam',
        title: 'Regular 06 — Rugby & Oyster Stout Fan (Partner: Chloe)',
        backstory:
          'Hooked on oyster stout and pork scratchings; Chloe is waiting up with toast.',
        isGuilty: false,
        status: 'Active',
      },
      {
        id: 'sus-cp7',
        alias: 'Cocktail Clive',
        title: 'Regular 07 — Pastry Chef (Partner: Tom)',
        backstory:
          'Unwinding with espresso martinis and sliders; Tom is ready with slippers at home.',
        isGuilty: false,
        status: 'Active',
      },
      {
        id: 'sus-cp8',
        alias: 'Lager-Lout Liam',
        title: 'Regular 08 — Match-Day Regular (Partner: Jess)',
        backstory:
          'Singing chants over currywurst and pilsner; Jess wants him home safe.',
        isGuilty: false,
        status: 'Active',
      },
      {
        id: 'sus-cp9',
        alias: 'Prosecco Pablo',
        title: 'Regular 09 — Gallery Host (Partner: Alex)',
        backstory:
          'Toasting an opening with fizz and truffle fries; Alex is waiting on the porch.',
        isGuilty: false,
        status: 'Active',
      },
      {
        id: 'sus-cp10',
        alias: 'Porter-Loving Pete',
        title: 'Regular 10 — Canal Boatman (Partner: Hannah)',
        backstory:
          'Lingering over dark porter and cheese toasties; Hannah is waiting by the lock.',
        isGuilty: false,
        status: 'Active',
      },
    ],
    suspectMeta: {
      'sus-cp1': {
        suspectId: 'sus-cp1',
        realName: 'Matteo Moretti',
        clearanceLevel: 'MASTER CELLARMAN',
        knownTraits: ['Cellar Key', 'Spice Blend', 'Oak Bunging Kit', 'Reserve Signet'],
        alibiSummary: 'Claims he was plating pairing boards in Kitchen B.',
        avatarCode: 'MM',
        portraitImage: '/suspects/sus-cp1.svg',
      },
      'sus-cp2': {
        suspectId: 'sus-cp2',
        realName: 'Gareth Cole',
        clearanceLevel: 'DELIVERY CREW',
        knownTraits: ['Curbside Only', 'No Cellar Key'],
        alibiSummary: 'Parked dray cart at Market Square.',
        avatarCode: 'GC',
        portraitImage: '/suspects/sus-cp2.svg',
      },
      'sus-cp3': {
        suspectId: 'sus-cp3',
        realName: 'Penelope Finch',
        clearanceLevel: 'GUEST PRESS',
        knownTraits: ['Front Bar Only', 'No Cellar Key'],
        alibiSummary: 'Tasting flight at Booth 4.',
        avatarCode: 'PF',
        portraitImage: '/suspects/sus-cp3.svg',
      },
      'sus-cp4': {
        suspectId: 'sus-cp4',
        realName: 'Declan Byrne',
        clearanceLevel: 'CASK BREWER',
        knownTraits: ['Cellar Key', 'No Spices (Purist)'],
        alibiSummary: 'Checking hydrometers in Malt Room.',
        avatarCode: 'DB',
        portraitImage: '/suspects/sus-cp4.svg',
      },
      'sus-cp5': {
        suspectId: 'sus-cp5',
        realName: 'Zoe Vance',
        clearanceLevel: 'TAPSTER',
        knownTraits: ['Cellar Key', 'Spice Infusions', 'Steel Kegs Only'],
        alibiSummary: 'Purging CO2 lines.',
        avatarCode: 'ZV',
        portraitImage: '/suspects/sus-cp5.svg',
      },
      'sus-cp6': {
        suspectId: 'sus-cp6',
        realName: 'Tomasz Kowalski',
        clearanceLevel: 'SOUS CHEF',
        knownTraits: ['Cellar Key', 'Spice Blend', 'Oak Mallet', 'No Reserve Signet'],
        alibiSummary: 'Prepping sourdough loaves.',
        avatarCode: 'TK',
        portraitImage: '/suspects/sus-cp6.svg',
      },
      'sus-cp7': {
        suspectId: 'sus-cp7',
        realName: 'Cocktail Clive',
        clearanceLevel: 'PASTRY REGULAR',
        knownTraits: ['Espresso Martini', 'No Cellar Key'],
        alibiSummary: 'Waiting for cab to Tom.',
        avatarCode: 'CC',
        portraitImage: '/suspects/sus-cp7.svg',
      },
      'sus-cp8': {
        suspectId: 'sus-cp8',
        realName: 'Lager-Lout Liam',
        clearanceLevel: 'MATCH DAY',
        knownTraits: ['Pilsner & Currywurst', 'No Spice Blend'],
        alibiSummary: 'Singing chants at booth.',
        avatarCode: 'LL',
        portraitImage: '/suspects/sus-cp8.svg',
      },
      'sus-cp9': {
        suspectId: 'sus-cp9',
        realName: 'Prosecco Pablo',
        clearanceLevel: 'GALLERY HOST',
        knownTraits: ['Fizz & Truffle Fries', 'No Bunging Kit'],
        alibiSummary: 'Toasting opening night.',
        avatarCode: 'PP',
        portraitImage: '/suspects/sus-cp9.svg',
      },
      'sus-cp10': {
        suspectId: 'sus-cp10',
        realName: 'Porter-Loving Pete',
        clearanceLevel: 'CANAL BOATMAN',
        knownTraits: ['Dark Porter', 'No Reserve Signet'],
        alibiSummary: 'Moored by the lock.',
        avatarCode: 'PP',
        portraitImage: '/suspects/sus-cp10.svg',
      },
    },
  },
  ...EXTENDED_TRAILS,
};

export function getTrailForMode(mode: NarrativeMode | string | undefined): TrailDefinition {
  if (mode && mode in TRAILS) {
    return TRAILS[mode as NarrativeMode];
  }
  return TRAILS[DEFAULT_NARRATIVE_MODE];
}

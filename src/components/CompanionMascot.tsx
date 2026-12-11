/**
 * Koda – der CodeForge-Lernbegleiter.
 *
 * Koda ist eine kleine Kobalt-Taste (Keycap) mit einem dunklen Terminal-Display
 * als Gesicht. Die Augen sind Text-Cursor, die Antenne ist eine Statusleuchte.
 * Fünf Stimmungen unterscheiden sich über Augen, Mund, Arme und Antenne.
 *
 * Bewegung: nur ein kurzer Einstieg beim Stimmungswechsel, ein einmaliger
 * Hüpfer beim Feiern und tippende Punkte beim Nachdenken. Alles davon entfällt
 * bei `prefers-reduced-motion: reduce` (siehe `app.css`).
 */

export type CompanionMood = 'idle' | 'thinking' | 'celebrating' | 'encouraging' | 'sleepy';

export interface CompanionMascotProps {
  mood: CompanionMood;
  message: string;
  title?: string;
  compact?: boolean;
}

const MOOD_DESCRIPTIONS: Record<CompanionMood, string> = {
  idle: 'schaut aufmerksam',
  thinking: 'denkt nach',
  celebrating: 'freut sich',
  encouraging: 'macht dir Mut',
  sleepy: 'ist noch verschlafen',
};

/* Feste Markenfarben: Koda ist der eine farbige Moment und sieht in Hell und Dunkel gleich aus */
const COLOR_BODY = '#2563eb';
const COLOR_SIDE = '#1d4ed8';
const COLOR_LIMB = '#1e40af';
const COLOR_SCREEN = '#0b0e14';
const COLOR_FACE = '#e8eefc';

const ANTENNA_LIGHT: Record<CompanionMood, string> = {
  idle: '#93c5fd',
  thinking: '#fbbf24',
  celebrating: '#4ade80',
  encouraging: '#93c5fd',
  sleepy: '#64748b',
};

function Eyes({ mood }: { mood: CompanionMood }) {
  switch (mood) {
    case 'thinking':
      // Blick nach oben rechts, Cursor etwas kleiner
      return (
        <g fill={COLOR_FACE}>
          <rect x="49" y="49" width="6" height="10" rx="3" />
          <rect x="69" y="49" width="6" height="10" rx="3" />
        </g>
      );
    case 'celebrating':
      // Lachende ^ ^ Augen
      return (
        <g fill="none" stroke={COLOR_FACE} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M42 60 L48 54 L54 60" />
          <path d="M66 60 L72 54 L78 60" />
        </g>
      );
    case 'encouraging':
      // Runde, offene Augen mit leicht angehobenen Brauen
      return (
        <g>
          <g fill={COLOR_FACE}>
            <circle cx="48" cy="59" r="4.5" />
            <circle cx="72" cy="59" r="4.5" />
          </g>
          <g fill="none" stroke={COLOR_FACE} strokeWidth="2.5" strokeLinecap="round">
            <path d="M42 50 Q47 47 53 49" />
            <path d="M67 49 Q73 47 78 50" />
          </g>
        </g>
      );
    case 'sleepy':
      // Geschlossene, nach unten gebogene Lider
      return (
        <g fill="none" stroke={COLOR_FACE} strokeWidth="3.5" strokeLinecap="round">
          <path d="M42 58 Q48 63 54 58" />
          <path d="M66 58 Q72 63 78 58" />
        </g>
      );
    case 'idle':
    default:
      // Zwei Text-Cursor als Augen
      return (
        <g fill={COLOR_FACE}>
          <rect x="44" y="51" width="7" height="13" rx="3.5" />
          <rect x="69" y="51" width="7" height="13" rx="3.5" />
        </g>
      );
  }
}

function Mouth({ mood }: { mood: CompanionMood }) {
  switch (mood) {
    case 'thinking':
      return (
        <path
          d="M56 71 L66 70"
          fill="none"
          stroke={COLOR_FACE}
          strokeWidth="3"
          strokeLinecap="round"
        />
      );
    case 'celebrating':
      return <path d="M50 67 H70 Q70 77 60 77 Q50 77 50 67 Z" fill={COLOR_FACE} />;
    case 'encouraging':
      return (
        <path
          d="M52 69 Q60 75 68 69"
          fill="none"
          stroke={COLOR_FACE}
          strokeWidth="3"
          strokeLinecap="round"
        />
      );
    case 'sleepy':
      return <ellipse cx="60" cy="71" rx="3" ry="3.5" fill={COLOR_FACE} />;
    case 'idle':
    default:
      return (
        <path
          d="M54 69 Q60 73 66 69"
          fill="none"
          stroke={COLOR_FACE}
          strokeWidth="3"
          strokeLinecap="round"
        />
      );
  }
}

function Arms({ mood }: { mood: CompanionMood }) {
  const common = {
    fill: 'none',
    stroke: COLOR_LIMB,
    strokeWidth: 8,
    strokeLinecap: 'round' as const,
  };

  switch (mood) {
    case 'celebrating':
      // Beide Arme oben
      return (
        <g {...common}>
          <path d="M20 62 L10 44" />
          <path d="M100 62 L110 44" />
        </g>
      );
    case 'encouraging':
      // Rechter Arm winkt
      return (
        <g {...common}>
          <path d="M20 66 L13 80" />
          <path d="M100 62 L111 48" />
        </g>
      );
    case 'thinking':
      // Linker Arm am „Kinn“
      return (
        <g {...common}>
          <path d="M20 70 L30 82" />
          <path d="M100 66 L107 80" />
        </g>
      );
    case 'sleepy':
      return (
        <g {...common}>
          <path d="M20 70 L16 84" />
          <path d="M100 70 L104 84" />
        </g>
      );
    case 'idle':
    default:
      return (
        <g {...common}>
          <path d="M20 66 L13 80" />
          <path d="M100 66 L107 80" />
        </g>
      );
  }
}

function Antenna({ mood }: { mood: CompanionMood }) {
  const light = ANTENNA_LIGHT[mood];
  if (mood === 'sleepy') {
    // Hängende Antenne
    return (
      <g>
        <path d="M60 24 Q60 14 70 12" fill="none" stroke={COLOR_LIMB} strokeWidth="4" strokeLinecap="round" />
        <circle cx="73" cy="12" r="5" fill={light} />
      </g>
    );
  }
  return (
    <g>
      <path d="M60 24 V12" fill="none" stroke={COLOR_LIMB} strokeWidth="4" strokeLinecap="round" />
      <circle cx="60" cy="9" r="5.5" fill={light} />
    </g>
  );
}

function MoodExtras({ mood }: { mood: CompanionMood }) {
  switch (mood) {
    case 'thinking':
      return (
        <g className="koda-thinking-dots" fill="currentColor">
          <circle cx="92" cy="20" r="3" />
          <circle cx="102" cy="20" r="3" />
          <circle cx="112" cy="20" r="3" />
        </g>
      );
    case 'celebrating':
      // Kurze Funkenstriche wie vom Amboss
      return (
        <g fill="none" stroke="#fbbf24" strokeWidth="3" strokeLinecap="round">
          <path d="M28 14 L33 20" />
          <path d="M20 26 L27 28" />
          <path d="M92 14 L87 20" />
          <path d="M100 26 L93 28" />
        </g>
      );
    case 'sleepy':
      return (
        <g
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity="0.7"
        >
          <path d="M88 26 H96 L88 34 H96" />
          <path d="M101 12 H107 L101 18 H107" />
        </g>
      );
    default:
      return null;
  }
}

function KodaFigure({ mood }: { mood: CompanionMood }) {
  return (
    <svg
      className="koda-figure"
      viewBox="0 0 120 120"
      role="img"
      aria-label={`Koda ${MOOD_DESCRIPTIONS[mood]}`}
      focusable="false"
    >
      {/* Bodenschatten */}
      <ellipse cx="60" cy="113" rx="30" ry="4" fill="currentColor" opacity="0.1" />

      <g className="koda-body" key={mood} data-mood={mood}>
        <Antenna mood={mood} />
        <Arms mood={mood} />

        {/* Füße */}
        <rect x="38" y="100" width="14" height="10" rx="5" fill={COLOR_LIMB} />
        <rect x="68" y="100" width="14" height="10" rx="5" fill={COLOR_LIMB} />

        {/* Keycap: Seitenwand + Oberfläche */}
        <rect x="18" y="24" width="84" height="80" rx="22" fill={COLOR_SIDE} />
        <rect x="22" y="24" width="76" height="70" rx="19" fill={COLOR_BODY} />

        {/* Terminal-Display */}
        <rect x="32" y="38" width="56" height="46" rx="12" fill={COLOR_SCREEN} />

        <Eyes mood={mood} />
        <Mouth mood={mood} />
      </g>

      <MoodExtras mood={mood} />
    </svg>
  );
}

export function CompanionMascot({
  mood,
  message,
  title = 'Koda',
  compact = false,
}: CompanionMascotProps) {
  return (
    <div className={`companion-card${compact ? ' is-compact' : ''}`} data-mood={mood}>
      <div className="companion-avatar">
        <KodaFigure mood={mood} />
      </div>
      <div className="companion-bubble">
        <p className="companion-title">{title}</p>
        <p className="companion-text">{message}</p>
      </div>
    </div>
  );
}

export default CompanionMascot;

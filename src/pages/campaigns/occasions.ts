// Campaign wrapper configs. Each occasion is a themed front door to the same
// Gift Studio funnel: ad → /<slug> → /gift?template=<templateId>.
// Theme values are full literal Tailwind classes so the JIT compiler sees them.

export interface OccasionTheme {
  ctaGradient: string;
  ctaShadow: string;
  accentText: string;
  badgeClasses: string;
  headlineGradient: string;
  stepIconClasses: string;
  savingsBadgeClasses: string;
  blobDark1: string;
  blobLight1: string;
  blobDark2: string;
  blobLight2: string;
  glow: string;
}

export interface OccasionConfig {
  slug: string;
  templateId: 'polaroid' | 'crest' | 'stamp' | 'heart';
  emoji: string;
  badgeLabel: string;
  headlineTop: string;
  headlineAccent: string;
  subheadline: string;
  ctaLabel: string;
  templateImage: string;
  templateAlt: string;
  heroHint: string;
  trustChips: string[];
  steps: { title: string; description: string }[];
  bundleEmoji: string;
  bundleName: string;
  bundleSavings: string;
  bundleDesc: string;
  bundleItems: string[];
  finalHeadline: string;
  finalSub: string;
  theme: OccasionTheme;
  videoSrc?: string;
}

export const OCCASIONS: Record<'valentines' | 'pets' | 'holiday', OccasionConfig> = {
  valentines: {
    slug: 'valentines',
    videoSrc: '/video-valentines.mp4',
    templateId: 'heart',
    emoji: '💘',
    badgeLabel: "Valentine's Collection",
    headlineTop: "This Valentine's,",
    headlineAccent: 'wear your heart.',
    subheadline:
      'Your favorite photo of you two, framed in a hand-drawn heart wreath and printed on a premium shirt they’ll actually want to wear.',
    ctaLabel: "Create Your Valentine's Gift",
    templateImage: '/template_wreath.png',
    templateAlt: 'Sweet Heart Wreath photo template',
    heroHint: 'Your photo goes here — shaped into the heart automatically',
    trustChips: ['Free design preview', 'Printed in Demo City, ST', 'Matching pairs save 10%'],
    steps: [
      {
        title: 'Upload your photo',
        description: 'Any photo of you two works — it takes the shape of the heart wreath automatically.',
      },
      {
        title: 'Make it yours',
        description: 'Add their name and a message, pick the shirt color, and remove the photo background with one tap.',
      },
      {
        title: 'We print & ship',
        description: 'Printed locally in Demo City on premium garments and delivered in days — before the 14th.',
      },
    ],
    bundleEmoji: '👯',
    bundleName: 'The Pair',
    bundleSavings: 'Save 10%',
    bundleDesc: 'One for you, one for them. Two matching tees with your design — the couple photo nobody else has.',
    bundleItems: ['2 matching custom tees', 'Same photo, same design', 'Automatic 10% set discount'],
    finalHeadline: 'The most personal gift they’ll get this year.',
    finalSub: 'Designed by you in about two minutes. Printed by us with love.',
    theme: {
      ctaGradient: 'bg-gradient-to-r from-rose-500 to-pink-500 hover:from-rose-600 hover:to-pink-600',
      ctaShadow: 'shadow-rose-500/25',
      accentText: 'text-rose-500 dark:text-rose-400',
      badgeClasses: 'bg-rose-500/10 text-rose-600 dark:text-rose-300 border border-rose-500/20',
      headlineGradient: 'from-rose-500 via-pink-500 to-rose-400',
      stepIconClasses: 'bg-rose-500/10 text-rose-500 dark:text-rose-400',
      savingsBadgeClasses: 'bg-rose-500 text-white',
      blobDark1: 'rgba(244,63,94,0.16)',
      blobLight1: 'rgba(254,205,211,0.55)',
      blobDark2: 'rgba(236,72,153,0.10)',
      blobLight2: 'rgba(252,231,243,0.45)',
      glow: 'rgba(244,63,94,0.25)',
    },
  },

  pets: {
    slug: 'pets',
    videoSrc: '/video-pets.mp4',
    templateId: 'polaroid',
    emoji: '🐾',
    badgeLabel: 'For Pet Parents',
    headlineTop: 'Your pet,',
    headlineAccent: 'on a shirt. Perfectly.',
    subheadline:
      'Upload any photo of your best friend — we’ll magically remove the background and frame them in a classic Polaroid print you can wear everywhere.',
    ctaLabel: "Create Your Pet's Shirt",
    templateImage: '/template_polaroid.png',
    templateAlt: 'Classic Polaroid photo template',
    heroHint: 'Backgrounds removed automatically — just upload any photo',
    trustChips: ['One-tap background removal', 'Free design preview', 'Printed in Demo City, ST'],
    steps: [
      {
        title: 'Upload any photo',
        description: 'Mid-zoomies or perfectly posed — the photo takes the shape of the Polaroid frame automatically.',
      },
      {
        title: 'Magic cutout',
        description: 'One tap removes the messy background so your pet is the star. Add their name underneath.',
      },
      {
        title: 'We print & ship',
        description: 'Printed locally in Demo City on premium garments and delivered to your door in days.',
      },
    ],
    bundleEmoji: '🎁',
    bundleName: 'The Keepsake Set',
    bundleSavings: 'Save 15%',
    bundleDesc: 'Tee + hoodie with the same design, plus a frame-ready digital print file of your pet’s portrait — free.',
    bundleItems: ['Custom tee + matching hoodie', 'Free digital print file', 'Automatic 15% set discount'],
    finalHeadline: 'They’re family. Dress like it.',
    finalSub: 'Designed by you in about two minutes. Approved by the dog.',
    theme: {
      ctaGradient: 'bg-gradient-to-r from-indigo-500 to-blue-500 hover:from-indigo-600 hover:to-blue-600',
      ctaShadow: 'shadow-indigo-500/25',
      accentText: 'text-indigo-500 dark:text-indigo-400',
      badgeClasses: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 border border-indigo-500/20',
      headlineGradient: 'from-indigo-500 via-blue-500 to-sky-400',
      stepIconClasses: 'bg-indigo-500/10 text-indigo-500 dark:text-indigo-400',
      savingsBadgeClasses: 'bg-indigo-500 text-white',
      blobDark1: 'rgba(99,102,241,0.18)',
      blobLight1: 'rgba(199,210,254,0.5)',
      blobDark2: 'rgba(59,130,246,0.10)',
      blobLight2: 'rgba(191,219,254,0.4)',
      glow: 'rgba(99,102,241,0.25)',
    },
  },

  holiday: {
    slug: 'holiday',
    videoSrc: '/video-holiday.mp4',
    templateId: 'stamp',
    emoji: '🎄',
    badgeLabel: 'Holiday Collection',
    headlineTop: 'A gift they’ll',
    headlineAccent: 'never re-gift.',
    subheadline:
      'Turn a favorite family photo into a vintage postage-stamp print — personalized with their name, printed in Demo City, and delivered before the holidays.',
    ctaLabel: 'Create Your Holiday Gift',
    templateImage: '/template_stamp.png',
    templateAlt: 'Retro Postage Stamp photo template',
    heroHint: 'Your photo goes here — vintage stamp styling applied automatically',
    trustChips: ['Free design preview', 'Printed in Demo City, ST', 'Sets save up to 15%'],
    steps: [
      {
        title: 'Upload your photo',
        description: 'A family portrait, the kids, the grandparents — it takes the shape of the stamp automatically.',
      },
      {
        title: 'Make it yours',
        description: 'Add a name and holiday message, pick the shirt color, and preview the finished design instantly.',
      },
      {
        title: 'We print & ship',
        description: 'Printed locally in Demo City on premium garments and delivered in days — in time for gifting.',
      },
    ],
    bundleEmoji: '👨‍👩‍👧',
    bundleName: 'The Family Set',
    bundleSavings: 'Save up to 15%',
    bundleDesc: 'Matching tees for the whole crew, or add a hoodie and a free digital print file with the Keepsake Set.',
    bundleItems: ['Matching tees save 10%', 'Tee + hoodie set saves 15%', 'Free digital print file with sets'],
    finalHeadline: 'Be the favorite this year.',
    finalSub: 'Designed by you in about two minutes. Wrapped-and-ready energy included.',
    theme: {
      ctaGradient: 'bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700',
      ctaShadow: 'shadow-amber-500/25',
      accentText: 'text-amber-600 dark:text-amber-400',
      badgeClasses: 'bg-amber-500/10 text-amber-600 dark:text-amber-300 border border-amber-500/20',
      headlineGradient: 'from-amber-500 via-orange-500 to-red-500',
      stepIconClasses: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
      savingsBadgeClasses: 'bg-amber-500 text-white',
      blobDark1: 'rgba(245,158,11,0.14)',
      blobLight1: 'rgba(253,230,138,0.45)',
      blobDark2: 'rgba(234,88,12,0.10)',
      blobLight2: 'rgba(254,215,170,0.4)',
      glow: 'rgba(245,158,11,0.25)',
    },
  },
};

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { 
  Gift, 
  Upload, 
  ArrowLeft, 
  Check, 
  Loader2, 
  Sparkles, 
  Trash2, 
  Type, 
  Palette,
  Package,
  Layers,
  RotateCcw,
  Plus,
  Minus,
  ShoppingCart,
  User,
  MessageSquare,
  Mail,
  Edit3
} from 'lucide-react';
import { useProducts } from '../hooks/useProducts';
import { useCart } from '../context/CartContext';
import { useTheme } from '../context/ThemeContext';
import { StoreHeader } from '../components/store';
import { uploadArtworkFile } from '../lib/artwork-storage';
import { Product, Color, Size, SizeQuantities, formatSizeQuantities } from '../lib/supabase';

// ---------------------------------------------------------
// Templates Definitions
// ---------------------------------------------------------
interface DrawParams {
  ctx: CanvasRenderingContext2D;
  img: HTMLImageElement | null;
  recipientName: string;
  message: string;
  fontFamily: string;
  textColor: string;
}

const TEMPLATE_DESIGNS = [
  {
    id: 'polaroid',
    name: 'Classic Polaroid',
    useCase: "For your pet, birthdays, or candid memories",
    description: "A retro Polaroid frame with a custom signature.",
    badge: 'Retro',
    image: '/template_polaroid.png',
    draw: ({ ctx, img, recipientName, message, fontFamily, textColor }: DrawParams) => {
      // White polaroid card
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(80, 50, 440, 500);
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(80, 50, 440, 500);

      const targetX = 110, targetY = 80, targetW = 380, targetH = 350;
      if (img) {
        const imgRatio = img.width / img.height;
        const targetRatio = targetW / targetH;
        let sx, sy, sw, sh;
        if (imgRatio > targetRatio) {
          sh = img.height;
          sw = img.height * targetRatio;
          sx = (img.width - sw) / 2;
          sy = 0;
        } else {
          sw = img.width;
          sh = img.width / imgRatio;
          sx = 0;
          sy = (img.height - sh) / 2;
        }
        ctx.drawImage(img, sx, sy, sw, sh, targetX, targetY, targetW, targetH);
      } else {
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(targetX, targetY, targetW, targetH);
        ctx.fillStyle = '#94a3b8';
        ctx.textAlign = 'center';
        ctx.font = '16px sans-serif';
        ctx.fillText('📷 Upload image here', 300, 255);
      }

      // Card bottom text
      ctx.fillStyle = textColor || '#1e293b';
      ctx.font = `bold 54px "${fontFamily || 'Outfit'}"`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(recipientName || 'For Someone Special', 300, 470, 380);
      
      ctx.font = `18px "${fontFamily === 'Outfit' ? 'Montserrat' : fontFamily || 'Outfit'}"`;
      ctx.fillStyle = '#64748b';
      ctx.fillText(message || 'Happy Holidays!', 300, 518, 380);
    }
  },
  {
    id: 'crest',
    name: 'Golden Laurel Crest',
    useCase: "For Pat, parents, mentors, or achievements",
    description: "An elegant golden laurel wreath around a circular photo.",
    badge: 'Premium',
    image: '/template_crest.png',
    draw: ({ ctx, img, recipientName, message, fontFamily, textColor }: DrawParams) => {
      ctx.fillStyle = 'transparent';
      ctx.clearRect(0, 0, 600, 600);

      // Circle Clip for Image
      ctx.save();
      ctx.beginPath();
      ctx.arc(300, 260, 150, 0, Math.PI * 2);
      ctx.closePath();
      ctx.clip();
      if (img) {
        const imgRatio = img.width / img.height;
        let sx = 0, sy = 0, sw = img.width, sh = img.height;
        if (imgRatio > 1) {
          sh = img.height;
          sw = img.height;
          sx = (img.width - sw) / 2;
          sy = 0;
        } else {
          sw = img.width;
          sh = img.width;
          sx = 0;
          sy = (img.height - sh) / 2;
        }
        ctx.drawImage(img, sx, sy, sw, sh, 150, 110, 300, 300);
      } else {
        ctx.fillStyle = '#334155';
        ctx.fillRect(150, 110, 300, 300);
        ctx.fillStyle = '#94a3b8';
        ctx.textAlign = 'center';
        ctx.font = '16px sans-serif';
        ctx.fillText('📷 Upload image here', 300, 260);
      }
      ctx.restore();

      // Gold wreath circles
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(300, 260, 160, 0.15 * Math.PI, 0.85 * Math.PI, true);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(300, 260, 160, 0.85 * Math.PI, 0.15 * Math.PI);
      ctx.stroke();

      const drawLeaf = (x: number, y: number, angle: number) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle);
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.ellipse(0, 0, 12, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      };

      // Leaves along wreath
      for (let angle = 0.25 * Math.PI; angle <= 0.75 * Math.PI; angle += 0.08 * Math.PI) {
        const xL = 300 + 160 * Math.cos(Math.PI - angle);
        const yL = 260 + 160 * Math.sin(Math.PI - angle);
        drawLeaf(xL, yL, -angle + Math.PI / 4);
        
        const xR = 300 + 160 * Math.cos(angle);
        const yR = 260 + 160 * Math.sin(angle);
        drawLeaf(xR, yR, angle - Math.PI / 4);
      }

      // Title Text
      ctx.fillStyle = textColor || '#f59e0b';
      ctx.font = `900 48px "${fontFamily || 'Outfit'}"`;
      ctx.textAlign = 'center';
      ctx.fillText((recipientName || 'CHAMPION').toUpperCase(), 300, 468, 400);

      // Subtitle
      ctx.fillStyle = '#94a3b8';
      ctx.font = `bold 18px "${fontFamily === 'Outfit' ? 'Montserrat' : fontFamily || 'Outfit'}"`;
      ctx.fillText(message || "World's Best Friend", 300, 512, 400);
    }
  },
  {
    id: 'stamp',
    name: 'Retro Postage Stamp',
    useCase: "For Christmas, travel, or long-distance family",
    description: "Scalloped stamp borders with vintage post marks.",
    badge: 'Vintage',
    image: '/template_stamp.png',
    draw: ({ ctx, img, recipientName, fontFamily, textColor }: DrawParams) => {
      // Stamp Base Card
      ctx.fillStyle = '#faf8f5';
      ctx.fillRect(100, 80, 400, 400);

      // Scalloped cutouts using destination-out
      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = 'black';
      for (let x = 110; x <= 490; x += 30) {
        ctx.beginPath(); ctx.arc(x, 80, 10, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(x, 480, 10, 0, Math.PI * 2); ctx.fill();
      }
      for (let y = 90; y <= 470; y += 30) {
        ctx.beginPath(); ctx.arc(100, y, 10, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(500, y, 10, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();

      // Dashed inner border
      ctx.strokeStyle = '#d1c7bd';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.strokeRect(120, 100, 360, 360);
      ctx.setLineDash([]); // clear dash

      // Stamp Image Box
      const targetX = 140, targetY = 120, targetW = 320, targetH = 250;
      if (img) {
        ctx.save();
        // Custom sepia/contrast tone for retro stamp
        ctx.filter = 'sepia(0.35) contrast(1.15)';
        const imgRatio = img.width / img.height;
        const targetRatio = targetW / targetH;
        let sx, sy, sw, sh;
        if (imgRatio > targetRatio) {
          sh = img.height;
          sw = img.height * targetRatio;
          sx = (img.width - sw) / 2;
          sy = 0;
        } else {
          sw = img.width;
          sh = img.width / imgRatio;
          sx = 0;
          sy = (img.height - sh) / 2;
        }
        ctx.drawImage(img, sx, sy, sw, sh, targetX, targetY, targetW, targetH);
        ctx.restore();
      } else {
        ctx.fillStyle = '#eae2d5';
        ctx.fillRect(targetX, targetY, targetW, targetH);
        ctx.fillStyle = '#8a7d6e';
        ctx.textAlign = 'center';
        ctx.font = '16px sans-serif';
        ctx.fillText('📷 Upload image here', 300, 245);
      }

      // Wavy blue postmark stamp
      ctx.strokeStyle = 'rgba(59, 130, 246, 0.4)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(430, 150, 45, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(430, 150, 40, 0, Math.PI * 2); ctx.stroke();
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(350, 150 + i * 12);
        ctx.bezierCurveTo(380, 140 + i * 12, 420, 160 + i * 12, 450, 150 + i * 12);
        ctx.stroke();
      }

      // Post labels
      ctx.fillStyle = '#57534e';
      ctx.font = `bold 12px sans-serif`;
      ctx.textAlign = 'left';
      ctx.fillText('ALTAY STUDIO POST', 145, 395);

      ctx.textAlign = 'right';
      ctx.fillText('DEMO CITY, ST', 455, 395);

      // Title Text
      ctx.fillStyle = textColor || '#dc2626';
      ctx.font = `bold 54px "${fontFamily || 'Outfit'}"`;
      ctx.textAlign = 'center';
      ctx.fillText((recipientName || 'SPECIAL DELIVERY').toUpperCase(), 300, 435, 340);
    }
  },
  {
    id: 'heart',
    name: 'Sweet Heart Wreath',
    useCase: "For Valentine's, anniversaries, or your loved one",
    description: "A charming rose-colored heart wreath framing your photo.",
    badge: 'Lovely',
    image: '/template_wreath.png',
    draw: ({ ctx, img, recipientName, message, fontFamily, textColor }: DrawParams) => {
      ctx.fillStyle = 'transparent';
      ctx.clearRect(0, 0, 600, 600);

      // Heart mask path
      ctx.save();
      ctx.beginPath();
      const hX = 300, hY = 110;
      ctx.moveTo(hX, hY + 60);
      ctx.bezierCurveTo(hX, hY, hX - 150, hY, hX - 150, hY + 120);
      ctx.bezierCurveTo(hX - 150, hY + 230, hX, hY + 290, hX, hY + 330);
      ctx.bezierCurveTo(hX, hY + 290, hX + 150, hY + 230, hX + 150, hY + 120);
      ctx.bezierCurveTo(hX + 150, hY, hX, hY, hX, hY + 60);
      ctx.closePath();
      ctx.clip();
      
      if (img) {
        // Center-crop covering a 300x330 bounding box
        const imgRatio = img.width / img.height;
        let sx = 0, sy = 0, sw = img.width, sh = img.height;
        if (imgRatio > (300 / 330)) {
          sw = img.height * (300 / 330);
          sx = (img.width - sw) / 2;
        } else {
          sh = img.width / (300 / 330);
          sy = (img.height - sh) / 2;
        }
        ctx.drawImage(img, sx, sy, sw, sh, 150, 90, 300, 330);
      } else {
        ctx.fillStyle = '#fda4af';
        ctx.fillRect(150, 90, 300, 330);
        ctx.fillStyle = '#9f1239';
        ctx.textAlign = 'center';
        ctx.font = '16px sans-serif';
        ctx.fillText('📷 Upload photo here', 300, 240);
      }
      ctx.restore();

      // Heart border stroke
      ctx.strokeStyle = '#f43f5e';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(hX, hY + 60);
      ctx.bezierCurveTo(hX, hY, hX - 150, hY, hX - 150, hY + 120);
      ctx.bezierCurveTo(hX - 150, hY + 230, hX, hY + 290, hX, hY + 330);
      ctx.bezierCurveTo(hX, hY + 290, hX + 150, hY + 230, hX + 150, hY + 120);
      ctx.bezierCurveTo(hX + 150, hY, hX, hY, hX, hY + 60);
      ctx.closePath();
      ctx.stroke();

      // Cute flower nodes around heart outline
      const drawFlower = (x: number, y: number) => {
        ctx.fillStyle = '#fda4af';
        for (let i = 0; i < 5; i++) {
          ctx.beginPath();
          const angle = (i * 2 * Math.PI) / 5;
          ctx.arc(x + 6 * Math.cos(angle), y + 6 * Math.sin(angle), 4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#fef08a';
        ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill();
      };

      drawFlower(150, 230);
      drawFlower(450, 230);
      drawFlower(220, 130);
      drawFlower(380, 130);
      drawFlower(300, 420);

      // Love Text
      ctx.fillStyle = textColor || '#e11d48';
      ctx.font = `bold 54px "${fontFamily || 'Outfit'}"`;
      ctx.textAlign = 'center';
      ctx.fillText(recipientName || 'To My Valentine', 300, 478, 400);
      
      ctx.fillStyle = '#be123c';
      ctx.font = `bold 18px "${fontFamily === 'Outfit' ? 'Montserrat' : fontFamily || 'Outfit'}"`;
      ctx.fillText(message || '', 300, 518, 400);
    }
  }
];

const TEMPLATE_STYLES: Record<string, {
  accentColor: string;
  badgeBg: string;
  badgeText: string;
  activeBg: string;
  activeBorder: string;
  hoverBorder: string;
  icon: string;
}> = {
  polaroid: {
    accentColor: 'text-indigo-600 dark:text-indigo-400',
    badgeBg: 'bg-indigo-500/10 dark:bg-indigo-500/20',
    badgeText: 'text-indigo-600 dark:text-indigo-400',
    activeBg: 'bg-indigo-500/[0.03] dark:bg-indigo-500/[0.05]',
    activeBorder: 'border-indigo-500 dark:border-indigo-500',
    hoverBorder: 'hover:border-indigo-300 dark:hover:border-indigo-800',
    icon: '📸'
  },
  crest: {
    accentColor: 'text-amber-600 dark:text-amber-400',
    badgeBg: 'bg-amber-500/10 dark:bg-amber-500/20',
    badgeText: 'text-amber-600 dark:text-amber-400',
    activeBg: 'bg-amber-500/[0.03] dark:bg-amber-500/[0.05]',
    activeBorder: 'border-amber-500 dark:border-amber-500',
    hoverBorder: 'hover:border-amber-300 dark:hover:border-amber-800',
    icon: '🏆'
  },
  stamp: {
    accentColor: 'text-orange-600 dark:text-orange-400',
    badgeBg: 'bg-orange-500/10 dark:bg-orange-500/20',
    badgeText: 'text-orange-600 dark:text-orange-400',
    activeBg: 'bg-orange-500/[0.03] dark:bg-orange-500/[0.05]',
    activeBorder: 'border-orange-500 dark:border-orange-500',
    hoverBorder: 'hover:border-orange-300 dark:hover:border-orange-800',
    icon: '✉️'
  },
  heart: {
    accentColor: 'text-rose-600 dark:text-rose-400',
    badgeBg: 'bg-rose-500/10 dark:bg-rose-500/20',
    badgeText: 'text-rose-600 dark:text-rose-400',
    activeBg: 'bg-rose-500/[0.03] dark:bg-rose-500/[0.05]',
    activeBorder: 'border-rose-500 dark:border-rose-500',
    hoverBorder: 'hover:border-rose-300 dark:hover:border-rose-800',
    icon: '💖'
  }
};

const DESIGN_FONTS = [
  { name: 'Modern Sans', family: 'Outfit' },
  { name: 'Bold Geometric', family: 'Montserrat' },
  { name: 'Elegant Serif', family: 'Playfair Display' },
  { name: 'Retro Script', family: 'Lobster' },
  { name: 'Distressed Marker', family: 'Permanent Marker' },
  { name: 'Hand Written', family: 'Caveat' }
];

const PRESET_TEXT_COLORS = [
  { name: 'White', hex: '#ffffff' },
  { name: 'Charcoal', hex: '#1e293b' },
  { name: 'Crimson Red', hex: '#be123c' },
  { name: 'Emerald Green', hex: '#047857' },
  { name: 'Amber Gold', hex: '#d97706' },
  { name: 'Royal Blue', hex: '#1d4ed8' }
];

const ROUNDED_FONT = "'SF Pro Rounded', 'SF Pro Display', 'Nunito', -apple-system, system-ui, sans-serif";

// Theme-aware garment icon assets (high-quality transparent PNGs)
const GARMENT_ICONS = {
  tshirt: { light: '/tshirt_light.png', dark: '/tshirt_dark.png' },
  longsleeve: { light: '/longsleeve_light.png', dark: '/longsleeve_dark.png' },
  hoodie: { light: '/hoodie_light.png', dark: '/hoodie_dark.png' },
} as const;

interface GarmentIconProps {
  garment: keyof typeof GARMENT_ICONS;
  className?: string;
  filled?: boolean;
}

const GarmentIcon = ({ garment, className }: GarmentIconProps) => {
  const { theme } = useTheme();
  const src = GARMENT_ICONS[garment][theme === 'dark' ? 'dark' : 'light'];
  return <img src={src} alt={garment} className={className} style={{ objectFit: 'contain' }} draggable={false} />;
};

const ShortSleeveIcon = ({ className, filled }: { className?: string; filled?: boolean }) => (
  <GarmentIcon garment="tshirt" className={className} filled={filled} />
);

const LongSleeveIcon = ({ className, filled }: { className?: string; filled?: boolean }) => (
  <GarmentIcon garment="longsleeve" className={className} filled={filled} />
);

const HoodieIcon = ({ className, filled }: { className?: string; filled?: boolean }) => (
  <GarmentIcon garment="hoodie" className={className} filled={filled} />
);

// Green screen keyer utility
const processGreenScreen = (imageSrc: string): Promise<string> => {
  return new Promise((resolve) => {
    fetch(imageSrc)
      .then((res) => {
        if (!res.ok) throw new Error('Garment background fetch error');
        return res.blob();
      })
      .then((blob) => {
        const objectUrl = URL.createObjectURL(blob);
        const img = new Image();
        img.onload = () => {
          try {
            const canvas = document.createElement('canvas');
            canvas.width = img.width;
            canvas.height = img.height;
            const ctx = canvas.getContext('2d');
            if (!ctx) {
              resolve(imageSrc);
              URL.revokeObjectURL(objectUrl);
              return;
            }
            ctx.drawImage(img, 0, 0);
            const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const data = imageData.data;

            // Key out green background pixels
            for (let i = 0; i < data.length; i += 4) {
              const r = data[i];
              const g = data[i + 1];
              const b = data[i + 2];
              if (g > 80 && g > r * 1.15 && g > b * 1.15) {
                data[i + 3] = 0; // set transparent
              }
            }

            ctx.putImageData(imageData, 0, 0);
            resolve(canvas.toDataURL('image/png'));
            URL.revokeObjectURL(objectUrl);
          } catch (err) {
            resolve(imageSrc);
            URL.revokeObjectURL(objectUrl);
          }
        };
        img.onerror = () => {
          resolve(imageSrc);
          URL.revokeObjectURL(objectUrl);
        };
        img.src = objectUrl;
      })
      .catch(() => {
        resolve(imageSrc);
      });
  });
};

const GIFT_MESSAGE_TEMPLATES: Record<string, Array<{ label: string; text: string }>> = {
  polaroid: [
    { label: '🎄 Holiday', text: 'Capturing our best moments together. Wishing you a season filled with sweet memories and endless laughter.' },
    { label: '🎂 Birthday', text: 'Here\'s to another picture-perfect year of adventures, laughter, and beautiful memories. Happy Birthday!' },
    { label: '✨ Gratitude', text: 'A snapshot of gratitude for always being in my corner. So lucky to have you in my life.' }
  ],
  crest: [
    { label: '🎖️ Honor', text: 'In recognition of your outstanding character, guidance, and the positive impact you make every single day.' },
    { label: '🌱 Mentor', text: 'To an incredible mentor who guides and inspires. Thank you for your leadership and wisdom.' },
    { label: '🤝 Respect', text: 'Celebrating your remarkable dedication, hard work, and support. A small token of my highest regard.' }
  ],
  stamp: [
    { label: '📦 Delivery', text: 'A very special delivery sent straight from the heart. Handle with love and wear with joy!' },
    { label: '✈️ Distance', text: 'No matter the distance, this special package carries all my love and warm thoughts to you.' },
    { label: '🎉 Hugs', text: 'Priority mail containing tons of happy wishes, celebrations, and warm hugs. Enjoy your special gift!' }
  ],
  heart: [
    { label: '💖 Valentine', text: 'To my beautiful Valentine: You make my heart overflow with happiness. Happy Valentine\'s Day!' },
    { label: '🌹 Sweetheart', text: 'Every day with you feels like Valentine\'s Day. Here is a little piece of my heart just for you.' },
    { label: '🧸 With Love', text: 'You are my favorite person, my best friend, and my whole heart. With all my love, forever.' }
  ],
  default: [
    { label: '🎄 Holiday', text: 'Wishing you a beautiful holiday season filled with joy, peace, and wonderful memories.' },
    { label: '🎉 Celebration', text: 'Sending you warm wishes on your special day. May this year bring you endless happiness.' },
    { label: '🎁 Gift Spec', text: 'A special surprise made just for you. Hope it brings a smile to your face!' }
  ]
};

const BUNDLE_PRESETS = [
  { id: 'single' as const, emoji: '👕', name: 'Just the Tee', detail: '1 custom tee', savings: null },
  { id: 'pair' as const, emoji: '👯', name: 'The Pair', detail: '2 matching tees', savings: 'Save 10%' },
  { id: 'keepsake' as const, emoji: '🎁', name: 'Keepsake Set', detail: 'Tee + hoodie + print file', savings: 'Save 15%' },
];

export function GiftPage() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const { products, colors, sizes, loading } = useProducts();
  const { addToCart, openCart } = useCart();

  const productTypes = [
    { key: 'Short Sleeve' as const, label: 'Short Sleeve', icon: ShortSleeveIcon },
    { key: 'Long Sleeve' as const, label: 'Long Sleeve', icon: LongSleeveIcon },
    { key: 'Hoodie' as const, label: 'Hoodie', icon: HoodieIcon },
  ];

  // Campaign wrappers deep-link with ?template=<id> to preselect the design
  // and skip the template step entirely (e.g. /valentines → /gift?template=heart).
  const [searchParams] = useSearchParams();
  const linkedTemplate = TEMPLATE_DESIGNS.find(t => t.id === searchParams.get('template'));

  // Selection configurations
  const [activeTab, setActiveTab] = useState<'template' | 'customize' | 'garment' | 'checkout'>(
    linkedTemplate ? 'customize' : 'template'
  );
  const [selectedTemplate, setSelectedTemplate] = useState(linkedTemplate || TEMPLATE_DESIGNS[0]);
  const [templateChosen, setTemplateChosen] = useState(Boolean(linkedTemplate));
  const [isTemplateDrawerOpen, setIsTemplateDrawerOpen] = useState(false);
  const [personalizeSubTab, setPersonalizeSubTab] = useState<'details' | 'photo'>('photo');
  const [recipientName, setRecipientName] = useState('');
  const [giftMessage, setGiftMessage] = useState('');
  const [selectedFont, setSelectedFont] = useState('Outfit');
  const [selectedTextColorHex, setSelectedTextColorHex] = useState('#1e293b');

  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [tempName, setTempName] = useState('');
  const [tempMessage, setTempMessage] = useState('');

  // Sync temp variables when details modal opens
  useEffect(() => {
    if (isDetailsModalOpen) {
      setTempName(recipientName);
      if (!giftMessage) {
        if (selectedTemplate.id === 'heart') {
          setTempMessage('');
        } else {
          const templates = GIFT_MESSAGE_TEMPLATES[selectedTemplate.id] || GIFT_MESSAGE_TEMPLATES.default;
          setTempMessage(templates[0]?.text || '');
        }
      } else {
        setTempMessage(giftMessage);
      }
    }
  }, [isDetailsModalOpen, recipientName, giftMessage, selectedTemplate]);

  // Garment attributes
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [selectedColor, setSelectedColor] = useState<Color | null>(null);
  const [productSizeQuantities, setProductSizeQuantities] = useState<Record<string, SizeQuantities>>({});

  const [sizeDrawerOpen, setSizeDrawerOpen] = useState(false);
  const [sizeDrawerClosing, setSizeDrawerClosing] = useState(false);
  const sizeDrawerTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const closeSizeDrawer = () => {
    setSizeDrawerClosing(true);
    if (sizeDrawerTimeoutRef.current) clearTimeout(sizeDrawerTimeoutRef.current);
    sizeDrawerTimeoutRef.current = setTimeout(() => {
      setSizeDrawerOpen(false);
      setSizeDrawerClosing(false);
    }, 250);
  };

  const handleSelectProduct = (product: Product) => {
    const doSwitch = (prod: Product) => {
      setSelectedProduct(prod);
      const currentQtys = productSizeQuantities[prod.id] || {};
      const currentTotal = Object.values(currentQtys).reduce((sum, q) => sum + q, 0);
      if (currentTotal === 0) {
        if (prod.has_sizes) {
          setProductSizeQuantities(prev => ({
            ...prev,
            [prod.id]: { 'M': 1 }
          }));
        } else {
          setProductSizeQuantities(prev => ({
            ...prev,
            [prod.id]: { 'One Size': 1 }
          }));
        }
      }
    };

    if (sizeDrawerOpen && selectedProduct?.id !== product.id) {
      setSizeDrawerClosing(true);
      if (sizeDrawerTimeoutRef.current) clearTimeout(sizeDrawerTimeoutRef.current);
      sizeDrawerTimeoutRef.current = setTimeout(() => {
        setSizeDrawerOpen(false);
        setSizeDrawerClosing(false);
        doSwitch(product);
        setTimeout(() => {
          if (product.has_sizes) {
            setSizeDrawerOpen(true);
          }
        }, 50);
      }, 260);
    } else if (selectedProduct?.id === product.id) {
      if (product.has_sizes && !sizeDrawerOpen) {
        setSizeDrawerOpen(true);
        setSizeDrawerClosing(false);
      }
    } else {
      doSwitch(product);
      if (product.has_sizes) {
        setSizeDrawerOpen(true);
        setSizeDrawerClosing(false);
      }
    }
  };

  const totalQuantityAllProducts = useMemo(() => {
    return Object.values(productSizeQuantities).reduce(
      (total, sizeQtys) => total + Object.values(sizeQtys).reduce((sum, q) => sum + q, 0),
      0
    );
  }, [productSizeQuantities]);

  // ── Bundle tiers: the current selection determines the set discount automatically ──
  const bundleTier = useMemo(() => {
    let teeQty = 0;
    let hoodieQty = 0;
    products.forEach(p => {
      const qty = Object.values(productSizeQuantities[p.id] || {}).reduce((sum, q) => sum + q, 0);
      if (p.name.toLowerCase().includes('hoodie')) hoodieQty += qty;
      else teeQty += qty;
    });
    if (hoodieQty >= 1 && teeQty >= 1) {
      return { id: 'keepsake' as const, label: 'The Keepsake Set', discount: 0.15, perk: 'Free digital print file included' };
    }
    if (teeQty + hoodieQty >= 2) {
      return { id: 'pair' as const, label: 'The Pair', discount: 0.10, perk: null };
    }
    return { id: 'single' as const, label: null, discount: 0, perk: null };
  }, [products, productSizeQuantities]);

  const applyBundlePreset = (preset: 'single' | 'pair' | 'keepsake') => {
    const tee = products.find(p => p.name.includes('Short Sleeve')) || products[0];
    const hoodie = products.find(p => p.name.toLowerCase().includes('hoodie'));
    if (!tee) return;
    const defaultSize = (p: Product) => (p.has_sizes ? 'M' : 'One Size');
    const next: Record<string, SizeQuantities> = {};
    if (preset === 'single') {
      next[tee.id] = { [defaultSize(tee)]: 1 };
    } else if (preset === 'pair') {
      next[tee.id] = { [defaultSize(tee)]: 2 };
    } else {
      next[tee.id] = { [defaultSize(tee)]: 1 };
      if (hoodie) next[hoodie.id] = { [defaultSize(hoodie)]: 1 };
    }
    setProductSizeQuantities(next);
    setSelectedProduct(tee);
  };

  const handleIncrementSize = (sizeName: string) => {
    if (!selectedProduct) return;
    const remainingCapacity = 500 - totalQuantityAllProducts;
    if (remainingCapacity <= 0) return;
    
    const current = productSizeQuantities[selectedProduct.id]?.[sizeName] || 0;
    if (current >= 100) return;

    setProductSizeQuantities(prev => ({
      ...prev,
      [selectedProduct.id]: {
        ...(prev[selectedProduct.id] || {}),
        [sizeName]: current + 1
      }
    }));
  };

  const handleDecrementSize = (sizeName: string) => {
    if (!selectedProduct) return;
    const current = productSizeQuantities[selectedProduct.id]?.[sizeName] || 0;
    if (current <= 0) return;

    setProductSizeQuantities(prev => ({
      ...prev,
      [selectedProduct.id]: {
        ...(prev[selectedProduct.id] || {}),
        [sizeName]: current - 1
      }
    }));
  };

  // Uploaded image references
  const [uploadedImage, setUploadedImage] = useState<HTMLImageElement | null>(null);
  const [originalImageFile, setOriginalImageFile] = useState<File | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // AI background removal (cutout) state
  const [bgRemovedImage, setBgRemovedImage] = useState<HTMLImageElement | null>(null);
  const [useBgRemoved, setUseBgRemoved] = useState(false);
  const [bgRemovalProgress, setBgRemovalProgress] = useState<number | null>(null);

  // Compositor properties
  const hiddenCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [composedDesignUrl, setComposedDesignUrl] = useState<string>('');
  const [transparentMockupUrl, setTransparentMockupUrl] = useState<string>('');
  const [isAddingToCart, setIsAddingToCart] = useState(false);
  const [addedItemName, setAddedItemName] = useState<string | null>(null);
  const [redrawCount, setRedrawCount] = useState(0);

  const isDesignDone = templateChosen;
  const isPersonalizeDone = !!uploadedImage || recipientName.trim() !== '' || giftMessage.trim() !== '';
  const isGarmentDone = totalQuantityAllProducts > 0;
  const isAllStepsCompleted = isDesignDone && isPersonalizeDone && isGarmentDone;

  // Sync default options when DB products/colors are loaded
  useEffect(() => {
    if (!loading && products.length > 0) {
      const defaultProduct = products.find(p => p.name.includes('Short Sleeve')) || products[0];
      setSelectedProduct(defaultProduct);
      
      // Initialize default size quantity of 1 for the default product
      const defaultSizeName = defaultProduct.has_sizes ? 'M' : 'One Size';
      setProductSizeQuantities({
        [defaultProduct.id]: {
          [defaultSizeName]: 1
        }
      });
    }
    if (!loading && colors.length > 0) {
      const defaultColor = colors.find(c => c.name === 'White') || colors[0];
      setSelectedColor(defaultColor);
    }
  }, [loading, products, colors]);

  // Load styling Google fonts
  useEffect(() => {
    const link = document.createElement('link');
    link.href = 'https://fonts.googleapis.com/css2?family=Caveat:wght@700&family=Lobster&family=Montserrat:wght@700;900&family=Playfair+Display:ital,wght@0,700;0,900;1,400&family=Permanent+Marker&family=Outfit:wght@600;900&family=Pacifico&display=swap';
    link.rel = 'stylesheet';
    document.head.appendChild(link);
    
    // Trigger canvas redraw once font loading registers
    document.fonts.ready.then(() => {
      setRedrawCount(prev => prev + 1);
    });

    return () => {
      document.head.removeChild(link);
    };
  }, []);

  // Process mockup green screen transparent layer
  useEffect(() => {
    if (!selectedProduct) return;
    let source = '/tshirt_green.png';
    const name = selectedProduct.name.toLowerCase();
    if (name.includes('hoodie')) {
      source = '/hoodie_green.png';
    } else if (name.includes('long')) {
      source = '/longsleeve_green.png';
    }

    processGreenScreen(source).then(url => {
      setTransparentMockupUrl(url);
    });
  }, [selectedProduct]);

  // Canvas render logic
  useEffect(() => {
    const canvas = hiddenCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Call selected template draw function
    selectedTemplate.draw({
      ctx,
      img: useBgRemoved && bgRemovedImage ? bgRemovedImage : uploadedImage,
      recipientName,
      message: giftMessage,
      fontFamily: selectedFont,
      textColor: selectedTextColorHex
    });

    // Update overlay preview URL
    setComposedDesignUrl(canvas.toDataURL('image/png'));
  }, [
    selectedTemplate,
    uploadedImage,
    bgRemovedImage,
    useBgRemoved,
    recipientName,
    giftMessage,
    selectedFont,
    selectedTextColorHex,
    redrawCount,
    selectedProduct,
    selectedColor
  ]);

  // Handle uploaded image file
  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setUploadError('Please choose a valid image file.');
      return;
    }

    if (file.size > 8 * 1024 * 1024) {
      setUploadError('Image size exceeds 8MB. Please use a smaller file.');
      return;
    }

    setUploadError(null);
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        setUploadedImage(img);
        setOriginalImageFile(file);
        setBgRemovedImage(null);
        setUseBgRemoved(false);
        setBgRemovalProgress(null);
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const removePhoto = () => {
    setUploadedImage(null);
    setOriginalImageFile(null);
    setBgRemovedImage(null);
    setUseBgRemoved(false);
    setBgRemovalProgress(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleToggleBackgroundRemoval = async () => {
    if (!uploadedImage || bgRemovalProgress !== null) return;

    // Already processed once — just toggle between original and cutout
    if (bgRemovedImage) {
      setUseBgRemoved(prev => !prev);
      return;
    }

    setBgRemovalProgress(0);
    setUploadError(null);
    try {
      const { removeImageBackground, isSupportedRasterImage } = await import('../lib/backgroundRemover');
      if (originalImageFile && !isSupportedRasterImage(originalImageFile.type)) {
        throw new Error('Background removal supports PNG, JPG, and WebP photos.');
      }
      const dataUrl = await removeImageBackground(
        originalImageFile || uploadedImage.src,
        (pct) => setBgRemovalProgress(pct)
      );
      const img = new Image();
      img.onload = () => {
        setBgRemovedImage(img);
        setUseBgRemoved(true);
        setBgRemovalProgress(null);
      };
      img.onerror = () => {
        setUploadError('Could not process the cutout. Please try another photo.');
        setBgRemovalProgress(null);
      };
      img.src = dataUrl;
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Background removal failed. Please try another photo.');
      setBgRemovalProgress(null);
    }
  };

  // Add to cart process
  const handleAddToCart = async () => {
    if (!selectedProduct || !selectedColor || !composedDesignUrl || totalQuantityAllProducts <= 0) return;

    setIsAddingToCart(true);
    try {
      const canvas = hiddenCanvasRef.current;
      if (!canvas) throw new Error('Design canvas not ready');

      // 1. Export composed design as file Blob
      const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/png'));
      if (!blob) throw new Error('Failed to generate design file blob');
      
      const designFile = new File([blob], 'custom_gift_design.png', { type: 'image/png' });
      
      // 2. Upload file to Supabase storage buckets
      const uploadSessionId = `gift_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      let storagePath = `mock_gift_${Date.now()}`;
      let publicUrl = composedDesignUrl;

      try {
        const uploadResult = await uploadArtworkFile(designFile, uploadSessionId, 'front');
        storagePath = uploadResult.storage_path;
        publicUrl = uploadResult.public_url;
      } catch (err) {
        console.warn('Storage upload error. Proceeding with fallback local previews:', err);
      }

      // 3. Assemble Breakdown & Cart parameters
      const colorAdjustment = selectedColor.price_adjustment;
      
      let totalPrice = 0;
      const productBreakdown = products.map(product => {
        const sizeQuantities = productSizeQuantities[product.id] || {};
        const sizeQuantityItems = product.has_sizes
          ? sizes.map(size => {
              const qty = sizeQuantities[size.name] || 0;
              totalPrice += (product.base_price + colorAdjustment + size.surcharge) * qty;
              return {
                size: size.name,
                quantity: qty,
                surcharge: size.surcharge,
              };
            })
          : [{
              size: 'One Size',
              quantity: sizeQuantities['One Size'] || 0,
              surcharge: 0,
            }];

        if (!product.has_sizes) {
          const qty = sizeQuantities['One Size'] || 0;
          totalPrice += (product.base_price + colorAdjustment) * qty;
        }

        return {
          productId: product.id,
          productName: product.name,
          basePrice: product.base_price,
          imageUrl: product.image_url,
          sizeQuantities: sizeQuantityItems,
        };
      }).filter(product => product.sizeQuantities.some(sq => sq.quantity > 0));

      // Filter products that have quantities > 0 for naming and displays
      const activeProducts = products.filter(p => {
        const qty = Object.values(productSizeQuantities[p.id] || {}).reduce((sum, q) => sum + q, 0);
        return qty > 0;
      });

      const firstProductWithQty = activeProducts[0] || selectedProduct;
      const firstProductSizeQtys = productSizeQuantities[firstProductWithQty.id] || {};
      
      // Generate nice size summary string for the first active product
      const sizeDisplayString = formatSizeQuantities(firstProductSizeQtys);

      // Generate a detailed summary of all configured items
      const itemsSummary = activeProducts
        .map(p => {
          const qty = Object.values(productSizeQuantities[p.id] || {}).reduce((sum, q) => sum + q, 0);
          const sizesStr = formatSizeQuantities(productSizeQuantities[p.id] || {});
          return `${p.name}: ${qty} total (${sizesStr})`;
        })
        .join(', ');

      // Apply automatic set discount. Mirrors the pricing engine: the discount
      // percent applies to product base prices only (not surcharges/color).
      const baseUnitsTotal = products.reduce((sum, product) => {
        const qty = Object.values(productSizeQuantities[product.id] || {}).reduce((s, q) => s + q, 0);
        return sum + product.base_price * qty;
      }, 0);
      const bundleSavings = baseUnitsTotal * bundleTier.discount;
      const discountedTotal = totalPrice - bundleSavings;
      const bundleNote = bundleTier.discount > 0
        ? ` Bundle: ${bundleTier.label} (${Math.round(bundleTier.discount * 100)}% off, saved $${bundleSavings.toFixed(2)}).${bundleTier.perk ? ` ${bundleTier.perk}.` : ''}`
        : '';

      const cartItem = {
        id: `${Date.now()}`,
        printType: 'Custom',
        printSurcharge: 0,
        color: selectedColor.name,
        colorHex: selectedColor.hex_code,
        colorAdjustment: colorAdjustment,
        notes: `Gift custom frame order. Frame Type: ${selectedTemplate.name}. Recipient: ${recipientName || 'Not specified'}. Message: ${giftMessage || 'Not specified'}. Items: ${itemsSummary}.${bundleNote}`,
        artwork: [
          {
            filename: 'custom_gift_design.png',
            placement: 'front',
            preview: publicUrl,
            storagePath: storagePath,
          }
        ],
        productBreakdown: productBreakdown,
        productType: firstProductWithQty.name,
        size: sizeDisplayString,
        quantity: totalQuantityAllProducts,
        price: discountedTotal / totalQuantityAllProducts,
        bundleDiscountPercent: bundleTier.discount > 0 ? Math.round(bundleTier.discount * 100) : undefined,
        orderType: 'custom' as const,
      };

      // 4. Add to cart
      addToCart(cartItem);

      // Trigger animation banner or modal
      setAddedItemName(recipientName || 'Someone Special');
      setTimeout(() => {
        setAddedItemName(null);
      }, 5000);

    } catch (err: any) {
      console.error(err);
      alert('Failed to add gift item to cart: ' + err.message);
    } finally {
      setIsAddingToCart(false);
    }
  };

  const handleAddClick = () => {
    if (totalQuantityAllProducts <= 0) {
      alert("Please select at least one size and quantity in step 3 (Garment) before adding to cart.");
      setActiveTab('garment');
      return;
    }
    handleAddToCart();
  };

  if (loading || !selectedProduct || !selectedColor) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-10 h-10 animate-spin text-purple-600" />
          <p className="text-sm font-semibold text-slate-500">Loading custom gift templates...</p>
        </div>
      </div>
    );
  }

  const isHoodie = selectedProduct.name.toLowerCase().includes('hoodie');
  
  // Calculate aggregated price metrics
  const colorAdjustment = selectedColor.price_adjustment;
  let totalPrice = 0;
  
  products.forEach(product => {
    const sizeQuantities = productSizeQuantities[product.id] || {};
    if (product.has_sizes) {
      sizes.forEach(size => {
        const qty = sizeQuantities[size.name] || 0;
        totalPrice += (product.base_price + colorAdjustment + size.surcharge) * qty;
      });
    } else {
      const qty = sizeQuantities['One Size'] || 0;
      totalPrice += (product.base_price + colorAdjustment) * qty;
    }
  });

  // Mirrors the pricing engine: bundle percent applies to base prices only
  const baseUnitsTotalDisplay = products.reduce((sum, product) => {
    const qty = Object.values(productSizeQuantities[product.id] || {}).reduce((s, q) => s + q, 0);
    return sum + product.base_price * qty;
  }, 0);
  const bundleSavingsDisplay = baseUnitsTotalDisplay * bundleTier.discount;
  const discountedTotalDisplay = totalPrice - bundleSavingsDisplay;
  const unitPrice = totalQuantityAllProducts > 0 ? discountedTotalDisplay / totalQuantityAllProducts : 0;

  return (
    <div className={`h-[100dvh] lg:h-screen overflow-hidden flex flex-col transition-colors duration-300 ${isDark ? 'bg-slate-950 text-white' : 'bg-slate-50 text-slate-900'}`}>
      <StoreHeader />
      
      {/* Composed hidden canvas */}
      <canvas 
        ref={hiddenCanvasRef} 
        width={600} 
        height={600} 
        className="hidden" 
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-3 py-1 md:px-4 md:py-6 flex flex-col min-h-0 overflow-hidden">
        
        {/* Navigation Breadcrumb */}
        <div className="mb-1 md:mb-6 flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 hover:text-slate-700 dark:hover:text-slate-350 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </Link>
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-extrabold uppercase bg-purple-500/10 border border-purple-500/20 text-purple-600 dark:text-purple-400" style={{ fontFamily: ROUNDED_FONT }}>
            <Gift className="w-3.5 h-3.5" />
            Gift Studio
          </div>
        </div>

        {/* Dynamic Cart Success Banner */}
        {addedItemName && (
          <div className="mb-6 p-4 rounded-2xl bg-emerald-500 text-white shadow-xl shadow-emerald-500/10 flex items-center justify-between animate-fade-in">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center">
                <Check className="w-5 h-5 font-black" />
              </div>
              <div>
                <h4 className="font-bold text-sm">Added Gift Custom Shirt to Cart!</h4>
                <p className="text-xs opacity-90">Custom designed gift for {addedItemName} added successfully.</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button 
                onClick={() => setAddedItemName(null)}
                className="px-3.5 py-1.5 rounded-lg text-xs bg-white/10 hover:bg-white/20 font-bold"
              >
                Keep Designing
              </button>
              <Link
                to="/checkout"
                className="px-4 py-1.5 rounded-lg text-xs bg-white text-slate-900 hover:bg-slate-100 font-bold"
              >
                Checkout Now
              </Link>
            </div>
          </div>
        )}

        {/* Workspace Layout */}
        <div className="flex-1 flex flex-col lg:flex-row gap-2 lg:gap-6 items-stretch min-h-0 overflow-hidden">
          {/* Controls Panel (Left) */}
          <div className="lg:flex-[2.5] flex flex-col min-h-0 h-auto lg:max-h-none overflow-hidden order-2 lg:order-1 flex-shrink-0">
            
            <div className={`p-2 lg:p-6 rounded-3xl border backdrop-blur-md flex flex-col h-auto lg:max-h-none lg:h-full min-h-0 overflow-hidden ${
              isDark 
                ? 'bg-slate-900/40 border-slate-800/80 shadow-slate-950/20' 
                : 'bg-white border-slate-200 shadow-slate-200/50'
            } shadow-lg`}>
              
              {/* Tab Panel Content */}
              <div className="flex-1 min-h-[150px] pr-1 flex flex-col">
                {/* Tab: Template Selection */}
                {activeTab === 'template' && (
                  <div className="animate-fade-in flex flex-col gap-4">
                    <p className="text-xs text-slate-400 dark:text-slate-500 font-bold uppercase tracking-wider" style={{ fontFamily: ROUNDED_FONT }}>Current Design Template</p>
                    
                    {/* Selected Design Card */}
                    <button
                      onClick={() => setIsTemplateDrawerOpen(true)}
                      className={`p-4 rounded-2xl border text-left transition-all duration-300 relative overflow-hidden flex items-center gap-4 group w-full ${
                        isDark 
                          ? 'border-purple-500/30 bg-slate-900/40 hover:border-purple-500/80 shadow-md shadow-purple-500/5' 
                          : 'border-purple-200 bg-white hover:border-purple-400 shadow-md shadow-slate-200/50'
                      }`}
                    >
                      <div className="w-20 h-20 rounded-xl overflow-hidden flex-shrink-0 border border-slate-100 dark:border-slate-800/80 bg-slate-50 dark:bg-slate-900 relative shadow-inner">
                        <img 
                          src={selectedTemplate.image} 
                          alt={selectedTemplate.name} 
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" 
                        />
                      </div>
                      <div className="flex-1 min-w-0 pr-16">
                        <div className="flex items-center gap-2">
                          <h4 className="font-extrabold text-lg text-slate-850 dark:text-slate-100 group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors" style={{ fontFamily: ROUNDED_FONT }}>
                            {selectedTemplate.name}
                          </h4>
                        </div>
                      </div>
                      <div className="absolute right-4 top-1/2 -translate-y-1/2 flex items-center gap-2">
                        <span className="w-9 h-9 rounded-full bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center group-hover:bg-purple-600 group-hover:text-white transition-all duration-200 shadow-sm" title="Change Design Style">
                          <RotateCcw className="w-4.5 h-4.5 group-hover:rotate-180 transition-transform duration-500" />
                          <span className="sr-only">Change Design Style</span>
                        </span>
                      </div>
                    </button>
                  </div>
                )}

                {/* Tab: Personalize — Recipient Details & Photo */}
                {activeTab === 'customize' && (
                  <div className="animate-scale-in">
                    {/* Sub-tabs */}
                    <div className="grid grid-cols-2 gap-1.5 bg-pink-100/60 dark:bg-pink-950/20 p-1 border border-pink-200/80 dark:border-pink-800/40 rounded-2xl mb-2 shadow-inner">
                      {(['photo', 'details'] as const).map((sub) => (
                        <button
                          key={sub}
                          onClick={() => setPersonalizeSubTab(sub)}
                          className={`py-1.5 text-xs font-extrabold rounded-xl transition-all cursor-pointer ${
                            personalizeSubTab === sub
                              ? 'bg-gradient-to-r from-pink-400 to-purple-400 text-white shadow-md scale-[1.02]'
                              : 'text-pink-400 dark:text-pink-300/70 hover:text-purple-500 dark:hover:text-purple-300 hover:bg-white/40 dark:hover:bg-white/5'
                          }`}
                        >
                          {sub === 'details' ? '💌 Details' : '📸 Photo'}
                        </button>
                      ))}
                    </div>

                    {/* Sub-tab content wrapper with fixed height to prevent layout jumps */}
                    <div className="h-[125px] flex flex-col justify-start">
                      {/* Sub-tab: Details */}
                      {personalizeSubTab === 'details' && (
                        <div className="h-full flex flex-col justify-between p-1 animate-fade-in">
                          {/* Envelope Preview Card */}
                          <div 
                            onClick={() => setIsDetailsModalOpen(true)}
                            className="flex items-center justify-between p-2 rounded-xl border border-pink-200/80 dark:border-pink-900/40 bg-gradient-to-r from-pink-500/5 via-purple-500/5 to-pink-500/5 hover:from-pink-500/10 hover:via-purple-500/10 hover:to-pink-500/10 dark:from-pink-950/10 dark:via-purple-950/10 dark:to-pink-950/10 dark:hover:from-pink-950/20 dark:hover:via-purple-950/20 dark:hover:to-pink-950/20 shadow-sm cursor-pointer group transition-all duration-300"
                          >
                            <div className="flex items-center gap-3 min-w-0 flex-1">
                              <div className="relative flex items-center justify-center w-8 h-8 rounded-lg bg-pink-100 dark:bg-pink-950 text-pink-500 dark:text-pink-400 group-hover:scale-110 transition-transform duration-300 flex-shrink-0">
                                <Mail className="w-4 h-4" />
                                <span className="absolute -top-1 -right-1 flex h-2 w-2">
                                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-purple-400 opacity-75"></span>
                                  <span className="relative inline-flex rounded-full h-2 w-2 bg-purple-500"></span>
                                </span>
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                                  {recipientName ? `To: ${recipientName}` : 'To: For Someone Special'}
                                </p>
                                <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate italic mt-0.5">
                                  {giftMessage ? `"${giftMessage}"` : 'No custom message added yet'}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center justify-center w-7 h-7 rounded-lg bg-white/80 dark:bg-slate-900/80 border border-slate-200/50 dark:border-slate-800 text-slate-400 group-hover:text-pink-500 group-hover:border-pink-300 dark:group-hover:border-pink-800 transition-all ml-2 flex-shrink-0">
                              <Edit3 className="w-3.5 h-3.5" />
                            </div>
                          </div>

                          {/* Customize Trigger Button */}
                          <button
                            onClick={() => setIsDetailsModalOpen(true)}
                            className="w-full py-2 bg-gradient-to-r from-pink-500 via-purple-500 to-pink-500 bg-[length:200%_auto] hover:bg-right text-white font-extrabold text-xs rounded-xl shadow-md hover:shadow-lg transition-all duration-500 transform active:scale-95 flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <span>Customize Card Details ✍️</span>
                          </button>
                        </div>
                      )}

                      {/* Sub-tab: Photo Upload */}
                      {personalizeSubTab === 'photo' && (
                        <div className="space-y-2 h-full flex flex-col justify-between">
                          <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*"
                            onChange={handleImageFileChange}
                            className="hidden"
                          />

                          {!uploadedImage ? (
                            <label
                              onClick={() => fileInputRef.current?.click()}
                              className="border-2 border-dashed border-pink-300/70 dark:border-pink-600/40 hover:border-purple-400 dark:hover:border-purple-400 bg-gradient-to-br from-pink-50/80 via-purple-50/60 to-pink-50/80 dark:from-pink-950/20 dark:via-purple-950/15 dark:to-pink-950/20 hover:from-pink-100/90 hover:via-purple-100/70 hover:to-pink-100/90 dark:hover:from-pink-950/30 dark:hover:via-purple-950/25 dark:hover:to-pink-950/30 rounded-2xl p-5 text-center cursor-pointer transition-all flex flex-col items-center justify-center group shadow-sm hover:shadow-md h-full w-full"
                            >
                              <Upload className="w-5 h-5 text-pink-400 dark:text-pink-400/70 group-hover:scale-110 group-hover:text-purple-500 transition-all mb-1.5" />
                              <span className="text-xs font-bold text-pink-600 dark:text-pink-300">Select Image File ✨</span>
                              <span className="text-[9px] text-pink-400/70 dark:text-pink-400/50 mt-0.5">Supports PNG, JPG (Max 8MB)</span>
                            </label>
                          ) : (
                            <div className="p-3 rounded-2xl border border-pink-200/80 dark:border-pink-800/40 bg-gradient-to-br from-pink-50/50 to-purple-50/30 dark:from-pink-950/15 dark:to-purple-950/10 flex items-center justify-between h-full w-full">
                              <div className="flex items-center gap-3 animate-fade-in">
                                <div className="w-12 h-12 rounded-xl overflow-hidden border border-pink-200 dark:border-pink-700 bg-pink-100 dark:bg-pink-950/30 flex-shrink-0 shadow-sm">
                                  <img
                                    src={useBgRemoved && bgRemovedImage ? bgRemovedImage.src : uploadedImage.src}
                                    alt="Uploaded thumbnail"
                                    className="w-full h-full object-cover"
                                  />
                                </div>
                                <div className="min-w-0">
                                  <p className="text-xs font-bold truncate max-w-[120px] sm:max-w-[200px] text-slate-800 dark:text-slate-200">
                                    {originalImageFile?.name || 'custom_gift_image.png'}
                                  </p>
                                  <p className="text-[10px] text-pink-400 dark:text-pink-400/60">
                                    {useBgRemoved && bgRemovedImage
                                      ? 'Background removed ✨'
                                      : originalImageFile ? `${(originalImageFile.size / 1024 / 1024).toFixed(2)} MB` : 'Custom File'}
                                  </p>
                                </div>
                              </div>
                              <div className="flex items-center gap-1.5">
                                <button
                                  onClick={handleToggleBackgroundRemoval}
                                  disabled={bgRemovalProgress !== null}
                                  className={`px-2.5 py-1.5 rounded-xl text-[10px] font-bold border transition-colors cursor-pointer disabled:cursor-wait whitespace-nowrap ${
                                    useBgRemoved && bgRemovedImage
                                      ? 'bg-purple-500 border-purple-400 text-white hover:bg-purple-600'
                                      : 'bg-white dark:bg-slate-800 border-purple-200 dark:border-purple-700 text-purple-600 dark:text-purple-300 hover:bg-purple-50 dark:hover:bg-purple-900/20'
                                  }`}
                                  title={bgRemovedImage
                                    ? (useBgRemoved ? 'Switch back to the original photo' : 'Use the background-free cutout')
                                    : 'Magically remove the photo background — great for pet photos'}
                                >
                                  {bgRemovalProgress !== null ? (
                                    <span className="inline-flex items-center gap-1">
                                      <Loader2 className="w-3 h-3 animate-spin" />
                                      {bgRemovalProgress}%
                                    </span>
                                  ) : bgRemovedImage ? (
                                    useBgRemoved ? '✓ No BG' : 'Use Cutout'
                                  ) : (
                                    '✨ Remove BG'
                                  )}
                                </button>
                                <button
                                  onClick={() => fileInputRef.current?.click()}
                                  className="px-3 py-1.5 rounded-xl text-[10px] font-bold bg-white dark:bg-slate-800 border border-pink-200 dark:border-pink-700 hover:bg-pink-50 dark:hover:bg-pink-900/20 transition-colors cursor-pointer"
                                >
                                  Change
                                </button>
                                <button
                                  onClick={removePhoto}
                                  className="p-2 rounded-xl text-rose-500 bg-rose-500/10 hover:bg-rose-500/20 transition-colors cursor-pointer"
                                  title="Remove Photo"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                    {personalizeSubTab === 'photo' && uploadError && (
                      <p className="text-[11px] text-rose-500 mt-1 font-medium animate-fade-in">⚠️ {uploadError}</p>
                    )}
                  </div>
                )}

                {/* Tab: Garment Selection */}
                {activeTab === 'garment' && (
                  <div className="animate-scale-in flex flex-col gap-2.5">
                    {/* Bundle Presets */}
                    <div>
                      <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-1.5" style={{ fontFamily: ROUNDED_FONT }}>
                        Make It a Set 🎁
                      </p>
                      <div className="grid grid-cols-3 gap-2">
                        {BUNDLE_PRESETS.map(preset => {
                          const isActiveTier = bundleTier.id === preset.id && totalQuantityAllProducts > 0;
                          return (
                            <button
                              key={preset.id}
                              onClick={() => applyBundlePreset(preset.id)}
                              className={`flex flex-col items-center justify-center py-2 px-1.5 rounded-2xl border-2 transition-all cursor-pointer relative text-center ${
                                isActiveTier
                                  ? 'bg-purple-50 border-purple-500 dark:bg-purple-950/30 dark:border-purple-400 shadow-md'
                                  : 'bg-white border-slate-200/80 dark:bg-slate-900/40 dark:border-slate-800/80 hover:border-purple-300 dark:hover:border-purple-700'
                              }`}
                            >
                              {preset.savings && (
                                <span className={`absolute -top-2 right-1.5 px-1.5 py-0.5 rounded-full text-[8px] font-black uppercase tracking-wide shadow-sm ${
                                  isActiveTier
                                    ? 'bg-emerald-500 text-white'
                                    : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400'
                                }`}>
                                  {preset.savings}
                                </span>
                              )}
                              <span className="text-lg leading-none mb-1">{preset.emoji}</span>
                              <span className={`text-[10px] font-black leading-tight ${
                                isActiveTier ? 'text-purple-700 dark:text-purple-300' : 'text-slate-600 dark:text-slate-300'
                              }`} style={{ fontFamily: ROUNDED_FONT }}>
                                {preset.name}
                              </span>
                              <span className="text-[8.5px] font-semibold text-slate-400 dark:text-slate-500 leading-tight mt-0.5">
                                {preset.detail}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Active Set Savings Banner */}
                    {bundleTier.discount > 0 && totalQuantityAllProducts > 0 && (
                      <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 animate-fade-in">
                        <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 leading-tight">
                          {bundleTier.label} — {Math.round(bundleTier.discount * 100)}% off applied
                          {bundleTier.perk ? ' · Free digital print file' : ''}
                        </span>
                        <span className="text-[11px] font-black text-emerald-700 dark:text-emerald-300 whitespace-nowrap ml-2">
                          <s className="opacity-50 mr-1.5 font-bold">${totalPrice.toFixed(2)}</s>
                          ${discountedTotalDisplay.toFixed(2)}
                        </span>
                      </div>
                    )}

                    {/* Garment Grid */}
                    <div>
                      <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-1.5" style={{ fontFamily: ROUNDED_FONT }}>
                        Adjust Garments & Sizes
                      </p>
                      <div className="grid grid-cols-3 gap-2">
                      {productTypes.map(pt => {
                        const prod = products.find(p => p.name.toLowerCase().includes(pt.key.toLowerCase()));
                        if (!prod) return null;
                        const isActive = selectedProduct?.id === prod.id;
                        const prodQty = Object.values(productSizeQuantities[prod.id] || {}).reduce((sum, q) => sum + q, 0);
                        const hasQuantity = prodQty > 0;
                        const Icon = pt.icon;
                        return (
                          <button
                            key={pt.key}
                            onClick={() => handleSelectProduct(prod)}
                            className={`flex flex-col items-center justify-center py-3 px-2 rounded-[16px] border-2 transition-all cursor-pointer relative ${
                              isActive
                                ? 'bg-amber-50 border-amber-500 text-amber-700 shadow-md dark:bg-amber-950/30 dark:border-amber-400 dark:text-amber-300'
                                : hasQuantity
                                  ? 'bg-emerald-50/50 border-emerald-300 text-emerald-600 dark:bg-emerald-950/15 dark:border-emerald-600 dark:text-emerald-400'
                                  : 'bg-white border-slate-200/80 text-slate-400 dark:bg-slate-900/40 dark:border-slate-800/80 dark:text-slate-500 hover:border-amber-300 hover:text-amber-500 dark:hover:border-amber-700 dark:hover:text-amber-400'
                            }`}
                          >
                            {hasQuantity && (
                              <span className="absolute top-1.5 left-1.5 w-5 h-5 bg-emerald-500 dark:bg-emerald-600 text-white rounded-full border-2 border-white dark:border-slate-900 flex items-center justify-center shadow-md">
                                <Check className="w-2.5 h-2.5" strokeWidth={3.5} />
                              </span>
                            )}
                            {/* Accent circle background behind icon */}
                            <div className="relative flex items-center justify-center mb-1">
                              <div className={`absolute w-14 h-14 rounded-full ${
                                isActive 
                                  ? 'bg-amber-100 dark:bg-amber-900/30' 
                                  : hasQuantity 
                                    ? 'bg-emerald-100 dark:bg-emerald-900/30' 
                                    : 'bg-slate-100 dark:bg-slate-800/50'
                              }`} />
                              <Icon className="w-12 h-12 relative z-10" filled={false} />
                            </div>
                            <span className="text-[11px] font-bold text-center leading-none truncate w-full" style={{ fontFamily: ROUNDED_FONT }}>{pt.label}</span>
                            {hasQuantity && (
                              <span className={`text-[9px] font-bold mt-0.5 ${isActive ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                                {prodQty} {prodQty === 1 ? 'pc' : 'pcs'}
                              </span>
                            )}
                          </button>
                        );
                      })}
                      </div>
                    </div>
                  </div>
                )}



              </div>

              {/* Bottom Navigation Bar */}
              <div id="gift-studio-tabs" className={`border p-1.5 flex justify-between items-center w-full shadow-lg relative z-20 mt-2 transition-colors backdrop-blur-md rounded-2xl ${
                isDark 
                  ? 'bg-slate-900/60 border-slate-800/80 shadow-slate-950/20' 
                  : 'bg-white/95 border-slate-200 shadow-slate-200/50'
              }`}>
                {/* 1. Design Template */}
                <button
                  onClick={() => {
                    setActiveTab('template');
                  }}
                  className={`flex-1 flex flex-col items-center justify-center py-2 transition-all cursor-pointer rounded-xl relative group ${
                    activeTab === 'template'
                      ? 'font-bold opacity-100 bg-amber-500/10 text-amber-600 dark:bg-amber-500/20 dark:text-amber-400 shadow-sm'
                      : isDesignDone
                        ? 'opacity-90 text-emerald-600 dark:text-emerald-400 bg-emerald-500/5 dark:bg-emerald-500/10'
                        : 'opacity-45 hover:opacity-85 text-slate-500 dark:text-slate-400 hover:bg-slate-100/40 dark:hover:bg-slate-800/30'
                  }`}
                >
                  <div className="relative flex items-center justify-center mb-1">
                    <Sparkles className="w-4.5 h-4.5 sm:w-5 sm:h-5 transition-transform duration-300 group-hover:scale-110" />
                    <span className={`absolute -top-1.5 -right-2 flex items-center justify-center w-4 h-4 rounded-full text-[9px] font-extrabold border transition-all duration-300 ${
                      isDesignDone
                        ? 'bg-emerald-500 border-emerald-400 text-white dark:bg-emerald-600 dark:border-emerald-500'
                        : activeTab === 'template'
                          ? 'bg-amber-500 border-amber-400 text-white dark:bg-amber-600 dark:border-amber-500 scale-105'
                          : 'bg-slate-200 border-slate-300 text-slate-650 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-400 group-hover:scale-105'
                    }`}>
                      {isDesignDone ? (
                        <Check className="w-2.5 h-2.5" strokeWidth={3.5} />
                      ) : (
                        '1'
                      )}
                    </span>
                  </div>
                  <span className="text-[9px] sm:text-xs font-black uppercase tracking-wider transition-colors duration-300" style={{ fontFamily: ROUNDED_FONT }}>Design</span>
                </button>

                {/* 2. Personalize */}
                <button
                  onClick={() => { setTemplateChosen(true); setActiveTab('customize'); }}
                  className={`flex-1 flex flex-col items-center justify-center py-2 transition-all cursor-pointer rounded-xl relative group ${
                    activeTab === 'customize'
                      ? 'font-bold opacity-100 bg-amber-500/10 text-amber-600 dark:bg-amber-500/20 dark:text-amber-400 shadow-sm'
                      : isPersonalizeDone
                        ? 'opacity-90 text-emerald-600 dark:text-emerald-400 bg-emerald-500/5 dark:bg-emerald-500/10'
                        : 'opacity-45 hover:opacity-85 text-slate-500 dark:text-slate-400 hover:bg-slate-100/40 dark:hover:bg-slate-800/30'
                  }`}
                >
                  <div className="relative flex items-center justify-center mb-1">
                    <Type className="w-4.5 h-4.5 sm:w-5 sm:h-5 transition-transform duration-300 group-hover:scale-110" />
                    <span className={`absolute -top-1.5 -right-2 flex items-center justify-center w-4 h-4 rounded-full text-[9px] font-extrabold border transition-all duration-300 ${
                      isPersonalizeDone
                        ? 'bg-emerald-500 border-emerald-400 text-white dark:bg-emerald-600 dark:border-emerald-500'
                        : activeTab === 'customize'
                          ? 'bg-amber-500 border-amber-400 text-white dark:bg-amber-600 dark:border-amber-500 scale-105'
                          : 'bg-slate-200 border-slate-300 text-slate-650 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-400 group-hover:scale-105'
                    }`}>
                      {isPersonalizeDone ? (
                        <Check className="w-2.5 h-2.5" strokeWidth={3.5} />
                      ) : (
                        '2'
                      )}
                    </span>
                  </div>
                  <span className="text-[9px] sm:text-xs font-black uppercase tracking-wider transition-colors duration-300" style={{ fontFamily: ROUNDED_FONT }}>Personalize</span>
                </button>

                {/* 3. Garment & Size */}
                <button
                  onClick={() => { setTemplateChosen(true); setActiveTab('garment'); }}
                  className={`flex-1 flex flex-col items-center justify-center py-2 transition-all cursor-pointer rounded-xl relative group ${
                    activeTab === 'garment'
                      ? 'font-bold opacity-100 bg-amber-500/10 text-amber-600 dark:bg-amber-500/20 dark:text-amber-400 shadow-sm'
                      : isGarmentDone
                        ? 'opacity-90 text-emerald-600 dark:text-emerald-400 bg-emerald-500/5 dark:bg-emerald-500/10'
                        : 'opacity-45 hover:opacity-85 text-slate-500 dark:text-slate-400 hover:bg-slate-100/40 dark:hover:bg-slate-800/30'
                  }`}
                >
                  <div className="relative flex items-center justify-center mb-1">
                    <Package className="w-4.5 h-4.5 sm:w-5 sm:h-5 transition-transform duration-300 group-hover:scale-110" />
                    <span className={`absolute -top-1.5 -right-2 flex items-center justify-center w-4 h-4 rounded-full text-[9px] font-extrabold border transition-all duration-300 ${
                      isGarmentDone
                        ? 'bg-emerald-500 border-emerald-400 text-white dark:bg-emerald-600 dark:border-emerald-500'
                        : activeTab === 'garment'
                          ? 'bg-amber-500 border-amber-400 text-white dark:bg-amber-600 dark:border-amber-500 scale-105'
                          : 'bg-slate-200 border-slate-300 text-slate-650 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-400 group-hover:scale-105'
                    }`}>
                      {isGarmentDone ? (
                        <Check className="w-2.5 h-2.5" strokeWidth={3.5} />
                      ) : (
                        '3'
                      )}
                    </span>
                  </div>
                  <span className="text-[9px] sm:text-xs font-black uppercase tracking-wider transition-colors duration-300" style={{ fontFamily: ROUNDED_FONT }}>Garment</span>
                </button>

                {/* 4. Add — adds to cart & opens drawer */}
                <button
                  onClick={handleAddClick}
                  className={`nav-action-add-btn ${
                    isAllStepsCompleted 
                      ? 'gift-studio' 
                      : 'disabled-btn'
                  }`}
                >
                  <div className="relative flex items-center justify-center mb-1">
                    <ShoppingCart className="w-4.5 h-4.5 sm:w-5 sm:h-5 transition-transform duration-300 group-hover:scale-110" />
                    <span className={`absolute -top-1.5 -right-2 flex items-center justify-center w-4 h-4 rounded-full text-[9px] font-extrabold border transition-all duration-300 ${
                      isAllStepsCompleted
                        ? 'bg-purple-600 border-purple-400 text-white dark:bg-purple-500 dark:border-purple-300 scale-105 group-hover:scale-110'
                        : 'bg-slate-300 border-slate-400 text-slate-500 dark:bg-slate-700 dark:border-slate-600 dark:text-slate-400'
                    }`}>
                      4
                    </span>
                  </div>
                  <span className="text-[9px] sm:text-xs font-black uppercase tracking-wider" style={{ fontFamily: ROUNDED_FONT }}>Add</span>
                </button>

              </div>

            </div>
          </div>

          {/* Garment Mockup Preview & Checkout (Right) */}
          <div className="flex-1 lg:h-full lg:flex-[7.5] flex flex-col min-h-0 overflow-hidden order-1 lg:order-2 lg:max-h-none">
            
            <div className={`flex-1 min-h-0 rounded-3xl border p-0 lg:p-2 flex flex-col items-center justify-center relative overflow-hidden shadow-lg select-none ${
              isDark 
                ? 'bg-gradient-to-b from-slate-900/60 to-slate-950 border-slate-800' 
                : 'bg-gradient-to-b from-slate-100 to-slate-200/50 border-slate-250'
            }`}>
              {/* Blueprint Grid Overlay */}
              <div className="absolute inset-0 bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] dark:bg-[radial-gradient(#334155_1px,transparent_1px)] [background-size:20px_20px] pointer-events-none opacity-40 z-0" />
              
              {/* Mockup Canvas Area */}
              <div className="w-full flex-1 min-h-0 h-full max-w-full lg:max-w-[800px] aspect-[4/5] lg:aspect-square relative flex items-center justify-center z-10 scale-[1.15] lg:scale-[1.15]">
                {activeTab === 'customize' && personalizeSubTab === 'details' ? (
                  composedDesignUrl ? (
                    <div className="absolute inset-0 p-4 flex items-center justify-center pointer-events-none animate-scale-in">
                      <img 
                        src={composedDesignUrl} 
                        alt="Custom Gift Card Preview" 
                        className="max-w-[75%] max-h-[75%] object-contain rounded-2xl shadow-2xl border border-slate-200/10 dark:border-slate-800 bg-white"
                      />
                    </div>
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center text-xs text-slate-400 animate-pulse">
                      Generating card preview...
                    </div>
                  )
                ) : (
                  <>
                    {/* Garment Mockup (Separate layers with matched sizing properties to prevent shifts and avoid parent-mask bugs on Android) */}
                    {transparentMockupUrl ? (
                      <>
                        {/* Dyed Color Layer */}
                        <div
                          className="absolute inset-0 transition-colors duration-500 pointer-events-none"
                          style={{
                            backgroundColor: selectedColor.hex_code || '#ffffff',
                            maskImage: `url(${transparentMockupUrl})`,
                            maskSize: 'contain',
                            maskRepeat: 'no-repeat',
                            maskPosition: 'center',
                            WebkitMaskImage: `url(${transparentMockupUrl})`,
                            WebkitMaskSize: 'contain',
                            WebkitMaskRepeat: 'no-repeat',
                            WebkitMaskPosition: 'center',
                          }}
                        />

                        {/* Photographic Texture Overlay */}
                        <div
                          className="absolute inset-0 pointer-events-none mix-blend-multiply opacity-90"
                          style={{
                            backgroundImage: `url(${transparentMockupUrl})`,
                            backgroundSize: 'contain',
                            backgroundRepeat: 'no-repeat',
                            backgroundPosition: 'center',
                            filter: 'grayscale(100%)',
                          }}
                        />
                      </>
                    ) : (
                      <div className="absolute inset-0 flex items-center justify-center text-xs text-slate-400 animate-pulse">
                        Loading mockups...
                      </div>
                    )}

                    {/* Composited overlay graphic */}
                    <div
                      className={`absolute ${
                        isHoodie
                          ? 'top-[31%] left-[30%] w-[40%] h-[32%]'
                          : 'top-[28%] left-[28%] w-[44%] h-[50%]'
                      } z-10 flex items-center justify-center pointer-events-none`}
                    >
                      {composedDesignUrl && (
                        <img 
                          src={composedDesignUrl} 
                          alt="Composed Canvas Graphic" 
                          className="w-full h-full object-contain drop-shadow-md"
                        />
                      )}
                    </div>
                  </>
                )}
              </div>

            </div>

          </div>

        </div>

      </main>
      {/* Template Selection Drawer */}
      {isTemplateDrawerOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 animate-fade-in">
          {/* Backdrop */}
          <div 
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setIsTemplateDrawerOpen(false)}
          />
          
          {/* Drawer Content Card */}
          <div className={`w-full max-w-xl bg-slate-900/95 dark:bg-slate-950/95 border border-slate-800 rounded-3xl p-6 relative z-10 shadow-2xl flex flex-col max-h-[85vh] sm:max-h-[75vh] animate-scale-in text-white`}>
            {/* Header */}
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-800">
              <div>
                <h3 className="font-extrabold text-base text-white">Choose a Design Template</h3>
                <p className="text-xs text-slate-400 mt-0.5">Select a predefined base style for your gift</p>
              </div>
              <button 
                onClick={() => setIsTemplateDrawerOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-white flex items-center justify-center transition-colors text-xs font-bold"
              >
                ✕
              </button>
            </div>

            {/* List/Grid of templates */}
            <div className="grid grid-cols-2 gap-4 flex-1 overflow-y-auto pr-1 py-1">
              {TEMPLATE_DESIGNS.map(tpl => {
                const style = TEMPLATE_STYLES[tpl.id] || {
                  accentColor: 'text-purple-600 dark:text-purple-400',
                  badgeBg: 'bg-purple-500/10 dark:bg-purple-500/20',
                  badgeText: 'text-purple-600 dark:text-purple-400',
                  activeBg: 'bg-purple-500/[0.03] dark:bg-purple-500/[0.05]',
                  activeBorder: 'border-purple-500',
                  hoverBorder: 'hover:border-purple-300 dark:hover:border-purple-800',
                  icon: '✨'
                };
                const isSelected = selectedTemplate.id === tpl.id;

                return (
                  <button
                    key={tpl.id}
                    onClick={() => {
                      setSelectedTemplate(tpl);
                      setTemplateChosen(true);
                      setIsTemplateDrawerOpen(false);
                      setActiveTab('customize');
                    }}
                    className={`p-3 rounded-2xl border-2 text-left transition-all duration-300 relative overflow-hidden flex flex-col w-full group ${
                      isSelected
                        ? `${style.activeBorder} ${style.activeBg} shadow-lg shadow-purple-500/5`
                        : 'border-slate-800 bg-slate-900/30 backdrop-blur-sm hover:scale-[1.01] hover:border-slate-750'
                    }`}
                  >
                    <div className="w-full aspect-square rounded-xl overflow-hidden border border-slate-800 bg-slate-950 relative shadow-inner mb-3">
                      <img 
                        src={tpl.image} 
                        alt={tpl.name} 
                        className="w-full h-full object-cover group-hover:scale-108 transition-transform duration-500" 
                      />
                    </div>
                    <div className="w-full">
                      <div className="flex items-center gap-1.5 mb-0.5">
                        <h4 className="font-extrabold text-xs text-slate-100 group-hover:text-white transition-colors" style={{ fontFamily: ROUNDED_FONT }}>
                          {tpl.name}
                        </h4>
                      </div>
                      <p className={`text-[10px] font-bold mb-1 ${
                        tpl.id === 'polaroid' ? 'text-indigo-400' :
                        tpl.id === 'crest' ? 'text-amber-400' :
                        tpl.id === 'stamp' ? 'text-orange-400' :
                        tpl.id === 'heart' ? 'text-rose-400' : 'text-purple-400'
                      }`} style={{ fontFamily: ROUNDED_FONT }}>
                        {tpl.useCase}
                      </p>
                      <p className="text-[9px] text-slate-400 leading-normal">
                        {tpl.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Size Quantity Drawer Overlay */}
      {(sizeDrawerOpen || sizeDrawerClosing) && selectedProduct?.has_sizes && (
        <div className="fixed inset-0 z-50 flex items-end justify-center">
          {/* Backdrop */}
          <div
            className={`absolute inset-0 transition-opacity duration-300 ${
              sizeDrawerClosing ? 'bg-transparent' : 'bg-black/25 backdrop-blur-[2px]'
            }`}
            onClick={closeSizeDrawer}
          />

          {/* Drawer Panel */}
          <div
            className={`relative w-full max-w-md mx-2 bg-white dark:bg-slate-900 rounded-t-[28px] border border-b-0 border-slate-200/60 dark:border-slate-800/80 shadow-2xl overflow-hidden ${
              sizeDrawerClosing ? 'animate-slide-out-bottom' : 'animate-slide-in-bottom'
            }`}
          >
            {/* Drag handle */}
            <div className="flex justify-center pt-3 pb-1">
              <div className="w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-700" />
            </div>

            {/* Header */}
            <div className="flex items-center justify-between px-5 pb-3">
              <div>
                <h3
                  className="text-sm font-black text-slate-900 dark:text-white"
                  style={{ fontFamily: ROUNDED_FONT }}
                >
                  {selectedProduct.name}
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                  Select sizes & quantities
                </p>
              </div>
              <button
                onClick={closeSizeDrawer}
                className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
              >
                <span className="text-sm font-bold leading-none">&times;</span>
              </button>
            </div>

            {/* Size Rows */}
            <div className="px-5 pb-2">
              {sizes.map((size, index) => {
                const qty = productSizeQuantities[selectedProduct.id]?.[size.name] || 0;
                const isActive = qty > 0;
                const canIncrement = qty < 100 && totalQuantityAllProducts < 500;
                return (
                  <div
                    key={size.id}
                    className={`flex items-center justify-between py-3 ${
                      index < sizes.length - 1
                        ? 'border-b border-slate-100 dark:border-slate-800/60'
                        : ''
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`w-10 h-10 rounded-xl flex items-center justify-center text-xs font-black transition-colors ${
                          isActive
                            ? 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300'
                            : 'bg-slate-100 dark:bg-slate-800/60 text-slate-400 dark:text-slate-500'
                        }`}
                      >
                        {size.name}
                      </span>
                      {size.surcharge > 0 && (
                        <span className="text-[10px] text-slate-400 font-semibold">
                          +${size.surcharge.toFixed(0)}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2.5">
                      <button
                        onClick={() => handleDecrementSize(size.name)}
                        disabled={isAddingToCart || qty <= 0}
                        className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 flex items-center justify-center disabled:opacity-30 active:scale-90 transition-all cursor-pointer"
                      >
                        <Minus className="w-4 h-4 text-slate-600 dark:text-slate-400" />
                      </button>
                      <span
                        className={`text-base font-black w-7 text-center font-mono ${
                          isActive
                            ? 'text-purple-600 dark:text-purple-400'
                            : 'text-slate-300 dark:text-slate-650'
                        }`}
                      >
                        {qty}
                      </span>
                      <button
                        onClick={() => handleIncrementSize(size.name)}
                        disabled={isAddingToCart || !canIncrement}
                        className="w-9 h-9 rounded-xl bg-purple-600 dark:bg-purple-500 text-white flex items-center justify-center disabled:opacity-30 active:scale-90 transition-all cursor-pointer shadow-sm"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Footer */}
            <div className="px-5 pb-5 pt-2">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                  Total for this product:{' '}
                  <span className="text-slate-900 dark:text-white font-black">
                    {Object.values(productSizeQuantities[selectedProduct.id] || {}).reduce((sum, q) => sum + q, 0)} items
                  </span>
                </span>
              </div>
              <button
                onClick={closeSizeDrawer}
                className="w-full py-3 rounded-2xl bg-gradient-to-r from-purple-600 to-pink-500 text-white font-bold text-sm shadow-lg active:scale-[0.98] transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                <Check className="w-4 h-4" />
                <span style={{ fontFamily: ROUNDED_FONT }}>Done</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Details Customization Modal */}
      {isDetailsModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 animate-fade-in">
          {/* Backdrop */}
          <div 
            className="absolute inset-0 bg-slate-950/60 backdrop-blur-md"
            onClick={() => setIsDetailsModalOpen(false)}
          />

          {/* Modal Container */}
          <div className="relative w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] z-10 animate-scale-in">
            {/* Header */}
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800/80 flex items-center justify-between bg-slate-50/50 dark:bg-slate-950/20">
              <div className="flex items-center gap-2">
                <span className="text-xl">💌</span>
                <h3 className="font-extrabold text-slate-800 dark:text-slate-100 bg-gradient-to-r from-pink-500 to-purple-500 text-transparent bg-clip-text text-sm">
                  Customize Gift Details
                </h3>
              </div>
              <button
                onClick={() => setIsDetailsModalOpen(false)}
                className="w-7 h-7 rounded-full bg-slate-100 hover:bg-pink-100 hover:text-pink-600 dark:bg-slate-800 dark:hover:bg-purple-950/40 dark:hover:text-purple-400 flex items-center justify-center text-slate-400 dark:text-slate-500 transition-colors cursor-pointer text-xs font-bold"
              >
                ✕
              </button>
            </div>

            {/* Scrollable Content */}
            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              {/* Recipient Name Field */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-center px-0.5">
                  <label className="text-[10px] font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                    Recipient Name
                  </label>
                  <span className="text-[9px] font-bold text-slate-405 dark:text-slate-500">
                    {tempName.length}/32
                  </span>
                </div>
                <div className="relative group">
                  <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 group-focus-within:text-pink-500 transition-colors">
                    <User className="w-4 h-4" />
                  </div>
                  <input
                    type="text"
                    value={tempName}
                    onChange={(e) => setTempName(e.target.value.slice(0, 32))}
                    placeholder={selectedTemplate.id === 'stamp' ? 'SPECIAL DELIVERY' : 'For Someone Special'}
                    className="w-full pl-10 pr-4 py-2 border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-850 dark:text-slate-100 rounded-xl font-bold text-xs focus:outline-none focus:border-pink-500/50 focus:ring-2 focus:ring-pink-500/10 dark:focus:ring-purple-500/15 shadow-sm transition-all"
                  />
                </div>
              </div>

              {/* Gift Message Field */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-center px-0.5">
                  <label className="text-[10px] font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                    Gift Message
                  </label>
                  <span className="text-[9px] font-bold text-slate-405 dark:text-slate-500">
                    {tempMessage.length}/120
                  </span>
                </div>
                <div className="relative group">
                  <div className="absolute left-3 top-3 text-slate-400 dark:text-slate-500 group-focus-within:text-pink-500 transition-colors">
                    <MessageSquare className="w-4 h-4" />
                  </div>
                  <textarea
                    value={tempMessage}
                    onChange={(e) => setTempMessage(e.target.value.slice(0, 120))}
                    placeholder="Type a custom message or pick a pre-made template below..."
                    rows={3}
                    className="w-full pl-10 pr-4 py-2 border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-850 dark:text-slate-100 rounded-xl font-bold text-xs focus:outline-none focus:border-pink-500/50 focus:ring-2 focus:ring-pink-500/10 dark:focus:ring-purple-500/15 shadow-sm transition-all resize-none"
                  />
                </div>
              </div>

              {/* Template Suggestions Grid */}
              <div className="space-y-2.5">
                <div className="px-0.5">
                  <h4 className="text-[10px] font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                    Select a Template
                  </h4>
                  <p className="text-[9px] text-slate-400 dark:text-slate-500 mt-0.5">
                    {selectedTemplate.id === 'heart' 
                      ? 'Choose a romantic message below to pre-fill:' 
                      : 'Choose a style to pre-fill:'}
                  </p>
                </div>
                <div className="grid grid-cols-1 gap-2">
                  {(GIFT_MESSAGE_TEMPLATES[selectedTemplate.id] || GIFT_MESSAGE_TEMPLATES.default).map((tpl, idx) => {
                    const isSelected = tempMessage === tpl.text;
                    return (
                      <button
                        key={idx}
                        onClick={() => setTempMessage(tpl.text)}
                        className={`text-left p-3 rounded-2xl border transition-all duration-300 flex flex-col gap-1 cursor-pointer ${
                          isSelected
                            ? 'border-pink-400 dark:border-purple-500 bg-pink-500/5 dark:bg-purple-950/20 ring-2 ring-pink-500/10 dark:ring-purple-500/10'
                            : 'border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/20 hover:border-pink-300 dark:hover:border-purple-900 hover:bg-pink-500/5 dark:hover:bg-purple-950/10'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className={`text-[11px] font-black ${isSelected ? 'text-pink-600 dark:text-purple-400' : 'text-slate-700 dark:text-slate-200'}`}>
                            {tpl.label}
                          </span>
                          {isSelected && (
                            <span className="w-4 h-4 rounded-full bg-pink-500 dark:bg-purple-500 text-white flex items-center justify-center text-[9px] font-bold animate-scale-in">
                              ✓
                            </span>
                          )}
                        </div>
                        <p className={`text-[10px] leading-relaxed ${isSelected ? 'text-slate-850 dark:text-slate-200 font-medium' : 'text-slate-500 dark:text-slate-400'}`}>
                          {tpl.text}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="px-6 py-4 bg-slate-50 dark:bg-slate-950/40 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-end gap-3">
              <button
                onClick={() => setIsDetailsModalOpen(false)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800/50 text-slate-500 dark:text-slate-400 font-bold text-xs transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  setRecipientName(tempName);
                  setGiftMessage(tempMessage);
                  setIsDetailsModalOpen(false);
                }}
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-pink-500 to-purple-500 hover:from-pink-600 hover:to-purple-600 text-white font-extrabold text-xs shadow-md active:scale-95 transition-all cursor-pointer"
              >
                Save Details
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

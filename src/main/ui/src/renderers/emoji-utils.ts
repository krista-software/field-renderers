/**
 * Auto-generates an emoji icon from an option label when no explicit icon is provided.
 *
 * Strategy:
 *  1. If `option.icon` is already set, return it as-is.
 *  2. Look up the label (case-insensitive) in a curated keyword → emoji map.
 *  3. If no keyword match, generate a deterministic emoji from a set of
 *     category-neutral emojis based on a hash of the label text.
 *
 * This keeps renderers visually rich without requiring the host app
 * to supply icons for every option.
 */

/** Curated keyword → emoji map for common terms. */
const KEYWORD_EMOJI: Record<string, string> = {

  // Activities & hobbies
  'swimming': '🏊', 'dancing': '💃', 'sleeping': '😴', 'reading': '📖',
  'driving': '🚗', 'cooking': '🍳', 'eating': '🍽️', 'playing': '🎮',
  'running': '🏃', 'hiking': '🥾', 'cycling': '🚴', 'fishing': '🎣',
  'gardening': '🌱', 'painting': '🎨', 'photography': '📷', 'singing': '🎤',
  'writing': '✍️', 'working': '💼', 'exercising': '🏋️', 'yoga': '🧘',
  'meditation': '🧘', 'shopping': '🛍️', 'traveling': '✈️', 'gaming': '🎮',
  'music': '🎵', 'chatting': '💬', 'coding': '💻', 'studying': '📚',
  'walking': '🚶', 'surfing': '🏄', 'skiing': '⛷️', 'camping': '🏕️',
  'climbing': '🧗', 'boxing': '🥊', 'tennis': '🎾', 'basketball': '🏀',
  'football': '⚽', 'soccer': '⚽', 'baseball': '⚾', 'golf': '⛳',
  'bowling': '🎳', 'skating': '⛸️', 'snowboarding': '🏂',

  // Chat / AI
  'chating with ai': '🤖', 'chatting with ai': '🤖', 'ai': '🤖',

  // Vehicles
  'car': '🚗', 'truck': '🚛', 'bus': '🚌', 'motorcycle': '🏍️',
  'bicycle': '🚲', 'boat': '🚤', 'airplane': '✈️', 'train': '🚆',
  'helicopter': '🚁', 'scooter': '🛵', 'van': '🚐', 'suv': '🚙',
  'sedan': '🚗', 'convertible': '🏎️', 'electric': '🔋',

  // Animals
  'dog': '🐕', 'cat': '🐈', 'bird': '🐦', 'fish': '🐟', 'horse': '🐎',
  'rabbit': '🐇', 'turtle': '🐢', 'hamster': '🐹', 'snake': '🐍',

  // Food & drink
  'pizza': '🍕', 'burger': '🍔', 'sushi': '🍣', 'coffee': '☕',
  'tea': '🍵', 'beer': '🍺', 'wine': '🍷', 'cake': '🍰',
  'ice cream': '🍦', 'chocolate': '🍫', 'salad': '🥗', 'fruit': '🍎',

  // Nature & weather
  'sun': '☀️', 'rain': '🌧️', 'snow': '❄️', 'cloud': '☁️',
  'mountain': '🏔️', 'beach': '🏖️', 'forest': '🌲', 'ocean': '🌊',
  'flower': '🌸', 'tree': '🌳', 'star': '⭐', 'moon': '🌙',

  // Objects & concepts
  'phone': '📱', 'computer': '💻', 'book': '📚', 'home': '🏠',
  'office': '🏢', 'school': '🏫', 'hospital': '🏥', 'money': '💰',
  'time': '⏰', 'calendar': '📅', 'email': '📧', 'video': '🎬',
  'camera': '📸', 'key': '🔑', 'lock': '🔒', 'heart': '❤️',
  'fire': '🔥', 'water': '💧', 'earth': '🌍', 'rocket': '🚀',

  // People & gender
  'male': '👨', 'female': '👩', 'man': '👨', 'woman': '👩',
  'boy': '👦', 'girl': '👧', 'baby': '👶', 'child': '🧒',
  'other': '🧑', 'non-binary': '🧑', 'prefer not to say': '🤐',

  // Yes / No / Status
  'yes': '✅', 'no': '❌', 'maybe': '🤔', 'none': '⛔',
  'approved': '✅', 'rejected': '❌', 'pending': '⏳',
  'active': '🟢', 'inactive': '🔴', 'archived': '📦',

  // Priorities & ratings
  'high': '🔴', 'medium': '🟡', 'low': '🟢',
  'critical': '🚨', 'urgent': '⚡', 'normal': '📋',
  'excellent': '⭐', 'good': '👍', 'average': '👌', 'poor': '👎',

  // Professions
  'doctor': '👨‍⚕️', 'teacher': '👩‍🏫', 'engineer': '👷',
  'artist': '👩‍🎨', 'scientist': '👩‍🔬', 'chef': '👨‍🍳',
  'pilot': '👨‍✈️', 'farmer': '👨‍🌾', 'firefighter': '👨‍🚒',
  'student': '🎓', 'developer': '👩‍💻', 'designer': '🎨',
  'manager': '👔', 'nurse': '👩‍⚕️',

  // Countries / regions (common)
  'usa': '🇺🇸', 'india': '🇮🇳', 'uk': '🇬🇧', 'canada': '🇨🇦',
  'australia': '🇦🇺', 'germany': '🇩🇪', 'france': '🇫🇷', 'japan': '🇯🇵',
  'china': '🇨🇳', 'brazil': '🇧🇷', 'mexico': '🇲🇽', 'spain': '🇪🇸',
  'italy': '🇮🇹', 'korea': '🇰🇷', 'russia': '🇷🇺',

  // Sizes
  'small': '🔹', 'large': '🔷', 'extra large': '⬛',
  'xs': '🔹', 'xl': '🔷', 'xxl': '⬛',

  // Colors
  'red': '🔴', 'blue': '🔵', 'green': '🟢', 'yellow': '🟡',
  'orange': '🟠', 'purple': '🟣', 'black': '⚫', 'white': '⚪',
};

/**
 * Fallback emojis used when no keyword match is found.
 * Deterministically selected based on a hash of the label.
 */
const FALLBACK_EMOJIS = [
  '🔷', '🔶', '🟦', '🟧', '🟩', '🟪', '🟥',
  '💎', '🎯', '🏷️', '📌', '🔖', '✨', '🌟',
  '🎪', '🎲', '🧩', '🪄', '🎭', '🪅',
];

/**
 * Simple string hash for deterministic emoji selection.
 */
function hashCode(str: string): number {

  let hash = 0;

  for (let i = 0; i < str.length; i++) {

    hash = ((hash << 5) - hash + str.charCodeAt(i)) | 0;
  }

  return Math.abs(hash);
}

/**
 * Returns an emoji for the given option.
 *
 * @param label  The option label text.
 * @param icon   The explicit icon (if provided by the host app).
 * @returns The icon to display — explicit, keyword-matched, or deterministic fallback.
 */
export function resolveOptionIcon(label: string, icon?: string): string {

  if (icon) {

    return icon;
  }

  const lower = label.toLowerCase().trim();

  // Exact match
  if (KEYWORD_EMOJI[lower]) {

    return KEYWORD_EMOJI[lower];
  }

  // Partial match — check if any keyword is contained in the label
  for (const [keyword, emoji] of Object.entries(KEYWORD_EMOJI)) {

    if (lower.includes(keyword) || keyword.includes(lower)) {

      return emoji;
    }
  }

  // Deterministic fallback
  return FALLBACK_EMOJIS[hashCode(lower) % FALLBACK_EMOJIS.length];
}

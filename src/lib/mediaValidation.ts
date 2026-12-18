export type VideoSourceKind = 'youtube' | 'vimeo' | 'direct-video' | 'invalid';

export interface VideoValidationResult {
  isValid: boolean;
  kind: VideoSourceKind;
  normalizedUrl: string;
  embedUrl?: string;
  autoThumbnailUrl?: string;
  label: string;
  error?: string;
}

const VIDEO_EXT_RE = /\.(mp4|webm|mov|m4v|ogg|ogv)(\?.*)?$/i;

export function extractYouTubeId(rawUrl: string): string | null {
  try {
    const url = new URL(rawUrl);
    const host = url.hostname.replace(/^www\./, '').toLowerCase();
    let candidate: string | null = null;

    if (host === 'youtu.be') {
      candidate = url.pathname.split('/').filter(Boolean)[0] || null;
    } else if (
      host === 'youtube.com' ||
      host === 'm.youtube.com' ||
      host === 'music.youtube.com' ||
      host === 'youtube-nocookie.com'
    ) {
      if (url.pathname === '/watch') {
        candidate = url.searchParams.get('v');
      } else if (url.pathname.startsWith('/embed/')) {
        candidate = url.pathname.split('/')[2] || null;
      } else if (url.pathname.startsWith('/shorts/')) {
        candidate = url.pathname.split('/')[2] || null;
      } else if (url.pathname.startsWith('/live/')) {
        candidate = url.pathname.split('/')[2] || null;
      }
    }

    if (candidate && /^[A-Za-z0-9_-]{11}$/.test(candidate)) {
      return candidate;
    }
    return null;
  } catch {
    return null;
  }
}

export function extractVimeoId(rawUrl: string): string | null {
  try {
    const url = new URL(rawUrl);
    const host = url.hostname.replace(/^www\./, '').toLowerCase();
    if (host === 'vimeo.com') {
      const parts = url.pathname.split('/').filter(Boolean);
      const id = parts[0];
      if (id && /^\d{5,14}$/.test(id)) return id;
    } else if (host === 'player.vimeo.com') {
      const parts = url.pathname.split('/').filter(Boolean);
      if (parts[0] === 'video' && parts[1] && /^\d{5,14}$/.test(parts[1])) {
        return parts[1];
      }
    }
    return null;
  } catch {
    return null;
  }
}

export function validateVideoSource(rawInput: string): VideoValidationResult {
  const trimmed = (rawInput || '').trim();
  if (!trimmed) {
    return {
      isValid: false,
      kind: 'invalid',
      normalizedUrl: '',
      label: 'Wideo salgysy girizilmedi',
      error: 'Wideo faýlyny ýükläň ýa-da YouTube / Vimeo / MP4 salgysyny giriziň.',
    };
  }

  const lower = trimmed.toLowerCase();
  if (lower.startsWith('javascript:') || lower.startsWith('vbscript:') || lower.startsWith('data:text/')) {
    return {
      isValid: false,
      kind: 'invalid',
      normalizedUrl: '',
      label: 'Rugsat berilmeýän salgy',
      error: 'Howpsuzlyk sebäpli bu görnüşdäki salgylar kabul edilmeýär.',
    };
  }

  // Local server upload or browser blob/data video
  if (trimmed.startsWith('/uploads/') || trimmed.startsWith('blob:') || lower.startsWith('data:video/')) {
    return {
      isValid: true,
      kind: 'direct-video',
      normalizedUrl: trimmed,
      label: 'Ýüklenen Wideo Faýly',
    };
  }

  // Try parsing as HTTP(S) URL
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      isValid: false,
      kind: 'invalid',
      normalizedUrl: trimmed,
      label: 'Nädogry URL formaty',
      error: 'Salgy https:// bilen başlamaly (mysal: https://www.youtube.com/watch?v=...).',
    };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return {
      isValid: false,
      kind: 'invalid',
      normalizedUrl: trimmed,
      label: 'Nädogry protokol',
      error: 'Diňe http:// ýa-da https:// salgylar goldanylýar.',
    };
  }

  const ytId = extractYouTubeId(trimmed);
  if (ytId) {
    return {
      isValid: true,
      kind: 'youtube',
      normalizedUrl: trimmed,
      embedUrl: `https://www.youtube.com/embed/${encodeURIComponent(ytId)}?autoplay=1&rel=0`,
      autoThumbnailUrl: `https://img.youtube.com/vi/${encodeURIComponent(ytId)}/hqdefault.jpg`,
      label: 'YouTube Wideo',
    };
  }

  const vimeoId = extractVimeoId(trimmed);
  if (vimeoId) {
    return {
      isValid: true,
      kind: 'vimeo',
      normalizedUrl: trimmed,
      embedUrl: `https://player.vimeo.com/video/${encodeURIComponent(vimeoId)}?autoplay=1`,
      label: 'Vimeo Wideo',
    };
  }

  if (VIDEO_EXT_RE.test(parsed.pathname)) {
    return {
      isValid: true,
      kind: 'direct-video',
      normalizedUrl: trimmed,
      label: 'Göni Wideo Faýly (MP4/WebM)',
    };
  }

  return {
    isValid: false,
    kind: 'invalid',
    normalizedUrl: trimmed,
    label: 'Goldanylmaýan wideo salgysy',
    error: 'YouTube (watch, youtu.be, shorts), Vimeo ýa-da göni .mp4/.webm/.mov salgysyny giriziň.',
  };
}

export interface FileValidationResult {
  valid: boolean;
  extension: string;
  error?: string;
}

export function validateUploadFile(
  file: File,
  allowedExtensions: string[],
  maxSizeMb = 50
): FileValidationResult {
  const parts = file.name.toLowerCase().split('.');
  const extension = parts.length > 1 ? `.${parts.pop()}` : '';

  if (allowedExtensions.length > 0 && !allowedExtensions.includes(extension)) {
    return {
      valid: false,
      extension,
      error: `Rugsat berilýän faýl formatlary: ${allowedExtensions.join(', ')}`,
    };
  }

  const maxBytes = maxSizeMb * 1024 * 1024;
  if (file.size > maxBytes) {
    return {
      valid: false,
      extension,
      error: `Faýlyň ölçegi ${maxSizeMb} MB-dan uly bolmaly däl.`,
    };
  }

  if (file.size === 0) {
    return {
      valid: false,
      extension,
      error: 'Boş faýly ýükläp bolmaz.',
    };
  }

  return { valid: true, extension };
}

export function validateExternalFileUrl(rawUrl: string): { isValid: boolean; error?: string } {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return { isValid: false, error: 'Faýl salgysyny giriziň.' };
  const lower = trimmed.toLowerCase();
  if (lower.startsWith('javascript:') || lower.startsWith('vbscript:') || lower.startsWith('data:')) {
    return { isValid: false, error: 'Bu görnüşdäki salgylar kabul edilmeýär.' };
  }
  if (trimmed.startsWith('/uploads/') || trimmed.startsWith('/assets/')) {
    return { isValid: true };
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return { isValid: true };
    }
    return { isValid: false, error: 'Salgy http:// ýa-da https:// bilen başlamaly.' };
  } catch {
    return { isValid: false, error: 'Dogry internet salgysyny (URL) giriziň.' };
  }
}

import React, { useEffect, useState } from 'react';
import {
  Image,
  ImageResizeMode,
  ImageStyle,
  StyleProp,
} from 'react-native';
import { API_DOMAIN, getAuthHeader, resolveFrappeFileUrl } from '@/api/blueApi';

interface AuthorizedImageProps {
  uri?: string | null;
  authHeader?: string | null;
  style?: StyleProp<ImageStyle>;
  resizeMode?: ImageResizeMode;
  fallback: React.ReactNode;
}

const dataUriCache = new Map<string, string>();

function inferImageMime(uri: string): string {
  const lower = uri.toLowerCase();
  if (lower.includes('.png')) return 'image/png';
  if (lower.includes('.webp')) return 'image/webp';
  return 'image/jpeg';
}

function normalizeDataUriMime(dataUri: string, sourceUri: string): string {
  if (dataUri.startsWith('data:application/octet-stream;')) {
    return dataUri.replace(
      'data:application/octet-stream;',
      `data:${inferImageMime(sourceUri)};`,
    );
  }
  if (dataUri.startsWith('data:;base64,')) {
    return dataUri.replace(
      'data:;base64,',
      `data:${inferImageMime(sourceUri)};base64,`,
    );
  }
  return dataUri;
}

function blobToDataUri(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to read image data'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read image blob'));
    reader.readAsDataURL(blob);
  });
}

/**
 * Renders local, public, or Frappe `/private/files/...` images reliably on Android & iOS.
 * Private/authenticated Frappe images are fetched via fetch() with token auth and converted
 * to cached data URIs so Android Fresco never drops auth headers or caches 403/redirect failures.
 */
export const AuthorizedImage: React.FC<AuthorizedImageProps> = ({
  uri,
  authHeader,
  style,
  resizeMode = 'cover',
  fallback,
}) => {
  const resolvedUri = resolveFrappeFileUrl(uri);
  const isDirectLocal =
    resolvedUri.startsWith('file://') ||
    resolvedUri.startsWith('content://') ||
    resolvedUri.startsWith('data:');

  const isFrappePrivate =
    resolvedUri.startsWith(`${API_DOMAIN}/private/`) ||
    resolvedUri.includes('/private/files/') ||
    resolvedUri.includes('worker_profile.view_document') ||
    resolvedUri.includes('download_file?file_url=');
  const needsAuthFetch =
    !isDirectLocal &&
    resolvedUri.startsWith(API_DOMAIN) &&
    (isFrappePrivate || Boolean(authHeader));

  const [displayUri, setDisplayUri] = useState<string | null>(() => {
    if (!resolvedUri) return null;
    if (isDirectLocal || !needsAuthFetch) return resolvedUri;
    const cacheKey = `${authHeader || ''}|${resolvedUri}`;
    return dataUriCache.get(cacheKey) || null;
  });
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setHasError(false);

    if (!resolvedUri) {
      setDisplayUri(null);
      return () => {
        cancelled = true;
      };
    }

    if (isDirectLocal || !needsAuthFetch) {
      setDisplayUri(resolvedUri);
      return () => {
        cancelled = true;
      };
    }

    const loadAuthenticatedImage = async () => {
      const effectiveAuth = authHeader || (await getAuthHeader());
      if (cancelled) return;

      if (!effectiveAuth) {
        if (isFrappePrivate) {
          setDisplayUri(null);
        } else {
          setDisplayUri(resolvedUri);
        }
        return;
      }

      const cacheKey = `${effectiveAuth}|${resolvedUri}`;
      const cached = dataUriCache.get(cacheKey);
      if (cached) {
        setDisplayUri(cached);
        return;
      }

      try {
        const res = await fetch(resolvedUri, {
          headers: { Authorization: effectiveAuth },
        });
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const contentType = (res.headers.get('content-type') || '').toLowerCase();
        if (contentType.includes('text/html')) {
          throw new Error('Unexpected HTML response for image');
        }
        const blob = await res.blob();
        if (!blob || blob.size === 0) {
          throw new Error('Empty image response');
        }
        if (blob.type && blob.type.toLowerCase().includes('text/html')) {
          throw new Error('Unexpected HTML blob for image');
        }

        const rawDataUri = await blobToDataUri(blob);
        const normalizedUri = normalizeDataUriMime(rawDataUri, resolvedUri);
        dataUriCache.set(cacheKey, normalizedUri);
        if (!cancelled) {
          setDisplayUri(normalizedUri);
        }
      } catch {
        if (!cancelled) {
          setHasError(true);
          setDisplayUri(null);
        }
      }
    };

    loadAuthenticatedImage();

    return () => {
      cancelled = true;
    };
  }, [authHeader, isDirectLocal, isFrappePrivate, needsAuthFetch, resolvedUri]);

  if (!displayUri || hasError) {
    return <>{fallback}</>;
  }

  return (
    <Image
      source={{ uri: displayUri }}
      style={style}
      resizeMode={resizeMode}
      onError={() => setHasError(true)}
    />
  );
};

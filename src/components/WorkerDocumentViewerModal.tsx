import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  Platform,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import { Dirs, FileSystem } from 'react-native-file-access';
import { AlertCircle, Download, FileText, RefreshCw, X } from 'lucide-react-native';
import { WorkerDocumentViewParams } from '@/types';
import { buildWorkerDocumentUrl, getAuthHeader } from '@/api/blueApi';
import i18n from '@/localization/i18n';
import { AppAlert } from '@/utils/appAlert';
import { borderRadius, colors, spacing, typography } from '@/theme';

interface WorkerDocumentViewerModalProps {
  visible: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  viewParams: WorkerDocumentViewParams | null;
  inline?: boolean;
}

function extractBase64FromDataUri(dataUri: string): string {
  const idx = dataUri.indexOf('base64,');
  return idx >= 0 ? dataUri.slice(idx + 7) : '';
}

function blobToDataUri(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed reading file bytes'));
      }
    };
    reader.onerror = () => reject(new Error('Failed converting file blob'));
    reader.readAsDataURL(blob);
  });
}

function friendlyStatusError(status: number, fallbackMsg?: string): string {
  if (fallbackMsg) return fallbackMsg;
  if (status === 400) return i18n.t('profile:viewer.errMissingId');
  if (status === 401) return i18n.t('profile:viewer.errUnauthorized');
  if (status === 403) return i18n.t('profile:viewer.errForbidden');
  if (status === 404) return i18n.t('profile:viewer.errNotFound');
  return i18n.t('profile:viewer.errHttp', { status });
}

function parseContentDispositionFileName(header: string | null): string {
  if (!header) return '';
  const match = /filename\*?=(?:UTF-8'')?["']?([^"';]+)["']?/i.exec(header);
  return match?.[1]?.trim() || '';
}

function isImageKind(mime: string, nameHint: string): boolean {
  if (mime.startsWith('image/')) return true;
  return /\.(png|jpe?g|webp|gif|bmp)(\?.*)?$/i.test(nameHint);
}

function isPdfKind(mime: string, nameHint: string): boolean {
  if (mime.includes('pdf')) return true;
  return /\.pdf(\?.*)?$/i.test(nameHint);
}

function sniffImageMimeFromBase64(b64: string): string | null {
  if (b64.startsWith('/9j/')) return 'image/jpeg';
  if (b64.startsWith('iVBOR')) return 'image/png';
  if (b64.startsWith('R0lGOD')) return 'image/gif';
  if (b64.startsWith('UklGR')) return 'image/webp';
  if (b64.startsWith('Qk')) return 'image/bmp';
  return null;
}

function sniffPdfFromBase64(b64: string): boolean {
  return b64.startsWith('JVBERi0');
}

function buildPdfHtml(base64Pdf: string, renderingLabel: string): string {
  const safeB64 = base64Pdf.replace(/[^A-Za-z0-9+/=]/g, '');
  const escapedMsg = renderingLabel.replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return `<!DOCTYPE html>
<html>
<head>
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=3.0, user-scalable=yes" />
<script src="pdf.min.js"></script>
<style>
  body { margin: 0; padding: 12px; background-color: #0F172A; text-align: center; }
  canvas { width: 100%; height: auto; margin: 0 auto 12px auto; display: block; background: #FFFFFF; border-radius: 8px; }
  #msg { color: #E2E8F0; font-family: sans-serif; font-size: 13px; margin-top: 32px; }
</style>
</head>
<body>
<div id="msg">${escapedMsg}</div>
<div id="pdf-container"></div>
<script>
  try {
    var raw = atob("${safeB64}");
    var bytes = new Uint8Array(raw.length);
    for (var i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
    if (typeof pdfjsLib === 'undefined') {
      throw new Error('Local PDF viewer library failed to load.');
    }
    pdfjsLib.GlobalWorkerOptions.workerSrc = 'pdf.worker.min.js';
    pdfjsLib.getDocument({ data: bytes }).promise.then(function(pdf) {
      document.getElementById('msg').style.display = 'none';
      var container = document.getElementById('pdf-container');
      var renderPage = function(num) {
        pdf.getPage(num).then(function(page) {
          var scale = Math.min(window.devicePixelRatio || 1.5, 2.5);
          var viewport = page.getViewport({ scale: 1.5 });
          var canvas = document.createElement('canvas');
          var ctx = canvas.getContext('2d');
          canvas.height = viewport.height * scale;
          canvas.width = viewport.width * scale;
          ctx.scale(scale, scale);
          page.render({ canvasContext: ctx, viewport: viewport }).promise.then(function() {
            container.appendChild(canvas);
            if (num < pdf.numPages) renderPage(num + 1);
          });
        });
      };
      if (pdf.numPages > 0) renderPage(1);
    }).catch(function(err) {
      document.getElementById('msg').innerText = err && err.message ? err.message : 'Unable to render PDF';
    });
  } catch (e) {
    document.getElementById('msg').innerText = e && e.message ? e.message : 'Invalid PDF data';
  }
</script>
</body>
</html>`;
}

export const WorkerDocumentViewerModal: React.FC<
  WorkerDocumentViewerModalProps
> = ({ visible, onClose, title, subtitle, viewParams, inline = false }) => {
  const { t } = useTranslation(['profile', 'common']);
  const [loading, setLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [authHeader, setAuthHeader] = useState<string | null>(null);
  const [kind, setKind] = useState<'image' | 'pdf' | 'other'>('other');
  const [dataUri, setDataUri] = useState<string | null>(null);
  const [pdfHtml, setPdfHtml] = useState<string | null>(null);
  const [resolvedFileName, setResolvedFileName] = useState<string>(
    subtitle || 'document',
  );

  const loadDocument = useCallback(async () => {
    if (!viewParams) return;
    setLoading(true);
    setErrorMsg(null);
    setDataUri(null);
    setPdfHtml(null);

    try {
      const auth = await getAuthHeader();
      setAuthHeader(auth);
      const url = buildWorkerDocumentUrl({ ...viewParams, download: 0 });
      const res = await fetch(url, {
        method: 'GET',
        headers: auth ? { Authorization: auth } : undefined,
      });

      const contentType = (res.headers.get('content-type') || '').toLowerCase();
      if (!res.ok) {
        let serverMsg: string | undefined;
        if (contentType.includes('application/json')) {
          try {
            const json = await res.json();
            serverMsg = json?.message?.message || json?.message;
          } catch {
            // ignore JSON parse failure
          }
        }
        throw new Error(friendlyStatusError(res.status, serverMsg));
      }

      if (contentType.includes('application/json')) {
        const json = await res.json();
        const serverMsg = json?.message?.message || json?.message;
        throw new Error(serverMsg || t('profile:viewer.errUnexpectedJson'));
      }

      const dispName = parseContentDispositionFileName(
        res.headers.get('content-disposition'),
      );
      const fileHint =
        dispName || viewParams.file_url || subtitle || 'document';
      setResolvedFileName(fileHint.split('/').pop() || fileHint);

      const blob = await res.blob();
      if (!blob || blob.size === 0) {
        throw new Error(t('common:errors.emptyFile'));
      }

      const rawUri = await blobToDataUri(blob);
      const effectiveMime = (contentType || blob.type || '').toLowerCase();
      const b64 = extractBase64FromDataUri(rawUri);
      const sniffedImgMime = sniffImageMimeFromBase64(b64);
      const sniffedPdf = sniffPdfFromBase64(b64);

      if (isImageKind(effectiveMime, fileHint) || sniffedImgMime) {
        const cleanMime =
          sniffedImgMime ||
          (effectiveMime.startsWith('image/')
            ? effectiveMime
            : fileHint.toLowerCase().includes('.png')
            ? 'image/png'
            : 'image/jpeg');
        const fixedUri = b64
          ? `data:${cleanMime};base64,${b64}`
          : rawUri
              .replace('data:application/octet-stream;', `data:${cleanMime};`)
              .replace('data:;base64,', `data:${cleanMime};base64,`);
        setKind('image');
        setDataUri(fixedUri);
      } else if (isPdfKind(effectiveMime, fileHint) || sniffedPdf) {
        const pdfUri = `data:application/pdf;base64,${b64}`;
        setKind('pdf');
        setPdfHtml(buildPdfHtml(b64, t('profile:viewer.renderingPdf')));
        setDataUri(pdfUri);
      } else {
        setKind('other');
        setDataUri(rawUri);
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : t('common:errors.generic'),
      );
    } finally {
      setLoading(false);
    }
  }, [subtitle, t, viewParams]);

  useEffect(() => {
    if (visible && viewParams) {
      loadDocument().catch(() => {});
    } else if (!visible) {
      setDataUri(null);
      setPdfHtml(null);
      setErrorMsg(null);
    }
  }, [visible, viewParams, loadDocument]);

  const handleDownload = async () => {
    if (!viewParams || downloading) return;
    setDownloading(true);
    try {
      const auth = authHeader || (await getAuthHeader());
      const dlUrl = buildWorkerDocumentUrl({ ...viewParams, download: 1 });
      const safeName =
        (resolvedFileName || subtitle || 'document').replace(
          /[^A-Za-z0-9._-]/g,
          '_',
        ) || 'document';
      const localPath = `${Dirs.CacheDir}/${Date.now()}_${safeName}`;
      const res = await FileSystem.fetch(dlUrl, {
        method: 'GET',
        headers: auth ? { Authorization: auth } : undefined,
        path: localPath,
      });

      if (!res.ok) {
        throw new Error(friendlyStatusError(res.status));
      }

      if (Platform.OS === 'android') {
        await FileSystem.cpExternal(localPath, safeName, 'downloads');
        AppAlert.alert(
          title,
          t('profile:viewer.savedToDownloads', { name: safeName }),
        );
      } else {
        await Share.share({
          title: safeName,
          url: `file://${localPath}`,
        });
      }
    } catch (err) {
      AppAlert.alert(
        title,
        err instanceof Error
          ? err.message
          : t('profile:viewer.downloadFailed'),
      );
    } finally {
      setDownloading(false);
    }
  };

  if (!visible || !viewParams) {
    return null;
  }

  const fallbackInlineUrl = buildWorkerDocumentUrl({
    ...viewParams,
    download: 0,
  });

  const viewerContent = (
    <View style={styles.rootWrap}>
      <View style={styles.header}>
        <View style={styles.headerTextCol}>
          <Text style={styles.title} numberOfLines={1}>
            {title}
          </Text>
          <Text style={styles.subtitle} numberOfLines={1}>
            {subtitle || resolvedFileName}
          </Text>
        </View>
        <TouchableOpacity
          onPress={() => loadDocument()}
          disabled={loading}
          style={styles.iconBtn}
        >
          <RefreshCw size={16} color={colors.primary.DEFAULT} />
        </TouchableOpacity>
        <TouchableOpacity onPress={onClose} style={styles.iconBtn}>
          <X size={18} color={colors.text.primary} />
        </TouchableOpacity>
      </View>

      <View style={styles.body}>
        {loading ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="large" color="#FFFFFF" />
            <Text style={styles.loadingText}>
              {t('profile:viewer.loadingDoc')}
            </Text>
          </View>
        ) : errorMsg ? (
          <View style={styles.centerBox}>
            <AlertCircle size={38} color="#F87171" />
            <Text style={styles.errorText}>{errorMsg}</Text>
            <TouchableOpacity
              onPress={() => loadDocument()}
              style={styles.retryBtn}
            >
              <Text style={styles.retryBtnText}>
                {t('common:actions.retry')}
              </Text>
            </TouchableOpacity>
          </View>
        ) : kind === 'image' && dataUri ? (
          <Image
            source={{ uri: dataUri }}
            style={styles.fullImage}
            resizeMode="contain"
            onError={() =>
              setErrorMsg(t('profile:viewer.imagePreviewFailed'))
            }
          />
        ) : kind === 'pdf' && (Platform.OS === 'android' ? pdfHtml : dataUri) ? (
          <View style={styles.webViewWrap}>
            {Platform.OS === 'android' && pdfHtml ? (
              <WebView
                originWhitelist={['*']}
                source={{
                  html: pdfHtml,
                  baseUrl: 'file:///android_asset/pdfjs/',
                }}
                javaScriptEnabled
                domStorageEnabled
                allowFileAccess
                allowFileAccessFromFileURLs
                allowUniversalAccessFromFileURLs
                mixedContentMode="always"
                onError={() =>
                  setErrorMsg(t('profile:viewer.pdfPreviewFailed'))
                }
                style={styles.webView}
              />
            ) : (
              <WebView
                originWhitelist={['*']}
                source={{ uri: dataUri as string }}
                javaScriptEnabled
                style={styles.webView}
              />
            )}
          </View>
        ) : (
          <View style={styles.webViewWrap}>
            <WebView
              source={{
                uri: fallbackInlineUrl,
                headers: authHeader ? { Authorization: authHeader } : undefined,
              }}
              javaScriptEnabled
              onError={() =>
                setErrorMsg(t('profile:viewer.otherPreviewFailed'))
              }
              style={styles.webView}
              startInLoadingState
            />
          </View>
        )}
      </View>

      <View style={styles.footer}>
        <TouchableOpacity
          onPress={handleDownload}
          disabled={loading || downloading || Boolean(errorMsg)}
          style={[
            styles.downloadBtn,
            (loading || downloading || Boolean(errorMsg)) &&
              styles.disabledBtn,
          ]}
          activeOpacity={0.85}
        >
          {downloading ? (
            <ActivityIndicator size="small" color={colors.text.inverse} />
          ) : (
            <Download size={17} color={colors.text.inverse} />
          )}
          <Text style={styles.downloadBtnText}>
            {downloading
              ? t('common:labels.loading')
              : t('common:actions.download')}
          </Text>
        </TouchableOpacity>
        {kind === 'other' && !loading && !errorMsg ? (
          <View style={styles.hintRow}>
            <FileText size={13} color={colors.text.muted} />
            <Text style={styles.hintText}>
              {t('profile:viewer.readyToDownload')}
            </Text>
          </View>
        ) : null}
      </View>
    </View>
  );

  if (inline) {
    return <View style={styles.inlineOverlay}>{viewerContent}</View>;
  }

  return (
    <Modal
      visible
      animationType="slide"
      onRequestClose={onClose}
    >
      <SafeAreaView style={styles.modalSafe} edges={['top', 'bottom']}>
        {viewerContent}
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalSafe: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  inlineOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: colors.surface,
    zIndex: 25,
  },
  rootWrap: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.surface,
    gap: 8,
  },
  headerTextCol: {
    flex: 1,
  },
  title: {
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
  },
  subtitle: {
    fontSize: typography.fontSize.xs,
    color: colors.text.secondary,
    marginTop: 2,
  },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    flex: 1,
    backgroundColor: '#0F172A',
  },
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
    gap: 12,
  },
  webViewWrap: {
    flex: 1,
    width: '100%',
  },
  loadingText: {
    color: '#CBD5E1',
    fontSize: typography.fontSize.sm,
  },
  errorText: {
    color: '#FCA5A5',
    fontSize: typography.fontSize.sm,
    textAlign: 'center',
    lineHeight: 20,
  },
  retryBtn: {
    backgroundColor: colors.primary.DEFAULT,
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: borderRadius.lg,
  },
  retryBtnText: {
    color: colors.text.inverse,
    fontSize: typography.fontSize.xs + 1,
    fontWeight: typography.fontWeight.bold,
  },
  fullImage: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  webView: {
    flex: 1,
    width: '100%',
    backgroundColor: '#0F172A',
  },
  hiddenDownloader: {
    width: 0,
    height: 0,
    opacity: 0,
  },
  footer: {
    padding: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
    gap: 6,
  },
  downloadBtn: {
    backgroundColor: colors.primary.DEFAULT,
    borderRadius: borderRadius.xl,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  disabledBtn: {
    opacity: 0.5,
  },
  downloadBtnText: {
    color: colors.text.inverse,
    fontSize: typography.fontSize.sm + 1,
    fontWeight: typography.fontWeight.bold,
  },
  hintRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  hintText: {
    fontSize: 11,
    color: colors.text.muted,
  },
});

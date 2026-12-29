import {
  errorCodes,
  isErrorWithCode,
  keepLocalCopy,
  pick,
  types,
} from '@react-native-documents/picker';
import { isAllowedProfileFileExtension } from '@/api/blueApi';
import i18n from '@/localization/i18n';
import { FileUploadAsset } from '@/types';

const MIME_TO_EXT: Record<string, string> = {
  'application/pdf': '.pdf',
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'application/msword': '.doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
    '.docx',
};

function ensureFileName(rawName: string | null, mimeType: string | null): string {
  const base = (rawName || `upload_${Date.now()}`).trim();
  if (/\.[a-z0-9]+$/i.test(base)) {
    return base;
  }
  const ext = (mimeType && MIME_TO_EXT[mimeType.toLowerCase()]) || '';
  return ext ? `${base}${ext}` : base;
}

export async function pickUploadAsset(
  kind: 'document' | 'image',
): Promise<FileUploadAsset | null> {
  try {
    const allowedTypes =
      kind === 'image'
        ? [types.images]
        : [types.pdf, types.images, types.doc, types.docx];

    const [result] = await pick({
      mode: 'open',
      type: allowedTypes,
      allowMultiSelection: false,
    });

    if (!result?.uri) {
      return null;
    }

    const name = ensureFileName(result.name, result.type);
    if (!isAllowedProfileFileExtension(name)) {
      throw new Error(
        kind === 'image'
          ? i18n.t('common:errors.unsupportedImage')
          : i18n.t('common:errors.unsupportedFile'),
      );
    }

    let uploadUri = result.uri;
    try {
      const [copyResult] = await keepLocalCopy({
        files: [{ uri: result.uri, fileName: name }],
        destination: 'cachesDirectory',
      });
      if (copyResult?.status === 'success' && copyResult.localUri) {
        uploadUri = copyResult.localUri;
      }
    } catch {
      // Fallback to original content/file URI if local copy fails
    }

    return {
      uri: uploadUri,
      name,
      type: result.type || 'application/octet-stream',
    };
  } catch (err) {
    if (isErrorWithCode(err) && err.code === errorCodes.OPERATION_CANCELED) {
      return null;
    }
    throw err;
  }
}

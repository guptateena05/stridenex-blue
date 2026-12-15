export type AppAlertTone =
  | 'info'
  | 'confirm'
  | 'danger'
  | 'success'
  | 'error'
  | 'phone';

export interface AppAlertButton {
  text?: string;
  style?: 'default' | 'cancel' | 'destructive';
  onPress?: () => void;
}

export interface AppAlertPayload {
  id: number;
  title: string;
  message?: string;
  buttons: AppAlertButton[];
  tone: AppAlertTone;
}

type AlertListener = (payload: AppAlertPayload | null) => void;
type HostChangeListener = () => void;

let nextAlertId = 1;
let currentAlert: AppAlertPayload | null = null;
const alertListeners = new Set<AlertListener>();
const inlineHosts: string[] = [];
const hostListeners = new Set<HostChangeListener>();

function inferTone(
  title: string,
  message: string | undefined,
  buttons: AppAlertButton[],
  explicitTone?: AppAlertTone,
): AppAlertTone {
  if (explicitTone) return explicitTone;
  const hay = `${title} ${message || ''}`.toLowerCase();

  if (buttons.some(b => b.style === 'destructive')) {
    return 'danger';
  }
  if (
    hay.includes('helpline') ||
    hay.includes('calling') ||
    hay.includes('1800-') ||
    hay.includes('phone')
  ) {
    return 'phone';
  }
  if (
    hay.includes('reset') &&
    (hay.includes('completed') || hay.includes('updated') || hay.includes('done'))
  ) {
    return 'success';
  }
  if (buttons.length >= 2) {
    return 'confirm';
  }
  if (
    hay.includes('fail') ||
    hay.includes('could not') ||
    hay.includes('error') ||
    hay.includes('unable') ||
    hay.includes('invalid') ||
    hay.includes('please enter') ||
    hay.includes('select at least')
  ) {
    return 'error';
  }
  return 'info';
}

function notifyAlert() {
  alertListeners.forEach(fn => fn(currentAlert));
}

function notifyHosts() {
  hostListeners.forEach(fn => fn());
}

export const AppAlert = {
  alert(
    title: string,
    message?: string,
    buttons?: AppAlertButton[],
    options?: { tone?: AppAlertTone },
  ) {
    const normalizedButtons: AppAlertButton[] =
      buttons && buttons.length > 0 ? buttons : [{ text: 'OK' }];
    currentAlert = {
      id: nextAlertId++,
      title,
      message,
      buttons: normalizedButtons,
      tone: inferTone(title, message, normalizedButtons, options?.tone),
    };
    notifyAlert();
  },
  dismiss() {
    currentAlert = null;
    notifyAlert();
  },
};

export function subscribeAlert(listener: AlertListener): () => void {
  alertListeners.add(listener);
  listener(currentAlert);
  return () => {
    alertListeners.delete(listener);
  };
}

export function registerInlineAlertHost(hostId: string): () => void {
  inlineHosts.push(hostId);
  notifyHosts();
  return () => {
    const idx = inlineHosts.lastIndexOf(hostId);
    if (idx !== -1) {
      inlineHosts.splice(idx, 1);
      notifyHosts();
    }
  };
}

export function getActiveInlineHostId(): string | null {
  return inlineHosts.length > 0
    ? inlineHosts[inlineHosts.length - 1]
    : null;
}

export function subscribeInlineHosts(listener: HostChangeListener): () => void {
  hostListeners.add(listener);
  return () => {
    hostListeners.delete(listener);
  };
}

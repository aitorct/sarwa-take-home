// The live market, as plan 005, Decision 12, describes: the resolved URLs, the stream's state,
// health, the status capsule's message with a timestamped log, two queries, and five live quotes,
// with controls for the states the device checks reach. It shows as text, so Argent reads each
// state from the accessibility tree; plan 006's capsule is compared against it.
import { onlineManager } from '@tanstack/react-query';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';

import { useAssetHistory, useAssetList, type ListedAsset } from '@/core/api';
import { getDeviceSettings } from '@/core/i18n';
import { useMarket } from '@/core/market';
import {
  useDayChange,
  useLiveQuote,
  useQuoteSubscription,
  useQuoteTail,
  useStreamStatus,
} from '@/core/realtime';
import {
  useCapsule,
  useCapsuleLog,
  useFullScreenState,
  useHealth,
  usePostNotice,
  type Announcement,
  type CapsuleLogEntry,
  type CapsuleMessage,
} from '@/core/status';
import { formatPercent, formatPrice, type FormattingLocale } from '@/lib/format';

import { Controls, Note, Section, StateButton } from '../parts';

/** A spread of the list: the largest stocks, one with a dotted symbol, the highest price and a low one. */
const IDS = ['NVDA', 'AAPL', 'BRK-B', 'LLY', 'INTC'];

const MESSAGE_KEYS = {
  connecting: 'capsule.connecting',
  reconnecting: 'capsule.reconnecting',
  offline: 'capsule.offline',
  unreachable: 'capsule.cantReachMarket',
  live: 'capsule.live',
  refreshFailed: 'capsule.refreshFailed',
} as const satisfies Record<CapsuleMessage, string>;

const ANNOUNCEMENT_KEYS = {
  offline: 'announce.offline',
  cantReachMarket: 'announce.cantReachMarket',
  refreshFailed: 'announce.refreshFailed',
  live: 'announce.live',
  liveAgain: 'announce.liveAgain',
} as const satisfies Record<Announcement, string>;

/** A wall-clock time with milliseconds, in UTC, such as "21:34:05.123". */
function clockTime(ms: number): string {
  return new Date(ms).toISOString().slice(11, 23);
}

/** An age in seconds with one decimal, in the device's number format, such as "2,5" in Spanish. */
function formatSeconds(ms: number, locale: FormattingLocale): string {
  return new Intl.NumberFormat(locale, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(ms / 1000);
}

/**
 * The time on both clocks and the stream's last frame, read every second, so ages stay current.
 * Reads from outside React happen here or through useSyncExternalStore, never in render, where
 * React Compiler would keep the first value.
 */
function useClock(stream: { getLastFrameAt(): number | undefined }) {
  const [clock, setClock] = useState<{ wall: number; monotonic: number; lastFrameAt?: number }>();
  useEffect(() => {
    const read = () =>
      setClock({
        wall: Date.now(),
        monotonic: performance.now(),
        lastFrameAt: stream.getLastFrameAt(),
      });
    read();
    const timer = setInterval(read, 1000);
    return () => clearInterval(timer);
  }, [stream]);
  return clock;
}

function subscribeOnline(listener: () => void) {
  return onlineManager.subscribe(listener);
}

function isOnline() {
  return onlineManager.isOnline();
}

function QuoteLine({ id, asset }: { id: string; asset: ListedAsset | undefined }) {
  const { t } = useTranslation('gallery');
  const headline = useLiveQuote(id);
  const day = useDayChange(id);
  const tail = useQuoteTail(id);
  const locale = getDeviceSettings().formattingLocale;
  if (!headline) return <Note>{`${asset?.symbol ?? id} —`}</Note>;
  const percent = day?.ratio === undefined ? undefined : formatPercent(day.ratio, { locale });
  const line = t('liveData.quote', {
    symbol: asset?.symbol ?? id,
    price: formatPrice(headline.price, { locale, precision: asset?.precision ?? 2 }),
    change: percent ? `${percent.text} (${percent.tone})` : '—',
    move: headline.move,
    points: tail.points.length,
  });
  return (
    <Note>
      {tail.gapAt === undefined
        ? line
        : t('liveData.gap', {
            line,
            time: clockTime(tail.gapAt),
          })}
    </Note>
  );
}

function LogLine({ entry }: { entry: CapsuleLogEntry }) {
  const { t } = useTranslation('gallery');
  const { t: common } = useTranslation('common');
  const time = clockTime(entry.at);
  if (entry.kind === 'announcement') {
    const text = common(ANNOUNCEMENT_KEYS[entry.key as Announcement]);
    return <Note>{t('liveData.logAnnouncement', { time, text })}</Note>;
  }
  const text =
    entry.key === 'hidden'
      ? t('liveData.hidden')
      : common(MESSAGE_KEYS[entry.key as CapsuleMessage]);
  return <Note>{t('liveData.logMessage', { time, text })}</Note>;
}

export function LiveDataSection() {
  const { t } = useTranslation('gallery');
  const { t: common } = useTranslation('common');
  const market = useMarket();
  const clock = useClock(market.stream);
  const network = useSyncExternalStore(
    (listener) => market.network.subscribe(listener),
    () => market.network.isConnected(),
  );
  const online = useSyncExternalStore(subscribeOnline, isOnline);
  const status = useStreamStatus();
  const health = useHealth();
  const capsule = useCapsule();
  const log = useCapsuleLog();
  const postNotice = usePostNotice();
  const list = useAssetList();
  const history = useAssetHistory('AAPL', '1D');
  const [held, setHeld] = useState(true);
  const [fullScreen, setFullScreen] = useState(false);
  useQuoteSubscription(IDS, held);
  // Cleared when the section unmounts.
  useFullScreenState(fullScreen);

  const fetchedAt = (at: number) => (at > 0 ? clockTime(at) : t('liveData.never'));

  return (
    <Section title={t('liveData.title')}>
      <Note>{t('liveData.http', { url: market.config.httpUrl })}</Note>
      <Note>{t('liveData.socket', { url: market.config.streamUrl })}</Note>
      <Note>
        {clock?.lastFrameAt === undefined
          ? t('liveData.streamNoFrame', { state: status.state, attempt: status.attempt })
          : t('liveData.stream', {
              state: status.state,
              attempt: status.attempt,
              seconds: formatSeconds(
                clock.monotonic - clock.lastFrameAt,
                getDeviceSettings().formattingLocale,
              ),
            })}
      </Note>
      <Note>{t('liveData.health', { problem: health.problem ?? t('liveData.none') })}</Note>
      <Note>
        {t('liveData.network', {
          value:
            network === undefined
              ? t('liveData.unknown')
              : network
                ? t('liveData.connected')
                : t('liveData.disconnected'),
        })}
      </Note>
      <Note>
        {t('liveData.online', {
          value: online ? t('liveData.yes') : t('liveData.no'),
        })}
      </Note>
      <Note>
        {t('liveData.capsule', {
          message: capsule.message ? common(MESSAGE_KEYS[capsule.message]) : t('liveData.hidden'),
        })}
      </Note>
      <Note>
        {t('liveData.stale', { value: capsule.stale ? t('liveData.yes') : t('liveData.no') })}
      </Note>
      <Note>
        {t('liveData.query', {
          name: t('liveData.listQuery'),
          status: list.status,
          fetchStatus: list.fetchStatus,
          failures: list.failureCount,
          time: fetchedAt(list.dataUpdatedAt),
        })}
      </Note>
      <Note>
        {t('liveData.query', {
          name: t('liveData.historyQuery'),
          status: history.status,
          fetchStatus: history.fetchStatus,
          failures: history.failureCount,
          time: fetchedAt(history.dataUpdatedAt),
        })}
      </Note>
      {IDS.map((id) => (
        <QuoteLine key={id} id={id} asset={list.data?.find((asset) => asset.id === id)} />
      ))}
      <Note>{t('liveData.log')}</Note>
      {log.map((entry, index) => (
        <LogLine key={`${entry.at}-${index}`} entry={entry} />
      ))}
      <Controls>
        <StateButton
          label={held ? t('liveData.release') : t('liveData.hold')}
          onPress={() => setHeld((current) => !current)}
        />
        <StateButton
          label={t('liveData.refresh')}
          onPress={() => {
            market.stream.reconnectNow();
            void list.refetch();
          }}
        />
        <StateButton label={t('liveData.reconnect')} onPress={() => market.stream.reconnectNow()} />
        <StateButton label={t('liveData.notice')} onPress={postNotice} />
        <StateButton
          label={fullScreen ? t('liveData.fullScreenOff') : t('liveData.fullScreenOn')}
          onPress={() => setFullScreen((current) => !current)}
        />
      </Controls>
    </Section>
  );
}

// The live market, as plan 005, Decision 12, describes: the resolved URLs, the stream's state,
// health, the status capsule's message with a timestamped log, two queries, and five live quotes,
// with controls for the states the device checks reach. It shows as text, so Argent reads each
// state from the accessibility tree; plan 006's capsule is compared against it.
import type { FetchStatus, QueryStatus } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useAssetHistory, useAssetList, useQueriesOnline, type ListedAsset } from '@/core/api';
import { getDeviceSettings, runningDirection } from '@/core/i18n';
import { useMarket } from '@/core/market';
import {
  useDayChange,
  useLiveQuote,
  useQuoteSubscription,
  useQuoteTail,
  useReconnectNow,
  useStreamStatus,
  type Headline,
  type StreamState,
} from '@/core/realtime';
import {
  useCapsule,
  useCapsuleLog,
  useFullScreenState,
  useHealth,
  useNetworkConnected,
  usePostNotice,
  type Announcement,
  type CapsuleLogEntry,
  type CapsuleMessage,
  type Problem,
} from '@/core/status';
import { formatNumber, formatPercent, formatPrice, type Tone } from '@/lib/format';

import { Controls, Readout, Section, StateButton } from '../parts';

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

// The values below are shown in the device's language, like every other string in the section.
const STATE_KEYS = {
  idle: 'liveData.states.idle',
  connecting: 'liveData.states.connecting',
  live: 'liveData.states.live',
  waiting: 'liveData.states.waiting',
  paused: 'liveData.states.paused',
} as const satisfies Record<StreamState, string>;

const PROBLEM_KEYS = {
  connecting: 'liveData.problems.connecting',
  reconnecting: 'liveData.problems.reconnecting',
  offline: 'liveData.problems.offline',
  unreachable: 'liveData.problems.unreachable',
} as const satisfies Record<Problem, string>;

const QUERY_STATUS_KEYS = {
  pending: 'liveData.queryStatuses.pending',
  error: 'liveData.queryStatuses.error',
  success: 'liveData.queryStatuses.success',
} as const satisfies Record<QueryStatus, string>;

const FETCH_STATUS_KEYS = {
  fetching: 'liveData.fetchStatuses.fetching',
  paused: 'liveData.fetchStatuses.paused',
  idle: 'liveData.fetchStatuses.idle',
} as const satisfies Record<FetchStatus, string>;

const TONE_KEYS = {
  up: 'liveData.tones.up',
  down: 'liveData.tones.down',
  neutral: 'liveData.tones.neutral',
} as const satisfies Record<Tone, string>;

const MOVE_KEYS = {
  up: 'liveData.moves.up',
  down: 'liveData.moves.down',
  none: 'liveData.moves.none',
} as const satisfies Record<Headline['move'], string>;

/** A wall-clock time with milliseconds, in UTC, such as "21:34:05.123". */
function clockTime(ms: number): string {
  return new Date(ms).toISOString().slice(11, 23);
}

/** A price's own number of decimals, which the wire format sets to the asset's precision. */
function decimalsOf(price: string): number {
  return price.split('.')[1]?.length ?? 0;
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

function QuoteLine({ id, asset }: { id: string; asset: ListedAsset | undefined }) {
  const { t } = useTranslation('gallery');
  const headline = useLiveQuote(id);
  const day = useDayChange(id);
  const tail = useQuoteTail(id);
  const locale = getDeviceSettings().formattingLocale;
  const symbol = asset?.symbol ?? id;
  if (!headline) return <Readout>{t('liveData.quoteEmpty', { symbol })}</Readout>;
  const percent = day?.ratio === undefined ? undefined : formatPercent(day.ratio, { locale });
  const line = t('liveData.quote', {
    symbol,
    price: formatPrice(headline.price, { locale, precision: decimalsOf(headline.price) }),
    change: percent ? `${percent.text} (${t(TONE_KEYS[percent.tone])})` : t('liveData.noValue'),
    move: t(MOVE_KEYS[headline.move]),
    points: tail.points.length,
  });
  return (
    <Readout>
      {tail.gapAt === undefined
        ? line
        : t('liveData.gap', {
            line,
            time: clockTime(tail.gapAt),
          })}
    </Readout>
  );
}

function LogLine({ entry }: { entry: CapsuleLogEntry }) {
  const { t } = useTranslation('gallery');
  const { t: common } = useTranslation('common');
  const time = clockTime(entry.at);
  if (entry.kind === 'announcement') {
    const text = common(ANNOUNCEMENT_KEYS[entry.key]);
    return <Readout>{t('liveData.logAnnouncement', { time, text })}</Readout>;
  }
  const text = entry.key === 'hidden' ? t('liveData.hidden') : common(MESSAGE_KEYS[entry.key]);
  return <Readout>{t('liveData.logMessage', { time, text })}</Readout>;
}

export function LiveDataSection() {
  const { t } = useTranslation('gallery');
  const { t: common } = useTranslation('common');
  const market = useMarket();
  const clock = useClock(market.stream);
  const network = useNetworkConnected();
  const online = useQueriesOnline();
  const reconnectNow = useReconnectNow();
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
  const settings = getDeviceSettings();

  return (
    <Section title={t('liveData.title')}>
      <Readout>{t('liveData.http', { url: market.config.httpUrl })}</Readout>
      <Readout>{t('liveData.socket', { url: market.config.streamUrl })}</Readout>
      <Readout>
        {t('liveData.language', {
          language: settings.language,
          locale: settings.formattingLocale,
          direction: t(`liveData.directions.${runningDirection()}`),
        })}
      </Readout>
      <Readout>
        {clock?.lastFrameAt === undefined
          ? t('liveData.streamNoFrame', {
              state: t(STATE_KEYS[status.state]),
              attempt: status.attempt,
            })
          : t('liveData.stream', {
              state: t(STATE_KEYS[status.state]),
              attempt: status.attempt,
              seconds: formatNumber((clock.monotonic - clock.lastFrameAt) / 1000, {
                locale: getDeviceSettings().formattingLocale,
                fractionDigits: 1,
              }),
            })}
      </Readout>
      <Readout>
        {t('liveData.health', {
          problem: health.problem ? t(PROBLEM_KEYS[health.problem]) : t('liveData.none'),
        })}
      </Readout>
      <Readout>
        {t('liveData.network', {
          value:
            network === undefined
              ? t('liveData.unknown')
              : network
                ? t('liveData.connected')
                : t('liveData.disconnected'),
        })}
      </Readout>
      <Readout>
        {t('liveData.online', {
          value: online ? t('liveData.yes') : t('liveData.no'),
        })}
      </Readout>
      <Readout>
        {t('liveData.capsule', {
          message: capsule.message ? common(MESSAGE_KEYS[capsule.message]) : t('liveData.hidden'),
        })}
      </Readout>
      <Readout>
        {t('liveData.stale', { value: capsule.stale ? t('liveData.yes') : t('liveData.no') })}
      </Readout>
      <Readout>
        {t('liveData.query', {
          name: t('liveData.listQuery'),
          status: t(QUERY_STATUS_KEYS[list.status]),
          fetchStatus: t(FETCH_STATUS_KEYS[list.fetchStatus]),
          failures: list.failureCount,
          time: fetchedAt(list.dataUpdatedAt),
        })}
      </Readout>
      <Readout>
        {t('liveData.query', {
          name: t('liveData.historyQuery'),
          status: t(QUERY_STATUS_KEYS[history.status]),
          fetchStatus: t(FETCH_STATUS_KEYS[history.fetchStatus]),
          failures: history.failureCount,
          time: fetchedAt(history.dataUpdatedAt),
        })}
      </Readout>
      {IDS.map((id) => (
        <QuoteLine key={id} id={id} asset={list.data?.find((asset) => asset.id === id)} />
      ))}
      <Readout>{t('liveData.log')}</Readout>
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
            reconnectNow();
            void list.refetch();
          }}
        />
        <StateButton label={t('liveData.reconnect')} onPress={reconnectNow} />
        <StateButton label={t('liveData.notice')} onPress={postNotice} />
        <StateButton
          label={fullScreen ? t('liveData.fullScreenOff') : t('liveData.fullScreenOn')}
          onPress={() => setFullScreen((current) => !current)}
        />
      </Controls>
    </Section>
  );
}

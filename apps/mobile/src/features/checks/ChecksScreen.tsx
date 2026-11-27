// Plan 003's device checks, on a development-only screen at markets://checks. It shows what the
// shell can't yet: formatting on Hermes, the range selector, the rolling digits, each haptic, the
// MMKV round trip and the sample capsule. The last code commit of plan 003 removes it.
import { Stack } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { getDeviceSettings } from '@/core/i18n';
import { storage } from '@/core/storage';
import { formatPrice, formatPriceParts, type FormattingLocale } from '@/lib/format';
import { FORMAT_CASES, normalizeSpaces } from '@/lib/format/__fixtures__/cases';
import { feedback, RollingNumber, type FeedbackName, type RollMode } from '@/ui/motion';
import { RangeSelector } from '@/ui/native';

import { showCapsuleSample } from './capsuleSample';

const SAVED_AT = 'checks.savedAt';

const RANGES = [
  ['1D', 'day', 1],
  ['1W', 'week', 1],
  ['1M', 'month', 1],
  ['3M', 'month', 3],
  ['1Y', 'year', 1],
  ['5Y', 'year', 5],
] as const;

type RangeKey = (typeof RANGES)[number][0];

/** Cents to a decimal string, exactly. */
function price(cents: number): string {
  return `${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, '0')}`;
}

function timeFormatting(locale: FormattingLocale): string {
  const start = performance.now();
  for (let index = 0; index < 1000; index += 1) {
    formatPriceParts(price(10000 + index * 37), { locale, precision: 2 });
  }
  return (performance.now() - start).toFixed(1);
}

export function ChecksScreen() {
  const { t } = useTranslation('checks');
  const { t: tRange } = useTranslation('asset-detail');
  const settings = getDeviceSettings();

  const results = FORMAT_CASES.map((check) => {
    const actual = check.run();
    const output = normalizeSpaces(actual);
    const matches = output === check.expected || !!check.alsoAccepted?.includes(output);
    return { ...check, actual, matches };
  });
  const matched = results.filter((result) => result.matches).length;
  const [timings, setTimings] = useState<string[]>([]);

  const [range, setRange] = useState<RangeKey>('1D');
  const rangeLabel = tRange('range.label');
  const options = RANGES.map(([key, unit, count]) => ({
    key,
    label: tRange(`range.short.${key}`),
    spokenLabel: tRange(`range.spoken.${unit}`, { count }),
  }));

  const [roll, setRoll] = useState<{ cents: number; mode: RollMode; locale: FormattingLocale }>({
    cents: 18923,
    mode: 'none',
    locale: settings.formattingLocale,
  });
  const rollTo = (cents: number, mode: RollMode) =>
    setRoll((current) => ({ ...current, cents, mode }));
  const rollOptions = { locale: roll.locale, precision: 2 };

  const [savedAtLaunch] = useState(() => storage.getString(SAVED_AT));
  const [savedNow, setSavedNow] = useState<string>();

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      style={styles.screen}
      contentContainerStyle={styles.content}
    >
      <Stack.Screen options={{ title: t('title') }} />

      <Section title={t('device.title')}>
        <Line>{t('device.language', { value: settings.language })}</Line>
        <Line>{t('device.locale', { value: settings.formattingLocale })}</Line>
        <Line>{t('device.clock', { value: String(settings.hour12) })}</Line>
        <Line>
          {t('device.sample', {
            value: formatPrice('1234.56', { locale: settings.formattingLocale, precision: 2 }),
          })}
        </Line>
      </Section>

      <Section title={t('formatting.title')}>
        <Line strong>
          {matched === results.length
            ? t('formatting.allMatch', { total: results.length })
            : t('formatting.someMatch', { matched, total: results.length })}
        </Line>
        {results.map((result) => (
          <View key={result.name} style={styles.case}>
            <Text style={styles.caption}>{result.name}</Text>
            <Text style={styles.body}>{result.actual}</Text>
            <Text style={result.matches ? styles.caption : styles.mismatch}>
              {result.matches
                ? t('formatting.match')
                : t('formatting.mismatch', { value: result.expected })}
            </Text>
          </View>
        ))}
        <CheckButton
          label={t('formatting.time')}
          onPress={() =>
            setTimings(
              (['en-US', 'es-ES'] as const).map((locale) =>
                t('formatting.timing', { locale, ms: timeFormatting(locale) }),
              ),
            )
          }
        />
        {timings.map((timing) => (
          <Line key={timing}>{timing}</Line>
        ))}
      </Section>

      <Section title={t('range.title')}>
        <RangeSelector
          options={options}
          selected={range}
          accessibilityLabel={rangeLabel}
          onChange={setRange}
        />
        <Line>{t('range.selected', { value: range })}</Line>
      </Section>

      <Section title={t('rolling.title')}>
        <RollingNumber
          parts={formatPriceParts(price(roll.cents), rollOptions)}
          mode={roll.mode}
          accessibilityLabel={formatPrice(price(roll.cents), rollOptions)}
          style={styles.price}
        />
        <View style={styles.buttons}>
          <CheckButton label={t('rolling.up')} onPress={() => rollTo(roll.cents + 1, 'up')} />
          <CheckButton label={t('rolling.down')} onPress={() => rollTo(roll.cents - 1, 'down')} />
          <CheckButton
            label={t('rolling.thousand')}
            onPress={() => {
              rollTo(99999, 'none');
              setTimeout(() => rollTo(100001, 'up'), 800);
            }}
          />
          <CheckButton
            label={t('rolling.tenThousand')}
            onPress={() => {
              rollTo(999999, 'none');
              setTimeout(() => rollTo(1000001, 'up'), 800);
            }}
          />
          <CheckButton
            label={t('rolling.locale')}
            onPress={() =>
              setRoll((current) => ({
                ...current,
                mode: 'none',
                locale: current.locale === 'en-US' ? 'es-ES' : 'en-US',
              }))
            }
          />
          <CheckButton
            label={t('rolling.scrub')}
            onPress={() => rollTo(10000 + Math.floor(Math.random() * 90000), 'shortest')}
          />
          <CheckButton
            label={t('rolling.snapshot')}
            onPress={() => rollTo(10000 + Math.floor(Math.random() * 90000), 'none')}
          />
          <CheckButton label={t('rolling.same')} onPress={() => rollTo(roll.cents, 'up')} />
        </View>
      </Section>

      <Section title={t('haptics.title')}>
        <View style={styles.buttons}>
          {(Object.keys(feedback) as FeedbackName[]).map((name) => (
            <CheckButton key={name} label={name} onPress={() => feedback[name].play()} />
          ))}
        </View>
      </Section>

      <Section title={t('storage.title')}>
        <Line>{t('storage.launch', { value: savedAtLaunch ?? t('storage.none') })}</Line>
        <CheckButton
          label={t('storage.save')}
          onPress={() => {
            const now = new Date().toISOString();
            storage.set(SAVED_AT, now);
            setSavedNow(now);
          }}
        />
        {savedNow ? <Line>{t('storage.saved', { value: savedNow })}</Line> : null}
      </Section>

      <Section title={t('capsule.title')}>
        <View style={styles.buttons}>
          <CheckButton
            label={t('capsule.reconnecting')}
            onPress={() => showCapsuleSample('reconnecting')}
          />
          <CheckButton
            label={t('capsule.cantReachMarket')}
            onPress={() => showCapsuleSample('cantReachMarket')}
          />
          <CheckButton label={t('capsule.hide')} onPress={() => showCapsuleSample(null)} />
        </View>
      </Section>
    </ScrollView>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle} accessibilityRole="header">
        {title}
      </Text>
      {children}
    </View>
  );
}

function Line({ children, strong }: { children: ReactNode; strong?: boolean }) {
  return <Text style={strong ? styles.strong : styles.body}>{children}</Text>;
}

function CheckButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.button}>
      <Text style={styles.buttonLabel}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create((theme) => ({
  screen: { flex: 1, backgroundColor: theme.colors.bg },
  content: { padding: theme.space[4], gap: theme.space[6], paddingBottom: 160 },
  section: { gap: theme.space[2] },
  sectionTitle: { ...theme.typography.sectionTitle, color: theme.colors.textPrimary },
  body: { ...theme.typography.body, color: theme.colors.textPrimary },
  strong: { ...theme.typography.body, fontWeight: '600', color: theme.colors.textPrimary },
  caption: { ...theme.typography.caption, color: theme.colors.textSecondary },
  mismatch: { ...theme.typography.caption, color: theme.colors.down },
  case: {
    paddingVertical: theme.space[1],
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: theme.colors.separator,
  },
  price: { ...theme.typography.priceDisplay, color: theme.colors.textPrimary },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.space[2] },
  button: {
    alignSelf: 'flex-start',
    minHeight: theme.size.touchTarget,
    justifyContent: 'center',
    paddingHorizontal: theme.space[3],
    borderRadius: theme.radius.capsule,
    backgroundColor: theme.colors.surfaceElevated,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: theme.colors.separator,
  },
  buttonLabel: { ...theme.typography.button, color: theme.colors.accent },
}));

// The status capsule with every message from its props, shown, swapped and hidden by hand, with
// none of the real capsule's timing; the Live data section shows the real one for comparison.
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { StatusCapsule, type CapsuleContent, type CapsuleMark } from '@/ui/status';

import { Controls, Note, Section, StateButton } from '../parts';

// The exact keys, so the typed `t` checks each one.
type CapsuleText =
  | 'capsule.connecting'
  | 'capsule.reconnecting'
  | 'capsule.offline'
  | 'capsule.cantReachMarket'
  | 'capsule.live'
  | 'capsule.refreshFailed';
type Announcement = 'announce.offline' | 'announce.cantReachMarket';

type Message = {
  key: string;
  mark: CapsuleMark;
  text: CapsuleText;
  spoken?: Announcement;
};

// The same marks and texts the root layout gives each message.
const MESSAGES: Message[] = [
  { key: 'connecting', mark: 'pulse', text: 'capsule.connecting' },
  { key: 'reconnecting', mark: 'pulse', text: 'capsule.reconnecting' },
  { key: 'offline', mark: 'offline', text: 'capsule.offline', spoken: 'announce.offline' },
  {
    key: 'unreachable',
    mark: 'offline',
    text: 'capsule.cantReachMarket',
    spoken: 'announce.cantReachMarket',
  },
  { key: 'live', mark: 'live', text: 'capsule.live' },
  { key: 'refreshFailed', mark: 'dot', text: 'capsule.refreshFailed' },
];

export function CapsuleSection() {
  const { t } = useTranslation(['gallery', 'common']);
  const [content, setContent] = useState<CapsuleContent>();
  const show = (message: Message) => {
    const text = t(`common:${message.text}`);
    const spokenText = message.spoken ? t(`common:${message.spoken}`) : text;
    setContent({ key: message.key, mark: message.mark, text, spokenText });
  };
  return (
    <Section title={t('gallery:capsule.title')}>
      <Note>{t('gallery:capsule.note')}</Note>
      <Controls>
        {MESSAGES.map((message) => (
          <StateButton
            key={message.key}
            label={t(`common:${message.text}`)}
            onPress={() => show(message)}
          />
        ))}
        <StateButton label={t('gallery:capsule.hide')} onPress={() => setContent(undefined)} />
      </Controls>
      <View style={styles.stage}>
        <StatusCapsule content={content} onInsetChange={() => {}} />
      </View>
    </Section>
  );
}

const styles = StyleSheet.create((theme) => ({
  // Room for two lines and the rise, with the capsule at the bottom as above the tab bar.
  stage: {
    height: 104,
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingBottom: theme.space[2],
    borderRadius: theme.radius.card,
    backgroundColor: theme.colors.surface,
  },
}));

import { useEffect, useMemo, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Share,
  Text,
  TextInput,
  View,
} from "react-native";
import type { Helper } from "../catalog";
import { helperEmoji, helpers } from "../catalog";
import { helperMessage } from "../i18n";
import { buildProfile } from "../profile";
import type { SensoryEvent, Settings } from "../types";

import { Button, Chip, Header, useUi } from "../ui";

export function CardScreen({
  settings,
  events,
  onSaveName,
  onBack,
}: {
  settings: Settings;
  events: SensoryEvent[];
  onSaveName: (name: string) => void;
  onBack: () => void;
}) {
  const { styles, t } = useUi();
  const profile = useMemo(() => buildProfile(events), [events]);
  const suggested = useMemo(
    () => profile.topHelpers.map((item) => item.key),
    [profile],
  );
  const customSuggested = useMemo(
    () => profile.topCustomHelpers.map((item) => item.key),
    [profile],
  );
  const [selected, setSelected] = useState<Helper[]>(suggested);
  const [selectedCustom, setSelectedCustom] = useState<string[]>(customSuggested);
  const [name, setName] = useState(settings.name);
  const [error, setError] = useState<string | null>(null);

  // Save while typing instead of only when the keyboard closes, so tapping
  // Back never throws the name away.
  useEffect(() => {
    if (name.trim().slice(0, 80) === settings.name) return;
    const timer = setTimeout(() => onSaveName(name.trim().slice(0, 80)), 400);
    return () => clearTimeout(timer);
  }, [name, onSaveName, settings.name]);

  function toggleCustomHelper(value: string) {
    setSelectedCustom((current) =>
      current.includes(value)
        ? current.filter((item) => item !== value)
        : [...current, value],
    );
  }

  function toggleHelper(helper: Helper) {
    setSelected((current) =>
      current.includes(helper)
        ? current.filter((item) => item !== helper)
        : [...current, helper],
    );
  }

  const text = useMemo(() => {
    const lines = [`${t("appName")} — ${t("cardTitle")}`];
    if (name.trim()) lines.push("", name.trim());
    lines.push("", t("cardIntro"));
    for (const helper of selected) lines.push(`• ${t(helperMessage[helper])}`);
    for (const custom of selectedCustom) lines.push(`• ${custom}`);
    lines.push("", t("cardHowTitle"));
    lines.push(
      `• ${t("cardHow1")}`,
      `• ${t("cardHow2")}`,
      `• ${t("cardHow3")}`,
      "",
      t("cardDisclaimer"),
    );
    return lines.join("\n");
  }, [name, selected, selectedCustom, t]);

  async function handleShare() {
    if (selected.length === 0) {
      setError(t("cardEmpty"));
      return;
    }
    setError(null);
    try {
      await Share.share({ message: text, title: t("cardTitle") });
    } catch {
      setError(t("shareError"));
    }
  }

  const suggestedLabels = [
    ...suggested.map((item) => t(helperMessage[item])),
    ...customSuggested,
  ].join(" · ");

  return (
    <>
      <Header onBack={onBack} />
      <KeyboardAvoidingView
        style={styles.safe}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
      >
        <Text accessibilityRole="header" style={styles.h1}>
          {t("cardTitle")}
        </Text>

        <View style={styles.section}>
          <Text style={styles.label}>{t("cardName")}</Text>
          <TextInput
            accessibilityLabel={t("cardName")}
            value={name}
            onChangeText={setName}
            placeholder={t("cardNamePlaceholder")}
            placeholderTextColor={styles.caption.color}
            maxLength={80}
            style={styles.input}
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.label}>{t("cardSelect")}</Text>
          {suggestedLabels ? (
            <Text style={styles.caption}>
              {t("cardSuggested")}: {suggestedLabels}
            </Text>
          ) : null}
          <View style={styles.row}>
            {helpers.map((item) => (
              <Chip
                key={item}
                label={t(helperMessage[item])}
                emoji={helperEmoji[item]}
                selected={selected.includes(item)}
                onPress={() => toggleHelper(item)}
              />
            ))}
            {customSuggested.map((item) => (
              <Chip
                key={item}
                label={item}
                selected={selectedCustom.includes(item)}
                onPress={() => toggleCustomHelper(item)}
              />
            ))}
          </View>
        </View>

        {error ? (
          <Text accessibilityLiveRegion="polite" style={styles.error}>
            {error}
          </Text>
        ) : null}

        <View style={styles.section}>
          <Text style={styles.label}>{t("cardPreview")}</Text>
          <View style={styles.preview}>
            <Text selectable style={styles.previewText}>
              {text}
            </Text>
          </View>
        </View>

        <Button label={t("shareCard")} onPress={() => void handleShare()} />
      </ScrollView>
      </KeyboardAvoidingView>
    </>
  );
}

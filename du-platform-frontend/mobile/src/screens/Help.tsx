import React, { useEffect, useMemo, useRef, useState } from "react";
import { Keyboard, Linking, Platform, StyleSheet, Text, View } from "react-native";
import { openSite } from "../openSite";
import { deviceLanguage } from "../deviceLanguage";
import { useNavigation } from "@react-navigation/native";
import * as Crypto from "expo-crypto";
import { ApiError, request, requestOnesaReply, type ChatMessage } from "../api";
import { replyBlocks, type ReplyBlock, type ReplyPiece } from "../replyBlocks";
import { shopDestination, isSitePath } from "../shopDiscovery";
import { businessGuideLink } from "../links";
import { readSearchResponse, type SearchResponse } from "../searchResults";
import { readContactAttempt, sendContactAttempt, type ContactAttempt } from "../contact";
import { PENDING_CONTACT_KEY } from "../session";
import { saveSecurePayload, readSecurePayload, deleteSecurePayload } from "../securePayload";
import { Action, Card, Copy, Field, Heading, Message, Screen, styles } from "../ui";
import { colors, fonts } from "../theme";

const errorMessage=(e:unknown)=>e instanceof Error?e.message:"The service is temporarily unavailable.";
function AssistantReply({ content }: { content: string }) {
  const navigation = useNavigation<any>();
  const blocks = useMemo(() => replyBlocks(content), [content]);
  function open(part: ReplyPiece) {
    const target = part.destination;
    if (target?.screen === "Shop" || target?.screen === "Travel")
      navigation.navigate("Main", { screen: target.screen, params: target.params });
    else if (target) navigation.navigate(target.screen, target.params);
  }
  return <View>
    {blocks.map((block, index) => <View key={index} style={[isListLine(block) && replyStyles.line,
      isListLine(block) && { paddingLeft: Math.min(block.depth, 3) * 20 },
      index > 0 && { marginTop: isListLine(block) && isListLine(blocks[index - 1]) ? 4 : 12 }]}>
      {isListLine(block) && <Text style={[styles.copy, replyStyles.mark]} accessible={false} accessibilityElementsHidden
        importantForAccessibility="no">{block.type === "number" ? block.mark : "•"}</Text>}
      <ReplyText block={block} open={open} />
    </View>)}
  </View>;
}

const isListLine = (block: ReplyBlock) => block.type === "bullet" || block.type === "number";

/** The words of one block. Screen readers offer the links in them as actions. */
function ReplyText({ block, open }: { block: ReplyBlock; open: (part: ReplyPiece) => void }) {
  const { pieces } = block;
  const links = pieces.filter(part => part.destination);
  const heading = block.type === "heading";
  return <Text accessibilityRole={heading ? "header" : undefined} maxFontSizeMultiplier={heading ? 2 : undefined}
    // Screen readers skip the number in front of the line, so it is part of what they read here.
    accessibilityLabel={block.type === "number" ? `${block.mark} ${pieces.map(part => part.text).join("")}` : undefined}
    accessibilityActions={links.length ? links.map((part, index) => ({ name: String(index), label: part.text })) : undefined}
    onAccessibilityAction={({ nativeEvent }) => {
      const link = links.find((_, index) => String(index) === nativeEvent.actionName);
      if (link) open(link);
    }}
    style={[heading ? styles.cardHeading : styles.copy, heading && block.level > 2 && replyStyles.smallHeading,
      isListLine(block) && replyStyles.words]}>
    {pieces.map((part, index) => part.destination
      ? <Text key={index} accessibilityRole="link" onPress={() => open(part)}
          style={[replyStyles.link, !heading && replyStyles.bold]}>{part.text}</Text>
      : part.bold && !heading ? <Text key={index} style={replyStyles.bold}>{part.text}</Text>
      : part.text)}
  </Text>;
}

const replyStyles = StyleSheet.create({
  line: { flexDirection: "row", gap: 6 },
  mark: { minWidth: 18 },
  words: { flex: 1 },
  bold: { fontFamily: fonts.strong },
  link: { textDecorationLine: "underline", color: colors.goldText },
  smallHeading: { fontSize: 17, lineHeight: 24 },
});

export function AssistantScreen() {
  const navigation = useNavigation<any>();
  const [text, setText] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [sharing, setSharing] = useState<"review" | "allowed" | "declined">("review");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const active = useRef<AbortController | null>(null);
  const draftVersion = useRef(0);
  useEffect(() => () => active.current?.abort(), []);

  function stopSharing() {
    active.current?.abort();
    active.current = null;
    setBusy(false);
    setError("");
    setSharing("declined");
  }

  async function send() {
    if (sharing !== "allowed" || active.current || !text.trim()) return;
    const controller = new AbortController();
    active.current = controller;
    const submittedVersion = draftVersion.current;
    const conversation = [...messages, { role: "user" as const, content: text.trim() }];
    setBusy(true);
    setError("");
    try {
      const reply = await requestOnesaReply(conversation, controller.signal);
      if (controller.signal.aborted) return;
      setMessages([...conversation, { role: "assistant", content: reply }]);
      if (draftVersion.current === submittedVersion) setText("");
    } catch (failure) {
      if (!controller.signal.aborted) setError(errorMessage(failure));
    } finally {
      if (active.current === controller) {
        active.current = null;
        setBusy(false);
      }
    }
  }
  return <Screen>
    <Heading>Onesa</Heading>
    <Action title="Plan three days in Victoria Falls" secondary onPress={() => navigation.navigate("External", {path: "/travel/planner?example=victoria-falls-3-days", title: "Three days in Victoria Falls"})} />
    <Copy>Ask about Diaspora Unlocked, products, travel and business information. Onesa cannot book travel or accept payments.</Copy>
    <Card>
      <Heading>Sharing this chat</Heading>
      <Copy>When you send a message, Diaspora Unlocked shares it and recent messages in this chat with Google Gemini to generate a reply. Groq or Cerebras may process the same messages if a fallback provider is used.</Copy>
      {sharing === "review" ? <>
        <Action title="Allow sharing for this chat" onPress={() => setSharing("allowed")} />
        <Action title="Keep my draft private" secondary onPress={stopSharing} />
      </> : sharing === "allowed" ? <Action title="Revoke chat sharing" secondary onPress={stopSharing} /> : <>
        <Copy>Sharing is off. Your draft stays here.</Copy>
        <Action title="Review chat sharing" secondary onPress={() => setSharing("review")} />
      </>}
      <Action title="Read the Privacy Policy" secondary onPress={() => navigation.navigate("External", { path: "/privacy-policy", title: "Privacy Policy" })} />
    </Card>
    {messages.map((message, index) => <Card key={index} bubble={message.role === "user" ? "sent" : "received"}>
      <Copy>{message.role === "user" ? "You" : "Onesa"}</Copy>
      {message.role === "assistant" ? <>
        <AssistantReply content={message.content} />
        <Action title="Report this reply" secondary onPress={() => navigation.navigate("Contact", { reportReply: message.content.slice(0, 4000) })} />
      </> : <Copy>{message.content}</Copy>}
    </Card>)}
    <Card>
      <Field label="Your message" value={text} multiline maxLength={4000} onChangeText={value => {
        draftVersion.current++;
        setText(value);
      }} />
      {!!error && <Message error message={error}/>}
      <Action title={busy ? "Sending…" : "Send message"} disabled={sharing !== "allowed" || busy || !text.trim()} onPress={() => void send()}/>
    </Card>
    <Action title="Contact the team" secondary onPress={() => navigation.navigate("Contact")}/>
  </Screen>;
}
export function ContactScreen({ route }: { route: { params?: { reportReply?: string } } }) {
  const [editingMessage, setEditingMessage] = useState(false);
  const selectedReply = route?.params?.reportReply;
  const [includedReply, setIncludedReply] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [restored, setRestored] = useState(false);
  const [restoreAttempt, setRestoreAttempt] = useState(0);
  const [receipt, setReceipt] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState<ContactAttempt | null>(null);
  const sending = useRef(false);
  useEffect(() => {
    let active = true;
    setError("");
    void readSecurePayload(PENDING_CONTACT_KEY).then(raw => {
      if (!active) return;
      if (raw) {
        const saved = readContactAttempt(raw);
        setPending(saved);
        setName(saved.name); setEmail(saved.email); setSubject(saved.subject); setMessage(saved.message);
        setError("A previous message was not confirmed. Retry the same message.");
      }
      setRestored(true);
    }).catch(() => {
      if (active) setError("Could not read your saved message on this device.");
    });
    return () => { active = false; };
  }, [restoreAttempt]);

  async function send() {
    if (sending.current || !restored) return;
    sending.current = true;
    setBusy(true); setReceipt(""); setError("");
    try {
      const body = pending || {
        name: name.trim(), email: email.trim(), subject: subject.trim(), message: message.trim(),
        requestId: Crypto.randomUUID(), language: deviceLanguage(), module: "general",
      };
      if (!pending) {
        await saveSecurePayload(PENDING_CONTACT_KEY, JSON.stringify(body));
        setPending(body);
      }
      const confirmed = await sendContactAttempt(body);
      await deleteSecurePayload(PENDING_CONTACT_KEY);
      setPending(null); setName(""); setEmail(""); setSubject(""); setMessage("");
      setReceipt(confirmed);
    } catch (e) {
      if (e instanceof ApiError && e.status === 400) {
        try {
          await deleteSecurePayload(PENDING_CONTACT_KEY);
          setPending(null);
          setError(errorMessage(e));
        } catch {
          setError("Could not clear the saved request. Retry the same message.");
        }
      } else {
        setError(`${errorMessage(e)} Retry the same message to avoid duplicates.`);
      }
    } finally {
      sending.current = false;
      setBusy(false);
    }
  }
  const editable = restored && !pending && !busy;
  return <Screen pinned={Platform.OS === "ios" && editingMessage && <Action title="Done editing" onPress={Keyboard.dismiss} />}>
    <Heading>Contact and help</Heading>
    <Copy>Send a question to the Diaspora Unlocked team. A reference will appear here when we receive it. Use the same message to retry if your connection drops. Leave out passwords and payment details.</Copy>
    {typeof selectedReply === "string" && selectedReply.length > 0 && selectedReply !== includedReply && <Card>
      <Heading>Report an Onesa reply</Heading>
      <Copy>Review the selected reply and edit or remove any details before sending it to the team.</Copy>
      <Copy>{selectedReply}</Copy>
      {pending ? <Copy>Finish your pending support message first. It is still in the form below.</Copy>
        : (subject || message) ? <Copy>Clear the subject and message if you want to use the selected reply instead.</Copy> : null}
      <Action title="Use selected reply in report" secondary disabled={!editable || !!subject || !!message} onPress={() => {
        if (!editable || subject || message) return;
        setSubject("Report an Onesa reply");
        setMessage(selectedReply.slice(0, 4000));
        setIncludedReply(selectedReply);
      }} />
    </Card>}
    <Card>
      <Field label="Full name" value={name} onChangeText={setName} editable={editable} autoComplete="name" maxLength={120} />
      <Field label="Email address" value={email} onChangeText={setEmail} editable={editable} keyboardType="email-address" autoCapitalize="none" autoComplete="email" maxLength={254} />
      <Field label="Subject" value={subject} onChangeText={setSubject} editable={editable} maxLength={200} />
      <Field label="Message" value={message} onChangeText={setMessage} editable={editable} multiline maxLength={4000}
        onFocus={() => setEditingMessage(true)} onBlur={() => setEditingMessage(false)} />
      {!!error && <Message error message={error} />}
      {!!receipt && <Message message={`Your message was received. Reference: ${receipt}`} />}
      {!restored && !!error && <Action title="Retry loading saved message" secondary onPress={() => setRestoreAttempt(n => n + 1)} />}
      <Action title={busy ? "Sending…" : pending ? "Retry same message" : "Send message"}
        disabled={!restored || busy || !name.trim() || !email.trim() || !subject.trim() || !message.trim()}
        onPress={() => void send()} />
    </Card>
    <Action title="Email info@diasporaunlocked.com" secondary onPress={() =>
      void Linking.openURL("mailto:info@diasporaunlocked.com").catch(() => setError("Could not open your email app."))} />
  </Screen>;
}
export function SearchScreen() {
  const navigation = useNavigation<any>();
  const [query, setQuery] = useState("");
  const [response, setResponse] = useState<SearchResponse | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const active = useRef<AbortController | null>(null);
  useEffect(() => () => active.current?.abort(), []);

  function editQuery(value: string) {
    if (value.trim() !== query.trim()) {
      active.current?.abort();
      active.current = null;
      setResponse(null);
      setError("");
      setBusy(false);
    }
    setQuery(value);
  }

  async function search() {
    if (active.current || !query.trim()) return;
    const controller = new AbortController();
    active.current = controller;
    setBusy(true);
    setError("");
    try {
      const data = await request<unknown>(`/search?q=${encodeURIComponent(query.trim())}`, { signal: controller.signal });
      if (!controller.signal.aborted) setResponse(readSearchResponse(data, response));
    } catch (e) {
      if (!controller.signal.aborted) setError(errorMessage(e));
    } finally {
      if (active.current === controller) {
        active.current = null;
        if (!controller.signal.aborted) setBusy(false);
      }
    }
  }

  function openResult({ href, title }: { href: string; title: string }) {
    const shop = shopDestination(href, title);
    if (shop?.screen === "Shop") {
      navigation.navigate("Main", { screen: "Shop", params: shop.params });
    } else if (shop) {
      navigation.navigate(shop.screen, shop.params);
    } else if (href === "/care") {
      navigation.navigate("Care");
    } else if (["/onesa-ai-chat", "/onesa", "/technology"].includes(href)) {
      navigation.navigate("Main", { screen: "Assistant" });
    } else if (href === "/travel" || href === "/travel/flights" || href === "/travel/stays") {
      navigation.navigate("Main", { screen: "Travel", params: { section: href.split("/")[2] } });
    } else {
      navigation.navigate("External", { path: href, title });
    }
  }

  return <Screen>
    <Heading>Search</Heading>
    <Field label="Search products, destinations and information" value={query} onChangeText={editQuery}
      returnKeyType="search" onSubmitEditing={() => void search()}/>
    <Action title={busy ? "Searching…" : error || response?.partial ? "Retry search" : "Search"} disabled={busy || !query.trim()} onPress={() => void search()}/>
    {!!error && <Message error message={error}/>}
    {response?.partial && !error && <Message message="Some results are temporarily unavailable. You can open the results shown or retry your search."/>}
    {response && !response.results.length && !response.partial && !busy && !error && <Copy>No results found. Try another search.</Copy>}
    {response?.results.map((item, i) => <Card key={`${item.href}-${i}`}>
      <Heading>{item.title}</Heading>
      <Copy>{item.category === "Tourism" ? "Travel" : item.category === "Investment" ? "Business guides" : item.category === "Technology" ? "Onesa" : item.category}{item.summary ? ` · ${item.summary}` : ""}</Copy>
      <Action title={`Open ${item.title}`} onPress={() => openResult(item)}/>
    </Card>)}
  </Screen>;
}
/** Public pages that say what they are about, with a button that names them. */
const publicPages: Record<string, { action: string; explanation: string }> = {
  "/privacy-policy": { action: "Open the Privacy Policy",
    explanation: "Read how Diaspora Unlocked handles your personal data. The page opens in your browser. You do not need to sign in." },
  "/terms-of-service": { action: "Open the Terms of Service",
    explanation: "Read the rules for using Diaspora Unlocked. The page opens in your browser. You do not need to sign in." },
};
export function ExternalScreen({route}: {route: {params: {path: string; title: string}}}) {
  const [error, setError] = useState("");
  const { path, title } = route.params;
  const guide = businessGuideLink(path);
  const displayTitle = guide?.title || title;
  const planner = path.startsWith("/travel/planner");
  const page = publicPages[path];
  const action = page?.action || (planner ? "Open trip planner" : guide ? "Open " + guide.title.toLowerCase() : "Open website");
  let explanation = page?.explanation || "This section opens on the Diaspora Unlocked website. You may need to sign in there.";
  if (planner) explanation = "Continue in your browser to choose dates, estimate costs and generate your itinerary.";
  else if (guide?.title === "Farming and food production guide")
    explanation = "Continue to the farming guide on Diaspora Unlocked to research costs, suppliers and markets for your project in Zimbabwe.";
  else if (guide) explanation = "Continue in your browser to read " + guide.title.toLowerCase() + " on Diaspora Unlocked.";

  async function openWebsite(destination: string) {
    if (!isSitePath(destination)) return;
    setError("");
    try {
      await openSite(destination);
    } catch {
      setError("Could not open the browser.");
    }
  }

  return <Screen>
    <Heading>{displayTitle}</Heading>
    <Copy>{explanation}</Copy>
    {!!error && <Message error message={error}/>}
    <Action title={action} disabled={!isSitePath(path)} onPress={() => void openWebsite(path)} />
    {(path === "/investment" || path === "/business-guides") && <Action secondary title="Search the business directory" onPress={() => void openWebsite("/ntir")} />}
  </Screen>;
}

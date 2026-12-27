import React, { useCallback, useEffect, useRef, useState } from "react";
import { Image, Pressable, StyleSheet, Switch, Text, View } from "react-native";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import * as SecureStore from "expo-secure-store";
import * as Crypto from "expo-crypto";
import { ApiError, request, type Catalog, type Product } from "../api";
import { canRequestProduct, deliveryCoverage, defaultShopFilters, filterShopProducts, shopCategories, type ShopFilters } from "../shopDiscovery";
import { deviceLanguage } from "../deviceLanguage";
import { productImageUrl as imageUrl } from "../media";
import { useCart } from "../cart";
import { canEditRejectedRequest, readPendingOrder, readQuoteAcceptance, wasRejected, reconcileQuoteAcceptance, type QuoteAcceptanceAttempt, type OrderPayload, type Order } from "../checkout";
import { saveSecurePayload, readSecurePayload, deleteSecurePayload } from "../securePayload";
import { ORDER_KEY, PENDING_ORDER_KEY, PENDING_ORDER_COMMAND_KEY, useSession } from "../session";
import { SlidePanel } from "../SlidePanel";
import { colors, fonts } from "../theme";
import { Action, Card, Copy, Field, Heading, Loading, Message, Screen } from "../ui";

const err = (value: unknown) => value instanceof Error ? value.message : "The shop is temporarily unavailable.";
const money = (amount: number, currency: string) => `${currency} ${(amount / 100).toFixed(2)}`;
function useCatalog() {
  const [data, setData] = useState<Catalog | null>(null); const [loading,setLoading]=useState(true); const [error,setError]=useState("");
  const load = useCallback(async () => {setLoading(true);setError("");try {const next=await request<Catalog>("/shop/products"); if(!Array.isArray(next?.products))throw new Error("The catalogue response is invalid.");setData(next);} catch(e){setError(err(e));}finally{setLoading(false);}},[]);
  useFocusEffect(useCallback(()=>{void load();},[load]));
  return {data,loading,error,load};
}
export function ShopScreen({ route }: { route?: { params?: Partial<ShopFilters> } }) {
  const navigation = useNavigation<any>();
  const cart = useCart();
  const { data, loading, error, load } = useCatalog();
  const filters = { ...defaultShopFilters, ...route?.params };
  const products = data ? filterShopProducts(data, filters) : [];
  const coverage = data && !loading && !error && deliveryCoverage(data);
  const ordering = data && !loading && !error && data.products.some(product => canRequestProduct(data, product));
  const chosen = [filters.category !== "all" && shopCategories[filters.category], filters.availableOnly && "Available to request only"]
    .filter(Boolean).join(" · ");
  const filtered = Boolean(filters.q.trim() || filters.availableOnly || filters.category !== "all");
  const [hasOrderRecord, setHasOrderRecord] = useState(false);
  const [choosing, setChoosing] = useState(false);
  useFocusEffect(useCallback(() => {
    let active = true;
    void Promise.all([SecureStore.getItemAsync(ORDER_KEY), SecureStore.getItemAsync(PENDING_ORDER_KEY)])
      .then(records => { if (active) setHasOrderRecord(records.some(Boolean)); })
      .catch(() => { if (active) setHasOrderRecord(true); });
    return () => { active = false; };
  }, []));
  const quantity = cart.items.reduce((count, item) => count + item.quantity, 0);
  return <Screen>
    <Heading>Shop</Heading>
    <Copy>{ordering ? "Browse Zimbabwean products. Request an item and the shop will confirm stock, delivery and the final price before payment." : "Browse Zimbabwean food, crafts and supporter apparel. Choose a product to get a one-time availability email."}</Copy>
    {!!coverage && <Copy>{coverage}</Copy>}
    {(ordering || quantity > 0 || hasOrderRecord) && <Action title={hasOrderRecord && quantity === 0 ? "View saved request" : ordering ? `Basket (${quantity})` : `Saved basket (${quantity})`} onPress={() => navigation.navigate("Cart")} secondary />}
    <Card>
      <Field label="Search products" placeholder="Product name or description" value={filters.q}
        onChangeText={q => navigation.setParams({ q })} autoCapitalize="none" returnKeyType="search" />
      <Action title="Filters" icon="filters" secondary expanded={choosing} onPress={() => setChoosing(true)} />
      {filtered && <>
        {!!chosen && <Copy>Showing: {chosen}</Copy>}
        <Action title="Clear filters" secondary onPress={() => navigation.setParams(defaultShopFilters)} />
      </>}
    </Card>
    <SlidePanel open={choosing} title="Filter products" closeLabel="Close filters" onClose={() => setChoosing(false)}>
      <Text accessibilityRole="header" style={styles.group}>Category</Text>
      <View style={styles.pills}>
        {(Object.keys(shopCategories) as ShopFilters["category"][]).map(category => {
          const selected = filters.category === category;
          return <Pressable key={category} accessibilityRole="button" accessibilityState={{ selected }}
            onPress={() => navigation.setParams({ category })} style={[styles.pill, selected && styles.pillSelected]}>
            <Text style={[styles.pillText, selected && styles.pillTextSelected]}>{shopCategories[category]}</Text>
          </Pressable>;
        })}
      </View>
      {(ordering || filters.availableOnly) && <View style={styles.switchRow}>
        <Text style={styles.switchText}>Available to request only</Text>
        <Switch hitSlop={8} accessibilityLabel="Available to request only" value={filters.availableOnly}
          trackColor={{ false: colors.control, true: colors.gold }} thumbColor={colors.title} ios_backgroundColor={colors.control}
          onValueChange={availableOnly => navigation.setParams({ availableOnly })} />
      </View>}
      <Action title={data ? `Show ${products.length} ${products.length === 1 ? "product" : "products"}` : "Close filters"} onPress={() => setChoosing(false)} />
    </SlidePanel>
    {loading && !data && <Loading label="Loading products…" />}
    {!!error && <Card><Message error message={data ? `Showing previously loaded products. ${error}` : error} /><Action title="Try again" secondary onPress={() => void load()} /></Card>}
    {data?.source === "memory" && <Message message="Sample catalogue. Live stock levels are unavailable." />}
    {data?.cached && <Message message="Showing cached catalogue data. Availability may have changed." />}
    {data && products.length > 0 && <Text accessibilityLiveRegion="polite" style={styles.count}>
      {products.length} {products.length === 1 ? "product" : "products"}
    </Text>}
    {data && !products.length && <Message message={filtered ? "No products match. Change or clear your filters to see more." : "There are no products in the catalogue yet."} />}
    {products.map(product => {
      const image = imageUrl(product.image_url, product.image_api_url);
      return <Card key={product.id}>
        {image && <ProductPicture uri={image} height={190} />}
        <Text accessibilityRole="header" style={styles.name}>{product.name}</Text>
        <Copy>{product.description}</Copy>
        <Text style={styles.price}>Indicative price: {money(product.price_cents, product.currency)}</Text>
        <Action title="Product details" accessibilityLabel={`View details for ${product.name}`} onPress={() => navigation.navigate("Product", { slug: product.slug })} />
      </Card>;
    })}
  </Screen>;
}

/** Product photos have white backgrounds, so they sit whole in a light box as on the website. */
function ProductPicture({ uri, height }: { uri: string; height: number }) {
  return <View style={[styles.picture, { height }]}><Image source={{ uri }} resizeMode="contain" style={styles.photo} /></View>;
}

export function ProductScreen({ route }: { route: { params: { slug: string } } }) {
  const navigation = useNavigation<any>();
  const cart = useCart();
  const { data, loading, error, load } = useCatalog();
  const product = data?.products.find(item => item.slug === route.params.slug);
  const coverage = data && !loading && !error && deliveryCoverage(data);
  const orderable = data && product && !loading && !error && canRequestProduct(data, product);
  const image = product && imageUrl(product.image_url, product.image_api_url);
  return <Screen>
    <Heading>{product?.name || "Product details"}</Heading>
    {loading && !data && <Loading label="Loading product…" />}
    {!!error && <Card><Message error message={error} /><Action title="Try again" onPress={() => void load()} /></Card>}
    {data && !product && <Card>
      <Copy>This product is no longer in the catalogue.</Copy>
      <Action title="Browse products" onPress={() => navigation.navigate("Main", { screen: "Shop", params: defaultShopFilters })} />
    </Card>}
    {product && <>
      <Card>
        {image && <ProductPicture uri={image} height={230} />}
        <Text style={styles.price}>Indicative price: {money(product.price_cents, product.currency)}</Text>
        <Copy>{product.description}</Copy>
        {!!coverage && <Copy>{coverage}</Copy>}
        {orderable ? <>
          <Copy>Available to request through assisted ordering.</Copy>
          <Action title="Add to basket" onPress={() => { cart.add(product); navigation.navigate("Cart"); }} />
        </> : <Copy>{loading ? "Checking ordering availability…" : error ? "Ordering availability could not be checked." : "Orders for this product are closed."}</Copy>}
      </Card>
      {!orderable && <ProductUpdates key={product.slug} product={product} />}
      <PublishedDetails productId={product.id} />
    </>}
  </Screen>;
}

function ProductUpdates({ product }: { product: Product }) {
  const { user } = useSession();
  const [email, setEmail] = useState(user?.email || "");
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");
  const [failure, setFailure] = useState("");
  const active = useRef<AbortController | null>(null);
  useEffect(() => () => active.current?.abort(), []);

  async function send() {
    if (active.current || status !== "idle") return;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setFailure("Enter a valid email address.");
      return;
    }
    const controller = new AbortController();
    active.current = controller;
    setFailure("");
    setStatus("sending");
    try {
      await request("/shop/restock-notifications", {
        method: "POST", signal: controller.signal,
        body: { email: email.trim(), productId: product.id, productSlug: product.slug, productName: product.name, language: deviceLanguage() },
      });
      if (!controller.signal.aborted) setStatus("sent");
    } catch (e) {
      if (!controller.signal.aborted) { setFailure(err(e)); setStatus("idle"); }
    } finally {
      active.current = null;
    }
  }
  return <Card>
    <Heading>Product availability alert</Heading>
    {status === "sent" ? <Message message="If confirmation is needed, we’ll email you a link. Check your inbox and spam folder." /> : <>
      <Copy>Confirm your email to receive one alert when this product becomes available. Cancel using the link in the email. Newsletter signup is separate.</Copy>
      <Field label="Email address" value={email} onChangeText={value => { setEmail(value); setFailure(""); }}
        editable={status === "idle"} keyboardType="email-address" autoCapitalize="none" autoComplete="email"
        returnKeyType="send" onSubmitEditing={() => void send()} />
      {!!failure && <Message error message={failure} />}
      <Action title={status === "sending" ? "Sending…" : "Email me when available"} disabled={status === "sending"} onPress={() => void send()} />
    </>}
  </Card>;
}

const detailLabels: Record<string, string> = { sizes:"Sizes", variants:"Variants", sizeGuidance:"Size guidance", dimensions:"Dimensions", materials:"Materials", ingredients:"Ingredients", allergens:"Allergens", netQuantity:"Net quantity", storage:"Storage", origin:"Origin", supplier:"Supplier", deliveryEligibility:"Delivery eligibility", handling:"Handling" };
function PublishedDetails({productId}:{productId:number}) {
  const [details,setDetails]=useState<Record<string,unknown>|null>(null);const [loading,setLoading]=useState(true);const [error,setError]=useState("");const [attempt,setAttempt]=useState(0);
  useEffect(()=>{const controller=new AbortController();setLoading(true);setError("");setDetails(null);void request<{details:Record<string,unknown>}>(`/shop/products/${productId}/details`,{signal:controller.signal}).then(result=>setDetails(result.details)).catch(e=>{if(!controller.signal.aborted)setError(err(e));}).finally(()=>{if(!controller.signal.aborted)setLoading(false);});return()=>controller.abort();},[productId,attempt]);
  const rows=Object.entries(detailLabels).filter(([key])=>typeof details?.[key]==="string" && (details[key] as string).trim());
  return <Card><Heading>More information</Heading>{loading&&<Loading label="Loading product information…"/>}{!!error&&<><Message error message={error}/><Action title="Retry product information" secondary onPress={()=>setAttempt(value=>value+1)}/></>}{!loading&&!error&&rows.length===0&&<Copy>No additional details have been published.</Copy>}{rows.map(([key,label])=><Copy key={key}>{label}: {details?.[key] as string}</Copy>)}</Card>;
}

export function CartScreen() {
  const cart=useCart(),session=useSession(); const [name,setName]=useState(session.user?.fullName||"");const [email,setEmail]=useState(session.user?.email||"");const [country,setCountry]=useState("");const [city,setCity]=useState("");const [address,setAddress]=useState("");const [postal,setPostal]=useState("");const [notes,setNotes]=useState("");const [pending,setPending]=useState<OrderPayload|null>(null);const [order,setOrder]=useState<Order|null>(null);const [busy,setBusy]=useState(false);const [error,setError]=useState("");
  const sending = useRef(false);
  const [rejected, setRejected] = useState(false);
  const [restored, setRestored] = useState(false);
  const [restoreAttempt, setRestoreAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    setRestored(false);
    setError("");
    void Promise.all([readSecurePayload(PENDING_ORDER_KEY), SecureStore.getItemAsync(ORDER_KEY)])
      .then(([draft, receipt]) => {
        if (!active) return;
        if (draft) {
          const saved = readPendingOrder(draft);
          setPending(saved);
          setName(saved.customerName); setEmail(saved.customerEmail);
          setCountry(saved.shippingCountry); setCity(saved.shippingCity);
          setAddress(saved.shippingAddress); setPostal(saved.postalCode); setNotes(saved.customerNotes);
        }
        if (receipt) setOrder(JSON.parse(receipt));
        setRestored(true);
      })
      .catch(() => { if (active) setError("Could not read your saved request on this device."); });
    return () => { active = false; };
  }, [restoreAttempt]);
  const submit = async () => {
    if (sending.current || !restored || (!pending && !orderable)) return;
    sending.current = true;
    setError(""); setBusy(true); setRejected(false);
    let payload = pending;
    try {
      if (!payload) {
        if (!cart.items.length || !name.trim() || !email.trim() || !country.trim() || !city.trim() || !address.trim())
          throw new Error("Complete the contact and delivery fields before sending.");
        const bytes = await Crypto.getRandomBytesAsync(32);
        const requestToken = Array.from(bytes, b => b.toString(16).padStart(2,"0")).join("");
        payload = {
          items: cart.items.map(item => ({ productId: item.product.id, quantity: item.quantity })),
          currency: "EUR", language: deviceLanguage(), customerName: name.trim(), customerEmail: email.trim(),
          shippingCountry: country.trim(), shippingCity: city.trim(), shippingAddress: address.trim(),
          postalCode: postal.trim(), customerNotes: notes.trim(), deliverySpeed: "normal",
          paymentMethod: "manual_assisted", analyticsConsent: false, requestToken,
        };
        await saveSecurePayload(PENDING_ORDER_KEY, JSON.stringify(payload));
        cart.reserve(requestToken, payload.items);
        setPending(payload);
      }
      const result = await request<{ order: Order }>("/shop/orders", { method: "POST", body: payload });
      if (!result?.order?.orderRef || result.order.manageToken !== payload.requestToken)
        throw new Error("Could not confirm the response. Retry the same request.");
      const { orderRef, manageToken, status, currency, totalCents } = result.order;
      const receipt = { orderRef, manageToken, status, currency, totalCents };
      await SecureStore.setItemAsync(ORDER_KEY, JSON.stringify(receipt));
      await deleteSecurePayload(PENDING_ORDER_KEY);
      cart.finish(payload.requestToken, true);
      setPending(null); setOrder(receipt);
    } catch (e) {
      setRejected(wasRejected(e));
      if (payload && canEditRejectedRequest(e, Boolean(pending))) {
        try {
          await deleteSecurePayload(PENDING_ORDER_KEY);
          cart.finish(payload.requestToken, false);
          setPending(null);
        } catch {
          setError("Could not clear the saved request. Retry the same request.");
          return;
        }
      }
      setError(err(e));
    } finally {
      sending.current = false;
      setBusy(false);
    }
  };
  const releaseRequest = async () => {
    if (sending.current || !pending) return;
    try {
      await deleteSecurePayload(PENDING_ORDER_KEY);
      cart.finish(pending.requestToken, false);
      setPending(null); setRejected(false); setError("");
    } catch {
      setError("Could not clear the saved request. Try again.");
    }
  };
  const catalogue = useCatalog();
  const currentCatalog = catalogue.data;
  const orderable = Boolean(currentCatalog && !catalogue.loading && !catalogue.error && cart.items.length && cart.items.every(({ product, quantity }) => {
    const current = currentCatalog.products.find(item => item.id === product.id);
    return current && current.stock_qty >= quantity && canRequestProduct(currentCatalog, current);
  }));
  const editable = restored && !busy && !pending;
  return <Screen>
    <Heading>Basket</Heading>
    {!pending && !order && <Copy>{catalogue.loading ? "Checking which products can be requested…" : orderable ? "Send your request to the shop. The team will confirm stock, delivery and the final price before you pay." : "Browse the catalogue and choose a product to set up an availability alert."}</Copy>}
    {!!catalogue.error && <Action title="Retry availability check" secondary onPress={() => void catalogue.load()} />}
    {order && <OrderStatus key={order.orderRef} order={order} />}
    {!restored && !error && <Loading label="Checking for a saved request…" />}
    {!!error && <Message error message={error} />}
    {!restored && !!error && <Action title="Retry loading saved request" secondary onPress={() => setRestoreAttempt(value => value + 1)} />}
    {pending && !busy && <Message message="A previous request could not be confirmed. Retry the same request to avoid creating a duplicate." />}
    {restored && !cart.items.length && !pending && <Copy>Your basket is empty.</Copy>}
    {pending ? <Card>
      <Heading>Items in this request</Heading>
      {pending.items.map(line => <Copy key={line.productId}>
        {cart.items.find(item => item.product.id === line.productId)?.product.name || `Product #${line.productId}`} × {line.quantity}
      </Copy>)}
    </Card> : cart.items.map(({ product, quantity }) => <Card key={product.id}>
      <Copy>{product.name} · {money(product.price_cents, product.currency)}</Copy>
      <Copy>Quantity: {quantity}</Copy>
      <Action title="Add one" secondary disabled={!editable || !orderable || quantity >= product.stock_qty} onPress={() => cart.setQuantity(product.id, quantity + 1)} />
      <Action title="Remove one" secondary disabled={!editable || quantity <= 1} onPress={() => cart.setQuantity(product.id, quantity - 1)} />
      <Action title="Remove" secondary disabled={!editable} onPress={() => cart.remove(product.id)} />
    </Card>)}
    {(orderable || pending) && <Card>
      <Heading>Contact and delivery</Heading>
      <Field label="Full name" value={name} onChangeText={setName} autoComplete="name" editable={editable} />
      <Field label="Email" value={email} onChangeText={setEmail} autoComplete="email" keyboardType="email-address" autoCapitalize="none" editable={editable} />
      <Field label="Country" value={country} onChangeText={setCountry} editable={editable} />
      <Field label="City" value={city} onChangeText={setCity} editable={editable} />
      <Field label="Address" value={address} onChangeText={setAddress} editable={editable} />
      <Field label="Postal code" value={postal} onChangeText={setPostal} editable={editable} />
      <Field label="Notes (optional)" value={notes} onChangeText={setNotes} multiline maxLength={1000} editable={editable} />
      <Action title={busy ? "Sending…" : pending ? "Retry same request" : "Send assisted-order request"} disabled={busy || !restored} onPress={() => void submit()} />
      {pending && rejected && !busy && <>
        <Copy>The shop did not accept this request. Check your email for a receipt before you change or discard it.</Copy>
        <Action title="Edit or discard this request" secondary onPress={() => void releaseRequest()} />
      </>}
    </Card>}
  </Screen>;
}

type Workflow = {stage:string;version:number;quoteExpired:boolean;nextAction:string;carrier?:string;tracking?:string;history?:{command_id?:string}[];quotes?:{version:number;currency:string;total_cents:number;valid_until:string;items:{productId:number;productName:string;quantity:number;lineTotalCents:number;fulfilmentDetails?:string}[]}[]};
function OrderStatus({ order }: { order: Order }) {
  const [workflow, setWorkflow] = useState<Workflow | null>(null);
  const [command, setCommand] = useState<QuoteAcceptanceAttempt | null>();
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const active = useRef<AbortController | null>(null);
  const { orderRef, manageToken } = order;
  const path = `/shop/orders/${encodeURIComponent(orderRef)}`;

  const refresh = useCallback(async (signal: AbortSignal) => {
    const data = await request<Workflow>(`${path}/workflow`, { orderToken: manageToken, signal });
    if (signal.aborted) return;
    setWorkflow(data);
    setCommand(undefined);
    const raw = await SecureStore.getItemAsync(PENDING_ORDER_COMMAND_KEY);
    if (signal.aborted) return;
    const saved = readQuoteAcceptance(raw);
    if (raw !== null && !saved) {
      await SecureStore.deleteItemAsync(PENDING_ORDER_COMMAND_KEY);
      if (signal.aborted) return;
      setNotice("Saved retry details were unreadable. Review the current request before continuing.");
    }
    const state = reconcileQuoteAcceptance(saved, orderRef, data);
    setCommand(state === "pending" ? saved : null);
    if (state === "changed" || state === "applied") {
      setError("");
      setNotice(state === "applied"
        ? "Your quote acceptance was recorded. Payment is arranged separately."
        : "Your request changed. Review its current status and quote before continuing.");
      await SecureStore.deleteItemAsync(PENDING_ORDER_COMMAND_KEY);
    }
  }, [manageToken, orderRef, path]);

  const load = useCallback(async () => {
    if (active.current) return;
    const controller = new AbortController();
    active.current = controller;
    setBusy(true);
    setError("");
    try {
      await refresh(controller.signal);
    } catch (failure) {
      if (!controller.signal.aborted) setError(err(failure));
    } finally {
      if (!controller.signal.aborted) { active.current = null; setBusy(false); }
    }
  }, [refresh]);

  useEffect(() => {
    void load();
    return () => { active.current?.abort(); active.current = null; };
  }, [load]);

  const accept = async () => {
    if (active.current || command === undefined || !workflow || workflow.stage !== "quote_sent" || workflow.quoteExpired ||
        (command && command.version !== workflow.version)) return;
    const controller = new AbortController();
    active.current = controller;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const attempt = command ?? { ref: orderRef, version: workflow.version, requestId: Crypto.randomUUID() };
      if (!command) {
        await SecureStore.setItemAsync(PENDING_ORDER_COMMAND_KEY, JSON.stringify(attempt));
        if (controller.signal.aborted) return;
        setCommand(attempt);
      }
      const data = await request<Workflow>(`${path}/accept-quote`, {
        method: "POST", orderToken: manageToken, signal: controller.signal,
        body: { version: attempt.version, requestId: attempt.requestId },
      });
      if (controller.signal.aborted) return;
      setWorkflow(data);
      setCommand(null);
      setNotice("Your quote acceptance was recorded. Payment is arranged separately.");
      await SecureStore.deleteItemAsync(PENDING_ORDER_COMMAND_KEY);
    } catch (failure) {
      if (controller.signal.aborted) return;
      if (failure instanceof ApiError && failure.status === 409) {
        setWorkflow(null);
        setError(err(failure));
        try {
          await refresh(controller.signal);
        } catch (refreshFailure) {
          if (!controller.signal.aborted) setError(`${err(refreshFailure)} Refresh the request status to check the latest quote.`);
        }
      } else {
        setError(`${err(failure)} Refresh the request status before trying again.`);
      }
    } finally {
      if (!controller.signal.aborted) { active.current = null; setBusy(false); }
    }
  };
  const quote = workflow?.quotes?.at(-1);
  return <Card>
    <Heading>Request {orderRef}</Heading>
    {busy && !workflow && <Loading label="Loading request status…" />}
    {!!error && <Message error message={error} />}
    {!!notice && <Message message={notice} />}
    <Action title="Refresh request status" secondary disabled={busy} onPress={() => void load()} />
    {workflow && <>
      <Copy>Status: {workflow.stage.replaceAll("_", " ")}</Copy>
      <Copy>{workflow.nextAction}</Copy>
      {!!workflow.tracking && <Copy>Delivery: {workflow.carrier} {workflow.tracking}</Copy>}
      {quote && <>
        <Copy>Final quote {quote.version}: {money(quote.total_cents, quote.currency)} · valid until {new Date(quote.valid_until).toLocaleString()}</Copy>
        {quote.items.map(item => <Copy key={item.productId}>
          {item.productName} × {item.quantity} · {money(item.lineTotalCents, quote.currency)}
          {item.fulfilmentDetails ? ` · ${item.fulfilmentDetails}` : ""}
        </Copy>)}
        {workflow.stage === "quote_sent" && !workflow.quoteExpired && <Action
          title={command ? "Retry quote acceptance" : "Accept final quote"}
          disabled={busy || command === undefined || Boolean(command && command.version !== workflow.version)}
          onPress={() => void accept()}
        />}
      </>}
    </>}
  </Card>;
}

const styles = StyleSheet.create({
  group: { fontFamily: fonts.strong, fontSize: 16, lineHeight: 22, color: colors.title },
  pills: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  pill: { minHeight: 48, justifyContent: "center", paddingHorizontal: 16, borderRadius: 24, borderWidth: 1,
    borderColor: colors.control, backgroundColor: colors.raised },
  pillSelected: { borderColor: colors.gold, backgroundColor: colors.gold },
  pillText: { fontFamily: fonts.strong, fontSize: 16, lineHeight: 22, color: colors.title },
  pillTextSelected: { color: colors.onGold },
  switchRow: { flexDirection: "row", minHeight: 48, alignItems: "center", justifyContent: "space-between", gap: 12 },
  switchText: { flex: 1, fontFamily: fonts.body, fontSize: 16, lineHeight: 22, color: colors.title },
  count: { fontFamily: fonts.strong, fontSize: 16, lineHeight: 22, color: colors.title },
  picture: { marginHorizontal: -14, marginTop: -14, padding: 14, borderRadius: 20, overflow: "hidden", backgroundColor: colors.picture },
  photo: { width: "100%", height: "100%" },
  name: { fontFamily: fonts.title, fontSize: 19, lineHeight: 26, letterSpacing: -0.3, color: colors.title },
  price: { fontFamily: fonts.strong, fontSize: 16, lineHeight: 23, color: colors.goldText },
});

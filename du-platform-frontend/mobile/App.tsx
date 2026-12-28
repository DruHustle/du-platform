import React, { useEffect, useState } from "react";
import { Text, View } from "react-native";
import NetInfo from "@react-native-community/netinfo";
import { NavigationContainer, getStateFromPath, type LinkingOptions } from "@react-navigation/native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { SafeAreaInsetsContext, SafeAreaProvider, useSafeAreaInsets } from "react-native-safe-area-context";
import { useFonts } from "expo-font";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { connectionCheck } from "./src/connectionCheck";
import { firstLink, followLinks, linksReady } from "./src/firstLink";
import { SessionProvider } from "./src/session";
import { CartProvider } from "./src/cart";
import { businessGuideLink, navigationPath, travelSectionLink } from "./src/links";
import { shopDestination } from "./src/shopDiscovery";
import { CareScreen } from "./src/screens/Care";
import { HomeScreen } from "./src/screens/Home";
import { ShopScreen, ProductScreen, CartScreen } from "./src/screens/Shop";
import { TravelScreen } from "./src/screens/Travel";
import { AccountScreen, ResetPasswordScreen } from "./src/screens/Account";
import { AssistantScreen, ContactScreen, SearchScreen, ExternalScreen } from "./src/screens/Help";
import { homeOptions, navigationTheme, stackOptions, useTabOptions } from "./src/navigationTheme";
import { Icon } from "./src/icons";
import { ScreenFrame } from "./src/ScreenFrame";
import { fonts } from "./src/theme";

// Keep the launch screen up until the fonts are ready, so that text does not change shape on the first page.
void SplashScreen.preventAutoHideAsync().catch(() => {});
// Before the first listener, so that no check goes to the library's own address.
NetInfo.configure(connectionCheck);

type RootStackParams = { Care: undefined; Main: undefined; Product: {slug: string}; Cart: undefined; Search: undefined; Contact: {reportReply: string} | undefined; Reset: {token?: string} | undefined; External: {path: string; title: string} };
const Tabs=createBottomTabNavigator();const Stack=createNativeStackNavigator<RootStackParams>();
const frame=({children}:{children:React.ReactElement})=><ScreenFrame>{children}</ScreenFrame>;
function MainTabs(){return <Tabs.Navigator screenLayout={frame} screenOptions={useTabOptions()}><Tabs.Screen name="Home" component={HomeScreen} options={homeOptions}/><Tabs.Screen name="Shop" component={ShopScreen}/><Tabs.Screen name="Travel" component={TravelScreen}/><Tabs.Screen name="Assistant" component={AssistantScreen} options={{title:"Onesa",tabBarAccessibilityLabel:"Onesa"}}/><Tabs.Screen name="Account" component={AccountScreen}/></Tabs.Navigator>;}
const linking: LinkingOptions<any>={prefixes:["diasporaunlocked://","https://www.diasporaunlocked.com"],getInitialURL:firstLink,subscribe:followLinks,config:{initialRouteName:"Main",screens:{Main:{screens:{Home:"",Shop:"shop",Travel:"travel/:section?",Assistant:"onesa-ai-chat",Account:"login" }},Care:"care",Product:"shop/product/:slug",Reset:"reset-password"}},getStateFromPath: (path, options) => {
  const sitePath = path.startsWith("/") ? path : `/${path}`;
  if (sitePath.split(/[?#]/, 1)[0] === "/travel/planner") {
    return { index: 1, routes: [{ name: "Main" }, { name: "External", params: { path: sitePath, title: "Onesa trip planner" } }] };
  }
  const guide = businessGuideLink(sitePath) || travelSectionLink(sitePath);
  if (guide) return { index: 1, routes: [{ name: "Main" }, { name: "External", params: guide }] };
  const shop = shopDestination(sitePath);
  if (!shop) return getStateFromPath(navigationPath(path), options);
  const tab = shop.screen === "Shop" ? { name: "Shop", params: shop.params } : { name: "Shop" };
  const main = { name: "Main", state: { routes: [tab] } };
  if (shop.screen === "Shop") return { routes: [main] };
  return { index: 1, routes: [main, { name: shop.screen, params: shop.params }] };
}};
/** The offline notice covers the status bar, so the page below it must not leave that space again. */
function Pages({offline}:{offline:boolean}){
  const insets=useSafeAreaInsets();
  return <><StatusBar style="light"/><View style={{flex:1,backgroundColor:navigationTheme.colors.background}}>{offline&&<View accessibilityRole="alert" style={{backgroundColor:"#7f1d1d",flexDirection:"row",alignItems:"center",justifyContent:"center",gap:8,paddingHorizontal:12,paddingBottom:8,paddingTop:insets.top+8}}><Icon name="offline" size={18} color="white"/><Text style={{color:"white",fontFamily:fonts.strong,fontSize:14,flexShrink:1}}>You are offline. Reconnect and retry.</Text></View>}<SafeAreaInsetsContext.Provider value={offline?{...insets,top:0}:insets}><NavigationContainer linking={linking} onReady={linksReady} theme={navigationTheme}><Stack.Navigator screenOptions={stackOptions} screenLayout={({children,route})=>route.name==="Main"?children:<ScreenFrame>{children}</ScreenFrame>}><Stack.Screen name="Main" component={MainTabs} options={{headerShown:false}}/><Stack.Screen name="Product" component={ProductScreen} options={{title:"Product"}}/><Stack.Screen name="Cart" component={CartScreen} options={{title:"Basket"}}/><Stack.Screen name="Care" component={CareScreen}/><Stack.Screen name="Search" component={SearchScreen}/><Stack.Screen name="Contact" component={ContactScreen} options={{title:"Contact"}}/><Stack.Screen name="Reset" component={ResetPasswordScreen} options={{title:"Reset password"}}/><Stack.Screen name="External" component={ExternalScreen} options={{title:"Open website"}}/></Stack.Navigator></NavigationContainer></SafeAreaInsetsContext.Provider></View></>;
}
export default function App(){
  const [offline,setOffline]=useState(false);
  const [fontsReady,fontError]=useFonts({[fonts.title]:require("./assets/fonts/Montserrat-Bold.ttf"),[fonts.body]:require("./assets/fonts/Inter-Regular.ttf"),[fonts.strong]:require("./assets/fonts/Inter-SemiBold.ttf")});
  // Without the fonts the app still opens, in the phone's own font.
  const ready=fontsReady||fontError!==null;
  useEffect(()=>NetInfo.addEventListener(state=>setOffline(state.isConnected===false||state.isInternetReachable===false)),[]);
  useEffect(()=>{if(ready)SplashScreen.hide();},[ready]);
  if(!ready)return null;
  return <SafeAreaProvider><SessionProvider><CartProvider><Pages offline={offline}/></CartProvider></SessionProvider></SafeAreaProvider>;
}
